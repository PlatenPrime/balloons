import { WebApiClientError } from '@balloons/web-api-client';

/** Human-readable API error, including range-cap details when present. */
export function formatApiError(err: unknown, fallback: string): string {
  if (!(err instanceof WebApiClientError)) return fallback;
  const body = err.body;
  if (
    body &&
    typeof body === 'object' &&
    'error' in body &&
    (body as { error: unknown }).error === 'range_cap_exceeded'
  ) {
    const details = (body as { details?: { kind?: string; maxDays?: number; actualDays?: number } })
      .details;
    if (details?.maxDays !== undefined && details.actualDays !== undefined) {
      return `Range exceeds ${details.kind ?? 'cap'} limit of ${details.maxDays} days (got ${details.actualDays})`;
    }
  }
  if (
    body &&
    typeof body === 'object' &&
    'error' in body &&
    typeof (body as { error: unknown }).error === 'string'
  ) {
    return (body as { error: string }).error;
  }
  return err.message || fallback;
}
