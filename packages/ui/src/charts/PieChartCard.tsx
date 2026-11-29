import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

const COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
  'var(--chart-6)',
  'var(--chart-7)',
];

export type PieSlice = { name: string; value: number };

export function PieChartCard({
  data,
  emptyMessage = 'No pie data for this range.',
}: {
  data: PieSlice[];
  emptyMessage?: string;
}) {
  const filtered = data.filter((slice) => slice.value > 0);
  if (filtered.length === 0) {
    return <p className="text-sm text-muted">{emptyMessage}</p>;
  }

  return (
    <div className="bb-chart bb-panel h-80 w-full rounded-xl p-3">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={filtered}
            dataKey="value"
            nameKey="name"
            outerRadius={100}
            stroke="transparent"
          >
            {filtered.map((entry, index) => (
              <Cell key={entry.name} fill={COLORS[index % COLORS.length] ?? 'var(--chart-1)'} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              background: 'var(--overlay)',
              border: '1px solid var(--border)',
              borderRadius: '0.75rem',
              color: 'var(--foreground)',
            }}
          />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
