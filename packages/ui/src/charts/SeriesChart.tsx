import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export type SeriesPoint = {
  date: string;
  stock?: number;
  sales?: number;
  revenue?: number;
};

export function SeriesChart({
  data,
  lines,
}: {
  data: SeriesPoint[];
  lines: Array<{ key: 'stock' | 'sales' | 'revenue'; color: string; name: string }>;
}) {
  if (data.length === 0) {
    return <p className="text-sm text-muted">No series points for this range.</p>;
  }

  return (
    <div className="bb-glass h-80 w-full rounded-xl p-3">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="color-mix(in oklch, var(--foreground) 15%, transparent)"
          />
          <XAxis dataKey="date" tick={{ fontSize: 12, fill: 'var(--muted)' }} />
          <YAxis tick={{ fontSize: 12, fill: 'var(--muted)' }} />
          <Tooltip
            contentStyle={{
              background: 'var(--surface-solid)',
              border: '1px solid var(--surface-border)',
              borderRadius: '0.75rem',
              color: 'var(--foreground)',
            }}
          />
          <Legend />
          {lines.map((line) => (
            <Line
              key={line.key}
              type="monotone"
              dataKey={line.key}
              name={line.name}
              stroke={line.color}
              dot={false}
              strokeWidth={2}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
