import test, { type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Worker } from 'node:worker_threads';
import { SimulationStore } from '../src/server/store.ts';
import { SimulationService, HOUR, WorkflowError } from '../src/server/workflow.ts';
import { defaultConfig } from '../src/lib/catalog.ts';
import type { RequestView } from '../src/simulation/types.ts';

const ADA = 'customer-ada', BEA = 'customer-bea', ADMIN = 'studio-admin';
const cart = (quantity = 2) => [{ artId: 'ART-000001', config: { ...defaultConfig }, quantity }];
const denied = (work: () => unknown, code: string) => assert.throws(work, (error: unknown) => error instanceof WorkflowError && error.code === code);
function setup(t: TestContext, file = ':memory:') {
  const store = new SimulationStore(file); let now = Date.UTC(2026, 10, 15, 10);
  const service = new SimulationService(store, { now: () => now });
  t.after(() => { if (store.db.isOpen) store.close(); });
  const command = (actor: string, kind: string, input: Record<string, unknown>, key = randomUUID()) => service.execute(actor, kind, input, key) as RequestView;
  const latest = (r: RequestView) => service.view(ADMIN, r.id);
  const action = (r: RequestView, actor: string, kind: string, input: Record<string, unknown> = {}, key = randomUUID()) => { const current = latest(r); return command(actor, kind, { requestId: r.id, expectedVersion: current.version, ...input }, key); };
  const submit = (quantity = 2) => command(ADA, 'submit', { lines: cart(quantity), amount: 1, ownerId: BEA });
  const quote = (r: RequestView, overrides: Record<string, unknown> = {}) => {
    const current = latest(r);
    return action(r, ADMIN, 'quote', { lines: current.lines.filter(line => line.quantity).map(line => ({ lineId: line.id, material: line.selling.material, design: line.selling.design, options: line.selling.options, unitTax: 9000 })), sharedDesign: 20000, sharedDesignTax: 1200, shipping: 30000, shippingTax: 1800, delivery: 'Synthetic dispatch 7–10 demo days after gates pass', feasible: true, sharedReviewed: true, reason: 'Artist checked sample materials, capacity and explicit shared charges', ...overrides });
  };
  const accept = (r: RequestView) => { const q = latest(r).quotes.at(-1)!; return action(r, ADA, 'accept', { quoteId: q.id, digest: q.digest, consent: true }); };
  const pay = (r: RequestView, outcome = 'captured') => action(r, ADA, 'pay', { method: 'upi', outcome, amount: 1 });
  const settle = (r: RequestView) => { for (const refund of latest(r).refunds) action(r, ADMIN, 'refund-event', { refundId: refund.id, outcome: 'succeeded' }); return latest(r); };
  return { store, service, command, action, latest, submit, quote, accept, pay, settle, set: (value: number) => { now = value; }, advance: (ms: number) => { now += ms; }, jobs: () => command(ADMIN, 'jobs', {}) };
}

test('review: capture of an older failed attempt after a successful retry is held, not credited twice', t => {
  const s = setup(t); let r = s.pay(s.accept(s.quote(s.submit())), 'failed'); const oldAttempt = r.attempts[0].id;
  r = s.pay(r); const total = r.quotes[0].total;
  r = s.action(r, ADMIN, 'payment-event', { attemptId: oldAttempt, outcome: 'captured' });
  assert.equal(r.funds.credit, total); assert.equal(r.funds.held, total);
  assert.match(r.holds.join(' '), /discrepancy/i);
  r = s.action(r, ADMIN, 'refund-held', { reason: 'Return duplicate distinct-attempt capture' });
  r = s.settle(r); assert.equal(r.funds.refunded, total); assert.equal(r.funds.credit, total);
  s.action(r, ADMIN, 'payment-event', { attemptId: oldAttempt, outcome: 'captured' });
  assert.equal(s.latest(r).funds.refunded, total);
});

