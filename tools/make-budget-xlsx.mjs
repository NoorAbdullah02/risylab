import ExcelJS from 'exceljs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const outFile = join(here, '..', 'docs', 'RisyLab-Budget-and-Plan.xlsx');

const PINK = 'FFE6007E';
const DARK = 'FF12121A';
const SOFT = 'FFFDF2F8';
const LINE = 'FFE5E7EB';
const GREEN = 'FFECFDF5';
const AMBER = 'FFFFFBEB';

const MONEY = '"৳"#,##0';
const bn = new Intl.NumberFormat('bn-BD', { maximumFractionDigits: 0 });
const bnText = (n) => `${bn.format(n)} টাকা`;
const BANGLA_FONT = 'Nirmala UI';

const wb = new ExcelJS.Workbook();
wb.creator = 'RisyLab';
wb.title = 'RisyLab — Budget and Plan';
wb.subject = 'Platform budget, domain, hosting, dataset and work plan in BDT';
wb.created = new Date('2026-12-12T00:00:00Z');
wb.calcProperties.fullCalcOnLoad = true;

function styleTitle(sheet, text, columns, subtitle) {
  sheet.mergeCells(1, 1, 1, columns);
  const title = sheet.getCell(1, 1);
  title.value = text;
  title.font = { name: BANGLA_FONT, size: 18, bold: true, color: { argb: 'FFFFFFFF' } };
  title.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PINK } };
  title.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  sheet.getRow(1).height = 36;
  if (subtitle) {
    sheet.mergeCells(2, 1, 2, columns);
    const sub = sheet.getCell(2, 1);
    sub.value = subtitle;
    sub.font = { name: BANGLA_FONT, size: 10, color: { argb: 'FF4B5563' } };
    sub.alignment = { vertical: 'middle', horizontal: 'left', indent: 1, wrapText: true };
    sheet.getRow(2).height = 28;
  }
}

function styleHeader(row) {
  row.eachCell((cell) => {
    cell.font = { name: BANGLA_FONT, size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: DARK } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = { top: { style: 'thin', color: { argb: LINE } }, bottom: { style: 'thin', color: { argb: LINE } }, left: { style: 'thin', color: { argb: LINE } }, right: { style: 'thin', color: { argb: LINE } } };
  });
  row.height = 32;
}

function styleBody(sheet, fromRow, toRow, columns, { zebra = true } = {}) {
  for (let r = fromRow; r <= toRow; r += 1) {
    const row = sheet.getRow(r);
    row.eachCell({ includeEmpty: true }, (cell, col) => {
      if (col > columns) return;
      cell.font = { name: BANGLA_FONT, size: 10, color: { argb: 'FF1F2937' } };
      cell.alignment = { vertical: 'top', horizontal: col === 1 ? 'center' : 'left', wrapText: true };
      cell.border = { top: { style: 'hair', color: { argb: LINE } }, bottom: { style: 'hair', color: { argb: LINE } }, left: { style: 'hair', color: { argb: LINE } }, right: { style: 'hair', color: { argb: LINE } } };
      if (zebra && (r - fromRow) % 2 === 1) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF9FAFB' } };
      }
    });
    row.height = Math.max(row.height || 0, 30);
  }
}

function moneyCell(cell) {
  cell.numFmt = MONEY;
  cell.alignment = { vertical: 'top', horizontal: 'right' };
}

/* ------------------------------------------------------------------ *
 * Data
 * ------------------------------------------------------------------ */

const DATASET = [
  { item: 'অনলাইন সার্ভে (Google Forms)', qty: 5000, unit: 'রেসপন্স', unitCost: 0, low: 0, rec: 0, high: 0, note: 'ফর্ম ও ডেটা জমা বিনামূল্যে' },
  { item: 'মাঠ পরিদর্শন (পরিবহন)', qty: 20, unit: 'দিন', unitCost: 400, low: 4000, rec: 8000, high: 12000, note: 'প্রতি দিন ৪০০ টাকা ধরা হয়েছে' },
  { item: 'এনুমারেটর সম্মানী', qty: 20, unit: 'দিন', unitCost: 800, low: 8000, rec: 16000, high: 30000, note: 'প্রতি দিন ১ জন, ৮০০ টাকা' },
  { item: 'ডেটা এন্ট্রি ও পরিষ্কার করা', qty: 1, unit: 'ব্যাচ', unitCost: 10000, low: 5000, rec: 10000, high: 20000, note: 'Excel/CSV যাচাই ও ভুল সংশোধন' },
  { item: 'ইন্টারভিউ ট্রান্সক্রিপশন', qty: 20, unit: 'সাক্ষাৎকার', unitCost: 500, low: 5000, rec: 10000, high: 20000, note: 'প্রতি সাক্ষাৎকার ৫০০ টাকা' },
  { item: 'ছবি/টেক্সট অ্যানোটেশন', qty: 5000, unit: 'আইটেম', unitCost: 2, low: 0, rec: 10000, high: 30000, note: 'প্রতি আইটেম ২ টাকা' },
  { item: 'ডেটাসেট কার্ড ও ডকুমেন্টেশন', qty: 1, unit: 'সেট', unitCost: 0, low: 0, rec: 0, high: 0, note: 'টিম নিজে লিখবে' },
  { item: 'ওপেন ডেটাসেট হোস্টিং (Zenodo/OSF)', qty: 1, unit: 'সেট', unitCost: 0, low: 0, rec: 0, high: 0, note: 'DOI সহ ফ্রি হোস্টিং' },
  { item: 'ক্লাউড স্টোরেজ (২TB)', qty: 1, unit: 'বছর', unitCost: 3000, low: 1200, rec: 3000, high: 6000, note: 'কাঁচা ডেটা ও ব্যাকআপ' },
  { item: 'নীতিশাস্ত্র, সম্মতি ফর্ম ও রিভিউ', qty: 1, unit: 'সেট', unitCost: 5000, low: 3000, rec: 5000, high: 8000, note: 'অংশগ্রহণকারীর সম্মতি ও অনুমোদন' },
  { item: 'রিপোর্ট প্রিন্ট ও ডিজাইন', qty: 1, unit: 'ব্যাচ', unitCost: 4000, low: 2000, rec: 4000, high: 6000, note: 'ফলাফল শেয়ারিং' },
];

