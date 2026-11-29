export type DatePresetId = '7d' | '30d' | 'mtd';

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatIsoDate(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function parseIsoDate(iso: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const day = Number(m[3]);
  const d = new Date(y, mo - 1, day);
  if (d.getFullYear() !== y || d.getMonth() !== mo - 1 || d.getDate() !== day) return null;
  return d;
}

/** Inclusive range ending at `today` (local). */
export function rangeForPreset(
  preset: DatePresetId,
  today: Date = new Date(),
): { dateFrom: string; dateTo: string } {
  const end = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const dateTo = formatIsoDate(end);

  if (preset === 'mtd') {
    const start = new Date(end.getFullYear(), end.getMonth(), 1);
    return { dateFrom: formatIsoDate(start), dateTo };
  }

  const days = preset === '7d' ? 7 : 30;
  const start = new Date(end);
  start.setDate(start.getDate() - (days - 1));
  return { dateFrom: formatIsoDate(start), dateTo };
}
