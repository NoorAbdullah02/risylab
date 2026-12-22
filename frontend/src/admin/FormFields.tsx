import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Copy, ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';
import { adminApi, useAdminApi } from './api';
import { Btn, EmptyRow, Loading, Notice, PageTitle, Panel, Tag } from './ui';
import { Link } from '../router';

const inputClass = 'w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2.5 text-sm focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10';

const TYPES: { value: string; label: string; group: string }[] = [
  { value: 'text', label: 'Short answer', group: 'Text' },
  { value: 'textarea', label: 'Paragraph', group: 'Text' },
  { value: 'email', label: 'Email', group: 'Text' },
  { value: 'phone', label: 'Phone', group: 'Text' },
  { value: 'number', label: 'Number', group: 'Text' },
  { value: 'date', label: 'Date', group: 'Text' },
  { value: 'select', label: 'Dropdown', group: 'Choice' },
  { value: 'radio', label: 'Multiple choice', group: 'Choice' },
  { value: 'checkbox', label: 'Checkboxes', group: 'Choice' },
  { value: 'consent', label: 'Agreement box', group: 'Choice' },
  { value: 'photo', label: 'File upload', group: 'File' },
];

const typeLabel = (type: string) => TYPES.find((item) => item.value === type)?.label || type;

const emptyDraft = { label: '', type: 'text', section: 'Details', placeholder: '', help: '', required: false, options: '', showIfField: '', showIfValue: '' };

const draftFromRow = (row: any) => ({
  label: row.label || '',
  type: row.type || 'text',
  section: row.section || 'Details',
  placeholder: row.placeholder || '',
  help: row.help || '',
  required: !!row.required,
  options: Array.isArray(row.options) ? row.options.join('\n') : '',
  showIfField: row.conditional?.field || '',
  showIfValue: row.conditional?.equals || '',
});

/** One question in the preview, drawn like the public form. */
const PreviewField: React.FC<{ field: any }> = ({ field }) => {
  const base = 'mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-400';
  const types = field.options?.length ? field.options : [];
  return (
    <div className="rounded-lg px-3 py-3 transition hover:bg-slate-50">
      <p className="text-sm font-medium text-slate-800">
        {field.label || 'Untitled question'}{field.required && <span className="text-brand"> *</span>}
      </p>
      {field.help && <p className="mt-0.5 text-[11px] text-slate-500">{field.help}</p>}
      {field.type === 'textarea' ? <div className={`${base} h-16`}>{field.placeholder}</div>
        : field.type === 'select' ? <div className={base}>Choose ▾</div>
          : field.type === 'radio' || field.type === 'checkbox' ? (
            <div className="mt-1.5 space-y-1">
              {(types.length ? types : ['Option 1']).slice(0, 6).map((option: string) => (
                <p key={option} className="flex items-center gap-2 text-xs text-slate-600">
                  <span className={`h-3.5 w-3.5 shrink-0 border border-slate-400 ${field.type === 'radio' ? 'rounded-full' : 'rounded'}`} />{option}
                </p>
              ))}
            </div>
          )
            : field.type === 'consent' ? (
              <p className="mt-1.5 flex items-start gap-2 text-xs text-slate-600"><span className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded border border-slate-400" />I agree.</p>
            )
              : field.type === 'photo' ? <div className={`${base} text-center`}>Add file</div>
                : <div className={base}>{field.placeholder || 'Your answer'}</div>}
    </div>
  );
};

const FormPreview: React.FC<{ title: string; description: string; fields: any[] }> = ({ title, description, fields }) => {
  const sections = fields.reduce<Record<string, any[]>>((groups, field) => {
    const key = field.section || 'Details';
    groups[key] = [...(groups[key] || []), field];
    return groups;
  }, {});
  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-soft">
      <div className="h-2 rounded-t-2xl bg-brand-strong" />
      <div className="border-b border-slate-200 px-4 py-4">
        <p className="text-lg font-bold text-slate-900">{title || 'Untitled form'}</p>
        {description && <p className="mt-1 text-xs text-slate-500">{description}</p>}
      </div>
      <div className="max-h-[62vh] space-y-3 overflow-y-auto px-2 py-3">
        {Object.entries(sections).map(([section, rows]) => (
          <div key={section}>
            <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.16em] text-brand">{section}</p>
            {rows.map((field) => <PreviewField key={field.id} field={field} />)}
          </div>
        ))}
        {fields.length === 0 && <p className="px-3 py-6 text-center text-xs text-slate-500">Add a question to see it here.</p>}
        <div className="px-3 pt-1">
          <span className="inline-flex rounded-lg bg-brand-strong px-4 py-2.5 text-xs font-semibold text-white">Submit</span>
        </div>
      </div>
    </div>
  );
};

