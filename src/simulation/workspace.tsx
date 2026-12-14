import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useStudio } from '../components/studio';
import { money, sizes, frames } from '../lib/catalog';
import type { Identity, Line, Quote, RequestView } from './types';
import { api, command } from './api';
import { LatestSessionRead } from './latest-read';
import './workspace.css';

type Meta = { mode: string; now: number; online: boolean; identities: readonly Identity[]; actor: Identity | null; csrf: string | null; assumptions: string[] };
type Estimate = { lines: Line[]; total: number; currency: string; pricingVersion: string };
type Act = (kind: string, input: Record<string, unknown>) => Promise<void>;
export const date = (value: number | undefined) => value === undefined ? 'Not started' : new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }).format(value) + ' IST';

export function SimulationWorkspace() {
  const { lines, setLines } = useStudio();
  const [params] = useSearchParams(); const navigate = useNavigate();
  const [meta, setMeta] = useState<Meta | null>(null); const [records, setRecords] = useState<RequestView[]>([]);
  const [selectedId, setSelectedId] = useState(params.get('request') ?? '');
  const [choice, setChoice] = useState('customer-ada'); const [priced, setPriced] = useState<Estimate | null>(null);
  const [busy, setBusy] = useState(''); const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  const reads = useRef(new LatestSessionRead());
  async function refresh(preferred = selectedId) {
    try {
      const snapshot = await reads.current.run(async () => {
        const status = await api<Meta>('status');
        const rows = status.actor ? await api<RequestView[]>('requests') : [];
        const confirmed = await api<Meta>('status');
        if (confirmed.csrf !== status.csrf || confirmed.actor?.id !== status.actor?.id) throw new Error('The identity changed during refresh. Refresh to load its own records.');
        return { status: confirmed, rows };
      });
      if (!snapshot) return;
      const { status, rows } = snapshot;
      setMeta(status); setRecords(rows);
      if (status.actor) setChoice(status.actor.id);
      setSelectedId(rows.some(r => r.id === preferred) ? preferred : rows[0]?.id ?? '');
    } catch (error) {
      setRecords([]); setSelectedId('');
      setMeta(previous => previous ? { ...previous, actor: null, csrf: null } : null);
      throw error;
    }
  }
  useEffect(() => { void refresh().catch(e => setError(e.message)); return () => reads.current.invalidate(); }, []);
  useEffect(() => {
    setPriced(null); let ignore = false;
    if (meta && lines.length) void api<Estimate>('estimate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lines }) }).then(value => { if (!ignore) setPriced(value); }).catch(e => { if (!ignore) setError(e.message); });
    return () => { ignore = true; };
  }, [lines, !!meta]);
  async function choose() {
    reads.current.invalidate();
    setBusy('identity'); setError(''); setNotice(''); setRecords([]); setSelectedId('');
    setMeta(previous => previous ? { ...previous, actor: null, csrf: null } : null);
    navigate('/simulation', { replace: true });
    try { await api('session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ identity: choice }) }); await refresh(''); }
    catch (e) { setError((e as Error).message); } finally { setBusy(''); }
  }
  async function perform(kind: string, input: Record<string, unknown>, key: string = crypto.randomUUID()) {
    if (!meta?.csrf) throw new Error('Choose a synthetic identity first.');
    const result = await command<{ id?: string }>(kind, input, meta.csrf, key);
    const id = result.id ?? selectedId;
    await refresh(id); if (result.id) navigate('/simulation?request=' + result.id, { replace: true });
    setNotice('SIMULATED action committed locally. No real order, payment or message was sent.');
  }
  const act: Act = async (kind, input) => {
    setBusy(kind); setError(''); setNotice('');
    try { await perform(kind, input); } catch (e) { setError((e as Error).message); await refresh().catch(() => {}); } finally { setBusy(''); }
  };
  async function submit() {
    setBusy('submit'); setError('');
    try {
      const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify({ actor: meta?.actor?.id, lines }))))].map(n => n.toString(16).padStart(2, '0')).join('');
      const slot = 'dr-creative-sim-submit-' + hash; let key = sessionStorage.getItem(slot);
      if (!key) { key = crypto.randomUUID(); sessionStorage.setItem(slot, key); }
      await perform('submit', { lines }, key); sessionStorage.removeItem(slot); setLines([]);
    } catch (e) { setError((e as Error).message); } finally { setBusy(''); }
  }
  const selected = records.find(r => r.id === selectedId); const admin = meta?.actor?.role === 'admin';
  return <div className="section shell page simulation"><p className="eyebrow">Local simulation · production disabled</p><h1 className="page-heading">From a little idea<br />to a made-to-order story.</h1>
    <p className="notice"><strong>Synthetic customer/admin identities, online payments, invoices and reminders.</strong> All records stay in the local simulation database. Never enter real personal or payment information. Google sign-in and live checkout are not connected.</p>
    <div className="sim-feedback" aria-live="polite">{error && <p className="sim-error" role="alert">{error}</p>}{notice && <p className="notice" role="status">{notice}</p>}</div>
    {!meta ? <div className="panel"><h2>Start the local simulator.</h2><p>Stop any preview on port 3000, then run <code>npm.cmd run sim</code>. The ordinary storefront commands leave synthetic facilities disabled.</p><button onClick={() => { setError(''); void refresh().catch(e => setError(e.message)); }}>Reconnect to local simulator</button></div> : <>
      <section className="panel sim-session"><div><p className="eyebrow">Explicit synthetic identity</p><p>{meta.actor?.label ?? 'No identity selected'}</p><label>Choose a synthetic identity<select value={choice} onChange={e => setChoice(e.target.value)}>{meta.identities.map(actor => <option key={actor.id} value={actor.id}>{actor.label}</option>)}</select></label><button disabled={!!busy} onClick={choose}>Use synthetic identity</button></div><div><p className="eyebrow">Injectable server clock</p><p><strong>{date(meta.now)}</strong></p><p className="muted">The clock moves only through admin controls. Browser time never authorizes a deadline action.</p><p className="tag">Reminder adapter: {meta.online ? 'available' : 'simulated downtime'}</p></div></section>
      <details className="sim-assumptions"><summary>Demo assumptions and remaining production decisions</summary><ul>{meta.assumptions.map(assumption => <li key={assumption}>{assumption}</li>)}<li>Whole-request fulfillment stays held if any retained item has an unresolved exception.</li><li>Only local notices count as simulated reminders; real delivery evidence is unapproved.</li></ul></details>
      {admin && <ClockControls act={act} busy={!!busy} online={meta.online} />}
      {meta.actor?.role === 'customer' && <section className="panel sim-checkout"><p className="eyebrow">Configured cart → server-validated estimate</p><h2>Your starting point.</h2>{!lines.length ? <p>Your storefront cart is empty. <Link to="/gallery">Explore the gallery</Link> to configure another piece. Existing requests remain below.</p> : <>
        {!priced ? <p>Validating options and integer-paise prices on the server…</p> : <><ul>{priced.lines.map(line => <li key={line.id}>{line.title} · {line.artId} · {line.config.size}/{line.config.frame} · {line.quantity} × {money(line.selling.unit)}</li>)}</ul><div className="row total"><span>Provisional artwork estimate</span><strong>{money(priced.total)}</strong></div><p className="muted">Tax, shipping and delivery are unquoted. Submission creates an awaiting-review request, not production approval. Receiver: synthetic sample address in India, supplied by the server.</p><button className="button primary" disabled={!!busy} onClick={submit}>Submit simulated request</button></>}
      </>}</section>}
      {meta.actor && <><div className="sim-request-picker"><label>Locally persisted requests<select value={selectedId} onChange={e => { setSelectedId(e.target.value); navigate('/simulation?request=' + e.target.value, { replace: true }); }}>{!records.length && <option value="">No accessible requests yet</option>}{records.map(r => <option key={r.id} value={r.id}>{r.id.slice(0, 12)} · {r.ownerId} · {r.status} · {r.fulfillment}</option>)}</select></label><button disabled={!!busy} onClick={() => void refresh().catch(e => setError(e.message))}>Refresh server state</button></div>
        {selected && <RequestPanel key={selected.id + ':' + selected.version} record={selected} actor={meta.actor} act={act} busy={!!busy} />}
      </>}
    </>}
  </div>;
}

