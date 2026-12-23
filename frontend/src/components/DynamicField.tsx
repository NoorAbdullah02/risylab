import React, { useMemo, useRef, useState } from 'react';
import { Camera, ChevronDown, ImagePlus, Loader2, Star, Trash2 } from 'lucide-react';

async function shrinkImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const max = 900;
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is not available.');
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  return canvas.toDataURL('image/jpeg', 0.82);
}

const PhotoField: React.FC<{ value: string; onChange: (value: string) => void }> = ({ value, onChange }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [over, setOver] = useState(false);

  const take = async (file?: File | null) => {
    if (!file) return;
    if (!/^image\/(png|jpe?g|webp)$/i.test(file.type)) { setError('Use a JPG, PNG or WebP image.'); return; }
    if (file.size > 8_000_000) { setError('That image is too large. Use one under 8 MB.'); return; }
    setError('');
    setBusy(true);
    try { onChange(await shrinkImage(file)); }
    catch { setError('That image could not be read. Try another file.'); }
    finally { setBusy(false); }
  };

  return (
    <div>
      <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden"
        onChange={(event) => { take(event.target.files?.[0]); event.target.value = ''; }} />

      {value ? (
        <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-[#f9f5ec] p-3 dark:border-slate-500 dark:bg-slate-900/50">
          <img loading="lazy" decoding="async" src={value} alt="Your photo" className="h-16 w-16 rounded-lg object-cover ring-1 ring-black/5" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Photo added</p>
            <p className="text-[11px] text-slate-500">It is resized before sending, so the form stays quick.</p>
          </div>
          <button type="button" onClick={() => inputRef.current?.click()} className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-brand hover:text-brand dark:border-slate-500" aria-label="Change photo"><Camera className="h-4 w-4" /></button>
          <button type="button" onClick={() => onChange('')} className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-red-300 hover:text-red-600 dark:border-slate-500" aria-label="Remove photo"><Trash2 className="h-4 w-4" /></button>
        </div>
      ) : (
        <button type="button" onClick={() => inputRef.current?.click()}
          onDragOver={(event) => { event.preventDefault(); setOver(true); }}
          onDragLeave={() => setOver(false)}
          onDrop={(event) => { event.preventDefault(); setOver(false); take(event.dataTransfer.files?.[0]); }}
          className={`flex w-full items-center gap-3 rounded-xl border-2 border-dashed px-4 py-4 text-left transition ${over ? 'border-brand bg-brand/5' : 'border-slate-200 hover:border-brand/50 hover:bg-[#f9f5ec] dark:border-slate-500 dark:hover:bg-slate-900/50'}`}>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand">
            {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100">{busy ? 'Preparing the photo…' : 'Add a photo'}</span>
            <span className="block text-[11px] text-slate-500">Drag a file here or tap to choose. JPG, PNG or WebP.</span>
          </span>
        </button>
      )}
      {error && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
};

/** "Show only if" rule, matched the same way the server checks it. */
export const isShown = (field: any, answers: Record<string, any>) =>
  !field.conditional?.field
  || String(answers[field.conditional.field] ?? '').toLowerCase() === String(field.conditional.equals ?? '').toLowerCase();

export const OTHER = 'Other: ';

export const isFilled = (value: unknown) =>
  Array.isArray(value) ? value.length > 0 : value === true || (typeof value === 'string' && value.trim() !== '' && value.trim() !== OTHER.trim());

/** A free-text choice under a question's own options. */
const OtherChoice: React.FC<{ type: 'radio' | 'checkbox'; name: string; chosen: string | undefined; onPick: (value: string | null) => void }> = ({ type, name, chosen, onPick }) => {
  const on = chosen !== undefined;
  return (
    <label className={`field-chip ${on ? 'field-chip-on' : ''}`}>
      <input type={type} name={name} checked={on} onChange={() => onPick(on && type === 'checkbox' ? null : OTHER)} className="sr-only" />
      <span>Other:</span>
      <input type="text" value={on ? chosen.slice(OTHER.length) : ''} aria-label="Other answer" maxLength={200}
        onFocus={() => { if (!on) onPick(OTHER); }} onChange={(event) => onPick(OTHER + event.target.value)}
        className="min-w-0 flex-1 border-b border-slate-300 bg-transparent py-0.5 focus:outline-none dark:border-slate-600" />
    </label>
  );
};

/** One field of an admin-built form. Shared by the join page and every custom form. */
export const DynamicField: React.FC<{ field: any; value: any; set: (name: string, value: any) => void }> = ({ field, value, set }) => {
  const base = 'field';
  const rules = field.validation || {};
  // Shuffled once per visit, so the order does not jump while answering.
  const options: string[] = useMemo(() => {
    const list = [...(field.options || [])];
    if (rules.shuffle) for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    return list;
  }, [field.options?.join('|'), rules.shuffle]);
  const picked: string[] = Array.isArray(value) ? value : [];
  if (field.type === 'heading') {
    return (
      <div>
        <h3 className="text-lg font-bold text-slate-900 dark:text-white">{field.label}</h3>
        {field.help && <p className="mt-1 whitespace-pre-line text-sm text-slate-600 dark:text-slate-300">{field.help}</p>}
      </div>
    );
  }
  return (
    <>

      {field.type !== 'consent' && (
        <label htmlFor={`field-${field.name}`} className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
          {field.label} {field.required ? <span className="text-brand">*</span> : null}
        </label>
      )}
      {['text', 'email', 'phone', 'number', 'date', 'time'].includes(field.type) && (
        <input id={`field-${field.name}`} type={field.type === 'phone' ? 'tel' : field.type} required={field.required}
          placeholder={field.placeholder} value={value} onChange={(event) => set(field.name, event.target.value)} className={base}
          {...(field.type === 'number' ? { min: rules.min, max: rules.max } : { minLength: rules.min, maxLength: rules.max })} />
      )}
      {field.type === 'textarea' && (
        <textarea id={`field-${field.name}`} required={field.required} rows={4} placeholder={field.placeholder}
          value={value} onChange={(event) => set(field.name, event.target.value)} className={base} minLength={rules.min} maxLength={rules.max} />
      )}
      {field.type === 'rating' && (
        <div className="flex gap-1" role="radiogroup" aria-label={field.label}>
          {[1, 2, 3, 4, 5].map((score) => (
            <label key={score} className="cursor-pointer rounded-lg p-1.5 transition hover:scale-110 has-[:focus-visible]:outline-2">
              <input type="radio" name={field.name} required={field.required} checked={Number(value) === score}
                onChange={() => set(field.name, String(score))} className="sr-only" aria-label={`${score} of 5`} />
              <Star className={`h-8 w-8 ${Number(value) >= score ? 'fill-amber-400 text-amber-500' : 'text-slate-300'}`} />
            </label>
          ))}
        </div>
      )}
      {field.type === 'select' && (
        <div className="relative">
          <select id={`field-${field.name}`} required={field.required} value={String(value).startsWith(OTHER) ? OTHER : value} onChange={(event) => set(field.name, event.target.value)}
            className={`${base} appearance-none pr-10 ${value ? 'text-slate-900 dark:text-white' : 'text-slate-400'}`}>
            <option value="">Choose…</option>
            {options.map((option) => <option key={option} value={option}>{option}</option>)}
            {rules.other && <option value={OTHER}>Other…</option>}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          {String(value).startsWith(OTHER) && <input value={String(value).slice(OTHER.length)} onChange={(event) => set(field.name, OTHER + event.target.value)} aria-label="Other answer" placeholder="Type your answer" maxLength={200} className={`${base} mt-2`} />}
        </div>
      )}
      {field.type === 'photo' && (
        <PhotoField value={typeof value === 'string' ? value : ''} onChange={(next) => set(field.name, next)} />
      )}
      {field.type === 'radio' && (
        <div className="flex flex-wrap gap-2">
          {options.map((option) => (
            <label key={option} className={`field-chip ${value === option ? 'field-chip-on' : ''}`}>
              <input type="radio" name={field.name} required={field.required} checked={value === option} onChange={() => set(field.name, option)} className="sr-only" /> {option}
            </label>
          ))}
          {rules.other && <OtherChoice type="radio" name={field.name} chosen={String(value).startsWith(OTHER) ? String(value) : undefined} onPick={(next) => set(field.name, next ?? '')} />}
        </div>
      )}
      {field.type === 'checkbox' && (
        <div className="flex flex-wrap gap-3">
          {options.map((option) => {
            const active = picked.includes(option);
            return (
              <label key={option} className={`field-chip ${active ? 'field-chip-on' : ''}`}>
                <input type="checkbox" checked={active}
                  onChange={(event) => set(field.name, event.target.checked ? [...picked, option] : picked.filter((item) => item !== option))} className="sr-only" /> {option}
              </label>
            );
          })}
          {rules.other && <OtherChoice type="checkbox" name={field.name} chosen={picked.find((item) => item.startsWith(OTHER))}
            onPick={(next) => set(field.name, [...picked.filter((item) => !item.startsWith(OTHER)), ...(next === null ? [] : [next])])} />}
        </div>
      )}
      {field.type === 'checkbox' && (rules.min !== undefined || rules.max !== undefined) && (
        <p className="mt-1 text-xs text-slate-500">{rules.min !== undefined ? `Choose at least ${rules.min}. ` : ''}{rules.max !== undefined ? `Choose at most ${rules.max}.` : ''}</p>
      )}
      {field.type === 'scale' && (
        <div>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={field.label}>
            {Array.from({ length: rules.scale || 5 }, (_, i) => String(i + 1)).map((score) => (
              <label key={score} className={`gform-score ${value === score ? 'gform-score-on' : ''}`}>
                <input type="radio" name={field.name} required={field.required} checked={value === score} onChange={() => set(field.name, score)} className="sr-only" />{score}
              </label>
            ))}
          </div>
          {(rules.low || rules.high) && <div className="mt-1.5 flex justify-between text-xs text-slate-500"><span>{rules.low}</span><span>{rules.high}</span></div>}
        </div>
      )}
      {field.type === 'consent' && (
        <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-sm transition ${value === true ? 'border-brand bg-brand/5' : 'border-slate-200 hover:border-slate-300 dark:border-slate-500'}`}>
          <input type="checkbox" required checked={value === true} onChange={(event) => set(field.name, event.target.checked)} className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#3b6ea8] dark:border-slate-500 dark:bg-slate-900" />
          <span className="text-slate-600 dark:text-slate-300">{field.label}{field.help ? ` — ${field.help}` : ''}</span>
        </label>
      )}
      {field.help && field.type !== 'consent' && <p className="mt-1 text-xs text-slate-500">{field.help}</p>}
    </>
  );
};
