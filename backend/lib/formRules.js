// Question types and their extra rules, shared by the admin and public routes.
export const OTHER = 'Other: ';
export const CHOICE_TYPES = ['select', 'radio', 'checkbox'];

const whole = (value, low, high) => {
  const n = Math.round(Number(value));
  return Number.isFinite(n) && n >= low && n <= high ? n : undefined;
};

/** Keeps only the rules that make sense for this type of question. */
export function readRules(type, raw) {
  const rules = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const out = {};
  if (CHOICE_TYPES.includes(type)) {
    if (rules.other) out.other = true;
    if (rules.shuffle) out.shuffle = true;
  }
  if (['text', 'textarea', 'checkbox', 'number'].includes(type)) {
    for (const key of ['min', 'max']) {
      const value = rules[key] === '' || rules[key] === undefined || rules[key] === null ? undefined : whole(rules[key], -1_000_000, 1_000_000);
      if (value !== undefined) out[key] = value;
    }
  }
  if (type === 'scale') {
    out.scale = whole(rules.scale, 3, 10) || 5;
    if (rules.low) out.low = String(rules.low).slice(0, 40);
    if (rules.high) out.high = String(rules.high).slice(0, 40);
  }
  if (type === 'heading' && rules.newPage) out.newPage = true;
  return out;
}

/** The problem with a non-empty answer, or '' when it is fine. */
export function answerProblem(field, value, options, rules) {
  const label = field.label;
  const allowed = (item) => options.includes(item) || (rules.other && item.startsWith(OTHER) && item.slice(OTHER.length).trim().length > 0);
  if (['select', 'radio'].includes(field.type) && options.length && !allowed(String(value))) return `${label} has an invalid choice.`;
  if (field.type === 'checkbox') {
    if (options.length && value.some((item) => !allowed(item))) return `${label} has an invalid choice.`;
    if (rules.min !== undefined && value.length < rules.min) return `${label}: choose at least ${rules.min}.`;
    if (rules.max !== undefined && value.length > rules.max) return `${label}: choose at most ${rules.max}.`;
  }
  if (['text', 'textarea'].includes(field.type)) {
    if (rules.min !== undefined && String(value).length < rules.min) return `${label} needs at least ${rules.min} characters.`;
    if (rules.max !== undefined && String(value).length > rules.max) return `${label} allows at most ${rules.max} characters.`;
  }
  if (field.type === 'number') {
    if (rules.min !== undefined && Number(value) < rules.min) return `${label} must be ${rules.min} or more.`;
    if (rules.max !== undefined && Number(value) > rules.max) return `${label} must be ${rules.max} or less.`;
  }
  if (field.type === 'rating' && !/^[1-5]$/.test(String(value))) return `${label} must be 1 to 5.`;
  if (field.type === 'scale') {
    const n = Number(value);
    if (!Number.isInteger(n) || n < 1 || n > (rules.scale || 5)) return `${label} must be 1 to ${rules.scale || 5}.`;
  }
  if (field.type === 'time' && !/^\d{2}:\d{2}$/.test(String(value))) return `${label} is not a valid time.`;
  return '';
}