const FieldCard: React.FC<{
  formId: string;
  row: any;
  allFields: any[];
  index: number;
  total: number;
  sections: string[];
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  onChanged: (message: string) => void;
  move: (index: number, direction: -1 | 1) => void;
}> = ({ formId, row, allFields, index, total, sections, open, onOpen, onClose, onChanged, move }) => {
  const [draft, setDraft] = useState(() => draftFromRow(row));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const close = () => { setDraft(draftFromRow(row)); setError(''); onClose(); };

  const payload = () => ({
    ...draft,
    options: draft.options.split('\n').map((line) => line.trim()).filter(Boolean),
    conditional: draft.showIfField ? { field: draft.showIfField, equals: draft.showIfValue } : {},
  });

  const save = async () => {
    setBusy(true);
    setError('');
    try {
      await adminApi(`/forms/${formId}/fields/${row.id}`, { method: 'PATCH', body: JSON.stringify(payload()) });
      onChanged('Question saved.');
      onClose();
    } catch (problem: any) {
      setError(problem.message);
    } finally {
      setBusy(false);
    }
  };

  const duplicate = async () => {
    setBusy(true);
    try {
      await adminApi(`/forms/${formId}/fields`, {
        method: 'POST',
        body: JSON.stringify({ ...payload(), label: `${draft.label} (copy)` }),
      });
      onChanged('Question duplicated.');
    } catch (problem: any) {
      setError(problem.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm(`Delete the question "${row.label}"?`)) return;
    try {
      await adminApi(`/forms/${formId}/fields/${row.id}`, { method: 'DELETE' });
      onChanged('Question deleted.');
    } catch (problem: any) {
      onChanged(problem.message);
    }
  };

  const needsChoices = ['select', 'radio', 'checkbox'].includes(draft.type);
  const optionsCount = draft.options.split('\n').filter((line) => line.trim()).length;

  return (
    <div className={`rounded-xl border bg-white transition ${open ? 'border-brand/50 shadow-soft' : 'border-slate-200 hover:border-slate-300'}`}>
      <div className="flex items-start gap-3 p-3">
        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 text-[11px] font-bold text-slate-500">{index + 1}</span>
        <button type="button" onClick={open ? close : onOpen} className="min-w-0 flex-1 text-left">
          <p className="truncate text-sm font-semibold text-slate-900">
            {row.label} {row.required && <span className="text-brand">*</span>}
          </p>
          <p className="mt-0.5 truncate text-xs text-slate-500">
            {typeLabel(row.type)} · {row.section || 'Details'}
            {Array.isArray(row.options) && row.options.length > 0 ? ` · ${row.options.length} choices` : ''}
          </p>
        </button>
        <div className="flex shrink-0 items-center gap-1">
          <button type="button" onClick={() => move(index, -1)} disabled={index === 0} title="Move up"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand disabled:opacity-30"><ArrowUp className="h-4 w-4" /></button>
          <button type="button" onClick={() => move(index, 1)} disabled={index === total - 1} title="Move down"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand disabled:opacity-30"><ArrowDown className="h-4 w-4" /></button>
          <button type="button" onClick={duplicate} disabled={busy} title="Duplicate"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand"><Copy className="h-4 w-4" /></button>
          <button type="button" onClick={open ? close : onOpen} title={open ? 'Close' : 'Edit'}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand"><Pencil className="h-4 w-4" /></button>
          <button type="button" onClick={remove} title="Delete"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
        </div>
      </div>

      {open && (
        <div className="space-y-3 border-t border-slate-100 p-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Question</label>
              <input autoFocus value={draft.label} onChange={(event) => setDraft({ ...draft, label: event.target.value })}
                placeholder="Full name" className={inputClass} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Answer type</label>
              <select value={draft.type} onChange={(event) => setDraft({ ...draft, type: event.target.value })} className={inputClass}>
                {TYPES.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Section</label>
              <input list="form-sections" value={draft.section} onChange={(event) => setDraft({ ...draft, section: event.target.value })}
                placeholder="Details" className={inputClass} />
              <datalist id="form-sections">{sections.filter(Boolean).map((name) => <option key={name} value={name} />)}</datalist>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Placeholder</label>
              <input value={draft.placeholder} onChange={(event) => setDraft({ ...draft, placeholder: event.target.value })} className={inputClass} />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Help text</label>
            <input value={draft.help} onChange={(event) => setDraft({ ...draft, help: event.target.value })}
              placeholder="Shown under the question" className={inputClass} />
          </div>

          {needsChoices && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Choices (one per line)</label>
              <textarea rows={4} value={draft.options} onChange={(event) => setDraft({ ...draft, options: event.target.value })}
                placeholder={'Yes\nNo\nMaybe'} className={inputClass} />
              <p className="mt-1 text-[11px] text-slate-500">{optionsCount} choice{optionsCount === 1 ? '' : 's'}. Empty lines are ignored.</p>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Show this question only if…</label>
            <div className="grid gap-2 sm:grid-cols-2">
              <select value={draft.showIfField} onChange={(event) => setDraft({ ...draft, showIfField: event.target.value, showIfValue: event.target.value ? draft.showIfValue : '' })} className={inputClass}>
                <option value="">Always show</option>
                {allFields.filter((item) => item.id !== row.id).map((item) => (
                  <option key={item.id} value={item.name}>{item.label || item.name}</option>
                ))}
              </select>
              <input value={draft.showIfValue} onChange={(event) => setDraft({ ...draft, showIfValue: event.target.value })}
                placeholder="answer equals…" disabled={!draft.showIfField} className={inputClass} />
            </div>
            <p className="mt-1 text-[11px] text-slate-500">Leave empty to always show. The question appears only when the chosen question's answer matches.</p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={draft.required} onChange={(event) => setDraft({ ...draft, required: event.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-brand focus:ring-brand" />
              Required
            </label>
            <span className="text-[11px] text-slate-500">Answer key: <code className="rounded bg-slate-100 px-1">{row.name}</code></span>
          </div>

          {error && <Notice tone="error">{error}</Notice>}

          <div className="flex justify-end gap-2">
            <Btn tone="ghost" onClick={close}>Cancel</Btn>
            <Btn busy={busy} onClick={save} disabled={!draft.label.trim()}>Save question</Btn>
          </div>
        </div>
      )}
    </div>
  );
};

const NewField: React.FC<{ formId: string; sections: string[]; onChanged: (message: string) => void }> = ({ formId, sections, onChanged }) => {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({ ...emptyDraft });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const add = async () => {
    setBusy(true);
    setError('');
    try {
      await adminApi(`/forms/${formId}/fields`, {
        method: 'POST',
        body: JSON.stringify({ ...draft, options: draft.options.split('\n').map((line) => line.trim()).filter(Boolean) }),
      });
      setDraft({ ...emptyDraft });
      setOpen(false);
      onChanged('Question added.');
    } catch (problem: any) {
      setError(problem.message);
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white p-3 text-sm font-semibold text-slate-600 transition hover:border-brand/60 hover:text-brand">
        <Plus className="h-4 w-4" /> Add question
      </button>
    );
  }

  const needsChoices = ['select', 'radio', 'checkbox'].includes(draft.type);

  return (
    <div className="rounded-xl border border-brand/50 bg-white p-3 shadow-soft">
      <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-brand">New question</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Question</label>
          <input autoFocus value={draft.label} onChange={(event) => setDraft({ ...draft, label: event.target.value })} placeholder="Full name" className={inputClass} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Answer type</label>
          <select value={draft.type} onChange={(event) => setDraft({ ...draft, type: event.target.value })} className={inputClass}>
            {TYPES.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Section</label>
          <input list="form-sections" value={draft.section} onChange={(event) => setDraft({ ...draft, section: event.target.value })} className={inputClass} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Help text</label>
          <input value={draft.help} onChange={(event) => setDraft({ ...draft, help: event.target.value })} placeholder="Optional" className={inputClass} />
        </div>
      </div>
      {needsChoices && (
        <div className="mt-3">
          <label className="mb-1 block text-xs font-semibold text-slate-600">Choices (one per line)</label>
          <textarea rows={3} value={draft.options} onChange={(event) => setDraft({ ...draft, options: event.target.value })} className={inputClass} />
        </div>
      )}
      <label className="mt-3 flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" checked={draft.required} onChange={(event) => setDraft({ ...draft, required: event.target.checked })}
          className="h-4 w-4 rounded border-slate-300 text-brand focus:ring-brand" />
        Required
      </label>
      {error && <div className="mt-2"><Notice tone="error">{error}</Notice></div>}
      <div className="mt-3 flex justify-end gap-2">
        <Btn tone="ghost" onClick={() => { setOpen(false); setError(''); }}>Cancel</Btn>
        <Btn busy={busy} onClick={add} disabled={!draft.label.trim()}>Add question</Btn>
      </div>
    </div>
  );
};

export const FormFields: React.FC<{ formId: string; fallbackTitle?: string }> = ({ formId, fallbackTitle }) => {
  const { data, loading, error, reload } = useAdminApi<{ data: any[]; form: any }>(`/forms/${formId}/fields`);
  const [openId, setOpenId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

  const changed = (message: string) => {
    setNotice(message);
    reload();
  };

  const move = async (index: number, direction: -1 | 1) => {
    const rows = [...(data?.data || [])];
    const target = index + direction;
    if (target < 0 || target >= rows.length) return;
    [rows[index], rows[target]] = [rows[target], rows[index]];
    try {
      await adminApi(`/forms/${formId}/fields/reorder`, { method: 'POST', body: JSON.stringify({ order: rows.map((row) => row.id) }) });
      reload();
    } catch (problem: any) {
      setNotice(problem.message);
    }
  };

  const form = data?.form;
  const fields = data?.data || [];
  const sections = [...new Set(fields.map((field: any) => field.section))] as string[];

  return (
    <>
      <PageTitle title={form ? `Form: ${form.title || fallbackTitle}` : 'Form fields'}
        subtitle="Build the form like a Google Form. The preview on the right matches the public page."
        actions={
          <>
            <Link to="/admin/forms" className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:border-brand/50 hover:text-brand" title="Title, description and confirmation text">
              Form settings
            </Link>
            {form?.id && (
              <Link to={`/admin/applications?formId=${form.id}`} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:border-brand/50 hover:text-brand">
                View responses
              </Link>
            )}
            {form?.slug && (
              <a href={`/forms/${form.slug}`} target="_blank" rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:border-brand/50 hover:text-brand">
                <ExternalLink className="h-4 w-4" /> Open form
              </a>
            )}
          </>
        } />

      {notice && <div className="mb-3"><Notice tone={/deleted|added|saved|duplicated/i.test(notice) ? 'success' : 'error'}>{notice}</Notice></div>}
      {error && <div className="mb-3"><Notice tone="error">{error}</Notice></div>}

      <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <div>
          <Panel>
            {loading && <Loading />}
            {data && (
              <div className="space-y-2 p-3">
                {fields.map((row: any, index: number) => (
                  <FieldCard key={row.id} formId={formId} row={row} allFields={fields} index={index} total={fields.length} sections={sections}
                    open={openId === row.id}
                    onOpen={() => setOpenId(row.id)}
                    onClose={() => setOpenId(null)}
                    onChanged={changed}
                    move={move} />
                ))}
                {fields.length === 0 && <EmptyRow text="No questions yet. Add the first one." />}
                <NewField formId={formId} sections={sections} onChanged={changed} />
              </div>
            )}
          </Panel>
          {data && (
            <p className="mt-3 text-xs text-slate-500">
              {form?.publish ? <Tag tone="green">Accepting submissions</Tag> : <Tag tone="amber">Closed</Tag>}
              <span className="ml-2">{fields.length} question{fields.length === 1 ? '' : 's'} · {sections.length} section{sections.length === 1 ? '' : 's'}. Change open/closed in Form settings.</span>
            </p>
          )}
        </div>

        <div className="lg:sticky lg:top-4 lg:self-start">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">Public preview</p>
          <FormPreview title={form?.title || fallbackTitle || ''} description={form?.description || ''} fields={fields} />
          <p className="mt-2 text-[11px] text-slate-500">Saved questions show here. Changes appear after you click Save question.</p>
        </div>
      </div>
    </>
  );
};
