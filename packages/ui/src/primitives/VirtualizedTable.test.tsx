/** @vitest-environment happy-dom */

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { VirtualizedTable } from './VirtualizedTable.js';

afterEach(() => cleanup());

describe('VirtualizedTable', () => {
  it('renders empty message when there are no rows', () => {
    render(
      <VirtualizedTable
        rows={[]}
        columns={[{ id: 'a', header: 'A', cell: () => null }]}
        getRowKey={(_, i) => String(i)}
        emptyMessage="Nothing here"
      />,
    );
    expect(screen.getByText('Nothing here')).toBeTruthy();
  });

  it('sizes the scroll canvas for the full row count', () => {
    const rows = Array.from({ length: 500 }, (_, i) => ({ id: `r-${i}`, label: `Row ${i}` }));
    render(
      <VirtualizedTable
        rows={rows}
        columns={[
          {
            id: 'label',
            header: 'Label',
            cell: (row) => row.label,
          },
        ]}
        getRowKey={(row) => row.id}
        estimateSize={40}
        overscan={2}
      />,
    );

    expect(screen.getByText('Label')).toBeTruthy();
    const rowgroup = screen.getByRole('rowgroup');
    expect(rowgroup.style.height).toBe('20000px');
  });
});