test('review: an unpaid revised unit price cannot consume the paid value of retained units', t => {
  const s = setup(t); let r = s.pay(s.accept(s.quote(s.submit(2))));
  r = s.action(r, ADA, 'amend', { selections: [{ lineId: r.lines[0].id, quantity: 1 }], config: { ...defaultConfig, frame: 'dark' }, reason: 'Upgrade one unit only' });
  const changed = r.lines.find(line => line.config.frame === 'dark')!;
  r = s.accept(s.quote(r, { lines: r.lines.map(line => ({ lineId: line.id, material: line.id === changed.id ? 900000 : 100000, design: 50000, options: 0, unitTax: 9000 })) }));
  assert.equal(r.captures.length, 1); // The increased quote has been accepted but its top-up is unpaid.
  r = s.action(r, ADA, 'cancel', { selections: [{ lineId: changed.id, quantity: 1 }], reason: 'Cancel unpaid upgrade' });
  assert.equal(r.refunds[0].amount, 159000); assert.equal(r.funds.credit, 212000);
  assert.equal(r.originalLines[0].quantity, 2); assert.equal(r.acceptances.length, 2);
});

test('review: resolving an amendment after the payment deadline cannot bypass its hold when jobs never ran', t => {
  const s = setup(t); let r = s.pay(s.accept(s.quote(s.submit())));
  r = s.action(r, ADA, 'amend', { whole: true, config: { ...defaultConfig, note: 'Revised sample note' }, reason: 'Amend before expiry' });
  s.set(r.paymentDeadline! + 1);
  r = s.accept(s.quote(r)); // Same total; no new payment is needed, but the deadline exception must remain.
  assert.match(r.holds.join(' '), /deadline exception/i);
  denied(() => s.action(r, ADMIN, 'fulfill', { step: 'procuring', reason: 'Try to bypass stopped scheduler' }), 'FULFILLMENT_BLOCKED');
});

test('review: a verified top-up updates cancelled-unit paid allocation and preserves the retained unit', t => {
  const s = setup(t); let r = s.pay(s.accept(s.quote(s.submit(2))));
  r = s.action(r, ADA, 'amend', { selections: [{ lineId: r.lines[0].id, quantity: 1 }], config: { ...defaultConfig, frame: 'dark' }, reason: 'Upgrade one frame' });
  r = s.pay(s.accept(s.quote(r)));
  const changed = r.lines.find(line => line.config.frame === 'dark')!;
  r = s.action(r, ADA, 'cancel', { selections: [{ lineId: changed.id, quantity: 1 }], reason: 'Cancel paid upgraded unit' });
  assert.equal(r.refunds[0].amount, 179000); assert.equal(r.funds.credit, 212000);
  r = s.action(r, ADA, 'cancel', { whole: true, reason: 'Cancel retained unit as well' });
  assert.equal(r.refunds.reduce((sum, item) => sum + item.amount, 0), r.funds.captured);
  assert.equal(s.settle(r).funds.refunded, 391000);
});

test('review: legacy incomplete allocation is held, but whole cancellation still returns every captured paise', t => {
  const s = setup(t); let r = s.pay(s.accept(s.quote(s.submit())));
  r = s.accept(s.quote(r, { shipping: 60000 }));
  const legacy = s.store.get(r.id)!; delete legacy.paidItems; s.store.save(legacy);
  r = s.action(r, ADA, 'cancel', { selections: [{ lineId: r.lines[0].id, quantity: 1 }], reason: 'Legacy partial cancellation' });
  assert.match(r.holds.join(' '), /Legacy refund allocation/); assert.equal(r.refunds.length, 0);
  assert.equal(r.lines[0].quantity, 1); // Entitlement to cancel is preserved while allocation is disputed.
  r = s.action(r, ADMIN, 'cancel', { whole: true, reason: 'Return all legacy funds without allocation guess' });
  assert.equal(s.settle(r).funds.refunded, 371000);
});

test('review: a fully funded legacy quote reconstructs known paid items before cancellation', t => {
  const s = setup(t); let r = s.pay(s.accept(s.quote(s.submit())));
  const legacy = s.store.get(r.id)!; delete legacy.paidItems; s.store.save(legacy);
  r = s.action(r, ADA, 'cancel', { selections: [{ lineId: r.lines[0].id, quantity: 1 }], reason: 'Known legacy paid unit' });
  assert.equal(r.refundAllocationHold, undefined); assert.equal(r.refunds[0].amount, 159000);
});

test('review: overdue unresolved payment cannot lose its exception when a result arrives before jobs', t => {
  const s = setup(t); let r = s.pay(s.accept(s.quote(s.submit())), 'uncertain');
  s.set(r.paymentDeadline! + 1);
  r = s.action(r, ADMIN, 'payment-event', { attemptId: r.attempts[0].id, outcome: 'failed' });
  assert.match(r.holds.join(' '), /Payment discrepancy at deadline/);
  s.jobs(); assert.notEqual(s.latest(r).status, 'cancelled');
});

