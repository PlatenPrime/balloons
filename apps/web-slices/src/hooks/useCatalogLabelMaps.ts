import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { api } from '../api/client.js';
import { listAllKonks, listAllProds } from '../lib/listAllCatalog.js';

export type CatalogLabel = {
  title: string;
  imageUrl: string;
};

export function useCatalogLabelMaps() {
  const konksQuery = useQuery({
    queryKey: ['catalog', 'konks', 'all'],
    queryFn: () => listAllKonks(api),
    staleTime: 5 * 60_000,
  });
  const prodsQuery = useQuery({
    queryKey: ['catalog', 'prods', 'all'],
    queryFn: () => listAllProds(api),
    staleTime: 5 * 60_000,
  });

  const konkByName = useMemo(() => {
    const map = new Map<string, CatalogLabel>();
    for (const k of konksQuery.data?.items ?? []) {
      map.set(k.name, { title: k.title, imageUrl: k.imageUrl });
    }
    return map;
  }, [konksQuery.data]);

  const prodByName = useMemo(() => {
    const map = new Map<string, CatalogLabel>();
    for (const p of prodsQuery.data?.items ?? []) {
      map.set(p.name, { title: p.title, imageUrl: p.imageUrl });
    }
    return map;
  }, [prodsQuery.data]);

  return { konkByName, prodByName };
}
