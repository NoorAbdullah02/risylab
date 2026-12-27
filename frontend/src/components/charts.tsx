import React, { useEffect, useMemo, useRef, useState } from 'react';

/**
 * A small chart kit drawn with plain SVG, so there is no charting library to
 * load. Every chart reads at a glance, shows its numbers on hover, touch and
 * keyboard, and draws itself in once (not at all for people who ask for less
 * motion). The `tone` picks the palette: indigo for the admin panel, navy and
 * brass for the public site.
 */

export type Tone = 'indigo' | 'navy';

const TONES: Record<Tone, { line: string; area: string; accent: string; bar: [string, string] }> = {
  indigo: { line: '#4f46e5', area: '#6366f1', accent: '#0891b2', bar: ['#818cf8', '#4f46e5'] },
  navy: { line: '#24507f', area: '#3b6ea8', accent: '#c9973f', bar: ['#5b8fc4', '#24507f'] },
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** 2026-12-24 → "24 Dec", without any timezone shifting. */
export const shortDay = (iso: string) => {
  const [year, month, day] = String(iso).slice(0, 10).split('-').map(Number);
  return year && month ? `${day} ${MONTHS[month - 1]}` : String(iso);
};

/** 1280 → "1.3k". */
export const compact = (value: number) => {
  if (value >= 10000) return `${Math.round(value / 1000)}k`;
  if (value >= 1000) return `${(value / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(Math.round(value));
};

/** Round axis ticks that include 0 and end at or above the maximum. */
const niceTicks = (max: number) => {
  if (max <= 4) {
    const top = Math.max(1, Math.ceil(max));
    return { top, ticks: Array.from({ length: top + 1 }, (_, index) => index) };
  }
  const rough = max / 5;
  const power = 10 ** Math.floor(Math.log10(rough));
  // 2.5 steps (25, 250…) keep the top of the axis close to the data; they only apply where they stay whole numbers.
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).filter(Number.isInteger).find((candidate) => candidate >= rough) || rough;
  const top = Math.ceil(max / step) * step;
  return { top, ticks: Array.from({ length: Math.round(top / step) + 1 }, (_, index) => index * step) };
};

/** A smooth curve through the points that never overshoots between them (monotone cubic). */
const smooth = (pts: [number, number][]) => {
  const n = pts.length;
  if (n === 0) return '';
  if (n === 1) return `M${pts[0][0]},${pts[0][1]}`;
  const dx = pts.slice(1).map((p, i) => p[0] - pts[i][0]);
  const slope = pts.slice(1).map((p, i) => (p[1] - pts[i][1]) / dx[i]);
  const m = new Array<number>(n);
  m[0] = slope[0];
  m[n - 1] = slope[n - 2];
  for (let i = 1; i < n - 1; i += 1) m[i] = slope[i - 1] * slope[i] <= 0 ? 0 : (slope[i - 1] + slope[i]) / 2;
  for (let i = 0; i < n - 1; i += 1) {
    if (slope[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
    const a = m[i] / slope[i];
    const b = m[i + 1] / slope[i];
    const s = a * a + b * b;
    if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * slope[i]; m[i + 1] = t * b * slope[i]; }
  }
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < n - 1; i += 1) {
    const h = dx[i] / 3;
    d += ` C${pts[i][0] + h},${pts[i][1] + m[i] * h} ${pts[i + 1][0] - h},${pts[i + 1][1] - m[i + 1] * h} ${pts[i + 1][0]},${pts[i + 1][1]}`;
  }
  return d;
};

const useSize = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    setSize({ width: el.clientWidth, height: el.clientHeight });
    const observer = new ResizeObserver(([entry]) => setSize({ width: Math.round(entry.contentRect.width), height: Math.round(entry.contentRect.height) }));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, size] as const;
};

/* ------------------------------ trend line ------------------------------ */

export type TrendPoint = { label: string; value: number };

export const TrendChart: React.FC<{
  points: TrendPoint[];
  /** Leave out to fill the height of the parent (which then needs a height of its own). */
  height?: number;
  tone?: Tone;
  unit?: string;
  emptyText?: string;
  className?: string;
}> = ({ points, height: fixedHeight, tone = 'indigo', unit = 'views', emptyText = 'Nothing recorded in this period.', className = '' }) => {
  const [ref, size] = useSize();
  const width = size.width;
  const height = fixedHeight ?? Math.max(220, size.height);
  const [active, setActive] = useState<number | null>(null);
  const uid = React.useId().replace(/:/g, '');
  const palette = TONES[tone];

  const n = points.length;
  const padL = 36;
  const padR = 12;
  const padT = 18;
  const padB = 24;
  const plotW = Math.max(10, width - padL - padR);
  const plotH = height - padT - padB;
  const max = Math.max(0, ...points.map((point) => point.value));
  const { top, ticks } = niceTicks(max);
  const px = (i: number) => padL + (n < 2 ? plotW / 2 : (i / (n - 1)) * plotW);
  const py = (v: number) => padT + plotH - (v / top) * plotH;

  const line = useMemo(() => smooth(points.map((point, i) => [px(i), py(point.value)] as [number, number])),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [points, width, height, top]);
  const area = n > 1 ? `${line} L${px(n - 1)},${padT + plotH} L${px(0)},${padT + plotH} Z` : '';

  const peak = max > 0 ? points.findIndex((point) => point.value === max) : -1;
  const total = points.reduce((sum, point) => sum + point.value, 0);
  const labelCount = width < 420 ? 3 : 5;
  const labelAt = n < 2 ? [0] : [...new Set(Array.from({ length: Math.min(labelCount, n) }, (_, i) => Math.round((i * (n - 1)) / (Math.min(labelCount, n) - 1))))];

  const move = (event: React.PointerEvent<SVGSVGElement>) => {
    if (n < 1) return;
    const box = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - box.left - padL) / plotW;
    setActive(Math.min(n - 1, Math.max(0, Math.round(ratio * (n - 1)))));
  };
  const keys = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowRight') { event.preventDefault(); setActive((i) => Math.min(n - 1, (i ?? -1) + 1)); }
    else if (event.key === 'ArrowLeft') { event.preventDefault(); setActive((i) => Math.max(0, (i ?? n) - 1)); }
    else if (event.key === 'Escape') setActive(null);
  };

  const shown = active === null ? null : points[active];
  const tipLeft = active === null ? 0 : Math.min(Math.max(px(active), 56), Math.max(56, width - 56));

  return (
    <div
      ref={ref}
      className={`relative select-none outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 ${className}`}
      style={fixedHeight ? { height: fixedHeight } : { minHeight: 220 }}
      tabIndex={0}
      role="img"
      aria-label={`Line chart, ${total} ${unit} in total${peak >= 0 ? `, highest on ${points[peak].label} with ${max}` : ''}. Use the arrow keys to read each point.`}
      onKeyDown={keys}
      onBlur={() => setActive(null)}
    >
      {width > 0 && (
        <svg width={width} height={height} className="block overflow-visible" style={{ touchAction: 'pan-y' }}
          onPointerMove={move} onPointerDown={move} onPointerLeave={() => setActive(null)} aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-fill`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={palette.area} stopOpacity="0.3" />
              <stop offset="1" stopColor={palette.area} stopOpacity="0" />
            </linearGradient>
          </defs>

          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={padL} x2={width - padR} y1={py(tick)} y2={py(tick)}
                className="stroke-slate-200 dark:stroke-slate-700" strokeDasharray={tick === 0 ? undefined : '3 5'} />
              <text x={padL - 8} y={py(tick) + 3.5} textAnchor="end" fontSize="10" className="fill-slate-400 dark:fill-slate-500">{compact(tick)}</text>
            </g>
          ))}
          {labelAt.map((index, i) => (
            <text key={index} x={px(index)} y={height - 6} fontSize="10" className="fill-slate-400 dark:fill-slate-500"
              textAnchor={i === 0 && labelAt.length > 1 ? 'start' : i === labelAt.length - 1 && labelAt.length > 1 ? 'end' : 'middle'}>
              {points[index]?.label}
            </text>
          ))}

          {max === 0 ? (
            <text x={padL + plotW / 2} y={padT + plotH / 2} textAnchor="middle" fontSize="12" className="fill-slate-400">{emptyText}</text>
          ) : (
            <g key={`${n}-${max}-${total}`}>
              {area && <path d={area} fill={`url(#${uid}-fill)`} className="chart-area" />}
              <path d={line} fill="none" stroke={palette.line} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" pathLength={1} className="chart-line" />
            </g>
          )}

          {max > 0 && peak >= 0 && peak !== n - 1 && active === null && (
            <g>
              <circle cx={px(peak)} cy={py(max)} r="3.5" fill={palette.accent} stroke="#fff" strokeWidth="1.5" />
              <text x={px(peak)} y={py(max) - 9} textAnchor="middle" fontSize="10" fontWeight="700" fill={palette.accent}>{compact(max)}</text>
            </g>
          )}
          {max > 0 && n > 0 && active === null && (
            <circle cx={px(n - 1)} cy={py(points[n - 1].value)} r="4.2" fill="#fff" stroke={palette.accent} strokeWidth="2.2" />
          )}

          {active !== null && shown && (
            <g>
              <line x1={px(active)} x2={px(active)} y1={padT} y2={padT + plotH} stroke={palette.line} strokeOpacity="0.35" />
              <circle cx={px(active)} cy={py(shown.value)} r="5" fill={palette.line} stroke="#fff" strokeWidth="2" />
            </g>
          )}
        </svg>
      )}

      {shown && (
        <div className="pointer-events-none absolute z-10 -translate-x-1/2 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs text-white shadow-lg"
          style={{ left: tipLeft, top: Math.max(0, py(shown.value) - 52) }}>
          <span className="block text-[10px] text-slate-300">{shown.label}</span>
          <span className="font-bold tabular-nums">{shown.value}</span> <span className="text-slate-300">{unit}</span>
        </div>
      )}
      <span className="sr-only" aria-live="polite">{shown ? `${shown.label}: ${shown.value} ${unit}` : ''}</span>
    </div>
  );
};