const datasetTotals = DATASET.reduce(
  (acc, row) => ({ low: acc.low + row.low, rec: acc.rec + row.rec, high: acc.high + row.high }),
  { low: 0, rec: 0, high: 0 },
);

const BUDGET = [
  {
    category: 'ডোমেইন ও ব্র্যান্ডিং',
    items: [
      { item: 'ডোমেইন (.org) — ১ বছর', type: 'বার্ষিক', low: 1500, rec: 1500, high: 3000, where: 'Cloudflare Registrar / Namecheap', note: 'প্রধান ঠিকানা, যেমন risylab.org' },
      { item: 'ডোমেইন (.com) — প্রতিরক্ষামূলক', type: 'বার্ষিক', low: 0, rec: 0, high: 1500, where: 'Namecheap', note: 'ব্র্যান্ড নাম রক্ষার জন্য, পরে' },
      { item: 'লোগো ও ব্র্যান্ড ফাইল', type: 'এককালীন', low: 0, rec: 0, high: 5000, where: 'Canva / ফ্রিল্যান্সার', note: 'বর্তমান লোগো থাকলে ৳০' },
      { item: 'SSL সার্টিফিকেট', type: 'বার্ষিক', low: 0, rec: 0, high: 0, where: "Let's Encrypt", note: 'স্বয়ংক্রিয় HTTPS, খরচ নেই' },
    ],
  },
  {
    category: 'হোস্টিং ও সার্ভার',
    items: [
      { item: 'অ্যাপ হোস্টিং', type: 'বার্ষিক', low: 0, rec: 7500, high: 25000, where: 'Render / Hetzner VPS', note: 'ফ্রি প্ল্যান ঘুমিয়ে পড়ে; ২GB VPS ভালো' },
      { item: 'ডেটাবেস (PostgreSQL)', type: 'বার্ষিক', low: 0, rec: 0, high: 27800, where: 'Neon ফ্রি / paid', note: 'এই সাইটে SQLite; বড় হলে Neon' },
      { item: 'ছবি ও PDF স্টোরেজ + CDN', type: 'বার্ষিক', low: 0, rec: 500, high: 3000, where: 'Cloudflare + Backblaze B2', note: '৫০GB পর্যন্ত খরচ কম' },
      { item: 'ডোমেইন ইমেইল (info@risylab.org)', type: 'বার্ষিক', low: 0, rec: 0, high: 3600, where: 'Zoho Mail ফ্রি / Google Workspace', note: 'ফ্রি প্ল্যানে ১ জন ব্যবহারকারী' },
    ],
  },
  {
    category: 'ইমেইল ও নিউজলেটার',
    items: [
      { item: 'ট্রানজেকশনাল ইমেইল', type: 'বার্ষিক', low: 0, rec: 0, high: 13200, where: 'Brevo (ফ্রি ৩০০/দিন)', note: 'রেজিস্ট্রেশন, রিমাইন্ডার, সার্টিফিকেট' },
      { item: 'নিউজলেটার ক্যাম্পেইন', type: 'বার্ষিক', low: 0, rec: 0, high: 0, where: 'Brevo (একই অ্যাকাউন্ট)', note: 'ফ্রি প্ল্যান দিয়ে শুরু' },
    ],
  },
  {
    category: 'সিকিউরিটি ও ব্যাকআপ',
    items: [
      { item: 'স্বয়ংক্রিয় ব্যাকআপ স্টোরেজ', type: 'বার্ষিক', low: 0, rec: 1200, high: 6000, where: 'Cloudflare R2 / Backblaze B2', note: 'প্রতিদিন ডেটাবেস ও ফাইল' },
      { item: 'মনিটরিং ও আপটাইম অ্যালার্ট', type: 'বার্ষিক', low: 0, rec: 0, high: 0, where: 'UptimeRobot ফ্রি', note: 'সাইট ডাউন হলে ইমেইল' },
      { item: 'সিকিউরিটি স্ক্যান', type: 'বার্ষিক', low: 0, rec: 0, high: 0, where: 'npm audit, OWASP ZAP', note: 'ফ্রি টুল' },
    ],
  },
  {
    category: 'ডেটাসেট ও গবেষণা',
    items: [
      { item: 'ফিল্ড সার্ভে ও ডেটাসেট খরচ', type: 'এককালীন', low: datasetTotals.low, rec: datasetTotals.rec, high: datasetTotals.high, where: 'বিস্তারিত: ডেটাসেট শিট', note: 'এনুমারেটর, ট্রান্সক্রিপশন, অ্যানোটেশন' },
    ],
  },
  {
    category: 'ডেভেলপমেন্ট ও রক্ষণাবেক্ষণ',
    items: [
      { item: 'ডেভেলপমেন্ট (নিজে বা টিম)', type: 'এককালীন', low: 0, rec: 0, high: 150000, where: 'ইন-হাউস / ফ্রিল্যান্সার', note: 'নিজে করলে টাকা লাগে না, সময় লাগে' },
      { item: 'মাসিক রক্ষণাবেক্ষণ (৪ ঘণ্টা)', type: 'বার্ষিক', low: 0, rec: 6000, high: 24000, where: 'টিম / ফ্রিল্যান্সার', note: 'আপডেট, ব্যাকআপ যাচাই, ছোট কাজ' },
    ],
  },
  {
    category: 'লঞ্চ ও প্রচার',
    items: [
      { item: 'সোশ্যাল ও প্রিন্ট প্রচার', type: 'এককালীন', low: 0, rec: 3000, high: 15000, where: 'Facebook, পোস্টার', note: 'ওয়েবিনার লঞ্চের সময়' },
      { item: 'ফটো ও ভিডিও কনটেন্ট', type: 'এককালীন', low: 0, rec: 0, high: 20000, where: 'ফ্রিল্যান্সার', note: 'গ্যালারি ও সোশ্যাল মিডিয়া' },
    ],
  },
  {
    category: 'এআই (ঐচ্ছিক)',
    items: [
      { item: 'AI API ক্রেডিট', type: 'বার্ষিক', low: 0, rec: 3000, high: 12000, where: 'Gemini / OpenAI', note: 'এজেন্ট চ্যাট চালু করলে' },
    ],
  },
];

