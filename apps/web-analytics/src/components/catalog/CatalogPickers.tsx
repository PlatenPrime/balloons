import { CatalogEntityDialog, CatalogEntityMultiDialog, EntitySelect, Field } from '@balloons/ui';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { api } from '../../api/client.js';
import { catalogQueryOptions } from '../../lib/queryDefaults.js';
import {
  useKonksInfinite,
  useSelectedProd,
  useSelectedSkugr,
  useSkugrsInfinite,
  useSkusInfinite,
} from './useCatalogInfinite.js';

async function listAllKonks() {
  const items: Awaited<ReturnType<typeof api.listKonks>>['items'] = [];
  let page = 1;
  for (;;) {
    const result = await api.listKonks({ page, limit: 100 });
    items.push(...result.items);
    if (!result.pagination.hasNext) break;
    page += 1;
  }
  return items;
}

async function listAllProds() {
  const items: Awaited<ReturnType<typeof api.listProds>>['items'] = [];
  let page = 1;
  for (;;) {
    const result = await api.listProds({ page, limit: 100 });
    items.push(...result.items);
    if (!result.pagination.hasNext) break;
    page += 1;
  }
  return items;
}

export function KonkPicker({
  value,
  onChange,
  label = 'Konk',
  disabled,
  allowEmpty = true,
  emptyLabel = 'Select…',
}: {
  value: string;
  onChange: (next: string) => void;
  label?: string;
  disabled?: boolean;
  allowEmpty?: boolean;
  emptyLabel?: string;
}) {
  const konksQuery = useQuery({
    queryKey: ['catalog', 'konks', 'all'],
    queryFn: listAllKonks,
    enabled: !disabled,
    ...catalogQueryOptions,
  });
  const options = useMemo(() => {
    const next = (konksQuery.data ?? []).map((k) => ({
      value: k.name,
      label: k.title,
      ...(k.imageUrl ? { imageUrl: k.imageUrl } : {}),
    }));
    if (allowEmpty) next.unshift({ value: '', label: emptyLabel });
    if (value && !next.some((o) => o.value === value)) {
      next.push({ value, label: value });
    }
    return next;
  }, [allowEmpty, emptyLabel, konksQuery.data, value]);

  return (
    <Field label={label}>
      <EntitySelect
        aria-label={label}
        value={value}
        options={options}
        disabled={disabled ?? false}
        onChange={(e) => onChange(e.target.value)}
      />
    </Field>
  );
}

export function ProdPicker({
  value,
  onChange,
  label = 'Prod',
  disabled,
  allowEmpty = true,
  emptyLabel = 'Select…',
}: {
  value: string;
  onChange: (next: string) => void;
  label?: string;
  disabled?: boolean;
  allowEmpty?: boolean;
  emptyLabel?: string;
}) {
  const prodsQuery = useQuery({
    queryKey: ['catalog', 'prods', 'all'],
    queryFn: listAllProds,
    enabled: !disabled,
    ...catalogQueryOptions,
  });
  const options = useMemo(() => {
    const next = (prodsQuery.data ?? []).map((p) => ({
      value: p.name,
      label: p.title,
      ...(p.imageUrl ? { imageUrl: p.imageUrl } : {}),
    }));
    if (allowEmpty) next.unshift({ value: '', label: emptyLabel });
    if (value && !next.some((o) => o.value === value)) {
      next.push({ value, label: value });
    }
    return next;
  }, [allowEmpty, emptyLabel, prodsQuery.data, value]);

  return (
    <Field label={label}>
      <EntitySelect
        aria-label={label}
        value={value}
        options={options}
        disabled={disabled ?? false}
        onChange={(e) => onChange(e.target.value)}
      />
    </Field>
  );
}

export function SkugrPicker({
  value,
  onChange,
  konkName,
  prodName,
  label = 'Skugr (optional)',
  disabled,
  requireKonk = true,
  clearOption = { value: '', title: 'All (rollup)' },
  placeholder = 'All (rollup)',
}: {
  value: string;
  onChange: (next: string) => void;
  konkName?: string;
  prodName?: string;
  label?: string;
  disabled?: boolean;
  requireKonk?: boolean;
  clearOption?: { value: string; title: string } | null;
  placeholder?: string;
}) {
  const infinite = useSkugrsInfinite({
    ...(konkName ? { konkName } : {}),
    ...(prodName ? { prodName } : {}),
    requireKonk,
    enabled: !disabled,
  });
  const selected = useSelectedSkugr(value);
  const selectedProd = useSelectedProd(selected.data?.prodName ?? prodName ?? '');
  const selectedImage =
    selectedProd.data?.imageUrl || infinite.options.find((o) => o.value === value)?.imageUrl;
  const blocked = Boolean(requireKonk && !konkName);

  return (
    <CatalogEntityDialog
      label={label}
      dialogTitle="Select product group"
      value={value}
      {...(selected.data?.title ? { selectedTitle: selected.data.title } : {})}
      {...(selectedImage ? { selectedImageUrl: selectedImage } : {})}
      placeholder={placeholder}
      {...(clearOption ? { clearOption } : {})}
      options={infinite.options}
      search={infinite.search}
      onSearchChange={infinite.setSearch}
      hasNextPage={infinite.hasNextPage}
      isLoading={infinite.isLoading}
      isFetchingNextPage={infinite.isFetchingNextPage}
      onLoadMore={infinite.fetchNextPage}
      onSelect={onChange}
      disabled={(disabled ?? false) || blocked}
      emptyMessage={blocked ? 'Select a competitor first' : 'No groups'}
    />
  );
}

