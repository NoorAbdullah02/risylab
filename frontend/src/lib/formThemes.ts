import type { CSSProperties } from 'react';

/** Colours an admin can give a form. The empty key is the site's navy and gold. */
export const FORM_THEMES = [
  { key: '', label: 'Navy and gold', main: '#1b2d52', accent: '#c9973f' },
  { key: 'blue', label: 'Blue', main: '#1e3a8a', accent: '#3b82f6' },
  { key: 'teal', label: 'Teal', main: '#134e4a', accent: '#0d9488' },
  { key: 'purple', label: 'Purple', main: '#4c1d95', accent: '#8b5cf6' },
  { key: 'rose', label: 'Rose', main: '#881337', accent: '#e11d48' },
  { key: 'orange', label: 'Orange', main: '#7c2d12', accent: '#ea580c' },
];

export const themeStyle = (key?: string): CSSProperties => {
  const theme = FORM_THEMES.find((item) => item.key === (key || '')) || FORM_THEMES[0];
  return { '--fa': theme.main, '--fa2': theme.accent } as CSSProperties;
};
