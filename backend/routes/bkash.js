import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import { db, schema } from '../db/index.js';
import { wrap, text, bad, notFound } from '../lib/util.js';
import { rateLimit, can } from '../lib/auth.js';
import * as bkash from '../lib/bkash.js';
import { publicUrl } from '../lib/documents.js';

const router = Router();
const { bkashPayments, webinarRegistrations, webinars } = schema;

function enabledCheck(_req, res, next) {
  if (!bkash.bkashEnabled()) return res.status(503).json({ error: 'bKash is not configured.' });
  next();
}

function adminCheck(req, res, next) {
  if (!req.user || !can(req.user, 'webinars.registrations')) return res.status(403).json({ error: 'Admin access required.' });
  next();
}

/* ---------- create payment ---------- */
router.post('/bkash/create', enabledCheck, rateLimit({ windowMs: 60_000, max: 20 }), wrap(async (req, res) => {
  const amount = Number(req.body.amount);
  if (!Number.isFinite(amount) || amount <= 0) throw bad('Amount must be a positive number.');
  const relatedType = text(req.body.relatedType, { max: 40, field: 'Related type' }) || null;
  const relatedId = text(req.body.relatedId, { max: 80, field: 'Related id' }) || null;
  const payerReference = text(req.body.payerReference, { max: 60, field: 'Payer reference' }) || null;
  const merchantInvoiceNumber = text(req.body.merchantInvoiceNumber, { max: 80, field: 'Invoice' }) || `INV-${Date.now()}`;
  const callbackURL = text(req.body.callbackURL, { max: 400, field: 'Callback URL' }) || bkash.bkashConfig().callbackURL || publicUrl('/bkash/callback');

  const result = await bkash.createPayment({ amount, merchantInvoiceNumber, callbackURL, payerReference });
  if (!result || !result.paymentID) throw bad(result?.statusMessage || 'bKash createPayment failed.');

  const id = randomUUID();
  await db.insert(bkashPayments).values({
    id,
    paymentID: result.paymentID,
    amount: String(amount),
    currency: 'BDT',
    intent: 'sale',
    merchantInvoiceNumber,
    status: 'initiated',
    customerMsisdn: null,
    payerReference,
    relatedType,
    relatedId,
    bkashURL: result.bkashURL || null,
    raw: JSON.stringify(result),
  });

  res.json({ ok: true, paymentID: result.paymentID, bkashURL: result.bkashURL, statusCode: result.statusCode, statusMessage: result.statusMessage });
}));

/* ---------- callback (bKash redirects here) ---------- */
router.get('/bkash/callback', enabledCheck, wrap(async (req, res) => {
  const paymentID = text(req.query.paymentID, { max: 80, field: 'paymentID', required: true });
  const status = String(req.query.status || '').toLowerCase();
  const row = (await db.select().from(bkashPayments).where(eq(bkashPayments.paymentID, paymentID)))[0];
  if (!row) throw notFound('Payment not found.');

  if (status !== 'success') {
    await db.update(bkashPayments).set({ status: 'failed', callbackStatus: status, updatedAt: new Date().toISOString().slice(0, 19).replace('T', ' ') }).where(eq(bkashPayments.id, row.id));
    return res.redirect(publicUrl(`/bkash/result?paymentID=${encodeURIComponent(paymentID)}&status=failed`));
  }

  const exec = await bkash.executePayment(paymentID);
  const trxID = exec.trxID || exec.trxId || null;
  const ok = exec.statusCode === '0000' && (exec.transactionStatus === 'Completed' || exec.transactionStatus === 'completed');
  const now = new Date().toISOString().slice(0, 19).replace('T', ' ');

  await db.update(bkashPayments).set({
    status: ok ? 'completed' : 'failed',
    trxID: trxID || row.trxID,
    customerMsisdn: exec.customerMsisdn || row.customerMsisdn,
    callbackStatus: status,
    errorMessage: ok ? null : (exec.statusMessage || exec.errorMessage || 'Execution failed'),
    raw: JSON.stringify(exec),
    updatedAt: now,
  }).where(eq(bkashPayments.id, row.id));

  // Link to related registration: mark paid.
  if (ok && row.relatedType === 'webinar_registration' && row.relatedId) {
    try {
      await db.update(webinarRegistrations)
        .set({ paymentStatus: 'paid', paymentRef: trxID || row.paymentID, status: 'registered' })
        .where(eq(webinarRegistrations.token, row.relatedId))
        ;
    } catch { /* ignore */ }
  }

  const redirectStatus = ok ? 'success' : 'failed';
  res.redirect(publicUrl(`/bkash/result?paymentID=${encodeURIComponent(paymentID)}&status=${redirectStatus}${trxID ? `&trxID=${encodeURIComponent(trxID)}` : ''}`));
}));

/* ---------- query payment (public) ---------- */
router.get('/bkash/payment/:paymentID', enabledCheck, wrap(async (req, res) => {
  const paymentID = text(req.params.paymentID, { max: 80, field: 'paymentID', required: true });
  const row = (await db.select().from(bkashPayments).where(eq(bkashPayments.paymentID, paymentID)))[0];
  if (!row) throw notFound('Payment not found.');
  // also query live
  let live = null;
  try { live = await bkash.queryPayment(paymentID); } catch { live = null; }
  res.json({ ok: true, payment: row, live });
}));

/* ---------- admin: query ---------- */
router.post('/bkash/query', enabledCheck, adminCheck, wrap(async (req, res) => {
  const paymentID = text(req.body.paymentID, { max: 80, field: 'paymentID', required: true });
  const data = await bkash.queryPayment(paymentID);
  res.json({ ok: true, data });
}));

/* ---------- admin: refund ---------- */
router.post('/bkash/refund', enabledCheck, adminCheck, wrap(async (req, res) => {
  const paymentID = text(req.body.paymentID, { max: 80, field: 'paymentID', required: true });
  const trxID = text(req.body.trxID, { max: 80, field: 'trxID', required: true });
  const amount = Number(req.body.amount);
  if (!Number.isFinite(amount) || amount <= 0) throw bad('Amount must be a positive number.');
  const sku = text(req.body.sku, { max: 80, field: 'sku' }) || 'N/A';
  const reason = text(req.body.reason, { max: 200, field: 'reason' }) || 'Refund requested';
  const data = await bkash.refundPayment({ paymentID, amount, trxID, sku, reason });
  // update local row status if refunded
  if (data?.statusCode === '0000') {
    await db.update(bkashPayments).set({ status: 'refunded', updatedAt: new Date().toISOString().slice(0, 19).replace('T', ' ') }).where(eq(bkashPayments.paymentID, paymentID));
  }
  res.json({ ok: true, data });
}));

/* ---------- admin: search transaction ---------- */
router.post('/bkash/search', enabledCheck, adminCheck, wrap(async (req, res) => {
  const trxID = text(req.body.trxID, { max: 80, field: 'trxID', required: true });
  const data = await bkash.searchTransaction(trxID);
  res.json({ ok: true, data });
}));

/* ---------- list payments (admin) ---------- */
router.get('/bkash/payments', enabledCheck, adminCheck, wrap(async (_req, res) => {
  const rows = await db.select().from(bkashPayments);
  res.json({ ok: true, data: rows.reverse() });
}));

export default router;