/* ---------------------------------- donut --------------------------------- */

export type Slice = { label: string; value: number; color: string };

export const Donut: React.FC<{
  slices: Slice[];
  size?: number;
  thickness?: number;
  centerLabel?: string;
  className?: string;
}> = ({ slices, size = 148, thickness = 17, centerLabel = 'in total', className = '' }) => {
  const [hot, setHot] = useState<number | null>(null);
  const live = slices.filter((slice) => slice.value > 0);
  const total = live.reduce((sum, slice) => sum + slice.value, 0);
  const r = (size - thickness) / 2;
  const C = 2 * Math.PI * r;
  const gap = live.length > 1 ? 3 : 0;
  let used = 0;
  const focus = hot === null ? null : live[hot];

  return (
    <div className={`flex flex-wrap items-center gap-x-6 gap-y-4 ${className}`}>
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img"
          aria-label={total ? `Breakdown of ${total}: ${live.map((slice) => `${slice.label} ${slice.value}`).join(', ')}` : 'No data yet'}>
          <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
            <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={thickness} className="stroke-slate-100 dark:stroke-slate-800" />
            {live.map((slice, index) => {
              const length = (slice.value / total) * C;
              const dash = Math.max(0, length - gap);
              const offset = -used;
              used += length;
              return (
                <circle key={slice.label} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={slice.color}
                  strokeWidth={hot === index ? thickness + 3 : thickness} strokeDasharray={`${dash} ${C - dash}`} strokeDashoffset={offset}
                  className="chart-donut" style={{ opacity: hot === null || hot === index ? 1 : 0.3, transition: 'opacity .2s, stroke-width .2s', animationDelay: `${index * 90}ms` }}
                  onMouseEnter={() => setHot(index)} onMouseLeave={() => setHot(null)} />
              );
            })}
          </g>
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-2xl font-black leading-none tabular-nums text-slate-900 dark:text-white">{focus ? focus.value : total}</span>
          <span className="mt-1 max-w-[6rem] truncate text-[11px] capitalize text-slate-500 dark:text-slate-400">{focus ? focus.label : centerLabel}</span>
        </div>
      </div>

      <ul className="min-w-[11rem] flex-1 space-y-1.5 text-sm">
        {live.map((slice, index) => (
          <li key={slice.label} tabIndex={0}
            className={`flex items-center gap-2 rounded-md px-1.5 py-1 outline-none transition focus-visible:ring-2 focus-visible:ring-indigo-300 ${hot === index ? 'bg-slate-100 dark:bg-slate-800' : ''}`}
            onMouseEnter={() => setHot(index)} onMouseLeave={() => setHot(null)} onFocus={() => setHot(index)} onBlur={() => setHot(null)}>
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: slice.color }} aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate capitalize text-slate-600 dark:text-slate-300">{slice.label}</span>
            <span className="font-semibold tabular-nums text-slate-900 dark:text-white">{slice.value}</span>
            <span className="w-9 text-right text-xs tabular-nums text-slate-400">{Math.round((slice.value / total) * 100)}%</span>
          </li>
        ))}
        {!live.length && <li className="text-slate-500">Nothing to show yet.</li>}
      </ul>
    </div>
  );
};

