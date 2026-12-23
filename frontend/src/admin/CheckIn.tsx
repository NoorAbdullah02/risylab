import React, { useEffect, useRef, useState } from 'react';
import { Award, Camera, CameraOff, Check, Search, Undo2 } from 'lucide-react';
import { adminApi, useAdminApi } from './api';
import { Btn, Loading, Notice, PageTitle, Panel, Person, Tag } from './ui';
import { Link } from '../router';

type Result = { tone: 'success' | 'error'; text: string; force?: string };

/** The entrance desk of one event: scan or type ticket codes, then send certificates. */
export const CheckIn: React.FC<{ eventId: string }> = ({ eventId }) => {
  const list = useAdminApi<{ event: any; data: any[] }>(`/events/${eventId}/attendance`);
  const [code, setCode] = useState('');
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [camera, setCamera] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const seen = useRef({ code: '', at: 0 });

  const rows = list.data?.data || [];
  const inside = rows.filter((row) => row.checkedInAt).length;
  const expected = rows.filter((row) => row.status !== 'cancelled' && row.status !== 'waitlisted').length;
  const needle = query.trim().toLowerCase();
  const shown = rows.filter((row) => !needle || `${row.name} ${row.email} ${row.ticketCode}`.toLowerCase().includes(needle));

  const run = async (task: () => Promise<Result>) => {
    setBusy(true);
    try { setResult(await task()); list.reload(); }
    catch (problem: any) { setResult({ tone: 'error', text: problem.message }); navigator.vibrate?.([120, 60, 120]); }
    finally { setBusy(false); }
  };

  const checkIn = (value: string, force = false) => run(async () => {
    const answer = await adminApi<any>(`/events/${eventId}/checkin`, { method: 'POST', body: JSON.stringify({ code: value, force }) });
    setCode('');
    if (answer.waitlisted) return { tone: 'error', text: `${answer.name} is on the waitlist.`, force: value };
    navigator.vibrate?.(80);
    return answer.already ? { tone: 'error', text: `${answer.name} was already checked in.` } : { tone: 'success', text: `${answer.name} is checked in.` };
  });
  const latest = useRef(checkIn);
  latest.current = checkIn;

  const undo = (row: any) => run(async () => {
    await adminApi(`/registrations/event/${row.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'registered' }) });
    return { tone: 'success', text: `Check-in of ${row.name} removed.` };
  });
  const certify = () => run(async () => {
    const answer = await adminApi<{ issued: number }>(`/events/${eventId}/certificates`, { method: 'POST' });
    return { tone: 'success', text: answer.issued ? `${answer.issued} certificate(s) issued and emailed.` : 'Everyone checked in already has a certificate.' };
  });

  // QR scanning uses the browser's own reader, where it exists.
  useEffect(() => {
    if (!camera) return undefined;
    let stopped = false;
    let stream: MediaStream | undefined;
    let timer = 0;
    (async () => {
      try {
        const Detector = (window as any).BarcodeDetector;
        if (!Detector) throw new Error('This browser cannot scan QR codes. Type the code, or use Chrome on an Android phone.');
        const detector = new Detector({ formats: ['qr_code'] });
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (stopped || !video.current) { stream.getTracks().forEach((track) => track.stop()); return; }
        video.current.srcObject = stream;
        await video.current.play();
        const tick = async () => {
          if (stopped) return;
          try {
            const value = (await detector.detect(video.current))[0]?.rawValue;
            // The same ticket stays in view for a while; act on it once.
            if (value && !(seen.current.code === value && Date.now() - seen.current.at < 5000)) {
              seen.current = { code: value, at: Date.now() };
              latest.current(value);
            }
          } catch { /* an unreadable frame: try the next */ }
          timer = window.setTimeout(tick, 300);
        };
        tick();
      } catch (problem: any) {
        setResult({ tone: 'error', text: problem?.name === 'NotAllowedError' ? 'Camera permission was refused.' : problem.message });
        setCamera(false);
      }
    })();
    return () => { stopped = true; window.clearTimeout(timer); stream?.getTracks().forEach((track) => track.stop()); };
  }, [camera]);

  return (
    <>
      <PageTitle title={list.data ? `Check-in: ${list.data.event.title}` : 'Check-in'} subtitle="Scan the QR code on a ticket, or type its code."
        actions={<Link to="/admin/events" className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700">Back to events</Link>} />
      {list.error && <Notice tone="error">{list.error}</Notice>}
      {list.loading && !list.data && <Loading />}
      {list.data && (
        <div className="mx-auto max-w-3xl space-y-3">
          <div className="gf-card !pt-4">
            <div className="flex items-end justify-between gap-3">
              <p className="text-4xl font-black text-slate-900">{inside}<span className="text-lg font-semibold text-slate-400"> / {expected} inside</span></p>
              <Btn tone="ghost" onClick={() => setCamera(!camera)}>{camera ? <CameraOff className="h-4 w-4" /> : <Camera className="h-4 w-4" />} {camera ? 'Stop camera' : 'Scan with camera'}</Btn>
            </div>
            <div className="gf-bar mt-3"><span style={{ width: `${expected ? Math.min(100, (inside / expected) * 100) : 0}%` }} /></div>
            {camera && <video ref={video} muted playsInline className="mt-3 aspect-video w-full rounded-xl bg-black object-cover" />}
            <form className="mt-3 flex gap-2" onSubmit={(event) => { event.preventDefault(); if (code.trim()) checkIn(code); }}>
              <input value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} placeholder="RISY-TKT-…" aria-label="Ticket code" autoFocus autoComplete="off"
                className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3.5 py-3 font-mono text-base" />
              <Btn busy={busy} onClick={() => code.trim() && checkIn(code)}><Check className="h-4 w-4" /> Check in</Btn>
            </form>
            {result && (
              <div className={`gf-scan ${result.tone === 'success' ? 'gf-scan-ok' : 'gf-scan-bad'}`} role="status">
                <span className="mr-auto">{result.text}</span>
                {result.force && <button type="button" className="gf-btn" onClick={() => checkIn(result.force!, true)}>Let in anyway</button>}
              </div>
            )}
          </div>

          <Panel>
            <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-3">
              <div className="relative min-w-[180px] flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find by name, email or code" aria-label="Find a person"
                  className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm" />
              </div>
              <Btn busy={busy} onClick={certify} disabled={!list.data.event.certificateEnabled || !inside}><Award className="h-4 w-4" /> Send certificates</Btn>
            </div>
            <ul className="divide-y divide-slate-100">
              {shown.map((row) => (
                <li key={row.id} className="flex flex-wrap items-center gap-3 px-3 py-2.5">
                  <div className="mr-auto min-w-0">
                    <Person name={row.name} />
                    <p className="truncate pl-[2.625rem] text-xs text-slate-500">{row.email} · {row.ticketCode}</p>
                  </div>
                  {row.certificate && <Tag tone="blue">certificate sent</Tag>}
                  {row.checkedInAt
                    ? <><Tag tone="green">inside</Tag><button type="button" className="gf-icon" title="Undo check-in" aria-label={`Undo check-in of ${row.name}`} onClick={() => undo(row)}><Undo2 className="h-4 w-4" /></button></>
                    : row.status === 'cancelled' ? <Tag tone="red">cancelled</Tag>
                      : <>{row.status === 'waitlisted' && <Tag tone="amber">waitlist</Tag>}<button type="button" className="gf-btn" disabled={busy} onClick={() => checkIn(row.ticketCode)}>Check in</button></>}
                </li>
              ))}
              {!shown.length && <li className="p-6 text-center text-sm text-slate-500">{rows.length ? 'Nobody matches.' : 'No registrations yet.'}</li>}
            </ul>
          </Panel>
        </div>
      )}
    </>
  );
};