const categoryTotals = BUDGET.map((group) => ({
  category: group.category,
  low: group.items.reduce((s, i) => s + i.low, 0),
  rec: group.items.reduce((s, i) => s + i.rec, 0),
  high: group.items.reduce((s, i) => s + i.high, 0),
}));
const grand = categoryTotals.reduce(
  (acc, c) => ({ low: acc.low + c.low, rec: acc.rec + c.rec, high: acc.high + c.high }),
  { low: 0, rec: 0, high: 0 },
);

const PHASES = [
  ['A', 'অডিট ও পরিকল্পনা', 'কোডবেস, ডিজাইন, ডেটা, গিট অবস্থা দেখা; রিপোর্ট ও চেকলিস্ট লেখা', 'কিছুই লাগে না', 0, '১ সপ্তাহ', 'সম্পন্ন'],
  ['B', 'ডিজাইন সিস্টেম ও পাবলিক সাইট', 'রঙ, ফন্ট, কম্পোনেন্ট, ২৫+ পাবলিক পেজ, ডার্ক/লাইট মোড, SEO', 'ডিজাইন টুল (ফ্রি)', 0, '৩ সপ্তাহ', 'চলমান'],
  ['C', 'ব্যাকএন্ড ও ডেটাবেস', 'Drizzle ORM, SQLite/Postgres, টেবিল, মাইগ্রেশন, API', 'VPS বা Render', 7500, '২ সপ্তাহ', 'চলমান'],
  ['D', 'অথেনটিকেশন ও পারমিশন', 'লগইন, পাসওয়ার্ড হ্যাশ, সেশন, ৬টি রোল, সার্ভার-সাইড চেক', 'ইমেইল সেবা', 0, '১ সপ্তাহ', 'পরিকল্পিত'],
  ['E', 'মেম্বার ম্যানেজমেন্ট ও পোর্টাল', 'মেম্বার আইডি, ডিজিটাল কার্ড, QR যাচাই, ড্যাশবোর্ড', 'PDF ও QR লাইব্রেরি (ফ্রি)', 0, '২ সপ্তাহ', 'পরিকল্পিত'],
  ['F', 'ফর্ম বিল্ডার ও আবেদন', '১২ ধরনের ফিল্ড, শর্ত, সীমা, আবেদন অনুমোদন, CSV', 'কিছুই লাগে না', 0, '২ সপ্তাহ', 'পরিকল্পিত'],
  ['G', 'ওয়েবিনার ও ইভেন্ট', 'সাপ্তাহিক সিরিজ, রেজিস্ট্রেশন, QR হাজিরা, টিকিট', 'Zoom/Google Meet', 0, '২ সপ্তাহ', 'পরিকল্পিত'],
  ['H', 'এআই এজেন্ট ডিরেক্টরি', 'এজেন্ট প্রোফাইল, ভার্সন, ডকুমেন্টেশন, স্ট্যাটাস', 'AI API (ঐচ্ছিক)', 3000, '১ সপ্তাহ', 'পরিকল্পিত'],
  ['I', 'গবেষণা, প্রজেক্ট, প্রকাশনা', 'প্রজেক্ট প্রোফাইল, DOI লিংক, গবেষণা দল', 'কিছুই লাগে না', 0, '১ সপ্তাহ', 'পরিকল্পিত'],
  ['J', 'সার্টিফিকেট ও QR যাচাই', 'টেমপ্লেট, PDF, ইউনিক আইডি, বাতিল করা', 'কিছুই লাগে না', 0, '১ সপ্তাহ', 'পরিকল্পিত'],
  ['K', 'CMS, রিসোর্স, নিউজলেটার', 'ব্লগ/নিউজ, ফাইল লাইব্রেরি, ইমেইল ক্যাম্পেইন', 'Brevo (ফ্রি)', 0, '২ সপ্তাহ', 'পরিকল্পিত'],
  ['L', 'অ্যানালিটিক্স ও রিপোর্ট', 'ভিজিটর, সদস্য বৃদ্ধি, হাজিরা, CSV এক্সপোর্ট', 'কিছুই লাগে না', 0, '১ সপ্তাহ', 'পরিকল্পিত'],
  ['M', 'সিকিউরিটি, টেস্ট, ডিপ্লয়', 'হেলমেট, CSRF, রেট লিমিট, টেস্ট, ব্যাকআপ, ডকুমেন্টেশন', 'VPS + ডোমেইন', 9000, '২ সপ্তাহ', 'পরিকল্পিত'],
  ['N', 'রুট গিট মেটাডেটা সরানো', 'শুধু .git ফোল্ডার মুছে ফেলা; সোর্স অক্ষত', 'ব্যবহারকারীর অনুমোদন', 0, '১ দিন', 'অনুমোদনের অপেক্ষায়'],
];

