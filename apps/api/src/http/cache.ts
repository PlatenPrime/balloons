import type { Response } from 'express';

/** Authenticated GET responses — private browser/proxy cache only. */
export function setPrivateCache(res: Response, maxAgeSeconds: number): void {
  res.setHeader('Cache-Control', `private, max-age=${maxAgeSeconds}`);
}

export const CATALOG_CACHE_SECONDS = 60;
export const REPORTS_CACHE_SECONDS = 30;
