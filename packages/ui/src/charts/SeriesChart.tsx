import {
  Area,
  AreaChart,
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

const axisTick = { fontSize: 12, fill: 'var(--muted)' };

const tooltipStyle = {
  background: 'var(--overlay)',
  border: '1px solid var(--border)',
  borderRadius: '0.75rem',
  color: 'var(--foreground)',
};

export function SeriesChart({
  data,
  lines,
  variant = 'line',
}: {
  data: SeriesPoint[];
  lines: Array<{ key: 'stock' | 'sales' | 'revenue'; color: string; name: string }>;
  variant?: 'line' | 'area';
}) {
  if (data.length === 0) {
    return <p className="text-sm text-muted">No series points for this range.</p>;
  }

  const grid = (
    <CartesianGrid
      strokeDasharray="3 3"
      stroke="color-mix(in oklch, var(--foreground) 12%, transparent)"
    />
  );

  return (
    <div className="bb-chart bb-panel h-80 w-full rounded-xl p-3">
      <ResponsiveContainer width="100%" height="100%">
        {variant === 'area' ? (
          <AreaChart data={data}>
            {grid}
            <XAxis dataKey="date" tick={axisTick} />
            <YAxis tick={axisTick} />
            <Tooltip contentStyle={tooltipStyle} />
            <Legend />
            {lines.map((line) => (
              <Area
                key={line.key}
                type="monotone"
                dataKey={line.key}
                name={line.name}
                stroke={line.color}
                fill={line.color}
                fillOpacity={0.18}
                strokeWidth={2.25}
                style={{
                  filter: `drop-shadow(0 0 6px color-mix(in oklch, ${line.color} 55%, transparent))`,
                }}
              />
            ))}
          </AreaChart>
        ) : (
          <LineChart data={data}>
            {grid}
            <XAxis dataKey="date" tick={axisTick} />
            <YAxis tick={axisTick} />
            <Tooltip contentStyle={tooltipStyle} />
            <Legend />
            {lines.map((line) => (
              <Line
                key={line.key}
                type="monotone"
                dataKey={line.key}
                name={line.name}
                stroke={line.color}
                dot={false}
                strokeWidth={2.25}
                style={{
                  filter: `drop-shadow(0 0 6px color-mix(in oklch, ${line.color} 55%, transparent))`,
                }}
              />
            ))}
          </LineChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}
