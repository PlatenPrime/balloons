/** @vitest-environment happy-dom */

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { UiProvider } from './UiProvider.js';

afterEach(() => cleanup());

describe('UiProvider', () => {
  it('renders the app instead of treating it as a toast template', () => {
    render(
      <UiProvider>
        <h1>Analytics</h1>
      </UiProvider>,
    );
    expect(screen.getByRole('heading', { name: 'Analytics' })).toBeTruthy();
  });
});
