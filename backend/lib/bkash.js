import 'dotenv/config';

const cfg = () => ({
  baseURL: (process.env.BKASH_BASE_URL || 'https://checkout.sandbox.bka.sh/v1.2.0-beta').replace(/\/$/, ''),
  appKey: process.env.BKASH_APP_KEY || '',
  appSecret: process.env.BKASH_APP_SECRET || '',
  username: process.env.BKASH_USERNAME || '',
  password: process.env.BKASH_PASSWORD || '',
  callbackURL: process.env.BKASH_CALLBACK_URL || '',
});

export function bkashEnabled() {
  const c = cfg();
  return !!(c.appKey && c.appSecret && c.username && c.password);
}

export function bkashConfig() {
  const c = cfg();
  return { baseURL: c.baseURL, callbackURL: c.callbackURL, enabled: bkashEnabled() };
}

// ---- token cache ----
let tokenCache = { token: null, expiresAt: 0 };

async function grantToken() {
  const c = cfg();
  const res = await fetch(`${c.baseURL}/checkout/token/grant`, {
    method: 'POST',
    headers: { username: c.username, password: c.password, 'Content-Type': 'application/json' },
    body: JSON.stringify({ app_key: c.appKey, app_secret: c.appSecret }),
  });
  const data = await res.json();
  if (!data.id_token) throw new Error(data.statusMessage || data.errorMessage || 'bKash token grant failed');
  tokenCache = { token: data.id_token, expiresAt: Date.now() + (Number(data.expires_in || 3600) - 60) * 1000 };
  return data.id_token;
}

export async function getToken(force = false) {
  if (!bkashEnabled()) throw new Error('bKash is not configured.');
  if (!force && tokenCache.token && Date.now() < tokenCache.expiresAt) return tokenCache.token;
  return grantToken();
}

async function authHeaders() {
  const token = await getToken();
  return { Authorization: `Bearer ${token}`, 'X-APP-Key': cfg().appKey, 'Content-Type': 'application/json' };
}

export async function createPayment({ amount, merchantInvoiceNumber, callbackURL, payerReference }) {
  const c = cfg();
  const cb = callbackURL || c.callbackURL;
  const res = await fetch(`${c.baseURL}/checkout/payment/create`, {
    method: 'POST',
    headers: await authHeaders(),
    body: JSON.stringify({
      amount: String(amount),
      currency: 'BDT',
      intent: 'sale',
      merchantInvoiceNumber: String(merchantInvoiceNumber || `INV-${Date.now()}`),
      callbackURL: cb,
      ...(payerReference ? { payerReference } : {}),
    }),
  });
  const data = await res.json();
  if (data.statusCode && data.statusCode !== '0000') throw new Error(data.statusMessage || 'bKash createPayment failed');
  return data;
}

export async function executePayment(paymentID) {
  const c = cfg();
  const res = await fetch(`${c.baseURL}/checkout/payment/execute/${encodeURIComponent(paymentID)}`, {
    method: 'POST',
    headers: await authHeaders(),
  });
  const data = await res.json();
  return data;
}

export async function queryPayment(paymentID) {
  const c = cfg();
  const res = await fetch(`${c.baseURL}/checkout/payment/query/${encodeURIComponent(paymentID)}`, {
    method: 'GET',
    headers: await authHeaders(),
  });
  const data = await res.json();
  return data;
}

export async function refundPayment({ paymentID, amount, trxID, sku, reason }) {
  const c = cfg();
  const res = await fetch(`${c.baseURL}/checkout/payment/refund`, {
    method: 'POST',
    headers: await authHeaders(),
    body: JSON.stringify({
      paymentID,
      amount: String(amount),
      trxID,
      sku: sku || 'N/A',
      reason: reason || 'Refund requested',
    }),
  });
  const data = await res.json();
  return data;
}

export async function searchTransaction(trxID) {
  const c = cfg();
  const res = await fetch(`${c.baseURL}/checkout/payment/search/${encodeURIComponent(trxID)}`, {
    method: 'GET',
    headers: await authHeaders(),
  });
  const data = await res.json();
  return data;
}

export async function refreshToken() {
  const c = cfg();
  const res = await fetch(`${c.baseURL}/checkout/token/refresh`, {
    method: 'POST',
    headers: { username: c.username, password: c.password, 'Content-Type': 'application/json' },
    body: JSON.stringify({ app_key: c.appKey, app_secret: c.appSecret, refresh_token: tokenCache.token }),
  });
  const data = await res.json();
  if (data.id_token) tokenCache = { token: data.id_token, expiresAt: Date.now() + (Number(data.expires_in || 3600) - 60) * 1000 };
  return data;
}
