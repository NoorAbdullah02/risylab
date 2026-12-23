import React, { useEffect, useRef, useState } from 'react';
import {
  AlignLeft, ArrowDown, ArrowUp, AtSign, Calendar, Check, CheckSquare, ChevronDownCircle, CircleDot, Copy, ExternalLink, Eye,
  Clock, GripHorizontal, Hash, Link2, ListPlus, Loader2, MoreVertical, Phone, PlusCircle, ShieldCheck, Star, Trash2, Type, Upload, X,
} from 'lucide-react';
import { adminApi, useAdminApi } from './api';
import { Btn, Loading, Notice, PageTitle, Panel } from './ui';
import { Link } from '../router';
import { DynamicField, isFilled, isShown } from '../components/DynamicField';
import { FORM_THEMES, themeStyle } from '../lib/formThemes';
import { createForm } from './FormTemplates';

const inputClass = 'w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2.5 text-sm';

const TYPES = [
  { value: 'text', label: 'Short answer', Icon: Type },
  { value: 'textarea', label: 'Paragraph', Icon: AlignLeft },
  { value: 'radio', label: 'Multiple choice', Icon: CircleDot },
  { value: 'checkbox', label: 'Checkboxes', Icon: CheckSquare },
  { value: 'select', label: 'Dropdown', Icon: ChevronDownCircle },
  { value: 'photo', label: 'File upload', Icon: Upload },
  { value: 'email', label: 'Email', Icon: AtSign },
  { value: 'phone', label: 'Phone', Icon: Phone },
  { value: 'number', label: 'Number', Icon: Hash },
  { value: 'date', label: 'Date', Icon: Calendar },
  { value: 'consent', label: 'Agreement box', Icon: ShieldCheck },
  { value: 'rating', label: 'Star rating', Icon: Star },
  { value: 'time', label: 'Time', Icon: Clock },
];

const CHOICE = ['select', 'radio', 'checkbox'];

type Draft = {
  label: string; type: string; section: string; placeholder: string; help: string;
  required: boolean; options: string[]; showIfField: string; showIfValue: string;
};

const draftFromRow = (row: any): Draft => ({
  label: row.label || '',
  type: row.type || 'text',
  section: row.section || 'Details',
  placeholder: row.placeholder || '',
  help: row.help || '',
  required: !!row.required,
  options: Array.isArray(row.options) ? row.options : [],
  showIfField: row.conditional?.field || '',
  showIfValue: row.conditional?.equals || '',
});

const payload = (draft: Draft) => ({
  ...draft,
  options: draft.options.map((option) => option.trim()).filter(Boolean),
  conditional: draft.showIfField ? { field: draft.showIfField, equals: draft.showIfValue } : {},
});

/** Saves a little after typing stops, one request at a time, and on leaving the page. */
function useAutosave(value: unknown, save: () => Promise<unknown>) {
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [error, setError] = useState('');
  const latest = useRef(save);
  latest.current = save;
  const key = JSON.stringify(value);
  const saved = useRef(key);
  const pending = useRef(false);
  const chain = useRef<Promise<unknown>>(Promise.resolve());
  const timer = useRef(0);

  const flush = () => {
    window.clearTimeout(timer.current);
    if (!pending.current) return;
    pending.current = false;
    const run = latest.current;
    setState('saving');
    chain.current = chain.current.then(run).then(
      () => { setState('saved'); setError(''); },
      (problem: any) => { setState('error'); setError(problem.message); },
    );
  };

  useEffect(() => {
    if (saved.current === key) return;
    saved.current = key;
    pending.current = true;
    timer.current = window.setTimeout(flush, 800);
    return () => window.clearTimeout(timer.current);
  }, [key]);

  useEffect(() => () => flush(), []);

  const cancel = () => { window.clearTimeout(timer.current); pending.current = false; };
  return { state, error, cancel };
}