function ClockControls({ act, busy, online }: { act: Act; busy: boolean; online: boolean }) {
  const [minutes, setMinutes] = useState(60);
  return <section className="panel sim-controls"><h2>Simulation controls.</h2><div className="sim-control-row"><label>Advance clock (minutes)<input type="number" min="1" max="1440" step="1" value={minutes} onChange={e => setMinutes(e.target.valueAsNumber)} /></label><button disabled={busy || !Number.isInteger(minutes) || minutes < 1 || minutes > 1440} onClick={() => act('clock', { milliseconds: minutes * 60000 })}>Advance simulated clock</button><button disabled={busy} onClick={() => act('jobs', {})}>Run simulated reminder/deadline jobs</button><button disabled={busy} onClick={() => act('downtime', { online: !online })}>{online ? 'Simulate reminder downtime' : 'Restore reminder delivery'}</button></div><p className="fine-print">Advance to +2h, run jobs; then +3h, run jobs; then +4h, run jobs. Jumping over the reminder period leaves a hold. No real email, SMS, procurement or charge occurs.</p></section>;
}

function RequestPanel({ record: r, actor, act, busy }: { record: RequestView; actor: Identity; act: Act; busy: boolean }) {
  const q = r.quotes.find(quote => quote.id === r.currentQuoteId); const accepted = r.acceptances.some(a => a.quoteId === q?.id);
  const [consent, setConsent] = useState(false); const [method, setMethod] = useState('upi'); const [outcome, setOutcome] = useState('captured');
  const run = (kind: string, input: Record<string, unknown>) => act(kind, { requestId: r.id, expectedVersion: r.version, ...input });
  const sequence = { not_started: 'procuring', procuring: 'in_production', in_production: 'dispatched', dispatched: 'delivered' };
  const next = sequence[r.fulfillment as keyof typeof sequence];
  return <article className="sim-request"><div className="section-title"><div><p className="eyebrow">{r.id}</p><h2>Your artwork, step by step.</h2></div><span className="tag">{r.status} · {r.fulfillment} · version {r.version}</span></div>
    <div className="sim-deadlines"><div><strong>Original request submitted</strong><span>{date(r.submittedAt)}</span><strong>Changes/cancellation close · submission +4h</strong><span>{date(r.changeDeadline)}</span></div><div><strong>First quote acceptance</strong><span>{date(r.firstAcceptedAt)}</span><strong>Payment due · first acceptance +4h</strong><span>{date(r.paymentDeadline)}</span></div></div>
    <p className="fine-print">Revisions reset neither clock. Strict customer equality boundary is a demo assumption. Tax/shipping become final only on explicit acceptance of the latest quote.</p>
    <div className="sim-columns"><div className="panel"><h3>Retained artwork.</h3>{r.lines.map(line => <div className="sim-line" key={line.id}><strong>{line.title} · {line.artId}</strong><p>{line.quantity} retained · {line.config.size} / {line.config.frame}{line.config.note ? ` · “${line.config.note}”` : ''}</p></div>)}<p className="muted">Original quantities: {r.originalLines.map(line => `${line.artId} × ${line.quantity}`).join(', ')}. Original estimate {money(r.originalEstimate)} is provisional.</p></div><div className="panel"><h3>Money, separately tracked.</h3>{[['Verified captured', r.funds.captured], ['Refund obligations', r.funds.refundObligated], ['Refunds completed', r.funds.refunded], ['Retained verified credit', r.funds.credit], ['Unallocated funds held', r.funds.held]].map(([label, amount]) => <div className="row" key={label as string}><span>{label}</span><strong>{money(amount as number)}</strong></div>)}<p className="fine-print">No fees deducted. Captured funds, refund obligations and completed refunds are separate facts.</p></div></div>
    {!!r.holds.length && <div className="notice"><strong>On hold / review required</strong><ul>{r.holds.map(hold => <li key={hold}>{hold}</li>)}</ul></div>}
    {actor.role === 'admin' && r.status !== 'cancelled' && r.fulfillment === 'not_started' && <QuoteEditor record={r} busy={busy} run={run} />}
    {q && <section className="panel sim-quote"><p className="eyebrow">Latest final quote · revision {q.revision} · {accepted ? 'explicitly accepted' : 'awaiting acceptance'}</p><QuoteDetails quote={q} />
      {actor.role === 'customer' && r.status !== 'cancelled' && !accepted && !r.reviewPending && <><label className="sim-checkbox"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} />I explicitly accept this exact simulated quote, including tax, shipping, delivery and retained terms.</label><button className="button primary" disabled={busy || !consent} onClick={() => run('accept', { quoteId: q.id, digest: q.digest, consent })}>Accept simulated final quote</button></>}
    </section>}
    {actor.role === 'customer' && q && accepted && r.status !== 'cancelled' && <section className="panel"><h3>Simulated online payment.</h3><p>{r.reviewPending || r.sharedReviewPending || r.amendments.some(a => !a.resolvedByQuote) ? <>Payment on hold: a revised quote for the retained artwork must be reviewed and accepted. The old quote is not an amount to pay.</> : <>Outstanding accepted amount: <strong>{money(Math.max(0, q.total - r.funds.credit))}</strong>.</>} No COD. This adapter never opens a bank or asks for a PIN/card number.</p><div className="fields"><label>Simulated payment method<select value={method} onChange={e => setMethod(e.target.value)}><option value="upi">UPI · simulated</option><option value="card">Card · simulated</option></select></label><label>Simulated result<select value={outcome} onChange={e => setOutcome(e.target.value)}><option value="captured">Verified success</option><option value="uncertain">Uncertain / pending verification</option><option value="failed">Failed, no funds captured</option></select></label></div><button className="button primary" disabled={busy || !r.canPay} onClick={() => run('pay', { method, outcome })}>Run simulated online payment</button>{!r.canPay && <p className="fine-print">Payment unavailable: already paid, deadline reached, latest terms not accepted, or an unresolved hold. Do not pay again while verification is pending.</p>}</section>}
    {r.status !== 'cancelled' && (actor.role === 'admin' || actor.id === r.ownerId) && <ChangePanel record={r} admin={actor.role === 'admin'} busy={busy} run={run} />}
    <section className="panel"><h3>Procurement and production gate.</h3>{r.gates.length ? <ul>{r.gates.map(gate => <li key={gate}>{gate}</li>)}</ul> : <p>Both time and verified-money gates pass; no unresolved hold.</p>}{actor.role === 'admin' && next && <button disabled={busy || !!r.gates.length} onClick={() => run('fulfill', { step: next, reason: 'Synthetic operational progress; no actual procurement or production' })}>Simulate {next.replaceAll('_', ' ')}</button>}<p className="fine-print">Server rechecks all gates in the same transaction as each status change.</p></section>
    <section className="panel"><h3>Payment reminders and local notices.</h3>{!r.reminders.length ? <p>The payment clock starts on first acceptance.</p> : <ul>{r.reminders.map(reminder => <li key={reminder.number}>Reminder {reminder.number}: {date(reminder.dueAt)} · {reminder.status}{reminder.sentAt ? ` at ${date(reminder.sentAt)}` : ''}{reminder.reason ? ` · ${reminder.reason}` : ''}</li>)}</ul>}{r.notices.map(notice => <p className="notice" key={notice.id}>{notice.text}</p>)}</section>
    {actor.role === 'admin' && <FinancePanel record={r} busy={busy} run={run} />}
    {!!r.refunds.length && <section className="panel"><h3>Refund obligations.</h3>{r.refunds.map(refund => <p key={refund.id}>{money(refund.amount)} · {refund.status} · {refund.reason}</p>)}</section>}
    <details className="panel"><summary>Immutable quote revisions, acceptances and simulated invoices</summary>{r.quotes.map(quote => <details key={quote.id}><summary>Quote {quote.revision} · {money(quote.total)} · {r.acceptances.some(a => a.quoteId === quote.id) ? 'Accepted history retained' : 'Offered / superseded'}</summary><QuoteDetails quote={quote} /></details>)}{r.acceptances.map(acceptance => <p key={acceptance.id}>Accepted quote {r.quotes.find(quote => quote.id === acceptance.quoteId)?.revision} · {acceptance.customerId} · {date(acceptance.at)} · terms digest {acceptance.digest.slice(0, 12)}…</p>)}{r.invoices.map(invoice => <details key={invoice.id}><summary>{invoice.label} · {date(invoice.at)}</summary><QuoteDetails quote={invoice.quote} /></details>)}</details>
    <section className="panel"><h3>Order tracking and audit history.</h3><ol className="sim-timeline">{r.events.map(event => <li key={event.id}><strong>{event.kind.replaceAll('_', ' ')}</strong><span>{date(event.at)} · {event.actor}</span><details><summary>Event details</summary><pre>{JSON.stringify(event.details, null, 2)}</pre></details></li>)}</ol></section>
  </article>;
}