const NOTES = [
  ['মুদ্রা ও ধরন', 'সব টাকা বাংলাদেশি টাকা (৳)। ডলারের হিসাবে ১ USD = ৳১২২ ধরা হয়েছে। সব সংখ্যা বছরে একবারের সমতুল্য, নাহলে শিটে “ধরন” লেখা আছে।'],
  ['দাম অনুমান', 'এই দাম ২০২৬ সালের ডিসেম্বরের আনুমানিক বাজারদর। কেনার আগে সেবা প্রদানকারীর সাইটে দাম যাচাই করুন।'],
  ['ফ্রি দিয়ে শুরু', 'ডোমেইন ৳১,৫০০ + Render ফ্রি প্ল্যান + SQLite + Brevo ফ্রি + Cloudflare ফ্রি দিয়ে সাইট চালু করা যায়। শুধু ডেটাসেটের মাঠ খরচ লাগবে।'],
  ['কেন VPS', 'ফ্রি Render প্ল্যান নিষ্ক্রিয় হয়ে ঘুমায়। সাপ্তাহিক ওয়েবিনার ও ইমেইল রিমাইন্ডারের জন্য ছোট VPS (২GB RAM) ভালো।'],
  ['ডেটাবেস', 'এই প্ল্যাটফর্মে Drizzle ORM + SQLite ব্যবহার হচ্ছে। সদস্য ১০ হাজারের বেশি হলে বা একাধিক সার্ভার লাগলে Neon PostgreSQL-এ যাওয়া যায়।'],
  ['ইমেইল', 'Brevo ফ্রি প্ল্যানে দিনে ৩০০ মেইল। সার্ভারে SMTP কী বসালে রেজিস্ট্রেশন, রিমাইন্ডার ও সার্টিফিকেট মেইল যায়। কী না থাকলে মেইল “পাঠানো হয়নি” হিসেবে দেখায়, ভুয়া সাফল্য দেখায় না।'],
  ['ডেটাসেট', 'মাঠ খরচ, এনুমারেটর, ট্রান্সক্রিপশন ও অ্যানোটেশন “ডেটাসেট” শিটে আলাদা করা আছে। ওপেন ডেটাসেট Zenodo বা OSF-এ DOI সহ বিনামূল্যে রাখা যায়।'],
  ['পেমেন্ট', 'বিদেশি সেবা কিনতে ডুয়াল কারেন্সি কার্ড বা ডলার এনডোর্সমেন্ট লাগে। ব্যাংক চার্জ সাধারণত ২–৩%।'],
  ['ভ্যাট', 'বাংলাদেশে সেবা কিনলে ভ্যাট প্রযোজ্য হতে পারে। এখানে ভ্যাট ধরা হয়নি।'],
  ['নিরাপত্তা', 'সব গোপন কী (ডেটাবেস, SMTP, AI) .env ফাইলে রাখুন। কোডে বা গিটহাবে দেবেন না।'],
  ['ব্যাকআপ', 'প্রতিদিন ডেটাবেস ফাইল ও আপলোড করা ফাইলের কপি অন্য জায়গায় রাখুন। মাসে একবার রিস্টোর টেস্ট করুন।'],
  ['ফাইল ব্যবহার', '“সারসংক্ষেপ” শিটে মোট দেখুন। “বাজেট” শিটে নিজের পরিমাণ লিখলে সাবটোটাল নিজেই বদলাবে।'],
];

/* ------------------------------------------------------------------ *
 * Sheet 1 — Summary
 * ------------------------------------------------------------------ */