const SaveState: React.FC<{ state: string; error: string }> = ({ state, error }) => (
  <span className={`flex items-center gap-1 text-[11px] font-semibold ${state === 'error' ? 'text-red-600' : 'text-slate-400'}`} aria-live="polite">
    {state === 'saving' && <><Loader2 className="h-3 w-3 animate-spin" /> Saving…</>}
    {state === 'saved' && <><Check className="h-3 w-3" /> Saved</>}
    {state === 'error' && `Not saved: ${error}`}
  </span>
);

/** How the answer area of a question looks, as in the collapsed card. */
const AnswerLine: React.FC<{ draft: Draft }> = ({ draft }) => {
  if (CHOICE.includes(draft.type)) {
    return (
      <ul className="mt-3 space-y-2">
        {draft.options.map((option, index) => (
          <li key={index} className="flex items-center gap-3 text-sm text-slate-600">
            {draft.type === 'select' ? <span className="w-4 text-xs text-slate-400">{index + 1}.</span>
              : <span className={`h-4 w-4 shrink-0 border-2 border-slate-300 ${draft.type === 'radio' ? 'rounded-full' : 'rounded'}`} />}
            {option}
          </li>
        ))}
      </ul>
    );
  }
  const text = draft.type === 'textarea' ? 'Long answer text' : draft.type === 'photo' ? 'Photo upload'
    : draft.type === 'consent' ? '☐ I agree' : draft.type === 'date' ? 'Day, month, year' : draft.type === 'time' ? 'Hour : minute' : draft.type === 'rating' ? '☆ ☆ ☆ ☆ ☆' : draft.placeholder || 'Short answer text';
  return <p className={`mt-4 border-b border-dotted border-slate-300 pb-1 text-sm text-slate-400 ${draft.type === 'textarea' ? 'w-4/5' : 'w-1/2'}`}>{text}</p>;
};

