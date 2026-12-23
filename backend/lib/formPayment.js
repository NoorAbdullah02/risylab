import { inArray } from 'drizzle-orm';
import { db, settings } from '../db/index.js';

export async function paymentAccounts() {
  const rows = await db.select().from(settings).where(inArray(settings.key, ['payment_bkash', 'payment_nagad', 'payment_note']));
  const value = Object.fromEntries(rows.map((row) => [row.key, String(row.value || '').trim()]));
  const numbers = {};
  if (value.payment_bkash) numbers.bKash = value.payment_bkash;
  if (value.payment_nagad) numbers.Nagad = value.payment_nagad;
  return { numbers, note: value.payment_note || '' };
}
