import React from 'react';
import { UserRound } from 'lucide-react';

/** A member card that fills in while the applicant types. It is a preview only:
 *  the real card and member number come after an admin approves. */
const MemberCardPreview: React.FC<{ answers: Record<string, any>; progress: number }> = ({ answers, progress }) => {
  const name = String(answers.full_name || '').trim();
  const skills = String(answers.skills || '').split(',').map((skill) => skill.trim()).filter(Boolean).slice(0, 4);

  return (
    <aside className="order-first lg:sticky lg:top-24 lg:order-last" aria-label="Preview of your member card">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#17365a] via-[#24507f] to-[#3b6ea8] p-5 text-white shadow-soft-lg">
        <div className="hero-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="relative flex items-center justify-between">
          <p className="font-heading text-lg font-bold">RisyLab</p>
          <span className="rounded-full border border-amber-300/60 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.18em] text-amber-200">Preview</span>
        </div>
        <div className="relative mt-5 flex items-center gap-3">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white/15 ring-1 ring-white/30">
            {answers.photo ? <img src={answers.photo} alt="" className="h-full w-full object-cover" /> : <UserRound className="h-7 w-7 text-white/70" />}
          </span>
          <div className="min-w-0">
            <p className="break-words text-lg font-bold leading-tight">{name || 'Your name'}</p>
            <p className="mt-0.5 text-xs text-blue-100">{answers.category || 'Membership category'}</p>
          </div>
        </div>
        <p className="relative mt-4 truncate text-xs text-blue-100">{answers.institution || 'Your institution'}</p>
        {skills.length > 0 && (
          <ul className="relative mt-2 flex flex-wrap gap-1.5">
            {skills.map((skill, index) => <li key={`${skill}-${index}`} className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold">{skill}</li>)}
          </ul>
        )}
        <div className="relative mt-5 border-t border-dashed border-white/30 pt-3">
          <div className="flex justify-between text-[11px] font-semibold uppercase tracking-[0.14em] text-blue-100">
            <span>Application</span><span className="tabular-nums">{progress}%</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/20">
            <div className="h-full rounded-full bg-amber-300 transition-all duration-500" style={{ width: `${progress}%` }} />
          </div>
        </div>
      </div>
      <p className="mt-3 hidden text-center text-xs text-slate-500 lg:block">Your member ID is issued only after an admin approves you.</p>
    </aside>
  );
};

export default MemberCardPreview;