test('review: a missing fulfillment step cannot corrupt a delivered request', t => {
  const s = setup(t); const r = s.pay(s.accept(s.quote(s.submit()))); s.set(r.changeDeadline);
  for (const step of ['procuring', 'in_production', 'dispatched', 'delivered']) s.action(r, ADMIN, 'fulfill', { step, reason: 'Complete reviewed sample' });
  denied(() => s.action(r, ADMIN, 'fulfill', { reason: 'Malformed terminal transition' }), 'INVALID_TRANSITION');
  assert.equal(s.latest(r).fulfillment, 'delivered');
});

test('review: late scheduler catch-up cannot turn two missed reminder times into cancellation authority', t => {
  const s = setup(t); const r = s.accept(s.quote(s.submit()));
  s.set(r.firstAcceptedAt! + 3.5 * HOUR); s.jobs();
  assert.equal(s.latest(r).recoveryHold, true);
  s.set(r.paymentDeadline!); s.jobs(); assert.notEqual(s.latest(r).status, 'cancelled');
  assert.equal(s.latest(r).paymentDeadline, r.paymentDeadline);
});

test('submission uses server pricing/identity, persists immutable original snapshots, and is safe to retry', t => {
  const s = setup(t); const key = randomUUID(); const input = { lines: cart(3), unitPrice: 1, ownerId: BEA };
  const first = s.command(ADA, 'submit', input, key); const replay = s.command(ADA, 'submit', input, key);
  assert.deepEqual(first, replay); assert.equal(s.store.all().length, 1); assert.equal(first.ownerId, ADA);
  assert.equal(first.originalEstimate, 450000); assert.equal(first.changeDeadline - first.submittedAt, 4 * HOUR);
  assert.equal(first.status, 'awaiting_review'); assert.equal(first.quotes.length, 0);
  denied(() => s.command(ADA, 'submit', { lines: cart(1) }, key), 'IDEMPOTENCY_CONFLICT');
  denied(() => s.command(ADA, 'submit', { lines: cart(1.5) }), 'INVALID_NUMBER');
  denied(() => s.command(ADA, 'submit', { lines: [{ ...cart()[0], config: { ...defaultConfig, size: 'imaginary' } }] }), 'INVALID_CONFIGURATION');
});

test('ownership and all admin permissions are enforced on the server', t => {
  const s = setup(t); const r = s.submit();
  denied(() => s.service.view(undefined, r.id), 'SIGN_IN_REQUIRED');
  denied(() => s.service.view(BEA, r.id), 'NOT_FOUND');
  assert.equal(s.service.list(BEA).length, 0);
  denied(() => s.action(r, ADA, 'quote', {}), 'PERMISSION_DENIED');
  denied(() => s.action(r, 'catalog-editor', 'quote', {}), 'NOT_FOUND');
  denied(() => s.action(r, ADA, 'jobs', {}), 'PERMISSION_DENIED');
  denied(() => s.action(r, ADA, 'payment-event', { attemptId: 'anything', outcome: 'captured' }), 'PERMISSION_DENIED');
  denied(() => s.action(r, ADA, 'refund-event', {}), 'PERMISSION_DENIED');
  denied(() => s.action(r, ADA, 'fulfill', { step: 'procuring' }), 'PERMISSION_DENIED');
  denied(() => s.action(r, BEA, 'cancel', { whole: true, reason: 'Not the owner' }), 'NOT_FOUND');
});

test('itemized quotes and simulated invoice preserve exact accepted terms and require explicit consent', t => {
  const s = setup(t); const submitted = s.submit(); const r = s.quote(submitted); const q = r.quotes[0];
  assert.equal(q.subtotal, 350000); assert.equal(q.tax, 21000); assert.equal(q.total, 371000);
  assert.equal(q.shipping, 30000); assert.equal(q.offerExpiresAt, null);
  denied(() => s.action(r, ADA, 'accept', { quoteId: q.id, digest: q.digest, consent: false }), 'EXPLICIT_TERMS_REQUIRED');
  denied(() => s.action(r, ADA, 'accept', { quoteId: q.id, digest: 'forged', consent: true }), 'EXPLICIT_TERMS_REQUIRED');
  denied(() => s.action(r, ADA, 'pay', { method: 'upi', outcome: 'captured' }), 'PAYMENT_BLOCKED');
  const accepted = s.accept(r); assert.deepEqual(accepted.invoices[0].quote, q); assert.equal(accepted.acceptances.length, 1);
  assert.equal(s.accept(accepted).acceptances.length, 1);
  assert.throws(() => s.store.db.prepare('UPDATE quotes SET data=? WHERE id=?').run('{}', q.id), /append-only/);
});

