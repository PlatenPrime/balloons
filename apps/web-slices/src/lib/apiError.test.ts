import { WebApiClientError } from '@balloons/web-api-client';
import { describe, expect, it } from 'vitest';
import { formatApiError } from './apiError.js';

describe('formatApiError', () => {
  it('formats range_cap_exceeded details', () => {
    const err = new WebApiClientError('range_cap_exceeded', 400, {
      error: 'range_cap_exceeded',
      details: { kind: 'discover', maxDays: 93, actualDays: 100 },
    });
    expect(formatApiError(err, 'fallback')).toContain('93');
    expect(formatApiError(err, 'fallback')).toContain('100');
  });

  it('falls back for unknown errors', () => {
    expect(formatApiError(new Error('x'), 'fallback')).toBe('fallback');
  });
});
