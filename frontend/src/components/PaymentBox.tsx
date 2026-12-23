import React, { useState } from 'react';
import { Check, Copy, Wallet } from 'lucide-react';

export type PaymentAnswer = { method: string; sender: string; trxId: string };
export type PaymentInfo = { fee: number; numbers: Record<string, string>; note: string };

export const emptyPayment: PaymentAnswer = { method: '', sender: '', trxId: '' };

/** How much to send, where, and the details that let the team match the money. */
export const PaymentBox: React.FC<{ info: PaymentInfo; value: PaymentAnswer; onChange: (value: PaymentAnswer) => void }> = ({ info, value, onChange }) => {
  const [copied, setCopied] = useState(false);
  const methods = Object.keys(info.numbers);
  const method = value.method || methods[0];
  const set = (part: Partial<PaymentAnswer>) => onChange({ ...value, method, ...part });
  const copy = () => navigator.clipboard.writeText(info.numbers[method]).then(() => {
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }).catch(() => {});

  return (
    <fieldset className="gform-pay">
      <legend className="sr-only">Payment</legend>
      <div className="gform-pay-head">
        <span className="flex items-center gap-2 text-sm font-bold"><Wallet className="h-5 w-5" /> Payment</span>
        <span className="text-3xl font-black tabular-nums">৳{info.fee}</span>
      </div>
      <ol className="gform-steps">
        <li><span>1</span> Send Money</li>
        <li><span>2</span> Copy the TrxID</li>
        <li><span>3</span> Fill in below</li>
      </ol>
      <div className="mt-4 grid gap-3" style={{ gridTemplateColumns: `repeat(${methods.length}, minmax(0, 1fr))` }}>
        {methods.map((item) => (
          <button key={item} type="button" aria-pressed={method === item} onClick={() => set({ method: item })} className={`gform-method gform-${item.toLowerCase()}`}>
            <span className="gform-logo" aria-hidden="true">{item[0]}</span>
            <span>{item}</span>
            {method === item && <Check className="ml-auto h-4 w-4" />}
          </button>
        ))}
      </div>
      <div className={`gform-number gform-${method.toLowerCase()}`}>
        <div>
          <p className="text-xs text-slate-500">Send ৳{info.fee} to this {method} number</p>
          <p className="font-mono text-xl font-bold tracking-wide text-slate-900 dark:text-white">{info.numbers[method]}</p>
        </div>
        <button type="button" onClick={copy} className="btn-outline">{copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? 'Copied' : 'Copy'}</button>
      </div>
      {info.note && <p className="mt-2 whitespace-pre-line text-xs text-slate-600 dark:text-slate-300">{info.note}</p>}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-semibold text-slate-800 dark:text-slate-100">Your {method} number <span className="text-red-600">*</span>
          <input type="tel" required value={value.sender} onChange={(event) => set({ sender: event.target.value })} placeholder="01XXXXXXXXX" className="field mt-1.5" />
        </label>
        <label className="text-sm font-semibold text-slate-800 dark:text-slate-100">Transaction ID (TrxID) <span className="text-red-600">*</span>
          <input required value={value.trxId} onChange={(event) => set({ trxId: event.target.value.toUpperCase() })} placeholder="8N7A6D5E4C" autoComplete="off" spellCheck={false} className="field mt-1.5 font-mono uppercase" />
        </label>
      </div>
      <p className="mt-3 text-xs text-slate-500">We check the payment and confirm by email. We never ask for your PIN.</p>
    </fieldset>
  );
};