test('both clocks have independent start points and customer boundary is strict demo <4h', t => {
  const s = setup(t); const initial = s.submit(); s.advance(3 * HOUR); const r = s.accept(s.quote(initial));
  assert.equal(r.paymentDeadline, r.submittedAt + 7 * HOUR); assert.equal(r.changeDeadline, r.submittedAt + 4 * HOUR);
  s.set(r.changeDeadline - 1);
  const amended = s.action(r, ADA, 'amend', { whole: true, config: { ...defaultConfig, frame: 'dark' }, reason: 'Change frame on selected units' });
  assert.equal(amended.changeDeadline, r.changeDeadline); assert.equal(amended.paymentDeadline, r.paymentDeadline);
  for (const time of [r.changeDeadline, r.changeDeadline + 1]) {
    s.set(time); denied(() => s.action(amended, ADA, 'cancel', { whole: true, reason: 'Customer boundary test' }), 'CHANGE_DEADLINE');
    denied(() => s.action(amended, ADA, 'amend', { whole: true, config: defaultConfig, reason: 'Too late modification' }), 'CHANGE_DEADLINE');
  }
});

test('reminders +2h/+3h precede verified nonpayment cancellation at first acceptance +4h', t => {
  const s = setup(t); const original = s.submit(); s.advance(3 * HOUR); let r = s.accept(s.quote(original));
  const start = r.firstAcceptedAt!;
  assert.deepEqual(r.reminders.map(n => n.dueAt), [start + 2 * HOUR, start + 3 * HOUR]);
  s.set(start + 2 * HOUR - 1); s.jobs(); assert.equal(s.latest(r).notices.length, 0);
  s.set(start + 2 * HOUR); s.jobs(); s.jobs(); assert.equal(s.latest(r).notices.length, 1);
  s.set(start + 3 * HOUR); s.jobs(); assert.equal(s.latest(r).notices.length, 2);
  s.set(start + 4 * HOUR - 1); s.jobs(); assert.notEqual(s.latest(r).status, 'cancelled');
  s.set(start + 4 * HOUR); s.jobs(); r = s.latest(r);
  assert.equal(r.status, 'cancelled'); assert.equal(r.captures.length, 0); assert.equal(r.refunds.length, 0);
  assert.equal(r.events.filter(e => e.kind === 'nonpayment_verified').length, 1);
  s.jobs(); assert.equal(s.latest(r).cancellations.length, 1);
});

test('downtime or skipped scheduler reminders hold cancellation and recovery never resets deadlines', t => {
  const s = setup(t); const r = s.accept(s.quote(s.submit()));
  s.command(ADMIN, 'downtime', { online: false });
  s.set(r.firstAcceptedAt! + 2 * HOUR); s.jobs(); s.set(r.firstAcceptedAt! + 3 * HOUR); s.jobs();
  s.set(r.paymentDeadline!); s.jobs();
  assert.notEqual(s.latest(r).status, 'cancelled'); assert.equal(s.latest(r).recoveryHold, true);
  s.command(ADMIN, 'downtime', { online: true }); s.jobs(); s.jobs();
  const held = s.latest(r); assert.equal(held.notices.filter(n => n.id.endsWith('-recovery')).length, 1);
  assert.equal(held.paymentDeadline, r.paymentDeadline); assert.equal(held.changeDeadline, r.changeDeadline);
  assert.equal(held.reminders.filter(n => n.status === 'sent').length, 0);
  const skipped = s.accept(s.quote(s.submit())); s.set(skipped.paymentDeadline!); s.jobs(); assert.equal(s.latest(skipped).recoveryHold, true);
});

test('restoring availability before running jobs cannot erase downtime at a reminder due time', t => {
  const s = setup(t); const r = s.accept(s.quote(s.submit()));
  s.command(ADMIN, 'downtime', { online: false }); s.advance(2.5 * HOUR);
  s.command(ADMIN, 'downtime', { online: true }); s.jobs();
  let latest = s.latest(r); assert.equal(latest.reminders[0].status, 'missed'); assert.equal(latest.recoveryHold, true);
  s.set(r.firstAcceptedAt! + 3 * HOUR); s.jobs(); s.set(r.paymentDeadline!); s.jobs();
  latest = s.latest(r); assert.notEqual(latest.status, 'cancelled'); assert.equal(latest.paymentDeadline, r.paymentDeadline);
});