/* ------------------------------- ranked bars ------------------------------ */

export const RankBars: React.FC<{
  rows: { label: string; value: number; hint?: string }[];
  tone?: Tone;
  mono?: boolean;
  empty?: string;
  className?: string;
}> = ({ rows, tone = 'indigo', mono = false, empty = 'Nothing yet.', className = '' }) => {
  const palette = TONES[tone];
  const max = Math.max(1, ...rows.map((row) => row.value));
  if (!rows.length) return <p className="text-sm text-slate-500">{empty}</p>;
  return (
    <ul className={`space-y-3 ${className}`}>
      {rows.map((row, index) => (
        <li key={row.label}>
          <div className="flex items-baseline justify-between gap-3">
            <span className={`min-w-0 truncate text-slate-700 dark:text-slate-200 ${mono ? 'font-mono text-xs' : 'text-sm'}`} title={row.label}>{row.label}</span>
            <span className="shrink-0 text-sm font-semibold tabular-nums text-slate-900 dark:text-white">{row.value}</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div className="chart-hbar h-full rounded-full"
              style={{ width: `${Math.max(2, (row.value / max) * 100)}%`, background: index === 0 ? palette.accent : `linear-gradient(90deg, ${palette.bar[0]}, ${palette.bar[1]})`, animationDelay: `${index * 55}ms` }} />
          </div>
          {row.hint && <p className="mt-0.5 text-[11px] text-slate-400">{row.hint}</p>}
        </li>
      ))}
    </ul>
  );
};

