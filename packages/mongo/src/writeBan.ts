export class AnalyticsWriteBannedError extends Error {
  readonly code = 'analytics_write_banned' as const;

  constructor(method: string) {
    super(`Write banned on analytics mongo: ${method}`);
    this.name = 'AnalyticsWriteBannedError';
  }
}

export function banWrite(method: string): never {
  throw new AnalyticsWriteBannedError(method);
}