const summary = wb.addWorksheet('সারসংক্ষেপ', { views: [{ showGridLines: false }] });
summary.properties.tabColor = { argb: PINK };
styleTitle(
  summary,
  'রিসাইল্যাব ডিজিটাল প্ল্যাটফর্ম — বাজেট ও কাজের পরিকল্পনা',
  6,
  'তৈরি: ১২ ডিসেম্বর ২০২৬  •  মুদ্রা: বাংলাদেশি টাকা (৳)  •  ধরন: বছরে একবারের সমতুল্য খরচ  •  সব হিসাব আনুমানিক',
);
summary.columns = [
  { width: 6 },
  { width: 34 },
  { width: 26 },
  { width: 18 },
  { width: 24 },
  { width: 34 },
];

const sectionRow = (sheet, row, text, columns) => {
  sheet.mergeCells(row, 1, row, columns);
  const cell = sheet.getCell(row, 1);
  cell.value = text;
  cell.font = { name: BANGLA_FONT, size: 12, bold: true, color: { argb: DARK } };
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: SOFT } };
  cell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  sheet.getRow(row).height = 28;
};

sectionRow(summary, 4, '১. তিনটি বাজেট পরিকল্পনা', 6);
const summaryHeader = summary.getRow(5);
summaryHeader.values = ['#', 'পরিকল্পনা', 'কী থাকে', 'বার্ষিক মোট (৳)', 'কথায় (বাংলা)', 'মন্তব্য'];
styleHeader(summaryHeader);

const scenarios = [
  ['১', 'কম খরচ (শুরু)', 'ডোমেইন + ফ্রি হোস্টিং + ফ্রি ইমেইল + ছোট ডেটাসেট', grand.low, 'প্রথম বছরে সবচেয়ে কম টাকা'],
  ['২', 'প্রস্তাবিত', 'ডোমেইন + VPS + ব্যাকআপ + পূর্ণ ডেটাসেট + ছোট প্রচার', grand.rec, 'ওয়েবিনার ও সদস্য ব্যবস্থাপনার জন্য যথেষ্ট'],
  ['৩', 'বৃদ্ধি (ভবিষ্যৎ)', 'সব সেবা paid + ডেভেলপার + বড় ডেটাসেট', grand.high, 'অনুদান বা বিনিয়োগ পেলে'],
];
scenarios.forEach((row, index) => {
  const r = summary.getRow(6 + index);
  r.values = [row[0], row[1], row[2], row[3], bnText(row[3]), row[5]];
  moneyCell(r.getCell(4));
  r.getCell(5).font = { name: BANGLA_FONT, size: 10, bold: true, color: { argb: 'FF9D174D' } };
  r.getCell(2).font = { name: BANGLA_FONT, size: 11, bold: true };
  r.height = 34;
});
styleBody(summary, 6, 8, 6);
for (let r = 6; r <= 8; r += 1) {
  const row = summary.getRow(r);
  row.getCell(2).font = { name: BANGLA_FONT, size: 11, bold: true };
  row.getCell(5).font = { name: BANGLA_FONT, size: 10, bold: true, color: { argb: 'FF9D174D' } };
}

sectionRow(summary, 10, '২. খাতভিত্তিক খরচ (প্রস্তাবিত পরিকল্পনা)', 6);
const catHeader = summary.getRow(11);
catHeader.values = ['#', 'খাত', 'কম (৳)', 'প্রস্তাবিত (৳)', 'বাড়তি (৳)', 'মন্তব্য'];
styleHeader(catHeader);
categoryTotals.forEach((cat, index) => {
  const r = summary.getRow(12 + index);
  r.values = [bn.format(index + 1), cat.category, cat.low, cat.rec, cat.high, ''];
  [3, 4, 5].forEach((c) => moneyCell(r.getCell(c)));
  r.getCell(4).font = { name: BANGLA_FONT, size: 10, bold: true };
});
const totalRow = summary.getRow(12 + categoryTotals.length);
totalRow.values = ['', 'মোট', grand.low, grand.rec, grand.high, bnText(grand.rec)];
[3, 4, 5].forEach((c) => moneyCell(totalRow.getCell(c)));
totalRow.eachCell((cell) => {
  cell.font = { name: BANGLA_FONT, size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PINK } };
  cell.alignment = { vertical: 'middle', horizontal: 'center' };
});
totalRow.getCell(2).alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
totalRow.height = 30;
styleBody(summary, 12, 11 + categoryTotals.length, 6);
summary.autoFilter = { from: { row: 11, column: 1 }, to: { row: 11 + categoryTotals.length, column: 6 } };

const noteTop = 12 + categoryTotals.length + 3;
sectionRow(summary, noteTop, '৩. তিনটি জরুরি কথা', 6);
const quickNotes = [
  'ডোমেইন ছাড়া বাকি সব ফ্রি টিয়ারে শুরু করা যায়। প্রথম বছরে হাতে টাকা রাখুন ৳৩০,০০০–৳৯০,০০০।',
  'ডেটাসেটের খরচই সবচেয়ে বড় অংশ। তাই এটা আলাদা শিটে ভাগ করা আছে।',
  'সেবার দাম বদলায়। কেনার আগে ওয়েবসাইটে দেখে নিন। নিচের “নোট ও শর্ত” শিট পড়ুন।',
];
quickNotes.forEach((note, index) => {
  const r = summary.getRow(noteTop + 1 + index);
  summary.mergeCells(r.number, 1, r.number, 6);
  r.getCell(1).value = `•  ${note}`;
  r.getCell(1).font = { name: BANGLA_FONT, size: 10, color: { argb: 'FF374151' } };
  r.getCell(1).alignment = { vertical: 'middle', horizontal: 'left', indent: 1, wrapText: true };
  r.height = 26;
});

