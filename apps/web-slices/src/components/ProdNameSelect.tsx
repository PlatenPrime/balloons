import { TextSelect } from '@balloons/ui';
import { useQuery } from '@tanstack/react-query';
import type { SelectHTMLAttributes } from 'react';
import { api } from '../api/client.js';

type Props = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children'> & {
  allowEmpty?: boolean;
  emptyLabel?: string;
};

export function ProdNameSelect({
  allowEmpty = false,
  emptyLabel = 'All prods',
  value,
  ...props
}: Props) {
  const prodsQuery = useQuery({
    queryKey: ['catalog', 'prods'],
    queryFn: () => api.listProds(),
    staleTime: 5 * 60_000,
  });
  const items = prodsQuery.data?.items ?? [];
  const selected = typeof value === 'string' ? value : '';
  const missing = selected && !items.some((p) => p.name === selected);

  return (
    <TextSelect value={selected} {...props}>
      {allowEmpty ? <option value="">{emptyLabel}</option> : null}
      {!allowEmpty && !selected ? <option value="">Select prod</option> : null}
      {missing ? <option value={selected}>{selected}</option> : null}
      {items.map((p) => (
        <option key={p.id} value={p.name}>
          {p.title} ({p.name})
        </option>
      ))}
    </TextSelect>
  );
}
