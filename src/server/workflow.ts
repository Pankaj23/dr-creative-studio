import { createHash, randomUUID } from 'node:crypto';
import { artworks, estimate, type Configuration } from '../lib/catalog.ts';
import { identities, type Identity, type Permission, type Line, type Quote, type RequestRecord, type RequestView, type Attempt, type Audit } from '../simulation/types.ts';
import { SimulationStore } from './store.ts';

export const HOUR = 3_600_000;
export interface Clock { now(): number }
export class WorkflowError extends Error {
  readonly status: number; readonly code: string;
  constructor(status: number, code: string, message: string) { super(message); this.status = status; this.code = code; }
}
function fail(status: number, code: string, message: string): never { throw new WorkflowError(status, code, message); }
function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail(422, 'INVALID_INPUT', 'Expected an object.');
  return value as Record<string, unknown>;
}
function list(value: unknown): unknown[] { if (!Array.isArray(value) || !value.length || value.length > 30) fail(422, 'INVALID_LINES', 'Choose 1–30 lines.'); return value; }
function text(value: unknown, label: string, minimum = 1, maximum = 500): string {
  if (typeof value !== 'string' || value.trim().length < minimum || value.length > maximum) fail(422, 'INVALID_TEXT', `${label} must have ${minimum}–${maximum} characters.`);
  return value.trim();
}
function integer(value: unknown, label: string, maximum = 1_000_000_000): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0 || value > maximum) fail(422, 'INVALID_NUMBER', `${label} must be an integer from 0 to ${maximum}.`);
  return value;
}
function quantity(value: unknown): number { const n = integer(value, 'Quantity', 10); if (!n) fail(422, 'INVALID_QUANTITY', 'Quantity must be 1–10.'); return n; }
function config(value: unknown): Configuration {
  const data = object(value);
  return { size: text(data.size, 'Size'), frame: text(data.frame, 'Frame'), note: typeof data.note === 'string' && data.note.length <= 120 ? data.note.trim() : fail(422, 'INVALID_NOTE', 'Personal note must be at most 120 characters.') };
}
export function digest(value: unknown): string {
  function canonical(input: unknown): unknown {
    if (Array.isArray(input)) return input.map(canonical);
    if (input && typeof input === 'object') return Object.fromEntries(Object.entries(input).sort(([a], [b]) => a.localeCompare(b)).map(([key, val]) => [key, canonical(val)]));
    return input;
  }
  return createHash('sha256').update(JSON.stringify(canonical(value))).digest('hex');
}
export function identity(id: string | undefined): Identity {
  const actor = identities.find(item => item.id === id);
  if (!actor) fail(401, 'SIGN_IN_REQUIRED', 'Choose a synthetic identity in the local simulator.');
  return actor;
}
function permit(actor: Identity, permission: Permission) {
  if (!(actor.permissions as readonly string[]).includes(permission)) fail(403, 'PERMISSION_DENIED', `This synthetic identity does not have ${permission} permission.`);
}
function customer(actor: Identity) { if (actor.role !== 'customer') fail(403, 'CUSTOMER_REQUIRED', 'Use a synthetic customer identity for this action.'); }
function currentQuote(r: RequestRecord) { return r.quotes.find(q => q.id === r.currentQuoteId); }
function currentAccepted(r: RequestRecord) { return !!r.currentQuoteId && r.acceptances.some(a => a.quoteId === r.currentQuoteId); }
function remaining(r: RequestRecord) { return r.lines.filter(line => line.quantity > 0); }
function allocated(r: RequestRecord, captureId: string) { return r.refunds.reduce((sum, refund) => sum + refund.allocations.filter(a => a.captureId === captureId).reduce((n, a) => n + a.amount, 0), 0); }
export function funds(r: RequestRecord) {
  return {
    captured: r.captures.reduce((sum, capture) => sum + capture.amount, 0),
    refundObligated: r.refunds.reduce((sum, refund) => sum + refund.amount, 0),
    refunded: r.refunds.filter(refund => refund.status === 'succeeded').reduce((sum, refund) => sum + refund.amount, 0),
    credit: r.captures.filter(c => c.eligible).reduce((sum, c) => sum + c.amount - allocated(r, c.id), 0),
    held: r.captures.filter(c => !c.eligible).reduce((sum, c) => sum + c.amount - allocated(r, c.id), 0),
  };
}
export function holds(r: RequestRecord): string[] {
  const reasons: string[] = [];
  if (r.reviewPending) reasons.push('Artist review pending');
  if (r.sharedReviewPending) reasons.push('Retained shared charges require review and acceptance');
  if (r.amendments.some(a => !a.resolvedByQuote)) reasons.push('Unresolved amendment');
  if (r.recoveryHold) reasons.push('Missed reminder recovery hold — no replacement deadline approved');
  if (r.deadlineException) reasons.push(r.deadlineException);
  if (r.refundAllocationHold) reasons.push(r.refundAllocationHold);
  if (r.attempts.some(a => a.status === 'uncertain')) reasons.push('Payment verification pending — do not pay again');
  if (funds(r).held > 0) reasons.push('Unallocated or late payment discrepancy');
  if (r.refunds.some(refund => refund.status !== 'succeeded')) reasons.push('Refund reconciliation pending');
  return reasons;
}
export function fulfillmentGates(r: RequestRecord, now: number): string[] {
  const reasons = holds(r);
  if (r.status === 'cancelled') reasons.push('Request cancelled');
  if (!currentAccepted(r)) reasons.push('Latest final quote not accepted');
  const quote = currentQuote(r);
  if (!quote || funds(r).credit !== quote.total) reasons.push('Full exact payment not verified for current accepted terms');
  if (now < r.changeDeadline) reasons.push('Original four-hour change window still open');
  return reasons;
}

