import React, { useEffect, useState } from 'react';
import { Download, ExternalLink, FileBadge, Plus, RefreshCw, XCircle } from 'lucide-react';
import { adminApi, can, Me, useAdminApi } from './api';
import { downloadFile } from './download';
import { Btn, EmptyRow, Loading, Modal, Notice, PageTitle, Panel, Tag, Person } from './ui';
import { Link } from '../router';
import { formatDateTime, formatDate } from '../lib/format';
import { statusTone } from './resources';

const cookie = () => document.cookie.split('; ').find((part) => part.startsWith('risy_csrf='))?.split('=')[1] || '';


/* ---------------------------- applications --------------------------- */

const payTone = (status: string): any => (status === 'paid' ? 'green' : status === 'refunded' ? 'red' : 'amber');

export const Applications: React.FC<{ me: Me }> = ({ me }) => {
  const formIdFilter = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('formId') : null;
  const [status, setStatus] = useState(formIdFilter ? '' : 'pending');
  const [openId, setOpenId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const formMeta = useAdminApi<any>(formIdFilter ? `/forms/${formIdFilter}` : null);
  const list = useAdminApi<{ data: any[]; pagination: any }>(`/submissions?limit=50${formIdFilter ? `&formId=${formIdFilter}` : (status ? `&status=${status}` : '')}`);
  const detail = useAdminApi<any>(openId ? `/submissions/${openId}` : null);

  // Refresh automatically so new submissions appear without a manual reload.
  React.useEffect(() => {
    const timer = window.setInterval(() => list.reload(), 15000);
    return () => window.clearInterval(timer);
  }, [list]);

  const approve = async (row: any) => {
    setBusyId(row.id);
    setNotice('');
    try {
      await adminApi(`/submissions/${row.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'approved' }) });
      setNotice(`${row.applicantName || row.code} is approved and is now a member. Find the record under Members.`);
      list.reload();
    } catch (problem: any) {
      setNotice(`Could not approve: ${problem.message}`);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <PageTitle title={formIdFilter ? `Responses: ${formMeta.data?.data?.title || 'form'}` : 'Applications'}
        subtitle={formIdFilter ? 'Submitted answers for this form.' : 'A person becomes a member only after you approve the application. Approval creates the member record.'}
        actions={formIdFilter ? <Link to="/admin/forms" className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:border-brand/50 hover:text-brand">Back to forms</Link> : undefined} />
      {notice && <div className="mb-3"><Notice tone={notice.startsWith('Could not') ? 'error' : 'success'}>{notice}</Notice></div>}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {!formIdFilter && <div className="segmented" role="group" aria-label="Filter by status">{['pending', 'under_review', 'shortlisted', 'approved', 'rejected', ''].map((value) => (
          <button key={value || 'all'} type="button" onClick={() => setStatus(value)} aria-pressed={status === value}>
            {value ? value.replaceAll('_', ' ') : 'All'}
          </button>
        ))}</div>}
        <Btn tone="ghost" onClick={list.reload}><RefreshCw className="h-3.5 w-3.5" /> Refresh</Btn>
      </div>

      <Panel>
        {list.loading && <Loading />}
        {list.error && <div className="p-4"><Notice tone="error">{list.error}</Notice></div>}
        {list.data && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm [&_td]:!px-2 [&_th]:!px-2">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
                <tr>{['Code', 'Applicant', 'Status', 'Received'].map((head) => <th key={head} className="px-3 py-2.5 font-semibold">{head}</th>)}<th /></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {list.data.data.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2.5"><span className="code-chip">{row.code}</span></td>
                    <td className="px-3 py-2.5"><Person name={row.applicantName} /><span className="block pl-[2.625rem] text-xs text-slate-500">{row.applicantEmail}</span>
                      {!formIdFilter && <span className="block pl-[2.625rem] text-xs font-semibold text-slate-600">{row.formTitle}</span>}</td>
                    <td className="px-3 py-2.5"><Tag tone={statusTone(row.status) as any}>{row.status.replaceAll('_', ' ')}</Tag>
                      {row.amount > 0 && <span className="mt-1 block"><Tag tone={payTone(row.paymentStatus)}>৳{row.amount} {row.paymentStatus === 'pending' ? 'to check' : row.paymentStatus}</Tag></span>}</td>
                    <td className="px-3 py-2.5 text-xs text-slate-500">{formatDateTime(row.createdAt)}</td>
                    <td className="px-3 py-2.5 text-right">
                      <div className="flex justify-end gap-1.5">
                        {can(me, 'applications.review') && row.formCategory === 'membership' && !row.memberId && ['pending', 'under_review', 'shortlisted'].includes(row.status) && (
                          <Btn tone="primary" busy={busyId === row.id} onClick={() => approve(row)}>Approve</Btn>
                        )}
                        <Btn tone="ghost" onClick={() => setOpenId(row.id)}>Open</Btn>
                      </div>
                    </td>
                  </tr>
                ))}
                {list.data.data.length === 0 && <tr><td colSpan={5}><EmptyRow text="No applications with this status." /></td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {openId && detail.data?.data && (
        <ApplicationModal
          application={detail.data.data}
          canReview={can(me, 'applications.review')}
          onClose={() => setOpenId(null)}
          onSaved={() => { detail.reload(); list.reload(); }}
        />
      )}
    </>
  );
};

const ApplicationModal: React.FC<{ application: any; canReview: boolean; onClose: () => void; onSaved: () => void }> = ({ application, canReview, onClose, onSaved }) => {
  const [status, setStatus] = useState(application.status);
  const [note, setNote] = useState(application.reviewNote || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');

  const answers = application.data || {};
  const labels = Object.fromEntries((application.fields || []).map((field: any) => [field.name, field.label]));

  const markPayment = async (paymentStatus: string) => {
    setBusy(true);
    setError('');
    try {
      await adminApi(`/submissions/${application.id}/payment`, { method: 'PATCH', body: JSON.stringify({ paymentStatus }) });
      setSaved(paymentStatus === 'paid' ? 'Marked paid. A confirmation email was queued.' : 'Payment updated.');
      onSaved();
    } catch (problem: any) {
      setError(problem.message);
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    setBusy(true);
    setError('');
    try {
      await adminApi(`/submissions/${application.id}`, { method: 'PATCH', body: JSON.stringify({ status, note }) });
      setSaved('Saved. A notification email was queued.');
      onSaved();
    } catch (problem: any) {
      setError(problem.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={`${application.code} · ${application.formTitle}`} onClose={onClose} wide>
      <div className="mb-4 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
        <p><span className="font-semibold">{application.applicantName}</span> · {application.applicantEmail}</p>
        <p>Received {formatDateTime(application.createdAt)}</p>
      </div>

      {application.amount > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-slate-700">
          <div className="mr-auto">
            <p className="font-semibold">৳{application.amount} by {application.paymentMethod} <Tag tone={payTone(application.paymentStatus)}>{application.paymentStatus}</Tag></p>
            <p className="text-xs">From {application.paymentSender} · TrxID <code className="font-mono font-bold">{application.paymentRef}</code></p>
          </div>
          {canReview && application.paymentStatus !== 'paid' && <Btn busy={busy} onClick={() => markPayment('paid')}>Mark paid</Btn>}
          {canReview && application.paymentStatus === 'paid' && <Btn tone="ghost" busy={busy} onClick={() => markPayment('refunded')}>Mark refunded</Btn>}
        </div>
      )}

      <div className="space-y-3">
        {Object.entries(answers).map(([key, value]) => (
          <div key={key} className="rounded-lg border border-slate-200 p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{labels[key] || key.replaceAll('_', ' ')}</p>
            {typeof value === 'string' && /^(\/media\/|https?:\/\/)/.test(value) && /photo|image|picture/i.test(key) ? (
              <a href={value} target="_blank" rel="noreferrer" className="mt-1.5 inline-block">
                <img src={value} alt="Applicant photo" className="h-24 w-24 rounded-xl object-cover ring-1 ring-slate-200 transition hover:ring-brand" />
              </a>
            ) : (
              <p className="mt-0.5 text-sm text-slate-800">{Array.isArray(value) ? value.join(', ') : value === true ? 'Yes' : String(value || '—')}</p>
            )}
          </div>
        ))}
      </div>

      {canReview && (
        <div className="mt-5 grid gap-3 border-t border-slate-200 pt-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Decision</label>
            <select value={status} onChange={(event) => setStatus(event.target.value)} className="w-full rounded-lg border border-slate-300 px-2.5 py-2.5 text-sm">
              {['pending', 'under_review', 'shortlisted', 'approved', 'rejected'].map((value) => <option key={value} value={value}>{value.replaceAll('_', ' ')}</option>)}
            </select>
            {application.formCategory === 'membership' && <p className="mt-1 text-[11px] text-slate-500">Approval creates a member record with an ID and a card.</p>}
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Internal note</label>
            <textarea rows={3} value={note} onChange={(event) => setNote(event.target.value)} className="w-full rounded-lg border border-slate-300 px-2.5 py-2.5 text-sm" />
          </div>
        </div>
      )}

      {error && <div className="mt-3"><Notice tone="error">{error}</Notice></div>}
      {saved && <div className="mt-3"><Notice tone="success">{saved}</Notice></div>}

      <div className="mt-4 flex justify-end gap-2 border-t border-slate-200 pt-4">
        <Btn tone="ghost" onClick={onClose}>Close</Btn>
        {canReview && <Btn busy={busy} onClick={save}>Save decision</Btn>}
      </div>
    </Modal>
  );
};

/* ---------------------------- certificates --------------------------- */

export const Certificates: React.FC<{ me: Me }> = ({ me }) => {
  const { data, loading, error, reload } = useAdminApi<{ data: any[]; templates: any[] }>('/certificates');
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState('');

  return (
    <>
      <PageTitle title="Certificates" subtitle="Issue, download and revoke certificates. Each certificate has a QR check on the public site."
        actions={<Btn onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Issue certificate</Btn>} />
      {notice && <div className="mb-3"><Notice tone={notice.startsWith('Could') ? 'error' : 'success'}>{notice}</Notice></div>}
      <Panel>
        {loading && <Loading />}
        {error && <div className="p-4"><Notice tone="error">{error}</Notice></div>}
        {data && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm [&_td]:!px-2 [&_th]:!px-2">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
                <tr>{['Certificate ID', 'Recipient', 'Title', 'Type', 'Issued', 'Status', ''].map((head) => <th key={head} className="px-3 py-2.5 font-semibold">{head}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.data.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2.5"><span className="code-chip">{row.certNo}</span></td>
                    <td className="px-3 py-2.5"><Person name={row.recipientName} /></td>
                    <td className="max-w-[280px] truncate px-3 py-2.5 text-slate-600">{row.title}</td>
                    <td className="px-3 py-2.5 text-xs capitalize">{row.type}</td>
                    <td className="px-3 py-2.5 text-xs">{formatDate(row.issuedOn)}</td>
                    <td className="px-3 py-2.5"><Tag tone={statusTone(row.status) as any}>{row.status}</Tag></td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right">
                      <a href={`/verify/certificate/${row.certNo}`} target="_blank" rel="noreferrer" className="inline-flex p-1.5 text-slate-400 hover:text-brand" title="Verify"><ExternalLink className="h-4 w-4" /></a>
                      {row.status === 'valid' && (
                        <>
                          <button type="button" title="Download PDF" className="inline-flex p-1.5 text-slate-400 hover:text-brand"
                            onClick={async () => {
                              try { await downloadFile(`/certificates/${row.id}/pdf`, 'GET', `${row.certNo}.pdf`); }
                              catch (problem: any) { setNotice(problem.message); }
                            }}><Download className="h-4 w-4" /></button>
                          {can(me, 'certificates.revoke') && (
                            <button type="button" title="Revoke" className="inline-flex p-1.5 text-slate-400 hover:text-red-600"
                              onClick={async () => {
                                const reason = window.prompt('Reason for revoking this certificate?');
                                if (!reason) return;
                                try {
                                  await adminApi(`/certificates/${row.id}/revoke`, { method: 'POST', body: JSON.stringify({ reason }) });
                                  setNotice('Certificate revoked.');
                                  reload();
                                } catch (problem: any) { setNotice(problem.message); }
                              }}><XCircle className="h-4 w-4" /></button>
                          )}
                        </>
                      )}
                    </td>
                  </tr>
                ))}
                {data.data.length === 0 && <tr><td colSpan={7}><EmptyRow text="No certificates yet." /></td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {open && <IssueCertificate onClose={() => setOpen(false)} onSaved={(message) => { setOpen(false); setNotice(message); reload(); }} />}
    </>
  );
};

const IssueCertificate: React.FC<{ onClose: () => void; onSaved: (message: string) => void }> = ({ onClose, onSaved }) => {
  const options = useAdminApi<any>('/options');
  const [form, setForm] = useState({
    recipientName: '', recipientEmail: '', title: '', type: 'participation',
    memberId: '', eventId: '', webinarId: '', signatory: '', signatoryTitle: '', issuedOn: '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const issue = async () => {
    setBusy(true);
    setError('');
    try {
      const result = await adminApi<{ data: any }>('/certificates', { method: 'POST', body: JSON.stringify(form) });
      onSaved(`Certificate ${result.data.certNo} issued.`);
    } catch (problem: any) {
      setError(problem.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="Issue a certificate" onClose={onClose} wide>
      <div className="grid gap-3 sm:grid-cols-2">
        {[
          ['recipientName', 'Recipient name *'], ['recipientEmail', 'Recipient email'],
          ['title', 'Certificate title *'], ['issuedOn', 'Issue date'],
          ['signatory', 'Signatory'], ['signatoryTitle', 'Signatory title'],
        ].map(([key, label]) => (
          <div key={key}>
            <label className="mb-1 block text-xs font-semibold text-slate-600">{label}</label>
            <input value={(form as any)[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })}
              type={key === 'issuedOn' ? 'date' : 'text'}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-2.5 text-sm" />
          </div>
        ))}
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Type</label>
          <select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })} className="w-full rounded-lg border border-slate-300 px-2.5 py-2.5 text-sm">
            {['participation', 'completion', 'appreciation', 'winner', 'speaker'].map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Member (optional)</label>
          <select value={form.memberId} onChange={(event) => setForm({ ...form, memberId: event.target.value })} className="w-full rounded-lg border border-slate-300 px-2.5 py-2.5 text-sm">
            <option value="">—</option>
            {(options.data?.members || []).map((member: any) => <option key={member.id} value={member.id}>{member.name}</option>)}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Event (optional)</label>
          <select value={form.eventId} onChange={(event) => setForm({ ...form, eventId: event.target.value })} className="w-full rounded-lg border border-slate-300 px-2.5 py-2.5 text-sm">
            <option value="">—</option>
            {(options.data?.events || []).map((event: any) => <option key={event.id} value={event.id}>{event.title}</option>)}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Webinar (optional)</label>
          <select value={form.webinarId} onChange={(event) => setForm({ ...form, webinarId: event.target.value })} className="w-full rounded-lg border border-slate-300 px-2.5 py-2.5 text-sm">
            <option value="">—</option>
            {(options.data?.webinars || []).map((webinar: any) => <option key={webinar.id} value={webinar.id}>{webinar.title}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="mt-3"><Notice tone="error">{error}</Notice></div>}
      <div className="mt-4 flex justify-end gap-2 border-t border-slate-200 pt-4">
        <Btn tone="ghost" onClick={onClose}>Cancel</Btn>
        <Btn busy={busy} onClick={issue}><FileBadge className="h-4 w-4" /> Issue</Btn>
      </div>
    </Modal>
  );
};

/* --------------------------- registrations --------------------------- */

export const Registrations: React.FC = () => {
  const [kind, setKind] = useState<'webinar' | 'event'>('webinar');
  const { data, loading, error, reload } = useAdminApi<{ data: any[] }>(`/registrations?kind=${kind}`, [kind]);
  const [query, setQuery] = useState('');
  const [payment, setPayment] = useState<'all' | 'pending' | 'paid' | 'free'>('all');
  // The list refreshes itself, so selection is reset only when the view changes.
  React.useEffect(() => { setSelected(new Set()); }, [kind, payment, query]);

  const all: any[] = (data as any)?.kind === kind ? data!.data : [];
  const needle = query.trim().toLowerCase();
  const rows = all.filter((row) =>
    (kind === 'event' || payment === 'all' || row.paymentStatus === payment)
    && (!needle || [row.name, row.email, row.eventTitle, row.paymentRef].some((value) => String(value || '').toLowerCase().includes(needle))));
  const pending = all.filter((row) => row.paymentStatus === 'pending' && row.status !== 'cancelled');
  const collected = all.filter((row) => row.paymentStatus === 'paid').reduce((sum, row) => sum + Number(row.amount || 0), 0);
  const stats = [
    { label: 'Registrations', value: all.length },
    { label: 'Attended', value: all.filter((row) => row.status === 'attended').length },
    ...(kind === 'webinar' ? [
      { label: 'Payments to verify', value: pending.length },
      { label: 'Collected', value: `৳${collected.toLocaleString('en-US')}` },
    ] : []),
  ];

  // Refresh automatically so new registrations show up without a manual reload.
  React.useEffect(() => {
    const timer = window.setInterval(() => reload(), 15000);
    return () => window.clearInterval(timer);
  }, [reload]);

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const toggle = (id: string) => setSelected((current) => {
    const next = new Set(current);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });
  const toggleAll = () => setSelected((current) => {
    if (current.size === rows.length) return new Set();
    return new Set(rows.map((row) => row.id));
  });
  const bulkUpdate = async (status: 'attended' | 'registered') => {
    if (selected.size === 0) return;
    try {
      await adminApi(`/registrations/${kind}/bulk`, { method: 'PATCH', body: JSON.stringify({ ids: [...selected], status }) });
      setSelected(new Set());
      reload();
    } catch (problem: any) {
      window.alert(problem.message);
    }
  };

  const update = async (row: any, status: string, paymentStatus?: string) => {
    if (paymentStatus === 'paid' && !window.confirm(`Mark ৳${row.amount} from ${row.name} as paid?\nTransaction: ${row.paymentRef || 'none given'}\n\nA confirmation email with the join link is sent.`)) return;
    try {
      await adminApi(`/registrations/${kind}/${row.id}`, { method: 'PATCH', body: JSON.stringify({ status, ...(paymentStatus ? { paymentStatus } : {}) }) });
      reload();
    } catch (problem: any) {
      window.alert(problem.message);
    }
  };

  return (
    <>
      <PageTitle title="Registrations" subtitle="People registered for webinars and events, with attendance marks." />
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {(['webinar', 'event'] as const).map((value) => (
          <button key={value} type="button" onClick={() => setKind(value)}
            className={`rounded-full border px-3 py-2 text-xs font-semibold capitalize ${kind === value ? 'border-brand bg-brand-strong text-white' : 'border-slate-300 bg-white text-slate-600'}`}>{value}s</button>
        ))}
        {selected.size > 0 && (
          <>
            <span className="text-xs text-slate-500">{selected.size} selected</span>
            <Btn tone="ghost" onClick={() => bulkUpdate('attended')}>Mark attended</Btn>
            <Btn tone="ghost" onClick={() => bulkUpdate('registered')}>Mark registered</Btn>
          </>
        )}
      </div>
      <div className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((stat) => (
          <Panel key={stat.label} className="stat-tile p-3.5">
            <p className="text-xl font-black leading-none tabular-nums text-slate-900">{stat.value}</p>
            <p className="mt-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">{stat.label}</p>
          </Panel>
        ))}
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Search registrations"
          placeholder="Search name, email, session or transaction ID"
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm sm:max-w-xs" />
        {kind === 'webinar' && (['all', 'pending', 'paid', 'free'] as const).map((value) => (
          <button key={value} type="button" onClick={() => setPayment(value)} aria-pressed={payment === value} className="chip">{value}</button>
        ))}
      </div>
      <Panel>
        {loading && !all.length && <Loading />}
        {error && <div className="p-4"><Notice tone="error">{error}</Notice></div>}
        {data && (
          <>
          <ul className="divide-y divide-slate-100 sm:hidden">
            {rows.map((row) => (
              <li key={row.id} className="p-3">
                <div className="flex items-start justify-between gap-2">
                  <input type="checkbox" checked={selected.has(row.id)} onChange={() => toggle(row.id)} className="mt-1" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{row.name}</p>
                    <p className="truncate text-xs text-slate-500">{row.email}</p>
                    <p className="mt-0.5 truncate text-[11px] text-slate-400">{row.eventTitle}</p>
                  </div>
                  <Tag tone={statusTone(row.status) as any}>{row.status.replaceAll('_', ' ')}</Tag>
                </div>
                {kind === 'webinar' && (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {row.paymentStatus === 'pending' ? (
                      <>
                        <Tag tone="amber">৳{row.amount} pending</Tag>
                        <Btn tone="ghost" className="whitespace-nowrap" onClick={() => update(row, row.status, 'paid')}>Mark paid</Btn>
                      </>
                    ) : row.paymentStatus === 'paid' ? (
                      <Tag tone="green">৳{row.amount} paid</Tag>
                    ) : (
                      <span className="text-[11px] text-slate-400">Free</span>
                    )}
                    {row.paymentRef && <span className="font-mono text-[10px] text-slate-400">{row.paymentRef}</span>}
                  </div>
                )}
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-400">{formatDateTime(row.createdAt)}</span>
                  <Btn tone="ghost" onClick={() => update(row, row.status === 'attended' ? 'registered' : 'attended')}>
                    {row.status === 'attended' ? 'Undo' : 'Attended'}
                  </Btn>
                </div>
              </li>
            ))}
            {rows.length === 0 && <li><EmptyRow text={all.length ? 'Nothing matches this filter.' : 'No registrations yet.'} /></li>}
          </ul>

          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full min-w-[720px] text-left text-sm [&_td]:!px-2 [&_th]:!px-2">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-3 py-2.5 font-semibold"><input type="checkbox" checked={rows.length > 0 && selected.size === rows.length} onChange={toggleAll} /></th>
                  {['Session', 'Name', 'Status', ...(kind === 'webinar' ? ['Payment'] : []), 'Registered', 'Mark'].map((head) => <th key={head} className="px-3 py-2.5 font-semibold">{head}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => (
                  <tr key={row.id} className="transition hover:bg-slate-50/70">
                    <td className="px-3 py-2.5"><input type="checkbox" checked={selected.has(row.id)} onChange={() => toggle(row.id)} /></td>
                    <td className="max-w-[240px] truncate px-3 py-2.5">{row.eventTitle}</td>
                    <td className="whitespace-nowrap px-3 py-2.5"><Person name={row.name} /><span className="block pl-[2.625rem] text-xs text-slate-500">{row.email}</span></td>
                    <td className="px-3 py-2.5"><Tag tone={statusTone(row.status) as any}>{row.status.replaceAll('_', ' ')}</Tag></td>
                    {kind === 'webinar' && (
                      <td className="px-3 py-2.5">
                        {row.paymentStatus === 'pending' ? (
                          <div className="flex items-center gap-1.5">
                            <Tag tone="amber">৳{row.amount} pending</Tag>
                            <Btn tone="ghost" className="whitespace-nowrap" onClick={() => update(row, row.status, 'paid')}>Mark paid</Btn>
                          </div>
                        ) : row.paymentStatus === 'paid' ? (
                          <Tag tone="green">৳{row.amount} paid</Tag>
                        ) : (
                          <span className="text-xs text-slate-400">Free</span>
                        )}
                        {row.paymentRef && <p className="mt-0.5 font-mono text-[10px] text-slate-400">{row.paymentRef}</p>}
                      </td>
                    )}
                    <td className="px-3 py-2.5 text-xs text-slate-500">{formatDateTime(row.createdAt)}</td>
                    <td className="px-3 py-2.5"><Btn tone="ghost" onClick={() => update(row, row.status === 'attended' ? 'registered' : 'attended')}>{row.status === 'attended' ? 'Undo' : 'Attended'}</Btn></td>
                  </tr>
                ))}
                {rows.length === 0 && <tr><td colSpan={7}><EmptyRow text={all.length ? 'Nothing matches this filter.' : 'No registrations yet.'} /></td></tr>}
              </tbody>
            </table>
          </div>
          </>
        )}
      </Panel>
    </>
  );
};

/* ----------------------------- analytics ----------------------------- */

export const Analytics: React.FC = () => {
  const [days, setDays] = useState(30);
  const { data, loading, error } = useAdminApi<any>(`/analytics?days=${days}`, [days]);
  const chat = useAdminApi<any>('/chat/stats');

  const rows = data?.daily || [];
  const max = Math.max(1, ...rows.map((row: any) => row.views));
  const daysFilled = React.useMemo(() => {
    const out: { day: string; views: number }[] = [];
    for (let i = days - 1; i >= 0; i -= 1) {
      const day = new Date(Date.now() - i * 86_400_000).toISOString().slice(0, 10);
      out.push({ day, views: rows.find((row: any) => row.day === day)?.views || 0 });
    }
    return out;
  }, [rows, days]);

  return (
    <>
      <PageTitle title="Analytics" subtitle="Page views, top pages and membership status."
        actions={
          <>
            <select value={days} onChange={(event) => setDays(Number(event.target.value))} className="rounded-lg border border-slate-300 px-2 py-2.5 text-sm">
              <option value={7}>7 days</option><option value={30}>30 days</option><option value={90}>90 days</option>
            </select>
            <a href="/api/admin/analytics/export" className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-700 hover:border-brand">Export CSV</a>
          </>
        } />
      {loading && <Loading />}
      {error && <Notice tone="error">{error}</Notice>}
      {data && (
        <div className="grid gap-4 lg:grid-cols-3">
          <Panel className="p-5 lg:col-span-2">
            <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Page views per day</p>
            <div className="mt-4 flex h-44 items-end gap-1">
              {daysFilled.map((row) => (
                <div key={row.day} className="group relative flex-1" title={`${row.day}: ${row.views}`}>
                  <div className="w-full rounded-t bg-brand/80 transition group-hover:bg-brand" style={{ height: `${Math.max(2, (row.views / max) * 160)}px` }} />
                </div>
              ))}
            </div>
            <div className="mt-2 flex justify-between text-[11px] text-slate-400">
              <span>{daysFilled[0]?.day}</span><span>{daysFilled[daysFilled.length - 1]?.day}</span>
            </div>
          </Panel>
          <Panel className="p-5">
            <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Members by status</p>
            <ul className="mt-3 space-y-2 text-sm">
              {(data.membersByStatus || []).map((row: any) => (
                <li key={row.status} className="flex items-center justify-between"><span className="capitalize text-slate-600">{row.status}</span><Tag tone={statusTone(row.status) as any}>{row.n}</Tag></li>
              ))}
            </ul>
            <p className="mt-5 text-xs font-bold uppercase tracking-widest text-slate-500">Registrations</p>
            <ul className="mt-2 space-y-1 text-sm text-slate-600">
              {(data.registrations || []).map((row: any) => <li key={row.kind} className="flex justify-between capitalize">{row.kind}<span className="font-semibold">{row.n}</span></li>)}
            </ul>
          </Panel>
          <Panel className="p-5 lg:col-span-3">
            <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Top pages</p>
            {(data.topPages || []).length === 0 ? <p className="mt-3 text-sm text-slate-500">No page views recorded yet. Views are recorded by the public site tracker.</p> : (
              <ul className="mt-3 divide-y divide-slate-100 text-sm">
                {data.topPages.map((row: any) => (
                  <li key={row.path} className="flex items-center justify-between py-2"><span className="font-mono text-xs text-slate-600">{row.path}</span><span className="font-semibold">{row.views}</span></li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      )}

      <Panel className="mt-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Assistant</p>
          <span className="text-[11px] text-slate-400">Questions asked in the site chatbot, and how the answers landed.</span>
        </div>

        {chat.loading && <div className="mt-4"><Loading /></div>}
        {chat.error && <div className="mt-4"><Notice tone="error">{chat.error}</Notice></div>}

        {chat.data && (
          <>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {[
                { label: 'Questions', value: String(chat.data.total ?? 0), hint: `${chat.data.today ?? 0} today`, wide: false },
                { label: 'Answered by AI', value: `${chat.data.aiShare ?? 0}%`, hint: 'the rest come from site rules', wide: false },
                {
                  label: 'Marked helpful',
                  value: chat.data.feedback?.ratio === null || chat.data.feedback?.ratio === undefined ? '—' : `${chat.data.feedback.ratio}%`,
                  hint: `${chat.data.feedback?.up ?? 0} up · ${chat.data.feedback?.down ?? 0} down`,
                  wide: false,
                },
                { label: 'Average reply', value: chat.data.avgMs ? `${(chat.data.avgMs / 1000).toFixed(1)}s` : '—', hint: 'model round trip', wide: false },
                { label: 'Most common page', value: chat.data.pages?.[0]?.[0] || '—', hint: `${chat.data.pages?.[0]?.[1] ?? 0} questions`, wide: true },
              ].map((tile) => (
                <div key={tile.label} className={`rounded-xl border border-slate-200/70 bg-slate-50/60 p-3 ${tile.wide ? 'sm:col-span-2 lg:col-span-1' : ''}`}>
                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{tile.label}</p>
                  <p className={`mt-1.5 font-black tabular-nums text-slate-900 ${tile.wide ? 'truncate text-base' : 'text-2xl leading-none'}`}>{tile.value}</p>
                  <p className="mt-1 truncate text-[11px] text-slate-500">{tile.hint}</p>
                </div>
              ))}
            </div>

            <div className="mt-5 grid gap-5 lg:grid-cols-2">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Last 7 days</p>
                {(chat.data.last7Days || []).length === 0 ? (
                  <p className="mt-3 text-sm text-slate-500">No questions recorded yet. They appear here as soon as a visitor uses the assistant.</p>
                ) : (
                  <div className="mt-3 flex h-24 items-end gap-1.5">
                    {chat.data.last7Days.map(([day, n]: [string, number]) => {
                      const peak = Math.max(1, ...chat.data.last7Days.map((row: [string, number]) => row[1]));
                      return (
                        <div key={day} className="flex flex-1 flex-col items-center gap-1" title={`${day}: ${n}`}>
                          <span className="text-[10px] font-semibold text-slate-500">{n}</span>
                          <div className="w-full rounded-t bg-gradient-to-t from-brand to-brand-strong/70" style={{ height: `${Math.max(4, (n / peak) * 56)}px` }} />
                          <span className="text-[9px] text-slate-400">{day.slice(5)}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Top questions</p>
                {(chat.data.topQuestions || []).length === 0 ? (
                  <p className="mt-3 text-sm text-slate-500">Nothing yet.</p>
                ) : (
                  <ul className="mt-2 divide-y divide-slate-100 text-sm">
                    {chat.data.topQuestions.map((row: any) => (
                      <li key={row.question} className="flex items-start justify-between gap-3 py-2">
                        <span className="min-w-0 flex-1 truncate text-slate-700" title={row.question}>{row.question}</span>
                        <span className="flex shrink-0 items-center gap-1.5">
                          <span className="rounded-md bg-violet-50 px-1.5 py-0.5 text-[10px] font-bold text-violet-700" title="answered by the AI model">{row.sources?.ai ?? 0} AI</span>
                          <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700" title="answered from live site data">{row.sources?.rules ?? 0} rules</span>
                          <span className="w-6 text-right font-bold tabular-nums text-slate-900">{row.count}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </>
        )}
      </Panel>
    </>
  );
};

/* ------------------------- messages & lists -------------------------- */

export const Contacts: React.FC = () => {
  const { data, loading, error, reload } = useAdminApi<{ data: any[] }>('/contacts');
  return (
    <>
      <PageTitle title="Messages" subtitle="Contact form messages. Mark them as read, replied or archived." />
      <Panel>
        {loading && <Loading />}
        {error && <div className="p-4"><Notice tone="error">{error}</Notice></div>}
        <div className="divide-y divide-slate-100">
          {(data?.data || []).map((row) => (
            <div key={row.id} className="p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-slate-900">{row.subject || '(no subject)'}</p>
                <Tag tone={row.status === 'new' ? 'amber' : 'gray'}>{row.status}</Tag>
              </div>
              <p className="text-xs text-slate-500">{row.name} · {row.email} · {formatDateTime(row.createdAt)}</p>
              <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{row.message}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <a href={`mailto:${row.email}?subject=Re: ${encodeURIComponent(row.subject || 'RisyLab')}`} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-brand">Reply by email</a>
                {['read', 'replied', 'archived'].map((status) => (
                  <button key={status} type="button" onClick={async () => { await adminApi(`/contacts/${row.id}`, { method: 'PATCH', body: JSON.stringify({ status }) }); reload(); }}
                    className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs text-slate-500 hover:border-brand">{status}</button>
                ))}
              </div>
            </div>
          ))}
          {(data?.data || []).length === 0 && <EmptyRow text="No messages yet." />}
        </div>
      </Panel>
    </>
  );
};

export const Newsletter: React.FC = () => {
  const { data, loading, error } = useAdminApi<{ data: any[] }>('/newsletter');
  const [copied, setCopied] = useState('');
  const rows = data?.data || [];
  const confirmed = rows.filter((row) => row.status === 'confirmed').length;
  const pending = rows.filter((row) => row.status === 'pending').length;

  const copyEmails = async () => {
    const list = rows.filter((row) => row.status === 'confirmed').map((row) => row.email).join(', ');
    if (!list) { setCopied('No confirmed subscriber yet.'); return; }
    try {
      await navigator.clipboard.writeText(list);
      setCopied(`${rows.filter((row) => row.status === 'confirmed').length} email addresses copied.`);
    } catch {
      setCopied('The browser blocked the clipboard. Select the addresses by hand.');
    }
  };

  return (
    <>
      <PageTitle title="Newsletter" subtitle="Subscribers and their confirmation status."
        actions={<Btn tone="ghost" onClick={copyEmails}>Copy confirmed emails</Btn>} />

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        {[['Total', rows.length], ['Confirmed', confirmed], ['Pending', pending]].map(([label, value]) => (
          <Panel key={String(label)} className="p-4">
            <p className="text-2xl font-black tabular-nums text-slate-900">{String(value)}</p>
            <p className="text-xs uppercase tracking-wide text-slate-500">{String(label)}</p>
          </Panel>
        ))}
      </div>

      {copied && <div className="mb-3"><Notice tone="success">{copied}</Notice></div>}

      <Panel>
        {loading && <Loading />}
        {error && <div className="p-4"><Notice tone="error">{error}</Notice></div>}

        <ul className="divide-y divide-slate-100 sm:hidden">
          {rows.map((row) => (
            <li key={row.id} className="p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">{row.email}</p>
                  <p className="truncate text-xs text-slate-500">{row.name || 'No name'} · {row.source}</p>
                </div>
                <Tag tone={statusTone(row.status) as any}>{row.status}</Tag>
              </div>
              <p className="mt-1 text-[11px] text-slate-400">{formatDateTime(row.createdAt)}</p>
            </li>
          ))}
          {rows.length === 0 && <li><EmptyRow text="No subscribers yet." /></li>}
        </ul>

        <div className="hidden overflow-x-auto sm:block"><table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
            <tr>{['Email', 'Name', 'Status', 'Source', 'Joined'].map((head) => <th key={head} className="px-3 py-2.5 font-semibold">{head}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => (
              <tr key={row.id}><td className="px-3 py-2.5">{row.email}</td><td className="px-3 py-2.5">{row.name || '—'}</td>
                <td className="px-3 py-2.5"><Tag tone={statusTone(row.status) as any}>{row.status}</Tag></td>
                <td className="px-3 py-2.5 text-xs text-slate-500">{row.source}</td><td className="px-3 py-2.5 text-xs text-slate-500">{formatDateTime(row.createdAt)}</td></tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={5}><EmptyRow text="No subscribers yet." /></td></tr>}
          </tbody>
        </table></div>
      </Panel>
    </>
  );
};

const AutomationPanel: React.FC = () => {
  const status = useAdminApi<{ data: any }>('/automation');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const run = async () => {
    setBusy(true);
    setMessage('');
    try {
      const result = await adminApi<any>('/automation/run', { method: 'POST', body: JSON.stringify({}) });
      const data = result.data || {};
      setMessage(`Done. ${data.statuses || 0} status change(s), ${data.reminders || 0} reminder(s), ${data.certificates || 0} certificate(s).`);
      status.reload();
    } catch (problem: any) {
      setMessage(problem.message);
    } finally {
      setBusy(false);
    }
  };

  const last = status.data?.data;
  return (
    <Panel className="mb-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-800">Automatic jobs run every 10 minutes</p>
          <p className="mt-0.5 text-xs text-slate-500">
            Webinars and events switch to live and completed on their own. A reminder goes out 26 hours before a session.
            Attendance certificates are issued when a session ends.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {last
              ? `Last run ${formatDateTime(last.at)} · ${last.statuses || 0} status changes, ${last.reminders || 0} reminders, ${last.certificates || 0} certificates${last.error ? ` · problem: ${last.error}` : ''}`
              : 'No run yet.'}
          </p>
        </div>
        <Btn busy={busy} onClick={run}>Run now</Btn>
      </div>
      {message && <p className="mt-2 text-xs font-semibold text-slate-700">{message}</p>}
    </Panel>
  );
};

export const Outbox: React.FC = () => {
  const { data, loading, error, reload } = useAdminApi<{ data: any[]; stats: any }>('/outbox');
  const [testState, setTestState] = useState<'idle' | 'busy'>('idle');
  const [testMessage, setTestMessage] = useState('');
  const [failedOnly, setFailedOnly] = useState(false);
  const [retrying, setRetrying] = useState(false);

  const retryFailed = async () => {
    setRetrying(true);
    setTestMessage('');
    try {
      const result = await adminApi<{ total: number; sent: number; failed: number; skipped: number }>('/outbox/retry-failed', { method: 'POST', body: JSON.stringify({}) });
      setTestMessage(result.total
        ? `Tried ${result.total} failed email(s): ${result.sent} sent, ${result.failed} still failing${result.skipped ? `, ${result.skipped} skipped (no email provider)` : ''}.`
        : 'No failed emails to retry.');
      reload();
    } catch (problem: any) {
      setTestMessage(problem.message);
    } finally {
      setRetrying(false);
    }
  };

  const sendTest = async () => {
    setTestState('busy');
    setTestMessage('');
    try {
      const result = await adminApi<{ sent: boolean; provider: string; reason: string }>('/outbox/test', { method: 'POST', body: JSON.stringify({}) });
      setTestMessage(result.sent
        ? `Test email sent through ${result.provider}. Check the inbox.`
        : result.provider === 'none'
          ? 'No email provider yet. Add BREVO_API_KEY and MAIL_FROM to backend/.env, then restart the server.'
          : `The provider (${result.provider}) refused the message: ${result.reason}`);
      reload();
    } catch (problem: any) {
      setTestMessage(problem.message);
    } finally {
      setTestState('idle');
    }
  };

  return (
    <>
      <PageTitle title="Email outbox" subtitle="Every message the platform queued, with its delivery status."
        actions={
          <>
            <Btn tone="ghost" onClick={() => setFailedOnly((v) => !v)}>{failedOnly ? 'Show all' : 'Show failed only'}</Btn>
            <Btn tone="ghost" busy={retrying} onClick={retryFailed}>Retry failed</Btn>
            <Btn busy={testState === 'busy'} onClick={sendTest}>Send test email</Btn>
          </>
        } />

      {testMessage && <div className="mb-3"><Notice tone={testMessage.startsWith('Test email sent') ? 'success' : 'error'}>{testMessage}</Notice></div>}
      <AutomationPanel />
      {data?.stats && (
        <div className="mb-4 grid gap-3 sm:grid-cols-4">
          {[['Sent', data.stats.sent], ['Queued', data.stats.queued], ['Skipped', data.stats.skipped], ['Failed', data.stats.failed]].map(([label, value]) => (
            <Panel key={String(label)} className="p-4"><p className="text-2xl font-black">{String(value)}</p><p className="text-xs uppercase tracking-wide text-slate-500">{label}</p></Panel>
          ))}
        </div>
      )}
      {data && !data.stats?.provider?.configured && <div className="mb-4"><Notice tone="info">No provider configured. Mail stays in the outbox as “skipped”.</Notice></div>}
      <Panel>
        {loading && <Loading />}
        {error && <div className="p-4"><Notice tone="error">{error}</Notice></div>}
        <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
            <tr>{['To', 'Subject', 'Category', 'Status', 'Error', 'Created'].map((head) => <th key={head} className="px-3 py-2.5 font-semibold">{head}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(data?.data || []).filter((row) => !failedOnly || row.status === 'failed').map((row) => (
              <tr key={row.id}><td className="px-3 py-2.5">{row.toEmail}</td><td className="max-w-[320px] truncate px-3 py-2.5">{row.subject}</td>
                <td className="px-3 py-2.5 text-xs">{row.category}</td>
                <td className="px-3 py-2.5"><Tag tone={statusTone(row.status) as any}>{row.status}</Tag></td>
                <td className="max-w-[240px] truncate px-3 py-2.5 text-xs text-red-600">{row.error || ''}</td>
                <td className="px-3 py-2.5 text-xs text-slate-500">{formatDateTime(row.createdAt)}</td></tr>
            ))}
          </tbody>
        </table></div>
      </Panel>
    </>
  );
};

/* ------------------------------- staff ------------------------------- */

export const Staff: React.FC<{ me: Me }> = ({ me }) => {
  const { data, loading, error, reload } = useAdminApi<{ data: any[]; permissions: string[]; roleLabels: Record<string, string> }>('/staff');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'editor' });
  const [errorMessage, setErrorMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [resetRow, setResetRow] = useState<any | null>(null);
  const [resetPassword, setResetPassword] = useState('');
  const [resetError, setResetError] = useState('');

  const setPassword = async () => {
    setBusy(true);
    setResetError('');
    try {
      await adminApi(`/staff/${resetRow.id}`, { method: 'PATCH', body: JSON.stringify({ password: resetPassword }) });
      setResetRow(null);
      setResetPassword('');
      reload();
    } catch (problem: any) {
      setResetError(problem.message);
    } finally {
      setBusy(false);
    }
  };

  const create = async () => {
    setBusy(true);
    setErrorMessage('');
    try {
      await adminApi('/staff', { method: 'POST', body: JSON.stringify(form) });
      setOpen(false);
      setForm({ name: '', email: '', password: '', role: 'editor' });
      reload();
    } catch (problem: any) {
      setErrorMessage(problem.message);
    } finally {
      setBusy(false);
    }
  };

  const changeRole = async (id: string, role: string) => {
    try {
      await adminApi(`/staff/${id}`, { method: 'PATCH', body: JSON.stringify({ role }) });
      reload();
    } catch (problem: any) {
      window.alert(problem.message);
    }
  };

  return (
    <>
      <PageTitle title="Staff and roles" subtitle="Accounts that can sign in to this dashboard."
        actions={can(me, 'users.write') ? <Btn onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> New staff account</Btn> : undefined} />
      <Panel>
        {loading && <Loading />}
        {error && <div className="p-4"><Notice tone="error">{error}</Notice></div>}
        <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
            <tr>{['Name', 'Email', 'Role', 'Status', 'Last sign-in'].map((head) => <th key={head} className="px-3 py-2.5 font-semibold">{head}</th>)}<th /></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(data?.data || []).map((row) => (
              <tr key={row.id}>
                <td className="whitespace-nowrap px-3 py-2.5"><Person name={row.name} /></td>
                <td className="px-3 py-2.5 text-slate-500">{row.email}</td>
                <td className="px-3 py-2.5">
                  {can(me, 'users.write') && row.role !== 'super_admin' ? (
                    <select value={row.role} onChange={(event) => changeRole(row.id, event.target.value)} className="rounded border border-slate-300 px-2 py-1 text-xs">
                      {Object.entries(data?.roleLabels || {}).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                  ) : <span className="text-xs uppercase">{row.role.replace('_', ' ')}</span>}
                </td>
                <td className="px-3 py-2.5"><Tag tone={statusTone(row.status) as any}>{row.status}</Tag></td>
                <td className="px-3 py-2.5 text-xs text-slate-500">{formatDateTime(row.lastLoginAt) || 'Never'}</td>
                <td className="px-3 py-2.5 text-right">
                  {can(me, 'users.write') && row.role !== 'super_admin' && (
                    <Btn tone="ghost" onClick={() => { setResetRow(row); setResetPassword(''); setResetError(''); }}>Set password</Btn>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </Panel>

      {resetRow && (
        <Modal title={`Set password · ${resetRow.email}`} onClose={() => setResetRow(null)}>
          <label className="mb-1 block text-xs font-semibold text-slate-600">New password</label>
          <input type="password" value={resetPassword} onChange={(event) => setResetPassword(event.target.value)}
            className="w-full rounded-lg border border-slate-300 px-2.5 py-2.5 text-sm" />
          <p className="mt-2 text-[11px] text-slate-500">Password needs 10+ characters, an uppercase letter, a lowercase letter and a number. The person is signed out of old sessions.</p>
          {resetError && <div className="mt-3"><Notice tone="error">{resetError}</Notice></div>}
          <div className="mt-4 flex justify-end gap-2"><Btn tone="ghost" onClick={() => setResetRow(null)}>Cancel</Btn><Btn busy={busy} onClick={setPassword}>Save password</Btn></div>
        </Modal>
      )}

      {open && (
        <Modal title="New staff account" onClose={() => setOpen(false)}>
          <div className="grid gap-3 sm:grid-cols-2">
            {[['name', 'Full name'], ['email', 'Email'], ['password', 'Temporary password']].map(([key, label]) => (
              <div key={key}>
                <label className="mb-1 block text-xs font-semibold text-slate-600">{label}</label>
                <input type={key === 'password' ? 'password' : 'text'} value={(form as any)[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2.5 text-sm" />
              </div>
            ))}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Role</label>
              <select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })} className="w-full rounded-lg border border-slate-300 px-2.5 py-2.5 text-sm">
                {Object.entries(data?.roleLabels || {}).filter(([value]) => value !== 'super_admin').map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
          </div>
          <p className="mt-2 text-[11px] text-slate-500">Password needs 10+ characters, an uppercase letter, a lowercase letter and a number.</p>
          {errorMessage && <div className="mt-3"><Notice tone="error">{errorMessage}</Notice></div>}
          <div className="mt-4 flex justify-end gap-2"><Btn tone="ghost" onClick={() => setOpen(false)}>Cancel</Btn><Btn busy={busy} onClick={create}>Create account</Btn></div>
        </Modal>
      )}
    </>
  );
};

/* ----------------------------- settings ----------------------------- */

const settingGroups: { title: string; hint: string; fields: [string, string][] }[] = [
  {
    title: 'Site identity', hint: 'Name and short text used across the site.',
    fields: [['site_name', 'Site name'], ['site_tagline', 'Tagline'], ['site_description', 'Site description']],
  },
  {
    title: 'Contact', hint: 'Where visitors can reach the team.',
    fields: [['contact_email', 'Contact email'], ['contact_phone', 'Contact phone'], ['whatsapp', 'WhatsApp number'], ['address', 'Address']],
  },
  {
    title: 'Social links', hint: 'Full URLs. Leave a field empty to hide it.',
    fields: [['facebook_url', 'Facebook URL'], ['instagram_url', 'Instagram URL'], ['youtube_url', 'YouTube URL'], ['linkedin_url', 'LinkedIn URL']],
  },
  {
    title: 'Organisation', hint: 'Small facts shown on the About and Join pages.',
    fields: [['founded_year', 'Founded year'], ['join_photo_url', 'Join page photo URL'], ['join_photo_credit', 'Join page photo credit']],
  },
];
const fieldInput = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm transition hover:border-slate-300 focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10 focus:ring-4 focus:ring-brand/10';

export const SettingsPage: React.FC = () => {
  const { data, loading, error, reload } = useAdminApi<{ data: Record<string, string> }>('/settings');
  const [form, setForm] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => { if (data?.data) setForm(data.data); }, [data]);

  const save = async () => {
    setBusy(true);
    setNotice('');
    try {
      await adminApi('/settings', { method: 'PUT', body: JSON.stringify(form) });
      setNotice('Settings saved.');
      reload();
    } catch (problem: any) {
      setNotice(problem.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageTitle title="Site settings" subtitle="Content shown on the public site." actions={<Btn busy={busy} onClick={save}>Save settings</Btn>} />
      {notice && <div className="mb-3"><Notice tone={notice === 'Settings saved.' ? 'success' : 'error'}>{notice}</Notice></div>}
      {loading && <Loading />}
      {error && <Notice tone="error">{error}</Notice>}
      {data && (
        <div className="space-y-4">
          {settingGroups.map((group) => (
            <Panel key={group.title} className="p-5">
              <p className="text-sm font-bold text-slate-900">{group.title}</p>
              <p className="mt-0.5 text-xs text-slate-500">{group.hint}</p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {group.fields.map(([key, label]) => (
                  <div key={key}>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">{label}</label>
                    <input value={form[key] || ''} onChange={(event) => setForm({ ...form, [key]: event.target.value })} className={fieldInput} />
                  </div>
                ))}
              </div>
            </Panel>
          ))}

          <Panel className="p-5">
            <p className="text-sm font-bold text-slate-900">Page text</p>
            <p className="mt-0.5 text-xs text-slate-500">Long text shown on the About and Mission pages.</p>
            <div className="mt-4 space-y-4">
              {[['about_text', 'About text'], ['mission_text', 'Mission text'], ['vision_text', 'Vision text']].map(([key, label]) => (
                <div key={key}>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">{label}</label>
                  <textarea rows={4} value={form[key] || ''} onChange={(event) => setForm({ ...form, [key]: event.target.value })} className={fieldInput} />
                </div>
              ))}
            </div>
          </Panel>
        </div>
      )}

      {data && (
        <Panel className="mt-4 p-5">
          <p className="text-sm font-bold text-slate-900">Payments</p>
          <p className="mt-0.5 text-xs text-slate-500">Numbers shown when a webinar has a fee. Visitors send money, then paste the TrxID.</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {[['payment_bkash', 'bKash number', '01XXXXXXXXX'], ['payment_nagad', 'Nagad number', '01XXXXXXXXX']].map(([key, label, placeholder]) => (
              <div key={key}>
                <label className="mb-1 block text-xs font-semibold text-slate-600">{label}</label>
                <input value={form[key] || ''} placeholder={placeholder} onChange={(event) => setForm({ ...form, [key]: event.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2.5 text-sm" />
              </div>
            ))}
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-600">Note for the sender</label>
              <input value={form.payment_note || ''} placeholder="Send money, not cash out. Write your name in the reference."
                onChange={(event) => setForm({ ...form, payment_note: event.target.value })}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2.5 text-sm" />
            </div>
          </div>
        </Panel>
      )}

      {data && (
        <Panel className="mt-4 p-5">
          <p className="text-sm font-bold text-slate-900">Webinar and event form</p>
          <p className="mt-0.5 text-xs text-slate-500">Choose which fields visitors fill in. Name and email are always asked.</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {[['name', 'Full name', true], ['email', 'Email address', true], ['phone', 'Phone', false], ['organization', 'Organisation', false]].map(([key, label, fixed]) => {
              let current: string[] = [];
              try { current = JSON.parse(form.registration_fields || '[]'); } catch { current = []; }
              if (!Array.isArray(current) || current.length === 0) current = ['name', 'email', 'phone', 'organization'];
              const on = current.includes(key as string);
              return (
                <label key={key as string}
                  className={`flex items-center gap-2.5 rounded-xl border px-3 py-3 text-sm ${on ? 'border-brand bg-brand/5 text-slate-900' : 'border-slate-200 text-slate-500'} ${fixed ? 'opacity-70' : 'cursor-pointer'}`}>
                  <input type="checkbox" checked={on} disabled={fixed as boolean}
                    onChange={() => {
                      const next = on ? current.filter((item) => item !== key) : [...current, key as string];
                      setForm({ ...form, registration_fields: JSON.stringify(next) });
                    }}
                    className="h-4 w-4 rounded border-slate-300 accent-[#3b6ea8]" />
                  {label as string}{fixed ? ' (always)' : ''}
                </label>
              );
            })}
          </div>
        </Panel>
      )}
    </>
  );
};

/* ------------------------------- audit ------------------------------ */

export const Audit: React.FC = () => {
  const { data, loading, error } = useAdminApi<{ data: any[] }>('/audit');
  return (
    <>
      <PageTitle title="Audit log" subtitle="Who did what, and when." />
      <Panel>
        {loading && <Loading />}
        {error && <div className="p-4"><Notice tone="error">{error}</Notice></div>}
        <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
            <tr>{['When', 'Actor', 'Action', 'Entity', 'Detail'].map((head) => <th key={head} className="px-3 py-2.5 font-semibold">{head}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(data?.data || []).map((row) => (
              <tr key={row.id}>
                <td className="px-3 py-2.5 text-xs text-slate-500">{formatDateTime(row.createdAt)}</td>
                <td className="px-3 py-2.5 text-xs"><Person name={row.actorEmail} /></td>
                <td className="whitespace-nowrap px-3 py-2.5"><Tag tone={/delete|revoke|reject/i.test(row.action) ? 'red' : /create|approve|issue/i.test(row.action) ? 'green' : 'blue'}>{String(row.action).replaceAll('.', ' · ')}</Tag></td>
                <td className="px-3 py-2.5 text-xs">{row.entity}{row.entityId ? ` · ${row.entityId.slice(0, 8)}` : ''}</td>
                <td className="max-w-[320px] truncate px-3 py-2.5 text-xs text-slate-500">{row.detail}</td>
              </tr>
            ))}
            {(data?.data || []).length === 0 && <tr><td colSpan={5}><EmptyRow text="No entries yet." /></td></tr>}
          </tbody>
        </table></div>
      </Panel>
    </>
  );
};