function QuoteDetails({ quote: q }: { quote: Quote }) {
  return <><div className="sim-table"><table><caption>Sample INR selling amounts; tax is separate. On a small screen, scroll this table sideways for the itemized amounts.</caption><thead><tr><th>Artwork / quantity</th><th>Materials / unit</th><th>Design / unit</th><th>Options / unit</th><th>Tax / unit</th><th>Line with tax</th></tr></thead><tbody>{q.lines.map(line => <tr key={line.id}><td>{line.title}<br />{line.artId} × {line.quantity}<br />{line.config.size} / {line.config.frame}{line.config.note && <><br />Personal note: “{line.config.note}”</>}</td><td>{money(line.material)}</td><td>{money(line.design)}</td><td>{money(line.options)}</td><td>{money(line.unitTax)}</td><td>{money(line.total)}</td></tr>)}</tbody></table></div><div className="row"><span>Shared design</span><span>{money(q.sharedDesign)} + tax {money(q.sharedDesignTax)}</span></div><div className="row"><span>Shipping</span><span>{money(q.shipping)} + tax {money(q.shippingTax)}</span></div><div className="row"><span>Subtotal before tax, including shared charges</span><span>{money(q.subtotal)}</span></div><div className="row"><span>Total tax, all components</span><span>{money(q.tax)}</span></div><div className="row total"><span>Final quoted total</span><strong data-testid="final-quote-total">{money(q.total)}</strong></div><p>Delivery timing: {q.delivery}</p><p>Artist review: {q.reviewReason}</p><p className="fine-print">Issued {date(q.issuedAt)} · No automatic offer expiry is assumed in this demo. Terms digest {q.digest.slice(0, 12)}…</p></>;
}