export class SimulationService {
  readonly store: SimulationStore; readonly clock?: Clock;
  constructor(store: SimulationStore, clock?: Clock) { this.store = store; this.clock = clock; }
  now() { return this.clock?.now() ?? this.store.settings().now; }
  meta() { return { mode: 'local-simulation', now: this.now(), online: this.store.settings().online, identities, assumptions: ['Strict < four-hour customer boundary and payment-start boundary are demo-only.', 'Manual per-unit/shared tax in integer paise; no GST rate is assumed.', 'No automatic offer expiry. Recovery and late-payment deadlines stay on hold.', 'Explicit revised acceptance/top-up/refund is a demo adjustment mechanism pending final business/accounting approval.', 'Invoice snapshot at acceptance is simulated, not a fiscal invoice.'] }; }
  private readable(actor: Identity, r: RequestRecord) {
    if (actor.role === 'customer' && r.ownerId === actor.id) return;
    if (actor.role === 'admin' && actor.permissions.length) return;
    fail(404, 'NOT_FOUND', 'Request not found for this identity.');
  }
  view(actorId: string | undefined, id: string): RequestView {
    const actor = identity(actorId); const r = this.store.get(id);
    if (!r) fail(404, 'NOT_FOUND', 'Request not found.');
    this.readable(actor, r);
    return this.decorate(r);
  }
  private decorate(r: RequestRecord): RequestView {
    const now = this.now(); const quote = currentQuote(r); const f = funds(r);
    return { ...r, serverNow: now, funds: f, holds: holds(r), gates: fulfillmentGates(r, now), canChange: now < r.changeDeadline && r.status !== 'cancelled', canPay: r.status !== 'cancelled' && currentAccepted(r) && !!quote && !!r.paymentDeadline && now < r.paymentDeadline && !holds(r).length && f.credit < quote.total };
  }
  list(actorId: string | undefined) {
    const actor = identity(actorId);
    if (actor.role !== 'customer' && actor.role !== 'admin') fail(403, 'PERMISSION_DENIED', 'No commerce read permission.');
    return this.store.all().filter(r => actor.role === 'admin' || r.ownerId === actor.id).map(r => this.decorate(r));
  }
  estimate(input: unknown) {
    const lines = list(input).map((value, index) => {
      const row = object(value); const art = artworks.find(a => a.id === row.artId);
      if (!art) fail(422, 'INVALID_ART', 'Choose a real demo art number.');
      const chosen = config(row.config); const count = quantity(row.quantity);
      let price;
      try { price = estimate(art, chosen, count); } catch { fail(422, 'INVALID_CONFIGURATION', 'Choose a compatible demo size and frame.'); }
      return { id: `line-${index + 1}`, originalLineId: `line-${index + 1}`, refundBasisLineId: `line-${index + 1}`, artId: art.id, title: art.title, config: chosen, quantity: count, selling: { material: price.material, design: price.design, options: price.size + price.frame, unit: price.unit } } satisfies Line;
    });
    return { lines, total: lines.reduce((sum, line) => sum + line.selling.unit * line.quantity, 0), currency: 'INR', pricingVersion: 'synthetic-selling-v1' };
  }
  private audit(r: RequestRecord, actor: string, kind: string, details: Record<string, unknown> = {}) { r.events.push({ id: randomUUID(), at: this.now(), actor, kind, details }); }
  private rememberFunding(r: RequestRecord) {
    const q = currentQuote(r);
    if (!q || !currentAccepted(r) || r.reviewPending || r.sharedReviewPending || r.amendments.some(a => !a.resolvedByQuote) || funds(r).held || funds(r).credit !== q.total) return;
    // Acceptance alone is not payment. Replace item allocations only once the
    // entire accepted quote is funded, after reserving any decrease refunds.
    r.paidItems = Object.fromEntries(q.lines.map(line => [line.id, { unit: line.unit, tax: line.unitTax, quoteId: q.id }]));
    this.audit(r, 'simulated-finance', 'paid_item_allocation_recorded', { quoteId: q.id, items: structuredClone(r.paidItems) });
  }
  private prepareFunding(r: RequestRecord) {
    if (r.paidItems !== undefined) return;
    r.paidItems = {};
    if (!funds(r).credit) return;
    this.rememberFunding(r);
    // Older local databases have no paid-item allocation journal. Do not infer
    // item ownership from a partially funded or superseded accepted quote.
    if (!Object.keys(r.paidItems).length) r.refundAllocationHold = 'Legacy refund allocation requires review; whole cancellation still refunds all funds';
  }
  private rememberDeadlineException(r: RequestRecord) {
    if (r.status === 'cancelled' || r.paymentDeadline === undefined || this.now() < r.paymentDeadline || r.deadlineException) return;
    const pendingTerms = r.reviewPending || r.sharedReviewPending || r.amendments.some(a => !a.resolvedByQuote) || !currentAccepted(r);
    if (pendingTerms) r.deadlineException = 'Amendment/shared-charge deadline exception — no replacement deadline approved';
    else if (r.attempts.some(a => a.status === 'uncertain') || funds(r).held) r.deadlineException = 'Payment discrepancy at deadline — verification required, no duplicate payment';
    if (r.deadlineException) this.audit(r, 'simulated-deadline-check', 'deadline_exception_recorded', { reason: r.deadlineException });
  }
  private active(r: RequestRecord) { if (r.status === 'cancelled') fail(409, 'CANCELLED', 'Cancelled requests cannot be reopened.'); }
  private owner(actor: Identity, r: RequestRecord) { customer(actor); if (r.ownerId !== actor.id) fail(404, 'NOT_FOUND', 'Request not found.'); }
  private version(r: RequestRecord, input: Record<string, unknown>) { if (input.expectedVersion !== r.version) fail(409, 'STALE_VERSION', 'This request changed. Refresh before trying a new command.'); }
  private eligibleChange(r: RequestRecord) { this.active(r); if (this.now() >= r.changeDeadline) fail(409, 'CHANGE_DEADLINE', 'The original four-hour change window has closed (strict demo boundary).'); }
  private selections(r: RequestRecord, input: Record<string, unknown>) {
    const raw = input.whole === true ? remaining(r).map(line => ({ lineId: line.id, quantity: line.quantity })) : list(input.selections);
    const seen = new Set<string>();
    return raw.map(value => { const row = object(value); const id = text(row.lineId, 'Line ID'); const line = r.lines.find(item => item.id === id); const count = quantity(row.quantity);
      if (!line || count > line.quantity || seen.has(id)) fail(409, 'QUANTITY_CONFLICT', 'Selected quantities exceed retained quantities or repeat a line.');
      seen.add(id); return { line, quantity: count, raw: row };
    });
  }
  private refund(r: RequestRecord, amount: number, reason: string, eligibleOnly = false, captureIds?: string[]) {
    integer(amount, 'Refund amount', Number.MAX_SAFE_INTEGER);
    const allocations: { captureId: string; amount: number }[] = []; let left = amount;
    for (const capture of r.captures) {
      if (eligibleOnly && !capture.eligible) continue;
      if (captureIds && !captureIds.includes(capture.id)) continue;
      const part = Math.min(left, capture.amount - allocated(r, capture.id));
      if (part > 0) { allocations.push({ captureId: capture.id, amount: part }); left -= part; }
    }
    if (left) fail(409, 'REFUND_LIMIT', 'Refund obligations cannot exceed attributable captured funds.');
    if (amount) { r.refunds.push({ id: randomUUID(), amount, reason, allocations, createdAt: this.now(), status: 'pending' }); this.audit(r, 'simulated-finance', 'refund_obligation_created', { amount, reason }); }
  }
  private cancel(r: RequestRecord, actor: string, input: Record<string, unknown>, reason: string) {
    const selections = this.selections(r, input);
    let cancelledValue = 0;
    for (const selected of selections) {
      const paid = r.paidItems?.[selected.line.id];
      if (paid) cancelledValue += (paid.unit + paid.tax) * selected.quantity;
      selected.line.quantity -= selected.quantity;
    }
    r.cancellations.push({ id: randomUUID(), at: this.now(), actor, reason, selections: selections.map(s => ({ lineId: s.line.id, quantity: s.quantity })) });
    if (!remaining(r).length) {
      r.status = 'cancelled'; r.cancellationReason = reason; r.fulfillment = 'stopped';
      this.refund(r, funds(r).captured - funds(r).refundObligated, 'Whole cancellation — all paid amounts, no deductions');
    } else {
      r.status = 'partially_cancelled'; r.reviewPending = true; r.sharedReviewPending = true;
      this.refund(r, Math.min(cancelledValue, funds(r).credit), 'Cancelled items and attributable tax — no fees', true);
    }
    this.audit(r, actor, 'quantities_cancelled', { reason, selections: r.cancellations.at(-1)!.selections, sharedChargesRequireReview: remaining(r).length > 0 });
  }
  private issueQuote(r: RequestRecord, actor: Identity, input: Record<string, unknown>) {
    permit(actor, 'review'); this.active(r); this.version(r, input);
    if (r.fulfillment !== 'not_started') fail(409, 'FULFILLMENT_STARTED', 'Quoting after procurement needs an approved exception workflow.');
    if (r.attempts.some(a => a.status === 'uncertain')) fail(409, 'PAYMENT_UNKNOWN', 'Reconcile the existing payment before issuing revised terms.');
    if (input.feasible !== true) fail(422, 'FEASIBILITY_REQUIRED', 'Record artist feasibility review.');
    if (r.sharedReviewPending && input.sharedReviewed !== true) fail(422, 'SHARED_REVIEW_REQUIRED', 'Explicitly review retained shared shipping/design charges.');
    const source = list(input.lines).map(object); const active = remaining(r);
    if (source.length !== active.length || new Set(source.map(line => line.lineId)).size !== active.length) fail(422, 'QUOTE_LINES', 'Quote every retained line exactly once.');
    const lines = active.map(line => {
      const row = source.find(item => item.lineId === line.id); if (!row) fail(422, 'QUOTE_LINES', 'A retained line is missing.');
      const material = integer(row.material, 'Materials / unit'); const design = integer(row.design, 'Design / unit'); const options = integer(row.options, 'Options / unit'); const unitTax = integer(row.unitTax, 'Tax / unit');
      const unit = material + design + options; return { ...structuredClone(line), material, design, options, unitTax, unit, total: (unit + unitTax) * line.quantity };
    });
    const sharedDesign = integer(input.sharedDesign, 'Shared design'); const sharedDesignTax = integer(input.sharedDesignTax, 'Shared design tax'); const shipping = integer(input.shipping, 'Shipping'); const shippingTax = integer(input.shippingTax, 'Shipping tax');
    const subtotal = lines.reduce((sum, line) => sum + line.unit * line.quantity, 0) + sharedDesign + shipping;
    const tax = lines.reduce((sum, line) => sum + line.unitTax * line.quantity, 0) + sharedDesignTax + shippingTax;
    integer(subtotal + tax, 'Quote total');
    if (subtotal + tax <= 0) fail(422, 'QUOTE_TOTAL', 'The simulated final quote must have a positive payable total.');
    const terms = { id: randomUUID(), revision: r.quotes.length + 1, issuedAt: this.now(), issuedBy: actor.id, lines, sharedDesign, sharedDesignTax, shipping, shippingTax, subtotal, tax, total: subtotal + tax, delivery: text(input.delivery, 'Delivery timing', 3), reviewReason: text(input.reason, 'Review explanation', 3), currency: 'INR' as const, offerExpiresAt: null };
    const quote: Quote = { ...terms, digest: digest(terms) };
    r.quotes.push(quote); r.currentQuoteId = quote.id; r.reviewPending = false;
    if (r.status === 'awaiting_review') r.status = 'active';
    this.audit(r, actor.id, 'final_quote_issued', { quoteId: quote.id, revision: quote.revision, total: quote.total, previousTotal: r.quotes.at(-2)?.total ?? null, reason: quote.reviewReason });
  }
  private accept(r: RequestRecord, actor: Identity, input: Record<string, unknown>) {
    this.owner(actor, r); this.active(r); this.version(r, input);
    const quote = currentQuote(r);
    if (!quote || quote.id !== input.quoteId || quote.digest !== input.digest || input.consent !== true || r.reviewPending) fail(409, 'EXPLICIT_TERMS_REQUIRED', 'Explicitly accept the exact latest reviewed quote and its terms.');
    if (r.acceptances.some(a => a.quoteId === quote.id)) return;
    r.acceptances.push({ id: randomUUID(), quoteId: quote.id, at: this.now(), customerId: actor.id, digest: quote.digest });
    r.invoices.push({ id: randomUUID(), at: this.now(), quote: structuredClone(quote), label: 'Simulated invoice snapshot at acceptance — not a fiscal invoice' });
    if (r.firstAcceptedAt === undefined) {
      r.firstAcceptedAt = this.now(); r.paymentDeadline = this.now() + 4 * HOUR;
      r.reminders = [2, 3].map((hours, index) => ({ number: index + 1, dueAt: r.firstAcceptedAt! + hours * HOUR, status: 'scheduled' }));
    }
    for (const amendment of r.amendments) if (!amendment.resolvedByQuote) amendment.resolvedByQuote = quote.id;
    for (const line of remaining(r)) line.refundBasisLineId = line.id;
    r.sharedReviewPending = false;
    const excess = funds(r).credit - quote.total;
    if (excess > 0) this.refund(r, excess, 'Accepted quote decrease — no deductions', true);
    this.rememberFunding(r);
    this.audit(r, actor.id, 'quote_explicitly_accepted', { quoteId: quote.id, digest: quote.digest, paymentDeadline: r.paymentDeadline });
  }
  private paymentEvent(r: RequestRecord, actor: string, attempt: Attempt, outcome: unknown) {
    if (!['captured', 'uncertain', 'failed', 'mismatch'].includes(outcome as string)) fail(422, 'ADAPTER_OUTCOME', 'Choose a supported simulated adapter outcome.');
    const existing = this.store.financial(attempt.providerRef);
    if (existing) {
      if (existing.requestId !== r.id || existing.reference !== attempt.id || existing.type !== 'capture') fail(409, 'REFERENCE_CONFLICT', 'Financial reference does not match this attempt.');
      return; // Out-of-order failure or repeated capture never downgrades or credits funds twice.
    }
    if (outcome === 'failed' || outcome === 'uncertain') {
      attempt.status = outcome; this.audit(r, actor, 'simulated_payment_result', { attemptId: attempt.id, outcome }); return;
    }
    const amount = attempt.amount + (outcome === 'mismatch' ? 1 : 0);
    const due = (currentQuote(r)?.total ?? 0) - funds(r).credit;
    const eligible = r.status !== 'cancelled' && currentAccepted(r) && r.currentQuoteId === attempt.quoteId && !r.reviewPending && !r.sharedReviewPending && !r.amendments.some(a => !a.resolvedByQuote) && this.now() < r.paymentDeadline! && outcome !== 'mismatch' && amount === due && funds(r).held === 0;
    attempt.status = 'captured';
    this.store.addFinancial({ id: attempt.providerRef, requestId: r.id, type: 'capture', reference: attempt.id, amount, currency: 'INR', at: this.now() });
    r.captures.push({ id: attempt.providerRef, attemptId: attempt.id, quoteId: attempt.quoteId, amount, at: this.now(), eligible, ...(!eligible ? { reason: 'Cancelled, late, changed, excess or mismatched payment; held for reconciliation' } : {}) });
    if (eligible) this.rememberFunding(r);
    if (r.status === 'cancelled') this.refund(r, amount, 'Late funds for cancelled request — full refund, never reopen');
    this.audit(r, actor, 'simulated_capture_verified', { attemptId: attempt.id, amount, eligible });
  }
  private pay(r: RequestRecord, actor: Identity, input: Record<string, unknown>) {
    this.owner(actor, r); this.active(r); this.version(r, input);
    const view = this.decorate(r); const quote = currentQuote(r);
    if (!view.canPay || !quote) fail(409, 'PAYMENT_BLOCKED', 'Payment is blocked: review the accepted quote, deadlines, pending funds and holds. Do not pay again if funds are uncertain.');
    if (!['upi', 'card'].includes(input.method as string)) fail(422, 'NO_COD', 'Only simulated online UPI/card payment is supported. No COD.');
    if (!['captured', 'uncertain', 'failed'].includes(input.outcome as string)) fail(422, 'ADAPTER_OUTCOME', 'Choose captured, uncertain or failed simulation.');
    const attempt: Attempt = { id: randomUUID(), quoteId: quote.id, amount: quote.total - view.funds.credit, currency: 'INR', method: input.method as 'upi' | 'card', createdAt: this.now(), status: 'uncertain', providerRef: '' };
    attempt.providerRef = `SIM-CAPTURE-${attempt.id}`; r.attempts.push(attempt);
    this.audit(r, actor.id, 'simulated_payment_started', { attemptId: attempt.id, amount: attempt.amount, method: attempt.method });
    this.paymentEvent(r, 'simulated-payment-adapter', attempt, input.outcome);
  }
  private refundEvent(r: RequestRecord, actor: Identity, input: Record<string, unknown>) {
    permit(actor, 'finance');
    const refund = r.refunds.find(item => item.id === input.refundId);
    if (!refund) fail(404, 'REFUND_NOT_FOUND', 'Refund obligation not found.');
    const eventId = `SIM-REFUND-${refund.id}`;
    if (this.store.financial(eventId)) return;
    if (input.outcome === 'uncertain') { refund.status = 'uncertain'; this.audit(r, actor.id, 'simulated_refund_unknown', { refundId: refund.id }); return; }
    if (input.outcome !== 'succeeded') fail(422, 'REFUND_OUTCOME', 'Choose uncertain or succeeded.');
    this.store.addFinancial({ id: eventId, requestId: r.id, type: 'refund', amount: refund.amount, currency: 'INR', reference: refund.id, at: this.now() });
    refund.status = 'succeeded'; refund.completedAt = this.now();
    this.audit(r, 'simulated-payment-adapter', 'refund_verified', { refundId: refund.id, amount: refund.amount });
  }
  private runJobs(actor: Identity) {
    permit(actor, 'control'); const settings = this.store.settings();
    for (const r of this.store.all()) {
      if (r.status === 'cancelled' || r.paymentDeadline === undefined) continue;
      const before = JSON.stringify(r); const quote = currentQuote(r); const f = funds(r);
      this.rememberDeadlineException(r);
      const paid = currentAccepted(r) && !!quote && f.credit === quote.total && f.held === 0;
      if (paid && !r.reviewPending && !r.sharedReviewPending && !r.amendments.some(a => !a.resolvedByQuote) && !r.deadlineException) continue;
      for (const reminder of r.reminders) {
        if (reminder.status !== 'scheduled' || this.now() < reminder.dueAt) continue;
        // Restoration cannot erase an outage that covered a required reminder time.
        let availableAtDueTime = true;
        for (const event of settings.events) if (event.kind === 'downtime' && event.at <= reminder.dueAt) availableAtDueTime = event.details.online === true;
        if (!settings.online || !availableAtDueTime || this.now() > reminder.dueAt) {
          reminder.status = 'missed'; reminder.reason = !settings.online || !availableAtDueTime ? 'Simulated downtime at required reminder time' : 'Reminder due time missed — no scheduler lateness tolerance approved'; r.recoveryHold = true;
          this.audit(r, 'simulated-scheduler', 'reminder_missed', { number: reminder.number, reason: reminder.reason });
        } else {
          reminder.status = 'sent'; reminder.sentAt = this.now();
          r.notices.push({ id: `${r.id}-reminder-${reminder.number}`, at: this.now(), text: `SIMULATED payment reminder ${reminder.number}; no email/SMS was sent.` });
          this.audit(r, 'simulated-scheduler', 'reminder_simulated', { number: reminder.number });
        }
      }
      if (settings.online && r.recoveryHold && !r.notices.some(n => n.id === `${r.id}-recovery`)) r.notices.push({ id: `${r.id}-recovery`, at: this.now(), text: 'SIMULATED recovery notice: cancellation held for admin review. Neither deadline has moved.' });
      if (this.now() >= r.paymentDeadline) {
        if (r.reviewPending || r.sharedReviewPending || r.amendments.some(a => !a.resolvedByQuote)) r.deadlineException = 'Amendment/shared-charge deadline exception — no replacement deadline approved';
        else if (r.attempts.some(a => a.status === 'uncertain') || f.captured - f.refunded > 0) {
          if (!paid) r.deadlineException = 'Payment discrepancy at deadline — verification required, no duplicate payment';
        } else if (!r.recoveryHold && !r.deadlineException && r.reminders.every(reminder => reminder.status === 'sent')) {
          this.audit(r, 'simulated-payment-adapter', 'nonpayment_verified', { attemptsChecked: r.attempts.length });
          this.cancel(r, 'simulated-scheduler', { whole: true }, 'Verified nonpayment after both simulated reminders');
        }
      }
      if (JSON.stringify(r) !== before) { r.version++; this.store.save(r); }
    }
    return { now: this.now(), online: settings.online };
  }

