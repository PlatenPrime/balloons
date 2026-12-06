import { EntitySelect } from '@balloons/ui';
import { useQuery } from '@tanstack/react-query';
import { useMemo, type SelectHTMLAttributes } from 'react';
import { api } from '../api/client.js';
import { listAllProds } from '../lib/listAllCatalog.js';

type Props = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children'> & {
  allowEmpty?: boolean;
  emptyLabel?: string;
};

export function ProdNameSelect({
  allowEmpty = false,
  emptyLabel = 'All prods',
  value,
  onChange,
  disabled,
  'aria-label': ariaLabel,
}: Props) {
  const prodsQuery = useQuery({
    queryKey: ['catalog', 'prods', 'all'],
    queryFn: () => listAllProds(api),
    staleTime: 5 * 60_000,
  });
  const items = prodsQuery.data?.items ?? [];
  const selected = typeof value === 'string' ? value : '';

  const options = useMemo(() => {
    const next = items.map((p) => ({
      value: p.name,
      label: p.title,
      ...(p.imageUrl ? { imageUrl: p.imageUrl } : {}),
    }));
    if (allowEmpty) {
      next.unshift({ value: '', label: emptyLabel });
    } else if (!selected) {
      next.unshift({ value: '', label: 'Select prod' });
    }
    if (selected && !items.some((p) => p.name === selected)) {
      next.push({ value: selected, label: selected });
    }
    return next;
  }, [allowEmpty, emptyLabel, items, selected]);

  return (
    <EntitySelect
      value={selected}
      options={options}
      {...(onChange ? { onChange } : {})}
      {...(disabled === undefined ? {} : { disabled })}
      {...(ariaLabel ? { 'aria-label': ariaLabel } : {})}
    />
  );
}