test('unknown payment blocks a second payment, nonpayment cancellation and fulfillment', t => {
  const s = setup(t); const r = s.pay(s.accept(s.quote(s.submit())), 'uncertain');
  denied(() => s.pay(r), 'PAYMENT_BLOCKED');
  s.set(r.firstAcceptedAt! + 2 * HOUR); s.jobs(); s.set(r.firstAcceptedAt! + 3 * HOUR); s.jobs(); s.set(r.paymentDeadline!); s.jobs();
  assert.notEqual(s.latest(r).status, 'cancelled'); assert.match(s.latest(r).holds.join(' '), /verification|discrepancy/);
  denied(() => s.action(r, ADMIN, 'fulfill', { step: 'procuring', reason: 'Try unsafe procurement' }), 'FULFILLMENT_BLOCKED');
  const late = s.action(r, ADMIN, 'payment-event', { attemptId: r.attempts[0].id, outcome: 'captured' });
  assert.equal(late.funds.credit, 0); assert.equal(late.funds.held, 371000); assert.notEqual(late.status, 'cancelled');
});

test('payment at deadline is rejected, COD is rejected, and fully paid requests suppress nonpayment cancellation', t => {
  const s = setup(t); const r = s.accept(s.quote(s.submit()));
  denied(() => s.action(r, ADA, 'pay', { method: 'cod', outcome: 'captured' }), 'NO_COD');
  s.set(r.paymentDeadline!); denied(() => s.pay(r), 'PAYMENT_BLOCKED');
  const other = s.pay(s.accept(s.quote(s.submit())));
  s.set(other.paymentDeadline! + HOUR); s.jobs();
  assert.notEqual(s.latest(other).status, 'cancelled'); assert.equal(s.latest(other).recoveryHold, false);
});

test('verified full payment AND original window expiry gate procurement and production, then tracking progresses', t => {
  const s = setup(t); const r = s.pay(s.accept(s.quote(s.submit())));
  denied(() => s.action(r, ADMIN, 'fulfill', { step: 'procuring', reason: 'Too early' }), 'FULFILLMENT_BLOCKED');
  s.set(r.changeDeadline);
  denied(() => s.action(r, ADMIN, 'fulfill', { step: 'in_production', reason: 'Skip procurement' }), 'INVALID_TRANSITION');
  for (const step of ['procuring', 'in_production', 'dispatched', 'delivered']) s.action(r, ADMIN, 'fulfill', { step, reason: 'Synthetic operation only' });
  const finished = s.latest(r); assert.equal(finished.fulfillment, 'delivered'); assert.equal(finished.status, 'fulfilled');
  assert.equal(finished.events.filter(e => e.kind === 'fulfillment_changed').length, 4);
});

test('partial cancellation refunds items/tax before retained terms acceptance, with shared changes explicit', t => {
  const s = setup(t); const paid = s.pay(s.accept(s.quote(s.submit(3)))); const originalTerms = structuredClone(paid.quotes[0]);
  let r = s.action(paid, ADA, 'cancel', { selections: [{ lineId: paid.lines[0].id, quantity: 1 }], reason: 'Cancel one selected artwork' });
  assert.equal(r.originalLines[0].quantity, 3); assert.equal(r.lines[0].quantity, 2);
  assert.equal(r.refunds[0].amount, 159000); assert.equal(r.sharedReviewPending, true); assert.equal(r.acceptances.length, 1);
  r = s.settle(r); assert.equal(r.funds.refunded, 159000); // No revised quote/acceptance was needed for valid refund.
  denied(() => s.quote(r, { sharedReviewed: false }), 'SHARED_REVIEW_REQUIRED');
  r = s.quote(r, { shipping: 20000, shippingTax: 1200 }); assert.equal(r.quotes.at(-1)!.total, 360400);
  r = s.accept(r); assert.equal(r.refunds[1].amount, 10600); assert.equal(r.firstAcceptedAt, paid.firstAcceptedAt); assert.equal(r.paymentDeadline, paid.paymentDeadline);
  assert.deepEqual(r.quotes[0], originalTerms); assert.deepEqual(r.invoices[0].quote, originalTerms);
  r = s.settle(r); assert.equal(r.funds.refunded, 169600); assert.equal(r.funds.credit, 360400);
  s.set(r.changeDeadline); assert.deepEqual(s.latest(r).gates, []);
});