/** The body of a question while it is being edited. */
const Editor: React.FC<{
  draft: Draft; setDraft: (draft: Draft) => void; others: any[]; sections: string[]; onEnter?: () => void;
}> = ({ draft, setDraft, others, sections, onEnter }) => {
  const [more, setMore] = useState(() => !!(draft.help || draft.showIfField));
  const list = useRef<HTMLDivElement>(null);
  const set = (part: Partial<Draft>) => setDraft({ ...draft, ...part });
  const setType = (type: string) => set({ type, options: CHOICE.includes(type) && !draft.options.length ? ['Option 1'] : draft.options });
  const addOption = () => {
    set({ options: [...draft.options, `Option ${draft.options.length + 1}`] });
    window.setTimeout(() => { const inputs = list.current?.querySelectorAll('input'); inputs?.[inputs.length - 1]?.select(); }, 30);
  };
  const TypeIcon = TYPES.find((item) => item.value === draft.type)?.Icon || Type;

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input autoFocus value={draft.label} onChange={(event) => set({ label: event.target.value })} aria-label="Question"
          onKeyDown={(event) => { if (event.key === 'Enter') onEnter?.(); }} placeholder="Question" className="gf-line gf-question flex-1" />
        <label className="relative flex shrink-0 items-center sm:w-56">
          <TypeIcon className="pointer-events-none absolute left-3 h-4 w-4 text-slate-500" />
          <select value={draft.type} onChange={(event) => setType(event.target.value)} aria-label="Answer type" className={`${inputClass} !pl-9`}>
            {TYPES.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
          </select>
        </label>
      </div>

      {CHOICE.includes(draft.type) ? (
        <div ref={list} className="mt-3 space-y-1">
          {draft.options.map((option, index) => (
            <div key={index} className="group flex items-center gap-3">
              {draft.type === 'select' ? <span className="w-4 text-xs text-slate-400">{index + 1}.</span>
                : <span className={`h-4 w-4 shrink-0 border-2 border-slate-300 ${draft.type === 'radio' ? 'rounded-full' : 'rounded'}`} />}
              <input value={option} aria-label={`Option ${index + 1}`} className="gf-line flex-1 !border-transparent hover:!border-slate-200"
                onChange={(event) => set({ options: draft.options.map((item, at) => (at === index ? event.target.value : item)) })}
                onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addOption(); } }} />
              <button type="button" title="Remove option" aria-label={`Remove option ${index + 1}`} disabled={draft.options.length === 1}
                onClick={() => set({ options: draft.options.filter((_, at) => at !== index) })} className="gf-icon disabled:invisible"><X className="h-4 w-4" /></button>
            </div>
          ))}
          <button type="button" onClick={addOption} className="flex items-center gap-3 py-1.5 text-sm text-slate-500 hover:text-[#4338ca]">
            <ListPlus className="h-4 w-4" /> Add option
          </button>
        </div>
      ) : <AnswerLine draft={draft} />}

      {more && (
        <div className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-3 sm:grid-cols-2">
          <label className="text-xs font-semibold text-slate-600">Description
            <input value={draft.help} onChange={(event) => set({ help: event.target.value })} placeholder="Shown under the question" className={`${inputClass} mt-1`} />
          </label>
          <label className="text-xs font-semibold text-slate-600">Section
            <input list="form-sections" value={draft.section} onChange={(event) => set({ section: event.target.value })} className={`${inputClass} mt-1`} />
          </label>
          <datalist id="form-sections">{sections.filter(Boolean).map((name) => <option key={name} value={name} />)}</datalist>
          <label className="text-xs font-semibold text-slate-600">Placeholder
            <input value={draft.placeholder} onChange={(event) => set({ placeholder: event.target.value })} className={`${inputClass} mt-1`} />
          </label>
          <div className="text-xs font-semibold text-slate-600">Show only if…
            <select value={draft.showIfField} aria-label="Show only if question" className={`${inputClass} mt-1`}
              onChange={(event) => set({ showIfField: event.target.value, showIfValue: event.target.value ? draft.showIfValue : '' })}>
              <option value="">Always show</option>
              {others.map((item) => <option key={item.id} value={item.name}>{item.label || item.name}</option>)}
            </select>
            {draft.showIfField && <input value={draft.showIfValue} onChange={(event) => set({ showIfValue: event.target.value })} placeholder="answer equals…" aria-label="Show only if answer equals" className={`${inputClass} mt-2`} />}
          </div>
        </div>
      )}

      <button type="button" onClick={() => setMore(!more)} aria-expanded={more} className="mt-3 flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-[#4338ca]">
        <MoreVertical className="h-3.5 w-3.5" /> {more ? 'Fewer settings' : 'More settings'}
      </button>
    </div>
  );
};

const Required: React.FC<{ on: boolean; onChange: (on: boolean) => void }> = ({ on, onChange }) => (
  <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex items-center gap-2 text-sm font-semibold text-slate-700">
    Required <span className={`gf-switch ${on ? 'gf-switch-on' : ''}`} aria-hidden="true" />
  </button>
);

