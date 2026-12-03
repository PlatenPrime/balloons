/** @vitest-environment happy-dom */

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { Metric, MetricStrip } from './MetricStrip.js';

afterEach(() => cleanup());

describe('MetricStrip', () => {
  it('defaults the bar to brand accent', () => {
    const { container } = render(
      <MetricStrip>
        <Metric label="Sales pcs" value={50} />
      </MetricStrip>,
    );
    const bar = container.querySelector('[aria-hidden="true"]') as HTMLElement;
    expect(bar.style.background).toBe('var(--accent)');
    expect(screen.getByText('Sales pcs')).toBeTruthy();
  });

  it('accepts a spectrum accent for the bar', () => {
    const { container } = render(
      <MetricStrip>
        <Metric label="Revenue" value={500} accent="var(--chart-2)" />
      </MetricStrip>,
    );
    const bar = container.querySelector('[aria-hidden="true"]') as HTMLElement;
    expect(bar.style.background).toBe('var(--chart-2)');
    expect(bar.style.getPropertyValue('--metric-accent')).toBe('var(--chart-2)');
  });
});
