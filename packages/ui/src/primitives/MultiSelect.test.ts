import { describe, expect, it } from 'vitest';
import { joinMultiValue, splitMultiValue } from './MultiSelect.js';

describe('joinMultiValue / splitMultiValue', () => {
  it('joins non-empty values', () => {
    expect(joinMultiValue(['a', '', 'b'])).toBe('a,b');
  });

  it('splits and trims', () => {
    expect(splitMultiValue(' a, b ,c ')).toEqual(['a', 'b', 'c']);
  });

  it('handles empty', () => {
    expect(splitMultiValue(null)).toEqual([]);
    expect(splitMultiValue('')).toEqual([]);
    expect(joinMultiValue([])).toBe('');
  });
});
