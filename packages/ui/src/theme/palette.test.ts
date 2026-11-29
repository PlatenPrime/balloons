import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../styles.css'), 'utf8');

describe('lattice palette', () => {
  it('keeps the reference amber as the dark accent', () => {
    const dark = css.slice(css.indexOf("[data-theme='dark']"));
    expect(dark).toContain('--accent: oklch(0.78 0.17 55)');
    expect(dark).toContain('--background: oklch(0.13 0.02 280)');
    expect(dark).toContain('--chart-2: oklch(0.82 0.14 205)');
    expect(dark).toContain('--chart-3: oklch(0.72 0.21 330)');
  });

  it('derives light from the same hues without a glow filter', () => {
    const light = css.slice(0, css.indexOf("[data-theme='dark']"));
    expect(light).toContain('--accent: oklch(0.48 0.14 55)');
    expect(light).toContain('--background: oklch(0.975 0.012 80)');
    expect(css).not.toContain('backdrop-filter: blur');
  });
});