type Run = (kind: string, input: Record<string, unknown>) => Promise<void>;
function QuoteEditor({ record: r, busy, run }: { record: RequestView; busy: boolean; run: Run }) {
  const previous = r.quotes.at(-1);
  const [lines, setLines] = useState(r.lines.filter(line => line.quantity).map(line => ({ lineId: line.id, title: line.title, material: line.selling.material, design: line.selling.design, options: line.selling.options, unitTax: previous?.lines.find(l => l.id === line.id)?.unitTax ?? 0 })));
  const [shared, setShared] = useState({ sharedDesign: previous?.sharedDesign ?? 0, sharedDesignTax: previous?.sharedDesignTax ?? 0, shipping: previous?.shipping ?? 0, shippingTax: previous?.shippingTax ?? 0 });
  const [delivery, setDelivery] = useState(previous?.delivery ?? 'Synthetic dispatch 7–10 demo days after production gates pass');
  const [reason, setReason] = useState('Synthetic artist feasibility and manual selling/tax/shipping review');
  const [feasible, setFeasible] = useState(false); const [sharedReviewed, setSharedReviewed] = useState(false);
  return <form className="panel sim-editor" onSubmit={e => { e.preventDefault(); void run('quote', { lines, ...shared, delivery, reason, feasible, sharedReviewed }); }}><p className="eyebrow">Synthetic admin · artist review</p><h3>Review and issue final quote.</h3><p className="muted">Every numeric input is <strong>integer paise</strong>, not rupees. Zero tax is an explicit demo value, not a GST ruling. Original and accepted quotes remain immutable.</p>{lines.map((line, index) => <fieldset key={line.lineId}><legend>{line.title} · retained quantity {r.lines.find(l => l.id === line.lineId)?.quantity}</legend><div className="fields">{(['material', 'design', 'options', 'unitTax'] as const).map(field => <label key={field}>{field === 'unitTax' ? 'Tax' : field[0].toUpperCase() + field.slice(1)} per unit (paise)<input type="number" required min="0" max="1000000000" step="1" value={Number.isNaN(line[field]) ? '' : line[field]} onChange={e => setLines(old => old.map((item, i) => i === index ? { ...item, [field]: e.target.valueAsNumber } : item))} /></label>)}</div></fieldset>)}<div className="fields">{(['sharedDesign', 'sharedDesignTax', 'shipping', 'shippingTax'] as const).map(field => <label key={field}>{{ sharedDesign: 'Shared design', sharedDesignTax: 'Shared design tax', shipping: 'Shipping', shippingTax: 'Shipping tax' }[field]} (paise)<input type="number" min="0" max="1000000000" step="1" required value={Number.isNaN(shared[field]) ? '' : shared[field]} onChange={e => setShared(old => ({ ...old, [field]: e.target.valueAsNumber }))} /></label>)}<label className="full">Delivery timing<input required minLength={3} value={delivery} onChange={e => setDelivery(e.target.value)} /></label><label className="full">Review / revised-charge explanation<textarea required minLength={3} value={reason} onChange={e => setReason(e.target.value)} /></label></div>{previous && <p className="notice">Previous total {money(previous.total)}; shipping {money(previous.shipping)}; shared design {money(previous.sharedDesign)}. Any revised shared charge is shown in the next immutable quote for explicit customer acceptance.</p>}<label className="sim-checkbox"><input type="checkbox" required checked={feasible} onChange={e => setFeasible(e.target.checked)} />Artist feasibility, capacity and delivery reviewed (synthetic).</label><label className="sim-checkbox"><input type="checkbox" required={r.sharedReviewPending} checked={sharedReviewed} onChange={e => setSharedReviewed(e.target.checked)} />Retained shared shipping/design charges explicitly recalculated and explained.</label><button type="submit" className="button primary" disabled={busy || !feasible || (r.sharedReviewPending && !sharedReviewed)}>Issue simulated final quote</button></form>;
}