/* ------------------------------------------------------------------ *
 * Sheet 2 — Budget
 * ------------------------------------------------------------------ */

const budget = wb.addWorksheet('বাজেট', { views: [{ state: 'frozen', ySplit: 4, showGridLines: false }] });
budget.properties.tabColor = { argb: 'FFDB2777' };
styleTitle(budget, 'বাজেট — খরচের পূর্ণ তালিকা', 9, 'প্রতিটি সারিতে তিনটি পরিকল্পনা: কম / প্রস্তাবিত / বাড়তি। সব সংখ্যা বছরে একবারের সমতুল্য (এককালীন খরচ প্রথম বছরেই ধরা হয়েছে)।');
budget.columns = [
  { width: 5 },
  { width: 24 },
  { width: 36 },
  { width: 12 },
  { width: 16 },
  { width: 16 },
  { width: 16 },
  { width: 34 },
  { width: 40 },
];
const budgetHeader = budget.getRow(4);
budgetHeader.values = ['#', 'খাত', 'খরচের নাম', 'ধরন', 'কম (৳)', 'প্রস্তাবিত (৳)', 'বাড়তি (৳)', 'কোথায় / সেবা', 'নোট (বাংলা)'];
styleHeader(budgetHeader);

let rowIndex = 5;
let counter = 1;
const subtotalRows = [];
for (const group of BUDGET) {
  const firstRow = rowIndex;
  group.items.forEach((item) => {
    const row = budget.getRow(rowIndex);
    row.values = [counter++, group.category, item.item, item.type, item.low, item.rec, item.high, item.where, item.note];
    [5, 6, 7].forEach((c) => moneyCell(row.getCell(c)));
    row.getCell(4).alignment = { vertical: 'top', horizontal: 'center' };
    row.getCell(3).font = { name: BANGLA_FONT, size: 10, bold: true };
    rowIndex += 1;
  });
  const subRow = budget.getRow(rowIndex);
  subRow.values = ['', `${group.category} — উপমোট`, '', '', { formula: `SUM(E${firstRow}:E${rowIndex - 1})` }, { formula: `SUM(F${firstRow}:F${rowIndex - 1})` }, { formula: `SUM(G${firstRow}:G${rowIndex - 1})` }, '', ''];
  [5, 6, 7].forEach((c) => moneyCell(subRow.getCell(c)));
  subRow.eachCell((cell) => {
    cell.font = { name: BANGLA_FONT, size: 10, bold: true, color: { argb: DARK } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: SOFT } };
  });
  subtotalRows.push(rowIndex);
  rowIndex += 1;
}
const totalBudgetRow = rowIndex;
const totalRow2 = budget.getRow(totalBudgetRow);
const sumOf = (letter) => subtotalRows.map((r) => `${letter}${r}`).join('+');
totalRow2.values = ['', 'সর্বমোট', '', '', { formula: sumOf('E') }, { formula: sumOf('F') }, { formula: sumOf('G') }, '', bnText(grand.rec)];
[5, 6, 7].forEach((c) => moneyCell(totalRow2.getCell(c)));
totalRow2.eachCell((cell) => {
  cell.font = { name: BANGLA_FONT, size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PINK } };
});
styleBody(budget, 5, totalBudgetRow - 1, 9);
for (const r of subtotalRows) {
  budget.getRow(r).eachCell({ includeEmpty: true }, (cell) => {
    cell.font = { name: BANGLA_FONT, size: 10, bold: true, color: { argb: DARK } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: SOFT } };
  });
}
budget.autoFilter = { from: { row: 4, column: 1 }, to: { row: totalBudgetRow - 1, column: 9 } };
budget.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 } };

/* ------------------------------------------------------------------ *
 * Sheet 3 — Dataset
 * ------------------------------------------------------------------ */

const datasetSheet = wb.addWorksheet('ডেটাসেট', { views: [{ state: 'frozen', ySplit: 4, showGridLines: false }] });
datasetSheet.properties.tabColor = { argb: 'FF0EA5E9' };
styleTitle(datasetSheet, 'ডেটাসেট ও গবেষণা খরচ', 9, 'গবেষণার কাঁচা ডেটা সংগ্রহ, পরিষ্কার, সংরক্ষণ ও প্রকাশের আনুমানিক খরচ। পরিমাণ ও একক দাম বদলালে মোট নিজেই বদলাবে।');
datasetSheet.columns = [
  { width: 5 },
  { width: 38 },
  { width: 12 },
  { width: 12 },
  { width: 14 },
  { width: 14 },
  { width: 14 },
  { width: 14 },
  { width: 36 },
];
const dsHeader = datasetSheet.getRow(4);
dsHeader.values = ['#', 'খরচের খাত', 'পরিমাণ', 'একক', 'একক দাম (৳)', 'মোট (৳)', 'কম (৳)', 'বাড়তি (৳)', 'নোট'];
styleHeader(dsHeader);