const FieldCard: React.FC<{
  formId: string; row: any; allFields: any[]; sections: string[]; index: number; total: number; active: boolean;
  onActivate: () => void; onChanged: () => void; onError: (message: string) => void;
  move: (from: number, to: number) => void; drag: React.MutableRefObject<number | null>;
}> = ({ formId, row, allFields, sections, index, total, active, onActivate, onChanged, onError, move, drag }) => {
  const [draft, setDraft] = useState(() => draftFromRow(row));
  const [grabbed, setGrabbed] = useState(false);
  const url = `/forms/${formId}/fields/${row.id}`;
  const autosave = useAutosave(draft, () => (
    draft.label.trim()
      ? adminApi(url, { method: 'PATCH', body: JSON.stringify(payload(draft)) })
      : Promise.reject(new Error('the question needs a title'))
  ));

  const duplicate = async () => {
    try {
      await adminApi(`/forms/${formId}/fields`, { method: 'POST', body: JSON.stringify({ ...payload(draft), label: `${draft.label} (copy)` }) });
      onChanged();
    } catch (problem: any) { onError(problem.message); }
  };

  const remove = async () => {
    if (!window.confirm(`Delete the question "${draft.label}"?`)) return;
    autosave.cancel();
    try {
      await adminApi(url, { method: 'DELETE' });
      onChanged();
    } catch (problem: any) { onError(problem.message); }
  };

  return (
    <div className={`gf-card ${active ? 'gf-active' : ''}`} draggable={grabbed}
      onDragStart={(event) => { drag.current = index; event.dataTransfer.effectAllowed = 'move'; }}
      onDragEnd={() => { drag.current = null; setGrabbed(false); }}
      onDragOver={(event) => { if (drag.current !== null) event.preventDefault(); }}
      onDrop={(event) => { event.preventDefault(); if (drag.current !== null) move(drag.current, index); }}>
      <div className="flex justify-center text-slate-300" title="Drag to reorder"
        onMouseDown={() => setGrabbed(true)} onMouseUp={() => setGrabbed(false)}>
        <GripHorizontal className="h-4 w-4 cursor-grab" />
      </div>
      {active ? (
        <>
          <Editor draft={draft} setDraft={setDraft} others={allFields.filter((item) => item.id !== row.id)} sections={sections} />
          <div className="mt-4 flex flex-wrap items-center justify-end gap-1 border-t border-slate-200 pt-3">
            <span className="mr-auto"><SaveState state={autosave.state} error={autosave.error} /></span>
            <button type="button" onClick={() => move(index, index - 1)} disabled={index === 0} title="Move up" aria-label="Move up" className="gf-icon disabled:opacity-30"><ArrowUp className="h-4 w-4" /></button>
            <button type="button" onClick={() => move(index, index + 1)} disabled={index === total - 1} title="Move down" aria-label="Move down" className="gf-icon disabled:opacity-30"><ArrowDown className="h-4 w-4" /></button>
            <button type="button" onClick={duplicate} title="Duplicate" aria-label="Duplicate" className="gf-icon"><Copy className="h-4 w-4" /></button>
            <button type="button" onClick={remove} title="Delete" aria-label="Delete" className="gf-icon hover:!text-red-600"><Trash2 className="h-4 w-4" /></button>
            <span className="mx-2 h-6 w-px bg-slate-200" />
            <Required on={draft.required} onChange={(required) => setDraft({ ...draft, required })} />
          </div>
        </>
      ) : (
        <button type="button" onClick={onActivate} className="block w-full text-left">
          <span className="gf-type">{React.createElement(TYPES.find((type) => type.value === draft.type)?.Icon || Type, { className: 'h-3 w-3' })}{TYPES.find((type) => type.value === draft.type)?.label}</span>
          <span className="block text-[15px] font-semibold text-slate-900"><span className="mr-1.5 text-[#4f46e5]">{index + 1}.</span>{draft.label || 'Untitled question'}{draft.required && <span className="text-red-600"> *</span>}</span>
          {draft.help && <span className="block text-xs text-slate-500">{draft.help}</span>}
          <AnswerLine draft={draft} />
          {autosave.state === 'error' && <SaveState state="error" error={autosave.error} />}
        </button>
      )}
    </div>
  );
};

