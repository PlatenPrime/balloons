import { TextSelect } from '@balloons/ui';
import { useQuery } from '@tanstack/react-query';
import type { SelectHTMLAttributes } from 'react';
import { api } from '../api/client.js';

type Props = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children'> & {
  allowEmpty?: boolean;
  emptyLabel?: string;
};

export function KonkNameSelect({
  allowEmpty = false,
  emptyLabel = 'All konks',
  value,
  ...props
}: Props) {
  const konksQuery = useQuery({
    queryKey: ['catalog', 'konks'],
    queryFn: () => api.listKonks(),
    staleTime: 5 * 60_000,
  });
  const items = konksQuery.data?.items ?? [];
  const selected = typeof value === 'string' ? value : '';
  const missing = selected && !items.some((k) => k.name === selected);

  return (
    <TextSelect value={selected} {...props}>
      {allowEmpty ? <option value="">{emptyLabel}</option> : null}
      {!allowEmpty && !selected ? <option value="">Select konk</option> : null}
      {missing ? <option value={selected}>{selected}</option> : null}
      {items.map((k) => (
        <option key={k.id} value={k.name}>
          {k.title} ({k.name})
        </option>
      ))}
    </TextSelect>
  );
}