test('selected-unit amendment splits configuration, preserves quantities, and charges only accepted difference', t => {
  const s = setup(t); const paid = s.pay(s.accept(s.quote(s.submit(2))));
  let r = s.action(paid, ADA, 'amend', { selections: [{ lineId: paid.lines[0].id, quantity: 1, config: { ...defaultConfig, frame: 'dark' } }], reason: 'Change just one frame' });
  assert.deepEqual(r.lines.map(line => line.quantity), [1, 1]); assert.equal(r.originalLines[0].quantity, 2); assert.equal(r.amendments.length, 1);
  denied(() => s.pay(r), 'PAYMENT_BLOCKED');
  r = s.accept(s.quote(r)); assert.equal(r.paymentDeadline, paid.paymentDeadline); assert.equal(r.funds.credit, paid.funds.credit);
  r = s.pay(r); assert.equal(r.attempts[1].amount, 20000); assert.equal(r.captures.length, 2);
  s.set(r.changeDeadline); assert.deepEqual(s.latest(r).gates, []);
});

test('unresolved amendment at payment deadline is held without resetting either clock', t => {
  const s = setup(t); const accepted = s.accept(s.quote(s.submit()));
  const r = s.action(accepted, ADA, 'amend', { whole: true, config: { ...defaultConfig, frame: 'dark' }, reason: 'Await artist modification review' });
  s.set(r.paymentDeadline!); s.jobs(); const held = s.latest(r);
  assert.notEqual(held.status, 'cancelled'); assert.match(held.deadlineException!, /Amendment/);
  assert.equal(held.paymentDeadline, accepted.paymentDeadline); assert.equal(held.changeDeadline, accepted.changeDeadline);
});

test('admin cancellation after four hours requires a reason and refunds all paid shipping/tax without fees', t => {
  const s = setup(t); const paid = s.pay(s.accept(s.quote(s.submit()))); s.set(paid.changeDeadline + HOUR);
  denied(() => s.action(paid, ADMIN, 'cancel', { whole: true, reason: '' }), 'INVALID_TEXT');
  const r = s.action(paid, ADMIN, 'cancel', { whole: true, reason: 'Synthetic supplier failure after window' });
  assert.equal(r.status, 'cancelled'); assert.equal(r.refunds[0].amount, paid.quotes[0].total); assert.equal(r.fulfillment, 'stopped');
  assert.equal(r.cancellations[0].actor, ADMIN); assert.equal(s.settle(r).funds.refunded, 371000);
});

for (const order of ['capture-first', 'cancel-first']) test(`capture/cancellation race (${order}) never reopens a request or loses refund obligation`, t => {
  const s = setup(t); const pending = s.pay(s.accept(s.quote(s.submit())), 'uncertain');
  const capture = () => s.action(pending, ADMIN, 'payment-event', { attemptId: pending.attempts[0].id, outcome: 'captured' });
  const cancel = () => s.action(pending, ADA, 'cancel', { whole: true, reason: 'Cancel complete synthetic request' });
  if (order === 'capture-first') { capture(); cancel(); } else { cancel(); capture(); }
  capture(); const r = s.latest(pending); assert.equal(r.status, 'cancelled'); assert.equal(r.captures.length, 1);
  assert.equal(r.refunds.reduce((sum, item) => sum + item.amount, 0), 371000);
  assert.equal(s.settle(r).funds.refunded, 371000);
});

test('late capture after automatic cancellation is refunded once; failure replay cannot downgrade captured funds', t => {
  const s = setup(t); const r = s.pay(s.accept(s.quote(s.submit())), 'failed');
  s.set(r.firstAcceptedAt! + 2 * HOUR); s.jobs(); s.set(r.firstAcceptedAt! + 3 * HOUR); s.jobs(); s.set(r.paymentDeadline!); s.jobs();
  assert.equal(s.latest(r).status, 'cancelled');
  for (const outcome of ['captured', 'captured', 'failed']) s.action(r, ADMIN, 'payment-event', { attemptId: r.attempts[0].id, outcome });
  let latest = s.latest(r); assert.equal(latest.status, 'cancelled'); assert.equal(latest.attempts[0].status, 'captured'); assert.equal(latest.captures.length, 1); assert.equal(latest.refunds.length, 1);
  latest = s.settle(latest); assert.equal(latest.funds.refunded, latest.funds.captured);
});

