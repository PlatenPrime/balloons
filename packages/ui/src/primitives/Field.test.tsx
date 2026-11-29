/** @vitest-environment happy-dom */

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { TextSelect } from './Field.js';
import { MultiSelect } from './MultiSelect.js';

afterEach(() => cleanup());

describe('selects', () => {
  it('renders a single choice without a native select', () => {
    render(
      <TextSelect aria-label="Konk" value="air" onChange={() => {}}>
        <option value="air">Air</option>
        <option value="">All</option>
      </TextSelect>,
    );
    const hidden = document.querySelector('select');
    expect(hidden?.getAttribute('tabindex')).toBe('-1');
    expect(hidden?.closest('[data-testid="hidden-select-container"]')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Konk/ })).toBeTruthy();
  });

  it('renders a multiple choice without a native select', () => {
    render(
      <MultiSelect
        options={[
          { value: 'a', label: 'Alpha' },
          { value: 'b', label: 'Beta' },
        ]}
        value={['a']}
        onChange={() => {}}
      />,
    );
    const hidden = document.querySelector('select');
    expect(hidden?.getAttribute('tabindex')).toBe('-1');
    expect(hidden?.closest('[data-testid="hidden-select-container"]')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Choose several/ })).toBeTruthy();
  });

  it('reflects controlled MultiSelect value in the trigger', () => {
    render(
      <MultiSelect
        options={[
          { value: 'a', label: 'Alpha' },
          { value: 'b', label: 'Beta' },
        ]}
        value={['a']}
        onChange={() => {}}
      />,
    );
    expect(screen.getByRole('button', { name: /Choose several/ }).textContent).toContain('Alpha');
  });
});
