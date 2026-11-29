import { formatPrice } from '../../utils/format.js';

// Dependency-free SVG line chart. points: [{ date, total }] (total in cents)
export default function SalesChart({ points }) {
  const W = 640;
  const H = 260;
  const pad = { top: 16, right: 16, bottom: 32, left: 52 };

  const max = Math.max(...points.map((p) => p.total), 1);
  const niceMax = Math.ceil(max / 15000) * 15000; // round up to a R150 step
  const x = (i) => pad.left + (i / (points.length - 1)) * (W - pad.left - pad.right);
  const y = (v) => pad.top + (1 - v / niceMax) * (H - pad.top - pad.bottom);

  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i)},${y(p.total)}`).join(' ');
  const area = `${line} L${x(points.length - 1)},${y(0)} L${x(0)},${y(0)} Z`;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * niceMax);

  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Sales over the last 30 days">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={pad.left} x2={W - pad.right} y1={y(t)} y2={y(t)} className="chart__grid" />
          <text x={pad.left - 8} y={y(t) + 4} textAnchor="end" className="chart__label">
            {formatPrice(t).replace('.00', '')}
          </text>
        </g>
      ))}

      <path d={area} className="chart__area" />
      <path d={line} className="chart__line" />
      {points.map((p, i) => (
        <circle key={p.date} cx={x(i)} cy={y(p.total)} r="3" className="chart__dot">
          <title>{`${new Date(p.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}: ${formatPrice(p.total)}`}</title>
        </circle>
      ))}

      {points.map((p, i) =>
        i % 3 === 0 ? (
          <text key={p.date} x={x(i)} y={H - 10} textAnchor="middle" className="chart__label">
            {new Date(p.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
          </text>
        ) : null
      )}
    </svg>
  );
}
