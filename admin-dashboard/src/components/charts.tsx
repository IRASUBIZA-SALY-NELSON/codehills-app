import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

/**
 * Small hand-built SVG charts for the overview. One data hue, thin marks,
 * recessive grid, a hover tooltip on every mark and a hidden table for
 * screen readers.
 */

const PAD = { top: 22, right: 12, bottom: 26, left: 40 };

function useWidth<T extends HTMLElement>(): [React.RefObject<T>, number] {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}

/** Clean axis ticks from 0 to a round maximum (about four steps). */
export function niceTicks(max: number, minMax = 4): number[] {
  const top = Math.max(max, minMax);
  const rough = top / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= rough) ?? rough;
  const ticks: number[] = [];
  for (let v = 0; v <= top + step * 0.001; v += step) ticks.push(Math.round(v * 100) / 100);
  if (ticks[ticks.length - 1] < top) ticks.push(ticks[ticks.length - 1] + step);
  return ticks;
}

export function compact(value: number): string {
  if (value >= 1_000_000) return `${+(value / 1_000_000).toFixed(1)}M`;
  if (value >= 10_000) return `${+(value / 1_000).toFixed(0)}K`;
  return new Intl.NumberFormat('en-US').format(value);
}

/** Rounded data-end, square at the baseline. */
function columnPath(x: number, y: number, w: number, h: number): string {
  if (h <= 0) return '';
  const r = Math.min(4, w / 2, h);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}

interface Tip {
  x: number;
  y: number;
  content: ReactNode;
}

/** Keeps the tooltip inside the chart: anchored left or right near the edges. */
function Tooltip({ tip, width }: { tip: Tip | null; width: number }) {
  if (!tip) return null;
  const shift = tip.x < 100 ? '-12px' : tip.x > width - 100 ? 'calc(-100% + 12px)' : '-50%';
  return (
    <div
      className="chart-tip"
      style={{ left: tip.x, top: tip.y, transform: `translate(${shift}, calc(-100% - 10px))` }}
      role="status"
    >
      {tip.content}
    </div>
  );
}

export interface ChartPoint {
  label: string;
  /** Short label for the axis. */
  tick: string;
  value: number;
  tip: ReactNode;
}

function tickEvery(count: number, width: number): number {
  const fits = Math.max(2, Math.floor(width / 64));
  return Math.max(1, Math.ceil(count / fits));
}

