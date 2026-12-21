import {useState} from 'react';

/**
 * KONTROL modern charts — presentation only.
 * Pure SVG/CSS, no data fetching and no backend or database access.
 */

export type DonutSegment = {label: string; value: number; color: string};

type DonutProps = {
  segments: DonutSegment[];
  centerLabel: string;
  centerValue: string;
  format: (n: number) => string;
  centerTone?: 'default' | 'negative';
};

const SIZE = 200;
const STROKE = 20;
const RADIUS = (SIZE - STROKE) / 2 - 4;
const CIRC = 2 * Math.PI * RADIUS;
const GAP = 5;

export const CHART_COLORS = ['#12b981', '#f59e0b', '#3b82f6', '#8b5cf6', '#ec4899', '#94a3b8'];

/** Keeps the biggest slices and folds the rest into "Other" so the donut stays readable. */
export function topSegments(rows: [string, number][], limit = 5): DonutSegment[] {
  const positive = rows.filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const head = positive.slice(0, limit);
  const rest = positive.slice(limit).reduce((s, [, v]) => s + v, 0);
  const all = rest > 0 ? [...head, ['Other', rest] as [string, number]] : head;
  return all.map(([label, value], i) => ({label, value, color: CHART_COLORS[i % CHART_COLORS.length]}));
}

export function DonutChart({segments, centerLabel, centerValue, format, centerTone = 'default'}: DonutProps) {
  const [active, setActive] = useState<number | null>(null);
  const shown = segments.filter(s => s.value > 0);
  const total = shown.reduce((s, x) => s + x.value, 0);
  const single = shown.length === 1;

  let cursor = 0;
  const arcs = shown.map(s => {
    const full = (s.value / total) * CIRC;
    const dash = single ? CIRC : Math.max(full - GAP - STROKE, 0.01);
    const offset = single ? 0 : cursor + (GAP + STROKE) / 2;
    cursor += full;
    return {...s, dash, offset, pct: (s.value / total) * 100};
  });

  const focus = active !== null ? arcs[active] : null;

  return (
    <div className="donut">
      <div className="donut-ring">
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={arcs.map(a => `${a.label} ${format(a.value)}`).join(', ')}>
          <circle className="donut-track" cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} fill="none" strokeWidth={STROKE} />
          <g transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}>
            {arcs.map((a, i) => (
              <circle
                key={a.label}
                className={'donut-arc' + (active !== null && active !== i ? ' is-dim' : '')}
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={RADIUS}
                fill="none"
                stroke={a.color}
                strokeWidth={STROKE}
                strokeLinecap={single ? 'butt' : 'round'}
                strokeDasharray={`${a.dash} ${CIRC - a.dash}`}
                strokeDashoffset={-a.offset}
                onMouseEnter={() => setActive(i)}
                onMouseLeave={() => setActive(null)}
              />
            ))}
          </g>
        </svg>
        <div className="donut-center">
          <small>{focus ? focus.label : centerLabel}</small>
          <strong className={!focus && centerTone === 'negative' ? 'is-negative' : ''}>
            {focus ? format(focus.value) : centerValue}
          </strong>
          {focus && <em>{focus.pct.toFixed(0)}%</em>}
        </div>
      </div>
      <ul className="donut-legend">
        {arcs.map((a, i) => (
          <li
            key={a.label}
            className={active === i ? 'is-active' : ''}
            onMouseEnter={() => setActive(i)}
            onMouseLeave={() => setActive(null)}
          >
            <i style={{background: a.color}} />
            <span>{a.label}</span>
            <b>{format(a.value)}</b>
            <em>{a.pct.toFixed(0)}%</em>
          </li>
        ))}
      </ul>
    </div>
  );
}

type TrendRow = {day: string; income: number; expense: number};

export function TrendBars({data, format}: {data: TrendRow[]; format: (n: number) => string}) {
  const max = Math.max(1, ...data.map(d => Math.max(d.income, d.expense)));
  const h = (v: number) => (v > 0 ? Math.max((v / max) * 100, 3) : 0) + '%';
  return (
    <div className="ktrend">
      <div className="ktrend-legend">
        <span><i style={{background: CHART_COLORS[0]}} />Money in</span>
        <span><i style={{background: CHART_COLORS[1]}} />Money out</span>
      </div>
      <div className="ktrend-bars">
        {data.map(d => (
          <div className="ktrend-col" key={d.day}>
            <div className="ktrend-pair">
              <span className="ktrend-bar" style={{height: h(d.income), background: CHART_COLORS[0]}} title={'Money in · ' + format(d.income)} />
              <span className="ktrend-bar" style={{height: h(d.expense), background: CHART_COLORS[1]}} title={'Money out · ' + format(d.expense)} />
            </div>
            <small>{d.day}</small>
          </div>
        ))}
      </div>
    </div>
  );
}
