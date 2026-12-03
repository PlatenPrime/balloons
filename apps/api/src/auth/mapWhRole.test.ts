import { describe, expect, it } from 'vitest';
import { mapWhRoleToBalloons } from './mapWhRole.js';

describe('mapWhRoleToBalloons', () => {
  it('maps WH roles onto balloons ranks', () => {
    expect(mapWhRoleToBalloons('USER')).toBe('viewer');
    expect(mapWhRoleToBalloons('EDITOR')).toBe('editor');
    expect(mapWhRoleToBalloons('ADMIN')).toBe('admin');
    expect(mapWhRoleToBalloons('PRIME')).toBe('admin');
  });

  it('is case-insensitive and rejects unknown values', () => {
    expect(mapWhRoleToBalloons('admin')).toBe('admin');
    expect(mapWhRoleToBalloons('  editor ')).toBe('editor');
    expect(mapWhRoleToBalloons('SUPER')).toBeNull();
    expect(mapWhRoleToBalloons(null)).toBeNull();
    expect(mapWhRoleToBalloons(undefined)).toBeNull();
    expect(mapWhRoleToBalloons('')).toBeNull();
  });
});