test('refund uncertainty and replay record one completed debit, independently of request status', t => {
  const s = setup(t); const paid = s.pay(s.accept(s.quote(s.submit()))); const r = s.action(paid, ADA, 'cancel', { whole: true, reason: 'Refund replay fixture' });
  const refundId = r.refunds[0].id;
  s.action(r, ADMIN, 'refund-event', { refundId, outcome: 'uncertain' }); assert.equal(s.latest(r).funds.refunded, 0);
  for (const outcome of ['succeeded', 'succeeded', 'uncertain']) s.action(r, ADMIN, 'refund-event', { refundId, outcome });
  const final = s.latest(r); assert.equal(final.refunds[0].status, 'succeeded'); assert.equal(final.funds.refunded, 371000);
  assert.equal(s.store.db.prepare("SELECT count(*) AS n FROM financial_events WHERE json_extract(data,'$.type')='refund'").get()!.n, 1);
});

test('mismatched capture is never allocated; refund-held targets the mismatched capture only', t => {
  const s = setup(t); const pending = s.pay(s.accept(s.quote(s.submit())), 'uncertain');
  let r = s.action(pending, ADMIN, 'payment-event', { attemptId: pending.attempts[0].id, outcome: 'mismatch' });
  assert.equal(r.funds.credit, 0); assert.equal(r.funds.held, 371001); assert.equal(r.canPay, false);
  r = s.action(r, ADMIN, 'refund-held', { reason: 'Refund deliberately mismatched synthetic capture' });
  assert.equal(r.refunds[0].amount, 371001); assert.equal(r.refunds[0].allocations[0].captureId, r.captures[0].id);
  r = s.settle(r); assert.equal(r.funds.held, 0); assert.equal(r.funds.refunded, 371001);
});

test('stale/concurrent partial commands cannot cancel more than retained quantity or duplicate refunds', async t => {
  const s = setup(t); const r = s.pay(s.accept(s.quote(s.submit(2))));
  const input = { requestId: r.id, expectedVersion: r.version, selections: [{ lineId: r.lines[0].id, quantity: 2 }], reason: 'Concurrent cancellation fixture' };
  const results = await Promise.allSettled([Promise.resolve().then(() => s.command(ADA, 'cancel', input)), Promise.resolve().then(() => s.command(ADA, 'cancel', input))]);
  assert.equal(results.filter(item => item.status === 'fulfilled').length, 1);
  const final = s.latest(r); assert.equal(final.lines[0].quantity, 0); assert.equal(final.cancellations.length, 1); assert.equal(final.refunds.length, 1);
});

function tempDatabase(t: TestContext) {
  const base = path.resolve('.cache'); fs.mkdirSync(base, { recursive: true }); const folder = fs.mkdtempSync(path.join(base, 'simulation-test-'));
  t.after(() => { if (!folder.startsWith(base + path.sep)) throw new Error('Unsafe test cleanup path'); fs.rmSync(folder, { recursive: true, force: true }); });
  return path.join(folder, 'studio.sqlite');
}
test('SQLite restart retains requests, revisions, acceptance, invoice, financial history and manual clock', t => {
  const file = tempDatabase(t); let store = new SimulationStore(file); let service = new SimulationService(store);
  const submitted = service.execute(ADA, 'submit', { lines: cart() }, 'restart-submit') as RequestView;
  const action = (actor: string, kind: string, input: Record<string, unknown>) => service.execute(actor, kind, { requestId: submitted.id, expectedVersion: service.view(ADMIN, submitted.id).version, ...input }, randomUUID()) as RequestView;
  const quote = () => action(ADMIN, 'quote', { lines: service.view(ADMIN, submitted.id).lines.filter(line => line.quantity).map(line => ({ lineId: line.id, material: 100000, design: 50000, options: 0, unitTax: 9000 })), sharedDesign: 20000, sharedDesignTax: 1200, shipping: 30000, shippingTax: 1800, delivery: 'Synthetic delivery in seven days', feasible: true, sharedReviewed: true, reason: 'Restart persistence fixture quote' });
  const accept = (r: RequestView) => action(ADA, 'accept', { quoteId: r.currentQuoteId, digest: r.quotes.at(-1)!.digest, consent: true });
  accept(quote()); action(ADA, 'pay', { method: 'card', outcome: 'captured' });
  let before = action(ADA, 'cancel', { selections: [{ lineId: submitted.lines[0].id, quantity: 1 }], reason: 'One unit cancelled before restart' });
  action(ADMIN, 'refund-event', { refundId: before.refunds[0].id, outcome: 'succeeded' });
  before = accept(quote());
  service.execute(ADMIN, 'clock', { milliseconds: HOUR }, 'restart-clock');
  const original = service.view(ADMIN, submitted.id); store.close();
  store = new SimulationStore(file); service = new SimulationService(store);
  assert.equal(service.view(ADA, submitted.id).originalEstimate, 300000); assert.equal(service.now(), submitted.submittedAt + HOUR);
  assert.deepEqual(service.view(ADA, submitted.id), original);
  assert.equal(original.quotes.length, 2); assert.equal(original.acceptances.length, 2); assert.equal(original.invoices.length, 2);
  assert.equal(original.cancellations.length, 1); assert.equal(original.funds.refunded, 159000);
  assert.equal(store.db.prepare('SELECT count(*) AS n FROM financial_events').get()!.n, 2);
  assert.equal((service.execute(ADA, 'submit', { lines: cart() }, 'restart-submit') as RequestView).id, submitted.id); assert.equal(store.all().length, 1);
  store.close();
});