function ChangePanel({ record: r, admin, busy, run }: { record: RequestView; admin: boolean; busy: boolean; run: Run }) {
  const active = r.lines.filter(line => line.quantity); const [lineId, setLineId] = useState(active[0]?.id ?? ''); const [quantity, setQuantity] = useState(1);
  const [whole, setWhole] = useState(false); const [reason, setReason] = useState(admin ? 'Synthetic admin cancellation review and operational stop' : 'Synthetic customer request to change selected artwork');
  const selected = active.find(line => line.id === lineId); const [size, setSize] = useState(selected?.config.size ?? 'small'); const [frame, setFrame] = useState(selected?.config.frame ?? 'natural');
  const input = { whole, selections: [{ lineId, quantity }], reason };
  return <section className="panel"><h3>{admin ? 'Audited admin cancellation.' : 'Change or cancel retained quantities.'}</h3><p className="muted">{admin ? 'Admin may cancel after the customer window with an audited reason and no-fee refund handling.' : `Customer changes close ${date(r.changeDeadline)}. Modification does not restart either clock.`}</p><div className="fields"><label>Selected artwork line<select value={lineId} onChange={e => { const chosen = active.find(line => line.id === e.target.value)!; setLineId(chosen.id); setQuantity(1); setSize(chosen.config.size); setFrame(chosen.config.frame); }}>{active.map(line => <option key={line.id} value={line.id}>{line.title} · {line.config.size}/{line.config.frame} · retained {line.quantity}</option>)}</select></label><label>Selected quantity<input type="number" min="1" max={selected?.quantity ?? 1} step="1" value={Number.isNaN(quantity) ? '' : quantity} onChange={e => setQuantity(e.target.valueAsNumber)} /></label><label className="full">Audited reason<textarea minLength={3} maxLength={500} value={reason} onChange={e => setReason(e.target.value)} /></label></div><label className="sim-checkbox"><input type="checkbox" checked={whole} onChange={e => setWhole(e.target.checked)} />Apply to the whole retained request instead</label><p className="notice">{whole ? 'Cancel every retained unit in this request.' : `Cancel ${quantity || '…'} of ${selected?.quantity ?? 0} retained units of ${selected?.title ?? 'the selected artwork'}. Other units stay in the request.`} {r.refundAllocationHold ? 'Paid-item allocation is held for review; no guessed partial refund will be issued.' : 'Any verified attributable paid amount and tax is refunded without fees; shared retained charges are reviewed separately.'}</p><button disabled={busy || (!admin && !r.canChange)} onClick={() => run('cancel', input)}>Cancel simulated {whole ? 'whole request' : 'selected quantity'}</button>{!admin && <><div className="fields"><label>Requested size<select value={size} onChange={e => setSize(e.target.value)}>{sizes.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}</select></label><label>Requested frame<select value={frame} onChange={e => setFrame(e.target.value)}>{frames.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}</select></label></div><button disabled={busy || !r.canChange} onClick={() => run('amend', { ...input, config: { size, frame, note: selected?.config.note ?? '' } })}>Request simulated modification</button></>}<p className="fine-print">A valid partial cancellation immediately creates any attributable paid-item/tax refund obligation. Artist review of retained shared charges cannot delay that refund. Modification changes only the selected units; it requires a new quote and explicit acceptance.</p></section>;
}

