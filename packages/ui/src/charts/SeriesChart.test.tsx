/** @vitest-environment happy-dom */

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { SeriesChart } from './SeriesChart.js';

afterEach(() => cleanup());

describe('SeriesChart', () => {
  it('shows empty state when there are no points', () => {
    render(
      <SeriesChart data={[]} lines={[{ key: 'sales', color: 'var(--chart-1)', name: 'Sales' }]} />,
    );
    expect(screen.getByText('No series points for this range.')).toBeTruthy();
  });
});