/* -------------------------------- column bars ------------------------------ */

export const ColumnChart: React.FC<{
  items: { label: string; value: number }[];
  height?: number;
  tone?: Tone;
  unit?: string;
  highlight?: 'last' | 'max';
  className?: string;
}> = ({ items, height = 110, tone = 'navy', unit = '', highlight = 'last', className = '' }) => {
  const palette = TONES[tone];
  const max = Math.max(1, ...items.map((item) => item.value));
  const hotIndex = highlight === 'last' ? items.length - 1 : items.findIndex((item) => item.value === max);
  const barArea = height - 34;
  return (
    <div className={`flex items-end gap-1.5 ${className}`} style={{ height }} role="img"
      aria-label={`Bar chart: ${items.map((item) => `${item.label} ${item.value}`).join(', ')}`}>
      {items.map((item, index) => (
        <div key={item.label} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1" title={`${item.label}: ${item.value}${unit ? ` ${unit}` : ''}`}>
          <span className="text-[11px] font-semibold tabular-nums text-slate-600 dark:text-slate-300">{item.value}</span>
          <div className="chart-bar w-full max-w-[2.6rem] rounded-t-md"
            style={{ height: Math.max(4, (item.value / max) * barArea), background: index === hotIndex ? palette.accent : `linear-gradient(${palette.bar[0]}, ${palette.bar[1]})`, animationDelay: `${index * 50}ms` }} />
          <span className="max-w-full truncate text-[10px] text-slate-400">{item.label}</span>
        </div>
      ))}
    </div>
  );
};
