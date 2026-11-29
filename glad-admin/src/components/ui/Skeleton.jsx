export default function Skeleton({ width = '100%', height = 16, radius = 8, className = '' }) {
  return <span className={`skeleton ${className}`} style={{ width, height, borderRadius: radius }} />;
}

// Convenience: n skeleton rows for tables
export function SkeletonRows({ rows = 5, cols = 5 }) {
  return Array.from({ length: rows }, (_, r) => (
    <tr key={r}>
      {Array.from({ length: cols }, (_, c) => (
        <td key={c}>
          <Skeleton height={14} width={c === 0 ? 70 : '80%'} />
        </td>
      ))}
    </tr>
  ));
}