export function SkuPicker({
  value,
  onChange,
  konkName,
  prodName,
  label = 'SKU',
  disabled,
}: {
  value: string;
  onChange: (next: string) => void;
  konkName?: string;
  prodName?: string;
  label?: string;
  disabled?: boolean;
}) {
  const infinite = useSkusInfinite({
    ...(konkName ? { konkName } : {}),
    ...(prodName ? { prodName } : {}),
    enabled: !disabled,
  });
  const selected = useQuery({
    queryKey: ['catalog', 'sku', value],
    queryFn: () => api.getSku(value),
    enabled: Boolean(value),
    ...catalogQueryOptions,
  });
  return (
    <CatalogEntityDialog
      label={label}
      dialogTitle="Select SKU"
      value={value}
      {...(selected.data?.title ? { selectedTitle: selected.data.title } : {})}
      {...(selected.data?.imageUrl ? { selectedImageUrl: selected.data.imageUrl } : {})}
      placeholder="Select…"
      options={infinite.options}
      search={infinite.search}
      onSearchChange={infinite.setSearch}
      hasNextPage={infinite.hasNextPage}
      isLoading={infinite.isLoading}
      isFetchingNextPage={infinite.isFetchingNextPage}
      onLoadMore={infinite.fetchNextPage}
      onSelect={onChange}
      disabled={disabled ?? false}
    />
  );
}

export function SkuMultiPicker({
  values,
  onChange,
  konkName,
  prodName,
  label = 'SKUs',
  disabled,
}: {
  values: string[];
  onChange: (next: string[]) => void;
  konkName?: string;
  prodName?: string;
  label?: string;
  disabled?: boolean;
}) {
  const infinite = useSkusInfinite({
    ...(konkName ? { konkName } : {}),
    ...(prodName ? { prodName } : {}),
    enabled: !disabled,
  });
  return (
    <CatalogEntityMultiDialog
      label={label}
      dialogTitle="Select SKUs"
      values={values}
      options={infinite.options}
      search={infinite.search}
      onSearchChange={infinite.setSearch}
      hasNextPage={infinite.hasNextPage}
      isLoading={infinite.isLoading}
      isFetchingNextPage={infinite.isFetchingNextPage}
      onLoadMore={infinite.fetchNextPage}
      onChange={onChange}
      disabled={disabled ?? false}
    />
  );
}

export function SkugrMultiPicker({
  values,
  onChange,
  konkName,
  prodName,
  label = 'Skugrs',
  disabled,
}: {
  values: string[];
  onChange: (next: string[]) => void;
  konkName?: string;
  prodName?: string;
  label?: string;
  disabled?: boolean;
}) {
  const infinite = useSkugrsInfinite({
    ...(konkName ? { konkName } : {}),
    ...(prodName ? { prodName } : {}),
    enabled: !disabled && Boolean(konkName),
  });
  return (
    <CatalogEntityMultiDialog
      label={label}
      dialogTitle="Select product groups"
      values={values}
      options={infinite.options}
      search={infinite.search}
      onSearchChange={infinite.setSearch}
      hasNextPage={infinite.hasNextPage}
      isLoading={infinite.isLoading}
      isFetchingNextPage={infinite.isFetchingNextPage}
      onLoadMore={infinite.fetchNextPage}
      onChange={onChange}
      disabled={(disabled ?? false) || !konkName}
      emptyMessage={konkName ? 'No groups' : 'Select a competitor first'}
    />
  );
}

export function KonkMultiPicker({
  values,
  onChange,
  label = 'Konks',
  disabled,
}: {
  values: string[];
  onChange: (next: string[]) => void;
  label?: string;
  disabled?: boolean;
}) {
  const infinite = useKonksInfinite(!disabled);
  return (
    <CatalogEntityMultiDialog
      label={label}
      dialogTitle="Select competitors"
      values={values}
      options={infinite.options}
      search={infinite.search}
      onSearchChange={infinite.setSearch}
      hasNextPage={infinite.hasNextPage}
      isLoading={infinite.isLoading}
      isFetchingNextPage={infinite.isFetchingNextPage}
      onLoadMore={infinite.fetchNextPage}
      onChange={onChange}
      disabled={disabled ?? false}
    />
  );
}

/** Resolve titles for already-selected multi values (trigger label only uses count). */
export function useSkuTitles(ids: string[]) {
  return useQuery({
    queryKey: ['catalog', 'sku-titles', ids.slice().sort().join(',')],
    queryFn: async () => {
      const map = new Map<string, string>();
      await Promise.all(
        ids.map(async (id) => {
          try {
            const sku = await api.getSku(id);
            map.set(id, sku.title);
          } catch {
            map.set(id, id);
          }
        }),
      );
      return map;
    },
    enabled: ids.length > 0,
    ...catalogQueryOptions,
  });
}