DATASET.forEach((item, index) => {
  const r = datasetSheet.getRow(5 + index);
  r.values = [
    index + 1,
    item.item,
    item.qty,
    item.unit,
    item.unitCost,
    { formula: `C${5 + index}*E${5 + index}` },
    item.low,
    item.high,
    item.note,
  ];
  [5, 6, 7, 8].forEach((c) => moneyCell(r.getCell(c)));
  r.getCell(6).font = { name: BANGLA_FONT, size: 10, bold: true };
});
const dsTotalRow = 5 + DATASET.length;
const dsTotal = datasetSheet.getRow(dsTotalRow);
dsTotal.values = ['', 'মোট', '', '', '', { formula: `SUM(F5:F${dsTotalRow - 1})` }, { formula: `SUM(G5:G${dsTotalRow - 1})` }, { formula: `SUM(H5:H${dsTotalRow - 1})` }, bnText(datasetTotals.rec)];
[5, 6, 7, 8].forEach((c) => moneyCell(dsTotal.getCell(c)));
dsTotal.eachCell((cell) => {
  cell.font = { name: BANGLA_FONT, size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0369A1' } };
});
styleBody(datasetSheet, 5, dsTotalRow - 1, 9);
datasetSheet.mergeCells(dsTotalRow + 2, 1, dsTotalRow + 2, 9);
datasetSheet.getCell(dsTotalRow + 2, 1).value = 'টিপস: প্রশ্নপত্র, সম্মতি ফর্ম, কোডবুক ও ডেটা ডিকশনারি একই ফোল্ডারে রাখুন। প্রতিটি ফাইলের নামের সঙ্গে তারিখ দিন। ওপেন ডেটাসেটে ব্যক্তিগত তথ্য (নাম, ফোন, ইমেইল) রাখবেন না।';
datasetSheet.getCell(dsTotalRow + 2, 1).font = { name: BANGLA_FONT, size: 10, italic: true, color: { argb: 'FF075985' } };
datasetSheet.getCell(dsTotalRow + 2, 1).alignment = { wrapText: true, vertical: 'middle' };
datasetSheet.getRow(dsTotalRow + 2).height = 40;
datasetSheet.autoFilter = { from: { row: 4, column: 1 }, to: { row: dsTotalRow - 1, column: 9 } };

/* ------------------------------------------------------------------ *
 * Sheet 4 — Phases
 * ------------------------------------------------------------------ */

const phases = wb.addWorksheet('কাজের ধাপ', { views: [{ state: 'frozen', ySplit: 4, showGridLines: false }] });
phases.properties.tabColor = { argb: 'FF22C55E' };
styleTitle(phases, 'কী করতে চাই — ধাপে ধাপে কাজ', 8, 'এই প্ল্যাটফর্ম তৈরির পরিকল্পনা। “অবস্থা” কলামে এখনকার সত্যিকারের অবস্থা লেখা আছে।');
phases.columns = [
  { width: 5 },
  { width: 6 },
  { width: 30 },
  { width: 52 },
  { width: 26 },
  { width: 14 },
  { width: 15 },
  { width: 18 },
];
const phHeader = phases.getRow(4);
phHeader.values = ['#', 'ধাপ', 'কাজের নাম', 'কী করব', 'যা লাগবে', 'আনুমানিক খরচ (৳)', 'সময়', 'অবস্থা'];
styleHeader(phHeader);
PHASES.forEach((phase, index) => {
  const r = phases.getRow(5 + index);
  r.values = [index + 1, phase[0], phase[1], phase[2], phase[3], phase[4], phase[5], phase[6]];
  moneyCell(r.getCell(6));
  r.getCell(3).font = { name: BANGLA_FONT, size: 10, bold: true };
  const status = phase[6];
  r.getCell(8).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: status === 'সম্পন্ন' ? GREEN : status === 'চলমান' ? AMBER : 'FFF3F4F6' },
  };
});
styleBody(phases, 5, 4 + PHASES.length, 8);
phases.getRow(5 + PHASES.length).values = ['', '', 'মোট', '', '', { formula: `SUM(F5:F${4 + PHASES.length})` }, '', 'খরচ একবারই, বছরে নয়'];
moneyCell(phases.getRow(5 + PHASES.length).getCell(6));
phases.getRow(5 + PHASES.length).eachCell((cell) => {
  cell.font = { name: BANGLA_FONT, size: 10, bold: true };
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: SOFT } };
});
phases.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 };

/* ------------------------------------------------------------------ *
 * Sheet 5 — Recurring years
 * ------------------------------------------------------------------ */