test('cancelling an amended subset before revised acceptance refunds its original accepted unit and tax', t => {
  const s = setup(t); let r = s.pay(s.accept(s.quote(s.submit(3))));
  r = s.action(r, ADA, 'amend', { selections: [{ lineId: r.lines[0].id, quantity: 1 }], config: { ...defaultConfig, frame: 'dark' }, reason: 'Change only the third frame' });
  const modified = r.lines.find(line => line.config.frame === 'dark')!;
  r = s.action(r, ADA, 'cancel', { selections: [{ lineId: modified.id, quantity: 1 }], reason: 'Cancel amended unit before new terms' });
  assert.equal(r.refunds[0].amount, 159000); assert.equal(r.funds.credit, 371000);
  assert.equal(r.originalLines[0].quantity, 3); assert.equal(r.originalLines[0].config.frame, 'natural');
  assert.equal(r.acceptances.length, 1); assert.equal(r.sharedReviewPending, true);
  r = s.settle(r); assert.equal(r.funds.refunded, 159000);
});

test('two independent worker processes submit the same idempotency key into one durable database exactly once', async t => {
  const file = tempDatabase(t); const store = new SimulationStore(file); store.close();
  const run = () => new Promise<{ ok: boolean; value: RequestView; message?: string }>((resolve, reject) => {
    const worker = new Worker(new URL('./simulation-worker.mjs', import.meta.url), { workerData: { file, actor: ADA, kind: 'submit', input: { lines: cart(3) }, key: 'cross-worker-submit' } });
    worker.once('message', resolve); worker.once('error', reject);
  });
  const [a, b] = await Promise.all([run(), run()]); assert.equal(a.ok, true, a.message ?? 'Worker failed'); assert.equal(b.ok, true, b.message ?? 'Worker failed'); assert.equal(a.value.id, b.value.id);
  const reopened = new SimulationStore(file); assert.equal(reopened.all().length, 1); reopened.close();
});

test('independent connections racing cancellation commit one quantity change and one refund obligation', async t => {
  const file = tempDatabase(t); const s = setup(t, file); const r = s.pay(s.accept(s.quote(s.submit(2))));
  const input = { requestId: r.id, expectedVersion: r.version, selections: [{ lineId: r.lines[0].id, quantity: 1 }], reason: 'Cross-connection partial cancellation' };
  const run = (key: string) => new Promise<{ ok: boolean; code?: string }>((resolve, reject) => {
    const worker = new Worker(new URL('./simulation-worker.mjs', import.meta.url), { workerData: { file, actor: ADA, kind: 'cancel', input, key } });
    worker.once('message', resolve); worker.once('error', reject);
  });
  const results = await Promise.all([run('parallel-cancel-one'), run('parallel-cancel-two')]);
  assert.equal(results.filter(result => result.ok).length, 1); assert.equal(results.find(result => !result.ok)?.code, 'STALE_VERSION');
  const final = s.latest(r); assert.equal(final.lines[0].quantity, 1); assert.equal(final.refunds.length, 1); assert.equal(final.refunds[0].amount, 159000);
  s.store.close();
});
