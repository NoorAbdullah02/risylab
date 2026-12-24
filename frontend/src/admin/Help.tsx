import React, { useMemo, useState } from 'react';
import {
  Award, BookOpen, CalendarDays, ClipboardList, CreditCard, FileText, LifeBuoy, ScanLine, Search, ShieldCheck, Sparkles, Users,
} from 'lucide-react';
import { PageTitle, Panel } from './ui';

type Lang = 'en' | 'bn';
type Text = Record<Lang, string>;
type Topic = {
  id: string;
  icon: React.ComponentType<{ className?: string }>;
  title: Text;
  intro: Text;
  steps: Record<Lang, string[]>;
  tip?: Text;
};

/** Every step names the real button or page it refers to, in the same words the panel uses. */
const topics: Topic[] = [
  {
    id: 'start',
    icon: LifeBuoy,
    title: { en: 'Getting around', bn: 'শুরুতে যা জানা দরকার' },
    intro: {
      en: 'The sidebar groups every page by job. What you can see depends on your role.',
      bn: 'বাঁ দিকের মেনুতে কাজ অনুযায়ী সব পাতা সাজানো আছে। আপনার role অনুযায়ী কিছু পাতা না-ও দেখা যেতে পারে।',
    },
    steps: {
      en: [
        'Sign in at /admin/login with your staff email and password.',
        'Use "Find a page" at the top of the sidebar (or press Ctrl K) to jump to any page by name.',
        'Changes save to the live site straight away, so check before you press Save or Publish.',
        'Anything that matters (publishing, approving, deleting) is recorded in Audit log with your name.',
      ],
      bn: [
        '/admin/login-এ আপনার staff email আর password দিয়ে ঢুকুন।',
        'মেনুর উপরের "Find a page" বাক্সে নাম লিখে (বা Ctrl K চেপে) যেকোনো পাতায় সরাসরি যান।',
        'Save বা Publish চাপলেই পরিবর্তন সাথে সাথে live সাইটে চলে যায়, তাই চাপার আগে একবার দেখে নিন।',
        'প্রকাশ, অনুমোদন বা মোছার মতো জরুরি কাজ আপনার নামসহ Audit log-এ জমা থাকে।',
      ],
    },
  },
  {
    id: 'applications',
    icon: ClipboardList,
    title: { en: 'Membership applications', bn: 'সদস্য আবেদন দেখা' },
    intro: {
      en: 'People who fill the "Join RisyLab" form appear under Applications.',
      bn: '"Join RisyLab" ফর্ম পূরণ করলে আবেদনটি Applications পাতায় আসে।',
    },
    steps: {
      en: [
        'Open Applications. The red number beside it counts the ones waiting for you.',
        'Open an application to read the answers. Use the status filter to see only new ones.',
        'Press Approve, or pick a different Decision (under review, shortlisted, rejected) and save. Approving a membership application creates the member record and emails the applicant.',
        'Find the new person under Members. Add a photo and position there if you want them on the public page.',
      ],
      bn: [
        'Applications খুলুন। পাশের লাল সংখ্যাটা বলে কয়টা আবেদন আপনার অপেক্ষায় আছে।',
        'আবেদন খুলে উত্তরগুলো পড়ুন। শুধু নতুনগুলো দেখতে status filter ব্যবহার করুন।',
        'Approve চাপুন, অথবা Decision থেকে অন্য অবস্থা (under review, shortlisted, rejected) বেছে save করুন। সদস্য আবেদন Approve করলে member তৈরি হয় এবং আবেদনকারী email পান।',
        'নতুন মানুষটিকে Members-এ খুঁজে নিন। public পাতায় দেখাতে চাইলে সেখানে ছবি ও পদ বসান।',
      ],
    },
    tip: {
      en: 'Only forms in the "membership" category create a member when approved. Event or survey forms never do.',
      bn: 'শুধু "membership" ধরনের ফর্ম Approve করলে member তৈরি হয়। event বা survey ফর্মে কখনো হয় না।',
    },
  },
  {
    id: 'forms',
    icon: FileText,
    title: { en: 'Build your own form', bn: 'নিজের ফর্ম বানানো' },
    intro: {
      en: 'Forms work like Google Forms: add questions, publish, share the link, read the responses.',
      bn: 'Google Forms-এর মতোই: প্রশ্ন যোগ করুন, publish করুন, link শেয়ার করুন, উত্তর দেখুন।',
    },
    steps: {
      en: [
        'Open Forms and choose New form. Start from a template (Event registration, Feedback, Survey) or from blank.',
        'Click a question to edit it. Pick its type, mark it Required, and use "More settings" for options like Other, shuffle, and minimum or maximum limits.',
        'Use "Heading / page" to add a heading. Turn on "Start a new page here" to split the form into pages with Next and Back.',
        'Open Form settings to set a closing date, a seat limit, a thank-you message, one answer per email, a colour, and a fee.',
        'Check the Preview tab, then press Publish. The form stays closed to the public until you do.',
        'Press Copy link to share it, or QR & share for a QR code, WhatsApp and Facebook.',
        'Open the Responses tab for a summary with bars and latest answers. Download CSV opens in Excel or Google Sheets.',
      ],
      bn: [
        'Forms খুলে New form চাপুন। তৈরি template (Event registration, Feedback, Survey) থেকে শুরু করুন, অথবা ফাঁকা থেকে।',
        'প্রশ্নে ক্লিক করে বদলান। ধরন বাছুন, দরকার হলে Required করুন, আর "More settings"-এ Other, এলোমেলো করা, সর্বনিম্ন/সর্বোচ্চ সীমা পাবেন।',
        '"Heading / page" দিয়ে শিরোনাম যোগ করুন। "Start a new page here" চালু করলে ফর্ম আলাদা পাতায় ভাগ হয়ে Next ও Back আসে।',
        'Form settings-এ শেষ তারিখ, আসন সংখ্যা, ধন্যবাদ বার্তা, প্রতি email-এ একটি উত্তর, রং আর ফি ঠিক করুন।',
        'Preview ট্যাবে দেখে Publish চাপুন। Publish না করা পর্যন্ত ফর্ম সবার জন্য বন্ধ থাকে।',
        'Copy link দিয়ে link নিন, অথবা QR & share থেকে QR code, WhatsApp ও Facebook-এ শেয়ার করুন।',
        'Responses ট্যাবে উত্তরের সারাংশ ও সর্বশেষ উত্তর দেখুন। Download CSV করলে Excel বা Google Sheets-এ খোলা যায়।',
      ],
    },
    tip: {
      en: 'A form with no questions cannot be published. A form past its closing date or full of seats shows as closed.',
      bn: 'প্রশ্ন ছাড়া ফর্ম publish করা যায় না। শেষ তারিখ পেরোলে বা আসন ভরে গেলে ফর্ম নিজে থেকেই বন্ধ দেখায়।',
    },
  },
  {
    id: 'payments',
    icon: CreditCard,
    title: { en: 'Taking payments', bn: 'টাকা নেওয়া (bKash / Nagad)' },
    intro: {
      en: 'Paid forms and paid webinars use your bKash or Nagad number. The person sends money, enters the TrxID, and you check it.',
      bn: 'টাকাওয়ালা ফর্ম ও webinar আপনাদের bKash বা Nagad নম্বর ব্যবহার করে। মানুষটা টাকা পাঠিয়ে TrxID লেখেন, আপনি মিলিয়ে নেন।',
    },
    steps: {
      en: [
        'Open Site settings and fill in the bKash number, the Nagad number, and a short payment note. Without a number, paid items stay closed.',
        'On a form, open Form settings and set the Fee. On a webinar or event, set its fee when you edit it.',
        'After someone registers, open the response (or Registrations for webinars). Compare the TrxID and amount with your bKash or Nagad app.',
        'Press Mark paid when the money has arrived. For webinars the person then gets their confirmation email with the join link.',
        'If the TrxID is wrong or the money never came, do not press Mark paid. Leave it as it is, or set the response\'s Decision to rejected.',
      ],
      bn: [
        'Site settings খুলে bKash নম্বর, Nagad নম্বর ও ছোট একটি payment note দিন। নম্বর না থাকলে টাকাওয়ালা কিছু খোলে না।',
        'ফর্মে Form settings থেকে Fee ঠিক করুন। webinar বা event-এ সম্পাদনার সময় তার ফি বসান।',
        'কেউ জমা দিলে উত্তরটি (webinar হলে Registrations) খুলুন। TrxID আর টাকার অঙ্ক আপনার bKash/Nagad app-এর সাথে মিলিয়ে নিন।',
        'টাকা এসে থাকলে Mark paid চাপুন। webinar হলে তখন মানুষটি join link-সহ নিশ্চিতকরণ email পান।',
        'TrxID ভুল বা টাকা না এলে Mark paid চাপবেন না। যেমন আছে রেখে দিন, অথবা উত্তরটির Decision "rejected" করুন।',
      ],
    },
    tip: {
      en: 'Mark paid is a manual check by design: the site cannot see your mobile wallet.',
      bn: 'Mark paid ইচ্ছা করেই হাতে করার ধাপ, কারণ সাইট আপনার mobile wallet দেখতে পারে না।',
    },
  },
  {
    id: 'webinars',
    icon: CalendarDays,
    title: { en: 'Webinars', bn: 'Webinar চালানো' },
    intro: {
      en: 'The weekly sessions. Free ones confirm instantly; paid ones wait for you to check the payment.',
      bn: 'সাপ্তাহিক session। বিনামূল্যেরগুলো সাথে সাথে নিশ্চিত হয়, টাকাওয়ালাগুলো আপনি টাকা মেলানো পর্যন্ত অপেক্ষা করে।',
    },
    steps: {
      en: [
        'Open Webinars and choose New. Add the title, start time, speakers, meeting link and capacity.',
        'Set the status to "registration open" and turn on Publish so it shows on the public site. Turn on "Issue certificates" if attendees should get one.',
        'Watch sign-ups under Registrations. When a webinar is full, new people join a waitlist.',
        'After the session, open Registrations and press Attended beside each person who came (or Mark attended for a selection).',
        'Set the webinar status to "completed". If "Issue certificates" is on for that webinar, everyone marked attended gets a certificate by email within about ten minutes.',
      ],
      bn: [
        'Webinars খুলে New চাপুন। শিরোনাম, শুরুর সময়, বক্তা, meeting link আর আসন সংখ্যা দিন।',
        'status "registration open" করুন আর Publish চালু করুন, তাহলে public সাইটে দেখা যাবে। অংশগ্রহণকারীরা certificate পেলে "Issue certificates" চালু করুন।',
        'Registrations-এ কারা নাম লেখাল দেখুন। আসন ভরে গেলে নতুনরা অপেক্ষা-তালিকায় যায়।',
        'session শেষে Registrations খুলে যারা এসেছিলেন তাদের পাশে Attended চাপুন (অনেকজনকে একসাথে করতে Mark attended)।',
        'webinar-এর status "completed" করুন। সেই webinar-এ "Issue certificates" চালু থাকলে attended সবাই প্রায় দশ মিনিটের মধ্যে email-এ certificate পাবেন।',
      ],
    },
  },
  {
    id: 'events',
    icon: Sparkles,
    title: { en: 'Events and tickets', bn: 'Event ও টিকিট' },
    intro: {
      en: 'Each person who registers gets a ticket page with a QR code. You scan it at the door.',
      bn: 'যে নাম লেখায় সে একটা টিকিট পাতা পায়, সেখানে QR code থাকে। দরজায় আপনি সেটা scan করেন।',
    },
    steps: {
      en: [
        'Open Events and choose New. Fill in the title, date, place and seats, set the status to "registration open", and turn on Publish.',
        'Turn on "Issue certificates" if attendees should get one afterwards.',
        'Registered people get an email with a link to their ticket. They can show the QR on their phone or print it.',
        'Share the public event link, or build a richer sign-up with a form from the Forms page.',
      ],
      bn: [
        'Events খুলে New চাপুন। শিরোনাম, তারিখ, স্থান ও আসন সংখ্যা দিন, status "registration open" করুন, আর Publish চালু করুন।',
        'অংশগ্রহণকারীরা পরে certificate পাবে কি না, সেই অনুযায়ী "Issue certificates" চালু করুন।',
        'যারা নাম লেখাবে তারা টিকিটের link-সহ email পাবে। ফোনে QR দেখাতে বা print করতে পারবে।',
        'public event link শেয়ার করুন, অথবা Forms পাতা থেকে আরও বিস্তারিত নাম-লেখানোর ফর্ম বানিয়ে নিন।',
      ],
    },
    tip: {
      en: 'Asking for the email of someone already registered re-sends their ticket to that inbox. The code is never shown on screen.',
      bn: 'যে আগে নাম লিখিয়েছে তার email আবার দিলে টিকিট ওই inbox-এই আবার যায়। code কখনো পর্দায় দেখানো হয় না।',
    },
  },
  {
    id: 'checkin',
    icon: ScanLine,
    title: { en: 'Event day: check-in', bn: 'Event-এর দিন: check-in' },
    intro: {
      en: 'One page for the door. Use it on a phone or a laptop.',
      bn: 'দরজার জন্য একটাই পাতা। ফোন বা ল্যাপটপ দুটোতেই চলে।',
    },
    steps: {
      en: [
        'Open Events and press the scan icon on the event\'s row. The page shows "inside / expected" and a progress bar.',
        'Press "Scan with camera" and allow the camera, then point it at each ticket. Or type the code (RISY-TKT-…) and press Check in.',
        'Green means checked in. Red means a problem, for example already checked in, cancelled, or no such ticket.',
        'A waitlisted person is not let in automatically. Press "Let in anyway" if you decide to admit them.',
        'Checked in by mistake? Press the undo arrow beside the name. You can also search by name, email or code and check someone in by hand.',
      ],
      bn: [
        'Events খুলে ওই event-এর সারির scan আইকনে চাপুন। পাতায় "inside / expected" ও একটা progress bar দেখা যায়।',
        '"Scan with camera" চেপে camera-র অনুমতি দিন, তারপর প্রতিটি টিকিটের দিকে ধরুন। অথবা code (RISY-TKT-…) লিখে Check in চাপুন।',
        'সবুজ মানে ঢুকেছে। লাল মানে সমস্যা, যেমন আগেই ঢুকেছে, registration বাতিল, বা এমন টিকিট নেই।',
        'অপেক্ষা-তালিকার কেউ নিজে থেকে ঢুকতে পারে না। ঢোকাতে চাইলে "Let in anyway" চাপুন।',
        'ভুলে check in হয়ে গেলে নামের পাশের undo তীর চাপুন। নাম, email বা code দিয়ে খুঁজে হাতেও check in করানো যায়।',
      ],
    },
    tip: {
      en: 'Camera scanning needs a browser that can read QR codes (Chrome on Android works). Elsewhere, type the code.',
      bn: 'camera scan-এর জন্য QR পড়তে পারা browser লাগে (Android-এর Chrome চলে)। অন্য জায়গায় code লিখে দিন।',
    },
  },
  {
    id: 'certificates',
    icon: Award,
    title: { en: 'Certificates', bn: 'Certificate দেওয়া' },
    intro: {
      en: 'Each certificate is a PDF with a QR code. Anyone can check it on the Verify page.',
      bn: 'প্রতিটি certificate একটা PDF, সাথে QR code। যে কেউ Verify পাতায় তা যাচাই করতে পারে।',
    },
    steps: {
      en: [
        'Automatic: after a webinar is "completed", or an event is, everyone marked attended or checked in gets one by email.',
        'For an event you can also open its check-in page and press "Send certificates" at any time. People who already have one are skipped.',
        'By hand: open Certificates, choose Issue, and fill in the name, email and title.',
        'Download the PDF from the row in Certificates. Attendees can download theirs from their ticket page or the email link.',
        'Issued by mistake? Press Revoke and give a reason. The Verify page then shows it as revoked. Nothing is deleted.',
      ],
      bn: [
        'নিজে থেকে: webinar বা event "completed" হলে, attended বা checked in সবাই email-এ certificate পান।',
        'Event-এর ক্ষেত্রে check-in পাতা থেকে যেকোনো সময় "Send certificates" চাপা যায়। যার আছে তাকে বাদ দেওয়া হয়।',
        'হাতে: Certificates খুলে Issue চাপুন, নাম, email আর শিরোনাম দিন।',
        'Certificates-এর সারি থেকে PDF নামান। অংশগ্রহণকারীরা নিজের টিকিট পাতা বা email-এর link থেকে নিজেরটা নামাতে পারেন।',
        'ভুলে দেওয়া হলে Revoke চেপে কারণ লিখুন। Verify পাতায় তখন "revoked" দেখাবে। কিছু মোছা হয় না।',
      ],
    },
    tip: {
      en: 'The name on a certificate is copied from the registration. Fix a misspelt name before you issue it.',
      bn: 'certificate-এর নাম registration থেকে নেওয়া হয়। নাম ভুল থাকলে দেওয়ার আগেই ঠিক করে নিন।',
    },
  },
  {
    id: 'people',
    icon: Users,
    title: { en: 'Staff, roles and email', bn: 'Staff, role ও email' },
    intro: {
      en: 'Who can do what, and how to see whether email is getting out.',
      bn: 'কে কী করতে পারবে, আর email ঠিকমতো যাচ্ছে কি না কীভাবে দেখবেন।',
    },
    steps: {
      en: [
        'Open Staff and roles to add a team member. Give the smallest role that lets them do their job.',
        'Open Email outbox to see every email the site sent or tried to send. "Show failed only" narrows it down, and "Retry failed" sends them again. "Send test email" checks the setup.',
        'Open Messages for what visitors wrote through the contact form, and Newsletter for subscribers.',
        'Open Audit log to see who changed what and when.',
      ],
      bn: [
        'Staff and roles খুলে নতুন সদস্য যোগ করুন। কাজ চালাতে যতটুকু লাগে, ততটুকু role-ই দিন।',
        'Email outbox-এ সাইট যত email পাঠিয়েছে বা পাঠাতে চেয়েছে সব দেখুন। "Show failed only" দিয়ে ব্যর্থগুলো আলাদা করুন, "Retry failed" দিয়ে আবার পাঠান। "Send test email" দিয়ে সেটআপ যাচাই করুন।',
        'Messages-এ visitor-দের contact ফর্মের লেখা, আর Newsletter-এ গ্রাহকদের দেখুন।',
        'Audit log-এ দেখুন কে কখন কী বদলেছে।',
      ],
    },
  },
  {
    id: 'trouble',
    icon: ShieldCheck,
    title: { en: 'If something looks wrong', bn: 'কিছু ঠিক না লাগলে' },
    intro: {
      en: 'The common causes, in the order to check them.',
      bn: 'সাধারণ কারণগুলো, যে ক্রমে দেখা ভালো।',
    },
    steps: {
      en: [
        'A form says "closed": it is unpublished, past its closing date, full, or paid with no bKash or Nagad number set in Site settings.',
        'Nobody got an email: check Email outbox for the status and the error message, then press Retry failed.',
        'A person says they registered but you cannot see them: search Registrations by email. A repeat email address never makes a second entry.',
        'A page you expect is missing from the sidebar: your role does not include it. Ask a super admin to change your role.',
        'The scan icon is not on the event row: your role does not include event attendance.',
      ],
      bn: [
        'ফর্ম "closed" দেখাচ্ছে: হয় publish করা নেই, শেষ তারিখ পেরিয়েছে, আসন ভরেছে, বা টাকাওয়ালা অথচ Site settings-এ bKash/Nagad নম্বর নেই।',
        'কেউ email পায়নি: Email outbox-এ status আর error বার্তা দেখুন, তারপর Retry failed চাপুন।',
        'কেউ বলছেন নাম লিখিয়েছেন কিন্তু দেখছেন না: Registrations-এ email দিয়ে খুঁজুন। একই email দিয়ে দ্বিতীয় entry হয় না।',
        'মেনুতে প্রত্যাশিত পাতা নেই: আপনার role-এ সেটা নেই। super admin-কে role বদলাতে বলুন।',
        'event সারিতে scan আইকন নেই: আপনার role-এ event attendance নেই।',
      ],
    },
  },
];

