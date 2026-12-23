import React, { useState } from 'react';
import { CalendarCheck, FilePlus2, Loader2, MessageSquareHeart, Users, Vote } from 'lucide-react';
import { adminApi } from './api';
import { Notice } from './ui';
import { navigate } from '../router';

type Question = { label: string; type: string; required?: boolean; options?: string[]; section?: string; help?: string; validation?: Record<string, any> };

const name: Question = { label: 'Full name', type: 'text', required: true };
const email: Question = { label: 'Email', type: 'email', required: true };
const phone: Question = { label: 'Phone', type: 'phone' };

const TEMPLATES = [
  {
    key: 'event', title: 'Event registration', about: 'Two pages: your details, then the event questions.', theme: 'blue', Icon: CalendarCheck,
    questions: [
      name, email, { ...phone, required: true }, { label: 'Institution', type: 'text', required: true }, { label: 'Department', type: 'text' },
      { label: 'About the event', type: 'heading', help: 'A few things that help us prepare.', validation: { newPage: true } },
      { label: 'T-shirt size', type: 'radio', options: ['S', 'M', 'L', 'XL', 'XXL'] },
      { label: 'Food preference', type: 'radio', options: ['Regular', 'Vegetarian'], validation: { other: true } },
      { label: 'How did you hear about us?', type: 'checkbox', options: ['Facebook', 'A friend', 'University notice'], validation: { other: true } },
      { label: 'I will attend the whole event.', type: 'consent', required: true },
    ],
  },
  {
    key: 'feedback', title: 'Session feedback', about: 'Star rating and what to improve.', theme: 'teal', Icon: MessageSquareHeart,
    questions: [{ label: 'How was the session?', type: 'rating', required: true }, { label: 'How likely are you to recommend it?', type: 'scale', validation: { scale: 10, low: 'Not likely', high: 'Very likely' } }, { label: 'What did you like most?', type: 'textarea' }, { label: 'What should we improve?', type: 'textarea' }, { label: 'Would you join again?', type: 'radio', required: true, options: ['Yes', 'No', 'Maybe'] }],
  },
  {
    key: 'team', title: 'Volunteer call', about: 'Collect people for a team or project.', theme: 'purple', Icon: Users,
    questions: [name, email, phone, { label: 'Which work interests you?', type: 'checkbox', required: true, options: ['Research', 'Design', 'Web development', 'Event management', 'Writing'] }, { label: 'Why do you want to join?', type: 'textarea', required: true }],
  },
  {
    key: 'poll', title: 'Quick poll', about: 'One question, fast answers.', theme: 'orange', Icon: Vote,
    questions: [{ label: 'Which topic should come next?', type: 'radio', required: true, options: ['Artificial intelligence', 'Research writing', 'Data analysis'] }],
  },
];

/** Creates a closed form with its questions, then opens the builder. */
export async function createForm(form: { title: string; description?: string; theme?: string }, questions: any[]) {
  const made = await adminApi<{ data: { id: string } }>('/forms', { method: 'POST', body: JSON.stringify({ ...form, publish: false }) });
  // The server names each new question from its label, so "show only if" rules are pointed at the new names.
  const renamed: Record<string, string> = {};
  for (const { name: oldName, conditional, ...question } of questions) {
    const rule = conditional?.field ? { field: renamed[conditional.field] || conditional.field, equals: conditional.equals } : {};
    const added = await adminApi<{ data: { name?: string } }>(`/forms/${made.data.id}/fields`, { method: 'POST', body: JSON.stringify({ section: 'Details', ...question, conditional: rule }) });
    if (oldName && added.data?.name) renamed[oldName] = added.data.name;
  }
  navigate(`/admin/forms/${made.data.id}/fields`);
}

export const FormTemplates: React.FC = () => {
  const [title, setTitle] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const make = async (key: string, run: () => Promise<void>) => {
    setBusy(key);
    setError('');
    try { await run(); } catch (problem: any) { setError(problem.message); setBusy(''); }
  };

  return (
    <section className="tpl-box" aria-label="Create a form">
      <form className="flex flex-col gap-2 sm:flex-row" onSubmit={(event) => { event.preventDefault(); if (title.trim()) make('blank', () => createForm({ title: title.trim() }, [])); }}>
        <div className="flex-1">
          <h2 className="text-base font-bold text-slate-900">Make your own form</h2>
          <p className="text-xs text-slate-500">Give it a name, then add any questions you like. Or start from a ready-made one below.</p>
        </div>
        <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={200} aria-label="New form name" placeholder="New form name"
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm sm:w-64" />
        <button type="submit" disabled={!title.trim() || !!busy} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#4f46e5] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
          {busy === 'blank' ? <Loader2 className="h-4 w-4 animate-spin" /> : <FilePlus2 className="h-4 w-4" />} Create
        </button>
      </form>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {TEMPLATES.map(({ key, title: label, about, theme, Icon, questions }) => (
          <button key={key} type="button" disabled={!!busy} onClick={() => make(key, () => createForm({ title: label, description: about, theme }, questions))}
            className={`tpl-card tpl-${theme}`}>
            <span className="tpl-icon">{busy === key ? <Loader2 className="h-4 w-4 animate-spin" /> : <Icon className="h-4 w-4" />}</span>
            <span className="mt-2 block text-sm font-bold text-slate-900">{label}</span>
            <span className="block text-xs text-slate-500">{about}</span>
            <span className="mt-2 block text-[11px] font-semibold text-slate-400">{questions.filter((q) => q.type !== 'heading').length} question{questions.length === 1 ? '' : 's'}</span>
          </button>
        ))}
      </div>
      {error && <div className="mt-3"><Notice tone="error">{error}</Notice></div>}
    </section>
  );
};
