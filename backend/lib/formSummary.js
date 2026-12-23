import { json } from '../db/index.js';

const shown = (value) => (Array.isArray(value) ? value.join(', ') : value === true ? 'Yes' : value === false ? '' : String(value ?? ''));

/** Totals per question, for the responses overview. */
export function summarise(fields, rows) {
  const answers = rows.map((row) => json(row.data, {}) || {});
  return fields.filter((field) => field.type !== 'heading').map((field) => {
    const values = answers.map((item) => item[field.name]).filter((value) => (Array.isArray(value) ? value.length : value !== undefined && value !== '' && value !== false));
    const base = { name: field.name, label: field.label, type: field.type, answered: values.length };
    if (['select', 'radio', 'checkbox', 'rating', 'scale', 'consent'].includes(field.type)) {
      const counts = new Map();
      if (['select', 'radio', 'checkbox'].includes(field.type)) for (const option of json(field.options, [])) counts.set(option, 0);
      for (const value of values.flat()) {
        const key = String(value).startsWith('Other: ') ? 'Other' : shown(value);
        counts.set(key, (counts.get(key) || 0) + 1);
      }
      const scored = ['rating', 'scale'].includes(field.type);
      const entries = [...counts].sort((a, b) => (scored ? Number(a[0]) - Number(b[0]) : 0));
      return { ...base, counts: entries.map(([label, n]) => ({ label, n })), average: scored && values.length ? Math.round((values.reduce((sum, v) => sum + Number(v), 0) / values.length) * 10) / 10 : null };
    }
    if (field.type === 'photo') return base;
    return { ...base, latest: values.slice(0, 5).map(shown) };
  });
}

export const csvColumns = (fields) => fields.filter((field) => field.type !== 'heading').map((field) => ({
  label: field.label,
  value: (row) => shown((json(row.data, {}) || {})[field.name]),
}));