const ui: Record<string, Text> = {
  title: { en: 'How to use the admin panel', bn: 'Admin panel ব্যবহারের গাইড' },
  subtitle: {
    en: 'Step-by-step help for the jobs you do most. Switch language any time.',
    bn: 'সবচেয়ে বেশি করা কাজগুলোর ধাপে ধাপে সহায়তা। ভাষা যখন খুশি বদলান।',
  },
  search: { en: 'Search this guide', bn: 'গাইডে খুঁজুন' },
  tip: { en: 'Good to know', bn: 'জেনে রাখুন' },
  none: { en: 'Nothing in the guide matches that.', bn: 'গাইডে এমন কিছু পাওয়া যায়নি।' },
  topics: { en: 'Topics', bn: 'বিষয়' },
};

const stored = (): Lang => {
  try { return localStorage.getItem('admin_help_lang') === 'bn' ? 'bn' : 'en'; } catch { return 'en'; }
};

export const Help: React.FC = () => {
  const [lang, setLang] = useState<Lang>(stored);
  const [query, setQuery] = useState('');

  const choose = (next: Lang) => {
    setLang(next);
    try { localStorage.setItem('admin_help_lang', next); } catch { /* the choice just will not be remembered */ }
  };

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return topics;
    return topics.filter((topic) => [topic.title.en, topic.title.bn, topic.intro.en, topic.intro.bn, ...topic.steps.en, ...topic.steps.bn]
      .join(' ').toLowerCase().includes(needle));
  }, [query]);

  return (
    <>
      <PageTitle title={ui.title[lang]} subtitle={ui.subtitle[lang]}
        actions={(
          <div className="inline-flex rounded-xl bg-white/15 p-1 text-sm font-semibold text-white" role="group" aria-label="Language">
            {(['en', 'bn'] as Lang[]).map((code) => (
              <button key={code} type="button" onClick={() => choose(code)} aria-pressed={lang === code}
                className={`rounded-lg px-3.5 py-1.5 transition ${lang === code ? 'bg-white text-indigo-700 shadow dark:bg-white dark:text-indigo-700' : 'text-white/85 hover:bg-white/10'}`}>
                {code === 'en' ? 'English' : 'বাংলা'}
              </button>
            ))}
          </div>
        )} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <aside className="min-w-0 lg:sticky lg:top-4 lg:self-start">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={ui.search[lang]} aria-label={ui.search[lang]}
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm focus:border-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-100" />
          </div>
          <nav className="mt-3 flex gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible" aria-label={ui.topics[lang]}>
            {shown.map((topic) => (
              <a key={topic.id} href={`#help-${topic.id}`}
                className="flex shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700 lg:border-transparent lg:bg-transparent lg:hover:bg-white">
                <topic.icon className="h-4 w-4 shrink-0 text-indigo-500" /> <span className="whitespace-nowrap lg:whitespace-normal">{topic.title[lang]}</span>
              </a>
            ))}
          </nav>
        </aside>

        <div className="min-w-0 space-y-4">
          {shown.map((topic) => (
            <Panel key={topic.id}>
              <section id={`help-${topic.id}`} className="scroll-mt-4 p-5 sm:p-6" lang={lang === 'bn' ? 'bn' : 'en'}>
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"><topic.icon className="h-5 w-5" /></span>
                  <div className="min-w-0">
                    <h2 className="text-lg font-bold text-slate-900 sm:text-xl">{topic.title[lang]}</h2>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">{topic.intro[lang]}</p>
                  </div>
                </div>
                {/* A real sequence, so the numbers carry meaning. */}
                <ol className="mt-4 space-y-3">
                  {topic.steps[lang].map((step, index) => (
                    <li key={index} className="flex gap-3 text-[15px] leading-relaxed text-slate-700">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white" aria-hidden="true">{index + 1}</span>
                      <span className="min-w-0">{step}</span>
                    </li>
                  ))}
                </ol>
                {topic.tip && (
                  <div className="mt-4 flex gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm leading-relaxed text-amber-900">
                    <BookOpen className="mt-0.5 h-4 w-4 shrink-0" />
                    <p><strong className="font-semibold">{ui.tip[lang]}: </strong>{topic.tip[lang]}</p>
                  </div>
                )}
              </section>
            </Panel>
          ))}
          {!shown.length && <Panel><p className="p-8 text-center text-sm text-slate-500">{ui.none[lang]}</p></Panel>}
        </div>
      </div>
    </>
  );
};

export default Help;