function DataTable({ caption, points, unit }: { caption: string; points: ChartPoint[]; unit: string }) {
  return (
    <table className="visually-hidden">
      <caption>{caption}</caption>
      <thead>
        <tr>
          <th scope="col">Week</th>
          <th scope="col">{unit}</th>
        </tr>
      </thead>
      <tbody>
        {points.map((p) => (
          <tr key={p.label}>
            <th scope="row">{p.label}</th>
            <td>{p.value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Vertical columns over time, one series. Labels the highest column. */
export function ColumnChart({
  points,
  caption,
  unit,
  height = 200,
}: {
  points: ChartPoint[];
  caption: string;
  unit: string;
  height?: number;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [tip, setTip] = useState<Tip | null>(null);
  const [active, setActive] = useState<number | null>(null);

  const max = Math.max(0, ...points.map((p) => p.value));
  const ticks = niceTicks(max);
  const top = ticks[ticks.length - 1];
  const innerW = Math.max(0, width - PAD.left - PAD.right);
  const innerH = height - PAD.top - PAD.bottom;
  const band = points.length ? innerW / points.length : 0;
  const barW = Math.min(24, Math.max(4, band - 2 - band * 0.3));
  const y = (v: number) => PAD.top + innerH - (v / top) * innerH;
  const peak = points.findIndex((p) => p.value === max && max > 0);
  const every = tickEvery(points.length, innerW);

  return (
    <div className="chart" ref={ref} onMouseLeave={() => { setTip(null); setActive(null); }}>
      {width > 0 ? (
        <svg width={width} height={height} aria-hidden="true">
          {ticks.map((t) => (
            <g key={t}>
              <line className="chart-rule" x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} />
              <text className="chart-axis" x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end">
                {compact(t)}
              </text>
            </g>
          ))}
          {points.map((p, i) => {
            const cx = PAD.left + band * i + band / 2;
            const h = innerH * (p.value / top);
            return (
              <g key={p.label}>
                <path
                  className={`chart-mark${active === i ? ' chart-mark--active' : ''}`}
                  d={columnPath(cx - barW / 2, y(p.value), barW, h)}
                />
                {p.value === 0 ? (
                  <line className="chart-zero" x1={cx - barW / 2} x2={cx + barW / 2} y1={y(0) - 1} y2={y(0) - 1} />
                ) : null}
                {i === peak ? (
                  <text className="chart-value" x={cx} y={y(p.value) - 6} textAnchor="middle">
                    {compact(p.value)}
                  </text>
                ) : null}
                {i % every === (points.length - 1) % every ? (
                  <text className="chart-axis" x={cx} y={height - 8} textAnchor="middle">
                    {p.tick}
                  </text>
                ) : null}
                <rect
                  className="chart-hit"
                  x={PAD.left + band * i}
                  y={PAD.top}
                  width={band}
                  height={innerH}
                  onMouseEnter={() => {
                    setActive(i);
                    setTip({ x: cx, y: y(p.value), content: p.tip });
                  }}
                />
              </g>
            );
          })}
        </svg>
      ) : (
        <div style={{ height }} />
      )}
      <Tooltip tip={tip} width={width} />
      <DataTable caption={caption} points={points} unit={unit} />
    </div>
  );
}

/** A line with a soft area wash, one series. Labels the latest value. */
export function AreaChart({
  points,
  caption,
  unit,
  height = 200,
}: {
  points: ChartPoint[];
  caption: string;
  unit: string;
  height?: number;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);

  const max = Math.max(0, ...points.map((p) => p.value));
  const ticks = niceTicks(max);
  const top = ticks[ticks.length - 1];
  const innerW = Math.max(0, width - PAD.left - PAD.right - 24);
  const innerH = height - PAD.top - PAD.bottom;
  const step = points.length > 1 ? innerW / (points.length - 1) : 0;
  const x = (i: number) => PAD.left + 8 + step * i;
  const y = (v: number) => PAD.top + innerH - (v / top) * innerH;
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.value)}`).join('');
  const area = points.length ? `${line}L${x(points.length - 1)},${y(0)}L${x(0)},${y(0)}Z` : '';
  const last = points.length - 1;
  const every = tickEvery(points.length, innerW);
  const shown = active ?? null;

  return (
    <div className="chart" ref={ref} onMouseLeave={() => setActive(null)}>
      {width > 0 && points.length ? (
        <svg
          width={width}
          height={height}
          aria-hidden="true"
          onMouseMove={(event) => {
            const box = event.currentTarget.getBoundingClientRect();
            const i = Math.round((event.clientX - box.left - x(0)) / (step || 1));
            setActive(Math.min(last, Math.max(0, i)));
          }}
        >
          {ticks.map((t) => (
            <g key={t}>
              <line className="chart-rule" x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} />
              <text className="chart-axis" x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end">
                {compact(t)}
              </text>
            </g>
          ))}
          <path className="chart-area" d={area} />
          <path className="chart-line" d={line} />
          {points.map((p, i) =>
            i % every === last % every ? (
              <text key={p.label} className="chart-axis" x={x(i)} y={height - 8} textAnchor="middle">
                {p.tick}
              </text>
            ) : null,
          )}
          {shown !== null ? (
            <line className="chart-crosshair" x1={x(shown)} x2={x(shown)} y1={PAD.top} y2={y(0)} />
          ) : null}
          <circle className="chart-dot" cx={x(shown ?? last)} cy={y(points[shown ?? last].value)} r={4.5} />
          {shown === null ? (
            <text className="chart-value" x={x(last)} y={y(points[last].value) - 10} textAnchor="end">
              {compact(points[last].value)}
            </text>
          ) : null}
        </svg>
      ) : (
        <div style={{ height }} />
      )}
      <Tooltip
        tip={shown !== null ? { x: x(shown), y: y(points[shown].value), content: points[shown].tip } : null}
        width={width}
      />
      <DataTable caption={caption} points={points} unit={unit} />
    </div>
  );
}

export interface BarItem {
  label: string;
  value: number;
  tip: ReactNode;
}

/** Horizontal bars, largest first, value at the tip. */
export function BarList({ items, caption }: { items: BarItem[]; caption: string }) {
  const [tip, setTip] = useState<number | null>(null);
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="bar-list" onMouseLeave={() => setTip(null)}>
      <ul aria-label={caption}>
        {items.map((item, index) => (
          <li
            key={item.label}
            className={`bar-row${tip === index ? ' bar-row--active' : ''}`}
            onMouseEnter={() => setTip(index)}
          >
            <span className="bar-label" title={item.label}>
              {item.label}
            </span>
            <span className="bar-track" aria-hidden="true">
              <span className="bar-fill" style={{ width: `${Math.max(1, (item.value / max) * 100)}%` }} />
            </span>
            <span className="bar-value">{compact(item.value)}</span>
            {tip === index ? <span className="chart-tip chart-tip--row">{item.tip}</span> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
