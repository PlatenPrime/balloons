import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../styles.css'), 'utf8');

describe('lattice palette', () => {
  it('keeps cyan as the dark brand accent and spectrum for data', () => {
    const dark = css.slice(css.indexOf("[data-theme='dark']"));
    expect(dark).toContain('--accent: oklch(0.82 0.14 205)');
    expect(dark).toContain('--background: oklch(0.13 0.02 280)');
    expect(dark).toContain('--chart-1: oklch(0.72 0.21 330)');
    expect(dark).toContain('--chart-2: oklch(0.88 0.15 95)');
    expect(dark).toContain('--chart-3: oklch(0.7 0.18 300)');
    expect(dark).toContain('--chart-4: oklch(0.78 0.17 55)');
  });

  it('derives light from the same hues without a glow filter', () => {
    const light = css.slice(0, css.indexOf("[data-theme='dark']"));
    expect(light).toContain('--accent: oklch(0.48 0.12 205)');
    expect(light).toContain('--background: oklch(0.975 0.012 80)');
    expect(css).not.toContain('backdrop-filter: blur');
  });

  it('does not force chart strokes to the brand accent glow', () => {
    expect(css).not.toContain(
      'drop-shadow(0 0 6px color-mix(in oklch, var(--accent) 55%, transparent))',
    );
  });
});
