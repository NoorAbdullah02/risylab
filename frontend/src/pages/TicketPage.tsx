import React from 'react';
import { Award, CalendarDays, CheckCircle2, Download, MapPin, Printer } from 'lucide-react';
import { useApi } from '../lib/api';
import { Container, ErrorBox, Loading, Section } from '../components/ui';
import { formatDateTime } from '../lib/format';
import { Link } from '../router';

/** An event ticket: the QR code the desk scans, and the certificate afterwards. */
export const TicketPage: React.FC<{ code: string }> = ({ code }) => {
  const { data, loading, error } = useApi<{ data: any }>(`/tickets/${code}`);
  const ticket = data?.data;
  return (
    <Section className="gform-page pt-28 sm:pt-32">
      <Container className="max-w-sm">
        {loading && <Loading />}
        {error && <ErrorBox message={error} />}
        {ticket && (
          <div className="ticket rise">
            <div className="ticket-head">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#f6e3b4]">Event ticket</p>
              <h1 className="mt-1 text-2xl font-bold">{ticket.event.title}</h1>
              <p className="mt-2 flex items-center gap-2 text-sm"><CalendarDays className="h-4 w-4" /> {formatDateTime(ticket.event.startsAt, { bd: true })}</p>
              {ticket.event.location && <p className="mt-1 flex items-center gap-2 text-sm"><MapPin className="h-4 w-4" /> {ticket.event.location}</p>}
            </div>
            <div className="p-6 text-center">
              <p className="text-lg font-bold text-slate-900 dark:text-white">{ticket.name}</p>
              {ticket.status === 'waitlisted' && <p className="mt-1 text-sm font-semibold text-amber-600">On the waitlist</p>}
              {ticket.status === 'cancelled' ? <p className="mt-4 text-sm font-semibold text-red-600">This registration was cancelled.</p> : (
                <>
                  <img src={ticket.qr} alt={`QR code of ticket ${ticket.code}`} className="mx-auto mt-3 w-56 rounded-xl bg-white p-2" />
                  <p className="mt-2 font-mono text-sm tracking-wider text-slate-600 dark:text-slate-300">{ticket.code}</p>
                </>
              )}
              {ticket.checkedIn && <p className="mt-3 flex items-center justify-center gap-2 text-sm font-semibold text-emerald-600"><CheckCircle2 className="h-4 w-4" /> Checked in</p>}
              <div className="mt-5 flex flex-col gap-2">
                {ticket.certificate && <a href={ticket.certificate.pdf} className="btn-primary justify-center"><Award className="h-4 w-4" /> Download certificate</a>}
                <button type="button" onClick={() => window.print()} className="btn-outline justify-center"><Printer className="h-4 w-4" /> Print ticket</button>
                <Link to={`/events/${ticket.event.slug}`} className="text-sm font-semibold text-brand hover:underline">About this event</Link>
              </div>
            </div>
          </div>
        )}
      </Container>
    </Section>
  );
};
