import { describe, expect, it } from 'vitest';
import { canAdmin, canWrite } from './roles.js';

describe('role helpers', () => {
  it('canWrite for editor/admin only', () => {
    expect(canWrite('viewer')).toBe(false);
    expect(canWrite('editor')).toBe(true);
    expect(canWrite('admin')).toBe(true);
    expect(canWrite(null)).toBe(false);
  });

  it('canAdmin for admin only', () => {
    expect(canAdmin('admin')).toBe(true);
    expect(canAdmin('editor')).toBe(false);
  });
});