const yearly = wb.addWorksheet('বার্ষিক খরচ', { views: [{ showGridLines: false }] });
yearly.properties.tabColor = { argb: 'FFF59E0B' };
styleTitle(yearly, 'পরের বছরগুলোতে খরচ', 5, 'শুধু নিয়মিত (বার্ষিক) খরচ। প্রতি বছর ১০% বৃদ্ধি ধরা হয়েছে। ডেটাসেট ও ডেভেলপমেন্ট প্রথম বছরের এককালীন খরচ।');
yearly.columns = [{ width: 6 }, { width: 34 }, { width: 18 }, { width: 18 }, { width: 18 }];
const yearHeader = yearly.getRow(4);
yearHeader.values = ['#', 'খরচের খাত', 'বছর ১ (৳)', 'বছর ২ (৳)', 'বছর ৩ (৳)'];
styleHeader(yearHeader);

const recurring = BUDGET.flatMap((group) => group.items.filter((item) => item.type === 'বার্ষিক').map((item) => ({ ...item, category: group.category })));
recurring.forEach((item, index) => {
  const r = yearly.getRow(5 + index);
  r.values = [index + 1, `${item.item}`, item.rec || 0, { formula: `C${5 + index}*1.1` }, { formula: `D${5 + index}*1.1` }];
  [3, 4, 5].forEach((c) => moneyCell(r.getCell(c)));
});
const yearTotal = 5 + recurring.length;
yearly.getRow(yearTotal).values = ['', 'নিয়মিত খরচের মোট', { formula: `SUM(C5:C${yearTotal - 1})` }, { formula: `SUM(D5:D${yearTotal - 1})` }, { formula: `SUM(E5:E${yearTotal - 1})` }];
[3, 4, 5].forEach((c) => moneyCell(yearly.getRow(yearTotal).getCell(c)));
yearly.getRow(yearTotal).eachCell((cell) => {
  cell.font = { name: BANGLA_FONT, size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFB45309' } };
});
const oneTime = BUDGET.flatMap((g) => g.items.filter((i) => i.type === 'এককালীন')).reduce((s, i) => s + i.rec, 0);
yearly.getRow(yearTotal + 2).values = ['', 'প্রথম বছরের এককালীন খরচ (ডেটাসেট + লঞ্চ + ডেভেলপমেন্ট)', oneTime, '', ''];
moneyCell(yearly.getRow(yearTotal + 2).getCell(3));
yearly.getRow(yearTotal + 2).getCell(2).font = { name: BANGLA_FONT, size: 10, bold: true };
yearly.getRow(yearTotal + 4).values = ['', 'প্রথম বছরের সর্বমোট (প্রস্তাবিত)', { formula: `C${yearTotal}+C${yearTotal + 2}` }, '', ''];
moneyCell(yearly.getRow(yearTotal + 4).getCell(3));
yearly.getRow(yearTotal + 4).eachCell((cell) => {
  cell.font = { name: BANGLA_FONT, size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PINK } };
});
styleBody(yearly, 5, yearTotal - 1, 5);

/* ------------------------------------------------------------------ *
 * Sheet 6 — Notes
 * ------------------------------------------------------------------ */

const notes = wb.addWorksheet('নোট ও শর্ত', { views: [{ showGridLines: false }] });
notes.properties.tabColor = { argb: 'FF6B7280' };
styleTitle(notes, 'নোট, শর্ত ও ব্যবহারের নিয়ম', 3, 'টাকা খরচের আগে এই শিটটি পড়ুন।');
notes.columns = [{ width: 6 }, { width: 30 }, { width: 100 }];
const noteHeader = notes.getRow(4);
noteHeader.values = ['#', 'বিষয়', 'বিবরণ'];
styleHeader(noteHeader);
NOTES.forEach((note, index) => {
  const r = notes.getRow(5 + index);
  r.values = [index + 1, note[0], note[1]];
  r.getCell(2).font = { name: BANGLA_FONT, size: 10, bold: true };
  r.height = 38;
});
styleBody(notes, 5, 4 + NOTES.length, 3);
notes.getCell(5 + NOTES.length + 2, 2).value = 'ফাইল:';
notes.getCell(5 + NOTES.length + 2, 3).value = 'docs/RisyLab-Budget-and-Plan.xlsx';
notes.getCell(6 + NOTES.length + 2, 2).value = 'কীভাবে খুলবেন:';
notes.getCell(6 + NOTES.length + 2, 3).value = 'Microsoft Excel, Google Sheets বা WPS Office দিয়ে খুলুন। Google Sheets-এ টাকা সঠিক দেখাতে বাংলা ফন্ট দরকার হতে পারে।';

const applyPrint = (ws, orientation = 'landscape', fitToHeight = 0) => {
  ws.pageSetup = {
    orientation,
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight,
    paperSize: 9,
    horizontalCentered: true,
    margins: { left: 0.3, right: 0.3, top: 0.45, bottom: 0.45, header: 0.2, footer: 0.2 },
  };
  ws.printOptions = { showGridLines: false };
  ws.headerFooter = { oddFooter: '&L&8RisyLab&R&8Page &P of &N' };
};
applyPrint(summary, 'portrait');
applyPrint(budget, 'landscape', 1);
applyPrint(datasetSheet, 'landscape');
applyPrint(phases, 'landscape');
applyPrint(yearly, 'portrait');
applyPrint(notes, 'portrait');

await wb.xlsx.writeFile(outFile);
console.log(JSON.stringify({ file: outFile, totals: grand, dataset: datasetTotals, oneTime }, null, 2));