/** A question not yet on the form. It is created once it has a title, which also fixes its answer key. */
const NewField: React.FC<{
  formId: string; allFields: any[]; sections: string[]; section: string; onDone: (id?: string) => void;
}> = ({ formId, allFields, sections, section, onDone }) => {
  const [draft, setDraft] = useState<Draft>({ label: '', type: 'radio', section, placeholder: '', help: '', required: false, options: ['Option 1'], showIfField: '', showIfValue: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, []);

  const add = async () => {
    if (!draft.label.trim() || busy) return;
    setBusy(true);
    setError('');
    try {
      const result = await adminApi<{ data: { id: string } }>(`/forms/${formId}/fields`, { method: 'POST', body: JSON.stringify(payload(draft)) });
      onDone(result.data?.id);
    } catch (problem: any) {
      setError(problem.message);
      setBusy(false);
    }
  };

  return (
    <div ref={box} className="gf-card gf-active">
      <Editor draft={draft} setDraft={setDraft} others={allFields} sections={sections} onEnter={add} />
      {error && <div className="mt-2"><Notice tone="error">{error}</Notice></div>}
      <div className="mt-4 flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 pt-3">
        <span className="mr-auto text-[11px] text-slate-400">Type the question, then add it.</span>
        <Required on={draft.required} onChange={(required) => setDraft({ ...draft, required })} />
        <Btn tone="ghost" onClick={() => onDone()}>Discard</Btn>
        <Btn busy={busy} onClick={add} disabled={!draft.label.trim()}>Add to form</Btn>
      </div>
    </div>
  );
};

/** The form as visitors see it. Answers typed here are only for trying it out. */
const FormPreview: React.FC<{ title: string; description: string; theme: string; fields: any[] }> = ({ title, description, theme, fields }) => {
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const set = (name: string, value: any) => setAnswers((old) => ({ ...old, [name]: value }));
  const sections = [...new Set(fields.map((field) => field.section || 'Details'))] as string[];
  return (
    <div className="gform space-y-3" style={themeStyle(theme)}>
      <div className="gform-title">
        <span className="gform-mark">RisyLab form</span>
        <h2 className="text-2xl font-bold text-slate-900">{title || 'Untitled form'}</h2>
        {description && <p className="mt-2 whitespace-pre-line text-sm text-slate-600">{description}</p>}
      </div>
      {sections.map((section) => (
        <React.Fragment key={section}>
          {sections.length > 1 && <h3 className="gform-section">{section}</h3>}
          {fields.filter((field) => (field.section || 'Details') === section && isShown(field, answers)).map((field) => (
            <div key={field.id} className={`gform-q ${isFilled(answers[field.name]) ? 'gform-done' : ''}`}>
              <DynamicField field={field} value={answers[field.name] ?? ''} set={set} />
            </div>
          ))}
        </React.Fragment>
      ))}
      {fields.length === 0 && <p className="py-6 text-center text-sm text-slate-500">Add a question to see it here.</p>}
    </div>
  );
};

/** The coloured card at the top: title and description, edited in place. */
const FeeCard: React.FC<{ form: any; accounts: Record<string, string> }> = ({ form, accounts }) => {
  const [fee, setFee] = useState<number>(form.fee || 0);
  const autosave = useAutosave(fee, () => adminApi(`/forms/${form.id}`, { method: 'PATCH', body: JSON.stringify({ fee }) }));
  const numbers = Object.entries(accounts);
  return (
    <div className="gf-card !pt-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="mr-auto text-sm font-semibold text-slate-900">Take a payment</span>
        {fee > 0 && (
          <label className="flex items-center gap-2 text-sm text-slate-600">Amount ৳
            <input type="number" min={1} max={100000} value={fee} aria-label="Fee in taka"
              onChange={(event) => setFee(Math.min(100000, Math.max(1, Math.round(Number(event.target.value)) || 1)))} className="gf-line w-24" />
          </label>
        )}
        <button type="button" role="switch" aria-checked={fee > 0} aria-label="Take a payment" onClick={() => setFee(fee > 0 ? 0 : 100)}>
          <span className={`gf-switch block ${fee > 0 ? 'gf-switch-on' : ''}`} aria-hidden="true" />
        </button>
      </div>
      {fee > 0 && (numbers.length
        ? <p className="mt-2 text-xs text-slate-500">People send money to {numbers.map(([name, number]) => `${name} ${number}`).join(' or ')} and give the TrxID. Check it, then mark it paid under View responses.</p>
        : <div className="mt-2"><Notice tone="error">No bKash or Nagad number is set, so the form stays closed. <Link to="/admin/settings" className="font-semibold underline">Add one in Settings</Link>.</Notice></div>)}
      <SaveState state={autosave.state} error={autosave.error} />
    </div>
  );
};

const TitleCard: React.FC<{ form: any }> = ({ form }) => {
  const [title, setTitle] = useState<string>(form.title || '');
  const [description, setDescription] = useState<string>(form.description || '');
  const [theme, setTheme] = useState<string>(form.theme || '');
  const autosave = useAutosave([title, description, theme], () => (
    title.trim()
      ? adminApi(`/forms/${form.id}`, { method: 'PATCH', body: JSON.stringify({ title, description, theme }) })
      : Promise.reject(new Error('the form needs a title'))
  ));
  return (
    <div className="gf-card gf-title" style={themeStyle(theme)}>
      <input value={title} onChange={(event) => setTitle(event.target.value)} aria-label="Form title" placeholder="Form title" className="gf-line w-full !text-2xl !font-bold" />
      <textarea value={description} onChange={(event) => setDescription(event.target.value)} aria-label="Form description" placeholder="Form description" rows={2} className="gf-line mt-2 w-full resize-y" />
      <div className="my-2 flex flex-wrap items-center gap-2" role="group" aria-label="Form colour">
        <span className="text-xs font-semibold text-slate-500">Colour</span>
        {FORM_THEMES.map((item) => (
          <button key={item.key} type="button" title={item.label} aria-label={item.label} aria-pressed={theme === item.key} onClick={() => setTheme(item.key)}
            className="gf-swatch" style={{ background: `linear-gradient(135deg, ${item.main} 50%, ${item.accent} 50%)` }} />
        ))}
      </div>
      <SaveState state={autosave.state} error={autosave.error} />
    </div>
  );
};

export const FormFields: React.FC<{ formId: string; fallbackTitle?: string }> = ({ formId, fallbackTitle }) => {
  const { data, loading, error, reload } = useAdminApi<{ data: any[]; form: any; accounts: Record<string, string> }>(`/forms/${formId}/fields`);
  const [tab, setTab] = useState<'questions' | 'preview'>('questions');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState('');
  const drag = useRef<number | null>(null);

  const form = data?.form;
  const fields = data?.data || [];
  const sections = [...new Set(fields.map((field: any) => field.section || 'Details'))] as string[];
  const link = form ? `${window.location.origin}/forms/${form.slug}` : '';
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const run = async (task: () => Promise<unknown>) => {
    setBusy(true);
    setNotice('');
    try { await task(); } catch (problem: any) { setNotice(problem.message); } finally { setBusy(false); }
  };
  const publish = () => run(async () => {
    await adminApi(`/forms/${formId}`, { method: 'PATCH', body: JSON.stringify({ publish: !form.publish }) });
    reload();
  });
  const copyLink = () => run(async () => {
    await navigator.clipboard.writeText(link);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  });
  const copyForm = () => run(async () => {
    // Read again so edits saved since the page opened are included.
    const latest = await adminApi<{ data: any[]; form: any }>(`/forms/${formId}/fields`);
    await createForm(
      { title: `${latest.form.title} (copy)`, description: latest.form.description, theme: latest.form.theme },
      latest.data.map(({ name, label, type, section, placeholder, help, required, options, conditional }) => ({ name, label, type, section, placeholder, help, required: !!required, options, conditional })),
    );
  });
  const activeSection = fields.find((field: any) => field.id === activeId)?.section || sections[sections.length - 1] || 'Details';

  const move = async (from: number, to: number) => {
    if (from === to || to < 0 || to >= fields.length) return;
    const rows = [...fields];
    rows.splice(to, 0, ...rows.splice(from, 1));
    try {
      await adminApi(`/forms/${formId}/fields/reorder`, { method: 'POST', body: JSON.stringify({ order: rows.map((row) => row.id) }) });
      reload();
    } catch (problem: any) {
      setNotice(problem.message);
    }
  };

  return (
    <>
      <PageTitle title={form ? `Form: ${form.title || fallbackTitle}` : 'Form'}
        subtitle="Click a question to edit it. Changes save by themselves."
        actions={
          <>
            <Link to="/admin/forms" className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700" title="Confirmation text, deadline, open or closed">
              Form settings
            </Link>
            {form?.id && <Link to={`/admin/applications?formId=${form.id}`} className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700">View responses</Link>}
            {form?.slug && (
              <a href={`/forms/${form.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700">
                <ExternalLink className="h-4 w-4" /> Open form
              </a>
            )}
          </>
        } />

      <div className="mx-auto max-w-3xl">
        {notice && <div className="mb-3"><Notice tone="error">{notice}</Notice></div>}
        {error && <div className="mb-3"><Notice tone="error">{error}</Notice></div>}
        {loading && !data && <Panel><Loading /></Panel>}

        {data && (
          <>
            <div className={`gf-publish ${form.publish ? 'gf-live' : ''}`}>
              <span className="mr-auto text-sm font-semibold">{form.publish ? 'Published: people can answer it now' : 'Not published yet: only you can see it'}</span>
              <button type="button" onClick={copyLink} className="gf-btn"><Link2 className="h-4 w-4" /> {copied ? 'Copied' : 'Copy link'}</button>
              <button type="button" onClick={copyForm} disabled={busy} className="gf-btn"><Copy className="h-4 w-4" /> Make a copy</button>
              <button type="button" onClick={publish} disabled={busy || (!form.publish && !fields.length)} title={fields.length ? undefined : 'Add a question first'} className="gf-btn gf-btn-main">{form.publish ? 'Close form' : 'Publish'}</button>
            </div>
            <div className="mb-4 flex justify-center">
              <div className="segmented" role="group" aria-label="Form view">
                <button type="button" aria-pressed={tab === 'questions'} onClick={() => setTab('questions')}>Questions</button>
                <button type="button" aria-pressed={tab === 'preview'} onClick={() => { setTab('preview'); reload(); }}><Eye className="mr-1 inline h-3.5 w-3.5" />Preview</button>
              </div>
            </div>

            {/* Kept mounted while previewing, so nothing typed is lost. */}
            <div className={tab === 'questions' ? 'space-y-3' : 'hidden'}>
              <TitleCard form={form} />
              <FeeCard form={form} accounts={data.accounts || {}} />
              {fields.map((row: any, index: number) => (
                <React.Fragment key={row.id}>
                  {sections.length > 1 && (index === 0 || fields[index - 1].section !== row.section) && <p className="gf-section">{row.section || 'Details'}</p>}
                  <FieldCard formId={formId} row={row} allFields={fields} sections={sections} index={index} total={fields.length}
                    active={activeId === row.id && !adding} onActivate={() => { setActiveId(row.id); setAdding(false); }}
                    onChanged={reload} onError={setNotice} move={move} drag={drag} />
                </React.Fragment>
              ))}
              {adding ? (
                <NewField formId={formId} allFields={fields} sections={sections} section={activeSection}
                  onDone={(id) => { setAdding(false); if (id) { setActiveId(id); reload(); } }} />
              ) : (
                <div className="sticky bottom-4 z-10 flex justify-center pt-2">
                  <button type="button" onClick={() => setAdding(true)} className="gf-add"><PlusCircle className="h-5 w-5" /> Add question</button>
                </div>
              )}
              <p className="pt-2 text-center text-xs text-slate-500">{fields.length} question{fields.length === 1 ? '' : 's'}</p>
            </div>

            {tab === 'preview' && <FormPreview title={form.title || fallbackTitle || ''} description={form.description || ''} theme={form.theme} fields={fields} />}
          </>
        )}
      </div>
    </>
  );
};
