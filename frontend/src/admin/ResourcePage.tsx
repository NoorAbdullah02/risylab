import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, ExternalLink, ListChecks, ScanLine, Pencil, Plus, Search, Trash2, Upload } from 'lucide-react';
import { adminApi, useAdminApi } from './api';
import { Field, Resource, statusTone } from './resources';
import { Btn, EmptyRow, Loading, Modal, Notice, PageTitle, Panel, Tag, Person } from './ui';
import { FormTemplates } from './FormTemplates';
import { formatDateTime } from '../lib/format';

const inputClass = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm transition hover:border-slate-300 focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10 focus:ring-4 focus:ring-brand/10';

const displayValue = (row: any, key: string) => {
  const value = row[key];
  if (value === true) return 'Yes';
  if (value === false || value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(value)) return formatDateTime(value);
  return String(value).replaceAll('_', ' ');
};

/* Times are stored in UTC; staff type and read them in UTC. */
const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;

const parseUtc = (value: any): Date | null => {
  const text = String(value || '').trim();
  if (!text) return null;
  const iso = text.includes('T') ? text : text.replace(' ', 'T');
  const date = new Date(/(Z|[+-]\d{2}:?\d{2})$/i.test(iso) ? iso : `${iso}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
};

const toInput = (field: Field, value: any) => {
  if (field.type === 'datetime') {
    const date = parseUtc(value);
    if (!date) return '';
    return new Date(date.getTime() + DHAKA_OFFSET_MS).toISOString().slice(0, 16);
  }
  if (field.type === 'bool') return !!value;
  return value ?? '';
};

const fromInput = (field: Field, value: any) => {
  if (field.type === 'datetime') {
    if (!value) return '';
    const local = new Date(`${value.length === 16 ? `${value}:00` : value}Z`);
    if (Number.isNaN(local.getTime())) return '';
    return new Date(local.getTime() - DHAKA_OFFSET_MS).toISOString().slice(0, 19) + 'Z';
  }
  return value;
};

const SpeakerPicker: React.FC<{ value: any; onChange: (value: any) => void }> = ({ value, onChange }) => {
  const speakers = useAdminApi<{ data: any[] }>('/speakers?limit=200');
  const [term, setTerm] = useState('');
  const chosen: string[] = Array.isArray(value) ? value : [];
  const rows = (speakers.data?.data || []).filter((row) => !term || `${row.name} ${row.organization}`.toLowerCase().includes(term.toLowerCase()));

  const toggle = (id: string) => onChange(chosen.includes(id) ? chosen.filter((item) => item !== id) : [...chosen, id]);

  return (
    <div className="rounded-xl border border-slate-200 p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold text-slate-500">{chosen.length} selected</p>
        <input value={term} onChange={(event) => setTerm(event.target.value)} placeholder="Search speakers"
          className="w-40 rounded-lg border border-slate-300 px-2 py-1 text-xs focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10" />
      </div>
      {speakers.loading && <p className="text-xs text-slate-500">Loading speakers…</p>}
      {!speakers.loading && rows.length === 0 && (
        <p className="text-xs text-slate-500">No speakers yet. Add people under Speakers, then come back here.</p>
      )}
      <div className="grid max-h-52 gap-1.5 overflow-y-auto sm:grid-cols-2">
        {rows.map((row) => {
          const on = chosen.includes(row.id);
          return (
            <button key={row.id} type="button" onClick={() => toggle(row.id)}
              className={`flex items-center gap-2 rounded-lg border px-2 py-2 text-left transition ${on ? 'border-brand bg-brand/5' : 'border-slate-200 hover:bg-slate-50'}`}>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-100 text-[10px] font-bold text-slate-500">
                {row.photoUrl ? <img src={row.photoUrl} alt="" className="h-full w-full object-cover" /> : row.name?.slice(0, 1)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-semibold text-slate-800">{row.name}</span>
                <span className="block truncate text-[10px] text-slate-500">{row.organization || row.title || 'Speaker'}</span>
              </span>
              <span className={`h-4 w-4 shrink-0 rounded-full border ${on ? 'border-brand bg-brand-strong' : 'border-slate-300'}`} />
            </button>
          );
        })}
      </div>
    </div>
  );
};

const SeriesPicker: React.FC<{ value: any; onChange: (value: any) => void }> = ({ value, onChange }) => {
  const series = useAdminApi<{ data: any[] }>('/series?limit=200');
  return (
    <select value={value || ''} onChange={(event) => onChange(event.target.value)} className={inputClass}>
      <option value="">Not part of a series</option>
      {(series.data?.data || []).map((row: any) => <option key={row.id} value={row.id}>{row.name}</option>)}
    </select>
  );
};

const FieldInput: React.FC<{ field: Field; value: any; onChange: (value: any) => void }> = ({ field, value, onChange }) => {
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  if (field.type === 'speakers') return <SpeakerPicker value={value} onChange={onChange} />;
  if (field.type === 'series') return <SeriesPicker value={value} onChange={onChange} />;

  const upload = async (file: File) => {
    setBusy(true);
    try {
      const body = new FormData();
      body.append('file', file);
      const result = await adminApi<{ data: { url: string } }>('/media', { method: 'POST', body });
      onChange(result.data.url);
    } catch (problem: any) {
      window.alert(problem.message);
    } finally {
      setBusy(false);
    }
  };

  if (field.type === 'bool') {
    return (
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" checked={!!value} onChange={(event) => onChange(event.target.checked)} className="h-4 w-4 rounded border-slate-300 text-brand focus:ring-brand" />
        {field.label}
      </label>
    );
  }

  return (
    <>
      {field.type === 'textarea' || field.type === 'rich' ? (
        <textarea rows={field.type === 'rich' ? 10 : 3} value={value} placeholder={field.placeholder}
          onChange={(event) => onChange(event.target.value)} className={inputClass} />
      ) : field.type === 'select' ? (
        <select value={value || ''} onChange={(event) => onChange(event.target.value)} className={inputClass}>
          <option value="">Choose…</option>
          {(field.options || []).map((option) => <option key={option} value={option}>{option.replaceAll('_', ' ')}</option>)}
        </select>
      ) : field.type === 'image' ? (
        <div className="flex items-center gap-2">
          <input value={value || ''} onChange={(event) => onChange(event.target.value)} placeholder="/media/... or https://..." className={inputClass} />
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; if (file) upload(file); }} />
          <Btn tone="ghost" busy={busy} onClick={() => fileRef.current?.click()}><Upload className="h-3.5 w-3.5" /> Upload</Btn>
        </div>
      ) : (
        <input type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : field.type === 'datetime' ? 'datetime-local' : 'text'}
          value={value} placeholder={field.placeholder} onChange={(event) => onChange(event.target.value)} className={inputClass} />
      )}
      {field.type === 'image' && value && <img src={value} alt="" className="mt-2 h-16 w-24 rounded border border-slate-200 object-cover" />}
    </>
  );
};

const Editor: React.FC<{ resource: Resource; row: any | null; onClose: () => void; onSaved: () => void }> = ({ resource, row, onClose, onSaved }) => {
  const [form, setForm] = useState<Record<string, any>>(() => {
    const initial: Record<string, any> = {};
    for (const field of resource.fields) initial[field.key] = toInput(field, row?.[field.key]);
    return initial;
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [details, setDetails] = useState<string[]>([]);

  const sections = useMemo(() => Array.from(new Set(resource.fields.map((field) => field.section || 'Details'))), [resource]);

  const save = async () => {
    setBusy(true);
    setError('');
    setDetails([]);
    try {
      const payload: Record<string, any> = {};
      for (const field of resource.fields) payload[field.key] = fromInput(field, form[field.key]);
      if (row) await adminApi(`/${resource.key}/${row.id}`, { method: 'PATCH', body: JSON.stringify(payload) });
      else await adminApi(`/${resource.key}`, { method: 'POST', body: JSON.stringify(payload) });
      onSaved();
      onClose();
    } catch (problem: any) {
      setError(problem.message);
      setDetails(problem.details || []);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={`${row ? 'Edit' : 'New'} ${resource.singular.toLowerCase()}`} onClose={onClose} wide>
      <div className="space-y-6">
        {sections.map((section) => (
          <div key={section}>
            <p className="mb-2 text-xs font-bold uppercase tracking-widest text-brand">{section}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {resource.fields.filter((field) => (field.section || 'Details') === section).map((field) => (
                <div key={field.key} className={field.full || field.type === 'bool' ? 'sm:col-span-2' : ''}>
                  {field.type !== 'bool' && (
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      {field.label}{field.required && <span className="text-brand"> *</span>}
                    </label>
                  )}
                  <FieldInput field={field} value={form[field.key]} onChange={(value) => setForm((current) => ({ ...current, [field.key]: value }))} />
                  {field.help && <p className="mt-1 text-[11px] text-slate-500">{field.help}</p>}
                </div>
              ))}
            </div>
          </div>
        ))}

        {error && <Notice tone="error">{error}{details.length > 0 && <ul className="mt-1 list-disc pl-4 text-xs">{details.map((detail) => <li key={detail}>{detail}</li>)}</ul>}</Notice>}

        <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
          <Btn tone="ghost" onClick={onClose}>Cancel</Btn>
          <Btn busy={busy} onClick={save}>{row ? 'Save changes' : `Create ${resource.singular.toLowerCase()}`}</Btn>
        </div>
      </div>
    </Modal>
  );
};

export const ResourcePage: React.FC<{ resource: Resource }> = ({ resource }) => {
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<any | null | undefined>(undefined);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => { setSearch(query); setPage(1); }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  // A member's position sits under their name, which keeps the wide table on one screen.
  const columns = resource.key === 'members' ? resource.columns.filter((column) => column.key !== 'position') : resource.columns;

  const params = new URLSearchParams({ page: String(page), limit: '20' });
  if (search) params.set('q', search);
  for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value);

  const { data, loading, error, reload } = useAdminApi<{ data: any[]; pagination: any }>(`/${resource.key}?${params}`);

  const remove = async (row: any) => {
    if (!window.confirm(`Delete this ${resource.singular.toLowerCase()}? This cannot be undone.`)) return;
    try {
      await adminApi(`/${resource.key}/${row.id}`, { method: 'DELETE' });
      setNotice('Record deleted.');
      reload();
    } catch (problem: any) {
      setNotice(problem.message);
    }
  };

  const downloadCard = async (row: any) => {
    try {
      const response = await fetch(`/api/admin/members/${row.id}/card`, {
        method: 'POST', credentials: 'same-origin',
        headers: { 'x-csrf-token': document.cookie.split('; ').find((part) => part.startsWith('risy_csrf='))?.split('=')[1] || '' },
      });
      if (!response.ok) throw new Error('The card could not be generated.');
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${row.memberNo || 'member-card'}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (problem: any) {
      setNotice(problem.message);
    }
  };

  return (
    <>
      <PageTitle title={resource.label} subtitle={resource.description}
        actions={<Btn onClick={() => setEditing(null)}><Plus className="h-4 w-4" /> New {resource.singular.toLowerCase()}</Btn>} />

      {notice && <div className="mb-3"><Notice tone={notice.includes('deleted') ? 'success' : 'error'}>{notice}</Notice></div>}

      {resource.key === 'forms' && <FormTemplates />}

      <Panel>
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Search ${resource.label.toLowerCase()}`}
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm transition hover:border-slate-300 focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10 focus:ring-4 focus:ring-brand/10" />
          </div>
          {(resource.filters || []).map((filter) => (
            <select key={filter.key} value={filters[filter.key] || ''}
              onChange={(event) => { setFilters({ ...filters, [filter.key]: event.target.value }); setPage(1); }}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 transition hover:border-slate-300 focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10 focus:ring-4 focus:ring-brand/10">
              <option value="">{filter.label}: all</option>
              {filter.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          ))}
        </div>

        {loading && <Loading />}
        {error && <div className="p-4"><Notice tone="error">{error}</Notice></div>}

        {!loading && data && (
          <>
          <ul className="divide-y divide-slate-100 sm:hidden">
            {data.data.map((row) => (
              <li key={row.id} className="p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{displayValue(row, resource.titleKey)}</p>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {resource.columns
                        .filter((column) => column.key !== resource.titleKey && !['status', 'publish', 'published'].includes(column.key))
                        .slice(0, 2)
                        .map((column) => `${column.label}: ${displayValue(row, column.key)}`)
                        .join(' · ')}
                    </p>
                  </div>
                  {resource.columns.some((column) => column.key === 'status') && (
                    <Tag tone={statusTone(row.status) as any}>{displayValue(row, 'status')}</Tag>
                  )}
                </div>
                <div className="mt-2 flex items-center gap-1">
                  {resource.publicPath && (
                    <a href={resource.publicPath(row)} target="_blank" rel="noreferrer" className="rounded-lg border border-slate-200 p-2 text-slate-500"><ExternalLink className="h-4 w-4" /></a>
                  )}
                  {resource.key === 'members' && (
                    <button type="button" onClick={() => downloadCard(row)} className="rounded-lg border border-slate-200 p-2 text-slate-500"><Download className="h-4 w-4" /></button>
                  )}
                  {resource.key === 'events' && (
                    <a href={`/admin/events/${row.id}/checkin`} title="Check-in" aria-label="Check-in" className="rounded-lg border border-slate-200 p-2 text-slate-500"><ScanLine className="h-4 w-4" /></a>
                  )}
                  {resource.key === 'forms' && (
                    <a href={`/admin/forms/${row.id}/fields`} title="Edit questions" aria-label="Edit questions" className="rounded-lg border border-slate-200 p-2 text-slate-500"><ListChecks className="h-4 w-4" /></a>
                  )}
                  <button type="button" onClick={() => setEditing(row)} className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 py-2.5 text-xs font-semibold text-slate-600"><Pencil className="h-3.5 w-3.5" /> Edit</button>
                  <button type="button" onClick={() => remove(row)} className="rounded-lg border border-slate-200 p-2 text-slate-500"><Trash2 className="h-4 w-4" /></button>
                </div>
              </li>
            ))}
            {data.data.length === 0 && <li><EmptyRow text={`No ${resource.label.toLowerCase()} found.`} /></li>}
          </ul>

          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/90 text-[11px] uppercase tracking-wide text-slate-500">
                <tr>
                  {columns.map((column) => <th key={column.key} className="whitespace-nowrap px-3 py-3 font-semibold">{column.label}</th>)}
                  <th className="sticky right-0 bg-[#111d3a] px-3 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.data.map((row) => (
                  <tr key={row.id} className="transition hover:bg-brand-soft/50">
                    {columns.map((column) => (
                      <td key={column.key} className="max-w-[320px] truncate px-3 py-3 text-slate-700">
                        {['status', 'publish', 'published', 'type'].includes(column.key)
                          ? <Tag tone={statusTone(row[column.key]) as any}>{displayValue(row, column.key)}</Tag>
                          : column.key === resource.titleKey && ['members', 'speakers', 'teams'].includes(resource.key)
                            ? <><Person name={displayValue(row, column.key)} photo={row.photoUrl} />{resource.key === 'members' && row.position && <span className="block truncate pl-[2.625rem] text-xs text-slate-500">{row.position}</span>}</>
                          : column.key.endsWith('At') || column.key.endsWith('On')
                            ? formatDateTime(row[column.key]) || '—'
                            : displayValue(row, column.key)}
                      </td>
                    ))}
                    <td className="sticky right-0 whitespace-nowrap bg-white px-3 py-3 text-right shadow-[-10px_0_14px_-12px_rgba(15,23,42,0.35)]">
                      {resource.publicPath && (
                        <a href={resource.publicPath(row)} target="_blank" rel="noreferrer" title="Open the public page"
                          className="inline-flex rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand"><ExternalLink className="h-4 w-4" /></a>
                      )}
                      {resource.key === 'members' && (
                        <button type="button" onClick={() => downloadCard(row)} title="Download member card"
                          className="inline-flex rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand"><Download className="h-4 w-4" /></button>
                      )}
                      {resource.key === 'events' && (
                        <a href={`/admin/events/${row.id}/checkin`} title="Check-in" aria-label="Check-in"
                          className="inline-flex rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand"><ScanLine className="h-4 w-4" /></a>
                      )}
                      {resource.key === 'forms' && (
                        <a href={`/admin/forms/${row.id}/fields`} title="Edit questions" aria-label="Edit questions"
                          className="inline-flex rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand"><ListChecks className="h-4 w-4" /></a>
                      )}
                      <button type="button" onClick={() => setEditing(row)} title="Edit"
                        className="inline-flex rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand"><Pencil className="h-4 w-4" /></button>
                      <button type="button" onClick={() => remove(row)} title="Delete"
                        className="inline-flex rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                    </td>
                  </tr>
                ))}
                {data.data.length === 0 && <tr><td colSpan={columns.length + 1}><EmptyRow text={`No ${resource.label.toLowerCase()} found.`} /></td></tr>}
              </tbody>
            </table>
          </div>
          </>
        )}

        {data?.pagination && data.pagination.pages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-200 px-3 py-3 text-xs text-slate-500">
            <span>Page {data.pagination.page} of {data.pagination.pages} · {data.pagination.total} records</span>
            <div className="flex gap-1">
              <Btn tone="ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Btn>
              <Btn tone="ghost" disabled={page >= data.pagination.pages} onClick={() => setPage(page + 1)}>Next</Btn>
            </div>
          </div>
        )}
      </Panel>

      {editing !== undefined && (
        <Editor resource={resource} row={editing} onClose={() => setEditing(undefined)} onSaved={() => { setNotice('Saved.'); reload(); }} />
      )}
    </>
  );
};
