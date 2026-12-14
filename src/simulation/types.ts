import type { Configuration } from '../lib/catalog.ts';

export type Permission = 'review' | 'cancel' | 'finance' | 'fulfill' | 'control';
export const identities = [
  { id: 'customer-ada', label: 'Ada Example · synthetic customer', role: 'customer', permissions: [] },
  { id: 'customer-bea', label: 'Bea Example · synthetic customer', role: 'customer', permissions: [] },
  { id: 'studio-admin', label: 'Studio Owner · synthetic admin', role: 'admin', permissions: ['review', 'cancel', 'finance', 'fulfill', 'control'] },
  { id: 'catalog-editor', label: 'Catalog Editor · no commerce permission', role: 'editor', permissions: [] },
] as const;
export type Identity = (typeof identities)[number];
export type Line = {
  id: string; originalLineId: string; refundBasisLineId: string;
  artId: string; title: string; config: Configuration; quantity: number;
  selling: { material: number; design: number; options: number; unit: number };
};
export type QuoteLine = Line & { material: number; design: number; options: number; unitTax: number; unit: number; total: number };
export type Quote = {
  id: string; revision: number; issuedAt: number; issuedBy: string; lines: QuoteLine[];
  sharedDesign: number; sharedDesignTax: number; shipping: number; shippingTax: number;
  subtotal: number; tax: number; total: number; delivery: string; reviewReason: string;
  digest: string; currency: 'INR'; offerExpiresAt: null;
};
export type Audit = { id: string; at: number; actor: string; kind: string; details: Record<string, unknown> };
export type Attempt = { id: string; quoteId: string; amount: number; currency: 'INR'; method: 'upi' | 'card'; createdAt: number; status: 'uncertain' | 'captured' | 'failed'; providerRef: string };
export type Capture = { id: string; attemptId: string; quoteId: string; amount: number; at: number; eligible: boolean; reason?: string };
export type Refund = { id: string; amount: number; reason: string; createdAt: number; allocations: { captureId: string; amount: number }[]; status: 'pending' | 'uncertain' | 'succeeded'; completedAt?: number };
export type RequestRecord = {
  id: string; ownerId: string; submittedAt: number; changeDeadline: number; version: number;
  originalLines: Line[]; originalEstimate: number; pricingVersion: string; delivery: string;
  lines: Line[]; status: 'awaiting_review' | 'active' | 'partially_cancelled' | 'cancelled' | 'fulfilled';
  cancellationReason?: string; fulfillment: 'not_started' | 'procuring' | 'in_production' | 'dispatched' | 'delivered' | 'stopped';
  reviewPending: boolean; sharedReviewPending: boolean;
  amendments: { id: string; at: number; reason: string; selections: unknown; before: Line[]; after: Line[]; resolvedByQuote?: string }[];
  cancellations: { id: string; at: number; actor: string; reason: string; selections: { lineId: string; quantity: number }[] }[];
  quotes: Quote[]; currentQuoteId?: string;
  acceptances: { id: string; quoteId: string; at: number; customerId: string; digest: string }[];
  invoices: { id: string; at: number; quote: Quote; label: string }[];
  firstAcceptedAt?: number; paymentDeadline?: number;
  reminders: { number: number; dueAt: number; status: 'scheduled' | 'sent' | 'missed'; sentAt?: number; reason?: string }[];
  notices: { id: string; at: number; text: string }[];
  recoveryHold: boolean; deadlineException?: string;
  attempts: Attempt[]; captures: Capture[]; refunds: Refund[]; events: Audit[];
  paidItems?: Record<string, { unit: number; tax: number; quoteId: string }>;
  refundAllocationHold?: string;
};
export type FinancialEvent = { id: string; requestId: string; type: 'capture' | 'refund'; amount: number; currency: 'INR'; at: number; reference: string };
export type Settings = { marker: 'dr-creative-local-simulation-v1'; now: number; online: boolean; events: Audit[] };
export type RequestView = RequestRecord & { serverNow: number; holds: string[]; gates: string[]; funds: { captured: number; refundObligated: number; refunded: number; credit: number; held: number }; canChange: boolean; canPay: boolean };
