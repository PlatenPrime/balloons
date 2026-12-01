/** Wire slice day from analytics YYYY-MM-DD filter. */
export function dateInputToWireDay(ymd: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return `${ymd}T00:00:00.000Z`;
  return ymd;
}