  execute(actorId: string | undefined, kind: string, value: unknown, key: string): unknown {
    const actor = identity(actorId); const input = object(value); text(key, 'Idempotency key', 8, 150);
    return this.store.transaction(() => {
      const hash = digest({ kind, input });
      // Ownership is checked even on a command replay, before returning persisted private results.
      let r: RequestRecord | undefined;
      if (!['submit', 'clock', 'downtime', 'jobs'].includes(kind)) {
        r = this.store.get(text(input.requestId, 'Request ID'));
        if (!r) fail(404, 'NOT_FOUND', 'Request not found.'); this.readable(actor, r);
      }
      const previous = this.store.db.prepare('SELECT hash,response FROM commands WHERE actor=? AND key=?').get(actor.id, key);
      if (previous) { if (previous.hash !== hash) fail(409, 'IDEMPOTENCY_CONFLICT', 'That retry key was used with different content.'); return JSON.parse(previous.response as string); }
      if (r) { this.prepareFunding(r); this.rememberDeadlineException(r); }
      let result: unknown;
      if (kind === 'submit') {
        customer(actor); const priced = this.estimate(input.lines); const now = this.now();
        r = { id: `SIM-${randomUUID()}`, ownerId: actor.id, submittedAt: now, changeDeadline: now + 4 * HOUR, version: 0, originalLines: structuredClone(priced.lines), lines: structuredClone(priced.lines), originalEstimate: priced.total, pricingVersion: priced.pricingVersion, delivery: `${actor.id} · synthetic receiver, 1 Example Lane, Demo City, India · no real address`, status: 'awaiting_review', fulfillment: 'not_started', reviewPending: true, sharedReviewPending: false, amendments: [], cancellations: [], quotes: [], acceptances: [], invoices: [], reminders: [], recoveryHold: false, attempts: [], captures: [], refunds: [], events: [], notices: [] };
        this.audit(r, actor.id, 'request_submitted', { estimate: priced.total, provisional: true });
      } else if (kind === 'clock' || kind === 'downtime') {
        permit(actor, 'control'); if (this.clock && kind === 'clock') fail(409, 'INJECTED_CLOCK', 'Tests control their injected clock directly.');
        const settings = this.store.settings();
        if (kind === 'clock') settings.now += integer(input.milliseconds, 'Clock advance', 24 * HOUR);
        else { if (typeof input.online !== 'boolean') fail(422, 'AVAILABILITY', 'Online must be a boolean.'); settings.online = input.online; }
        settings.events.push({ id: randomUUID(), at: kind === 'clock' ? settings.now : this.now(), actor: actor.id, kind, details: { ...input } });
        this.store.saveSettings(settings); result = { now: settings.now, online: settings.online };
      } else if (kind === 'jobs') result = this.runJobs(actor);
      else if (r) {
        switch (kind) {
          case 'quote': this.issueQuote(r, actor, input); break;
          case 'accept': this.accept(r, actor, input); break;
          case 'pay': this.pay(r, actor, input); break;
          case 'cancel': {
            this.version(r, input); this.active(r);
            if (actor.role === 'customer') { this.owner(actor, r); this.eligibleChange(r); } else permit(actor, 'cancel');
            this.cancel(r, actor.id, input, text(input.reason, 'Cancellation reason', 3)); break;
          }
          case 'amend': {
            this.owner(actor, r); this.eligibleChange(r); this.version(r, input);
            const selections = this.selections(r, input); const before = structuredClone(r.lines);
            for (const selected of selections) {
              const chosen = config(selected.raw.config ?? input.config); const art = artworks.find(a => a.id === selected.line.artId)!;
              let price; try { price = estimate(art, chosen, selected.quantity); } catch { fail(422, 'INVALID_CONFIGURATION', 'Invalid amendment options.'); }
              const selling = { material: price.material, design: price.design, options: price.size + price.frame, unit: price.unit };
              if (selected.quantity === selected.line.quantity) { selected.line.config = chosen; selected.line.selling = selling; }
              else {
                selected.line.quantity -= selected.quantity;
                const child = { ...structuredClone(selected.line), id: randomUUID(), refundBasisLineId: selected.line.refundBasisLineId, quantity: selected.quantity, config: chosen, selling };
                r.lines.push(child);
                if (r.paidItems?.[selected.line.id]) r.paidItems[child.id] = structuredClone(r.paidItems[selected.line.id]);
              }
            }
            r.amendments.push({ id: randomUUID(), at: this.now(), reason: text(input.reason, 'Modification reason', 3), selections: structuredClone(input.selections ?? 'whole'), before, after: structuredClone(r.lines) });
            r.reviewPending = true; this.audit(r, actor.id, 'modification_requested', { amendmentId: r.amendments.at(-1)!.id }); break;
          }
          case 'payment-event': {
            permit(actor, 'finance'); const attempt = r.attempts.find(a => a.id === input.attemptId);
            if (!attempt) fail(404, 'ATTEMPT_NOT_FOUND', 'Simulated payment attempt not found.');
            this.paymentEvent(r, 'simulated-payment-adapter', attempt, input.outcome); break;
          }
          case 'refund-event': this.refundEvent(r, actor, input); break;
          case 'refund-held': {
            permit(actor, 'finance'); const held = funds(r).held;
            for (const capture of r.captures.filter(c => !c.eligible)) this.refund(r, capture.amount - allocated(r, capture.id), 'Unallocatable simulated capture — full refund', false, [capture.id]);
            this.audit(r, actor.id, 'held_refund_reviewed', { amount: held, reason: text(input.reason, 'Finance reason', 3) }); break;
          }
          case 'fulfill': {
            permit(actor, 'fulfill'); this.version(r, input);
            const blockers = fulfillmentGates(r, this.now()); if (blockers.length) fail(409, 'FULFILLMENT_BLOCKED', blockers.join('; '));
            const sequence = { not_started: 'procuring', procuring: 'in_production', in_production: 'dispatched', dispatched: 'delivered' } as const;
            const next = sequence[r.fulfillment as keyof typeof sequence];
            if (!next || input.step !== next) fail(409, 'INVALID_TRANSITION', 'Follow procurement → production → dispatch → delivery; delivered requests have no next step.');
            r.fulfillment = input.step as RequestRecord['fulfillment']; if (r.fulfillment === 'delivered') r.status = 'fulfilled';
            this.audit(r, actor.id, 'fulfillment_changed', { step: input.step, reason: text(input.reason, 'Operational note', 3) }); break;
          }
          default: fail(404, 'COMMAND_NOT_FOUND', 'Simulation command not found.');
        }
      }
      if (r) { r.version++; this.store.save(r); result = this.decorate(r); }
      this.store.db.prepare('INSERT INTO commands VALUES (?,?,?,?)').run(actor.id, key, hash, JSON.stringify(result));
      return result;
    });
  }
}