function FinancePanel({ record: r, busy, run }: { record: RequestView; busy: boolean; run: Run }) {
  return <details className="panel"><summary>Synthetic payment adapter / refund replay controls</summary><p className="muted">These server-side drills operate only on existing local attempts/obligations and their bound amounts. They cannot contact or charge a payment provider.</p>{r.attempts.map(attempt => <div className="sim-line" key={attempt.id}><strong>{attempt.id.slice(0, 12)} · {money(attempt.amount)} · {attempt.status}</strong><div className="actions"><button disabled={busy} onClick={() => run('payment-event', { attemptId: attempt.id, outcome: 'captured' })}>Verify / replay simulated capture</button><button disabled={busy} onClick={() => run('payment-event', { attemptId: attempt.id, outcome: 'failed' })}>Simulate failed result</button><button disabled={busy} onClick={() => run('payment-event', { attemptId: attempt.id, outcome: 'mismatch' })}>Simulate mismatched capture</button></div></div>)}{r.funds.held > 0 && <button disabled={busy} onClick={() => run('refund-held', { reason: 'Admin reviewed unallocated synthetic funds; return in full' })}>Refund held synthetic funds in full</button>}{r.refunds.map(refund => <div className="sim-line" key={refund.id}><strong>{money(refund.amount)} · {refund.status} · {refund.reason}</strong><div className="actions"><button disabled={busy} onClick={() => run('refund-event', { refundId: refund.id, outcome: 'succeeded' })}>{refund.status === 'succeeded' ? 'Replay simulated refund confirmation' : 'Complete simulated refund'}</button><button disabled={busy || refund.status === 'succeeded'} onClick={() => run('refund-event', { refundId: refund.id, outcome: 'uncertain' })}>Simulate refund uncertainty</button></div></div>)}</details>;
}
