import { EntitySelect } from '@balloons/ui';
import { useQuery } from '@tanstack/react-query';
import { useMemo, type SelectHTMLAttributes } from 'react';
import { api } from '../api/client.js';
import { listAllKonks } from '../lib/listAllCatalog.js';

type Props = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children'> & {
  allowEmpty?: boolean;
  emptyLabel?: string;
};

export function KonkNameSelect({
  allowEmpty = false,
  emptyLabel = 'All konks',
  value,
  onChange,
  disabled,
  'aria-label': ariaLabel,
}: Props) {
  const konksQuery = useQuery({
    queryKey: ['catalog', 'konks', 'all'],
    queryFn: () => listAllKonks(api),
    staleTime: 5 * 60_000,
  });
  const items = konksQuery.data?.items ?? [];
  const selected = typeof value === 'string' ? value : '';

  const options = useMemo(() => {
    const next = items.map((k) => ({
      value: k.name,
      label: k.title,
      ...(k.imageUrl ? { imageUrl: k.imageUrl } : {}),
    }));
    if (allowEmpty) {
      next.unshift({ value: '', label: emptyLabel });
    } else if (!selected) {
      next.unshift({ value: '', label: 'Select konk' });
    }
    if (selected && !items.some((k) => k.name === selected)) {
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
