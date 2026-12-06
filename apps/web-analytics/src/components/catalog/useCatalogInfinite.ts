import type { CatalogEntityOption } from '@balloons/ui';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';

import { api } from '../../api/client.js';
import { catalogQueryOptions } from '../../lib/queryDefaults.js';
import { useDebouncedValue } from '../../lib/useDebouncedValue.js';

const PAGE_LIMIT = 20;

function searchQuery(search: string): { search?: string } {
  return search ? { search } : {};
}

export function useCatalogSearchState() {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 400);
  return { search, setSearch, debouncedSearch };
}

export function useKonksInfinite(enabled = true) {
  const { search, setSearch, debouncedSearch } = useCatalogSearchState();
  const query = useInfiniteQuery({
    queryKey: ['catalog', 'konks', 'infinite', debouncedSearch],
    queryFn: ({ pageParam }) =>
      api.listKonks({ page: pageParam, limit: PAGE_LIMIT, ...searchQuery(debouncedSearch) }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.pagination.hasNext ? last.pagination.page + 1 : undefined),
    enabled,
    ...catalogQueryOptions,
  });
  const options = useMemo((): CatalogEntityOption[] => {
    return (query.data?.pages ?? []).flatMap((page) =>
      page.items.map((k) => ({
        value: k.name,
        title: k.title,
        ...(k.imageUrl ? { imageUrl: k.imageUrl } : {}),
      })),
    );
  }, [query.data]);
  return {
    search,
    setSearch,
    options,
    query,
    hasNextPage: Boolean(query.hasNextPage),
    isLoading: query.isLoading,
    isFetchingNextPage: query.isFetchingNextPage,
    fetchNextPage: () => {
      if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
    },
  };
}

export function useProdsInfinite(enabled = true) {
  const { search, setSearch, debouncedSearch } = useCatalogSearchState();
  const query = useInfiniteQuery({
    queryKey: ['catalog', 'prods', 'infinite', debouncedSearch],
    queryFn: ({ pageParam }) =>
      api.listProds({ page: pageParam, limit: PAGE_LIMIT, ...searchQuery(debouncedSearch) }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.pagination.hasNext ? last.pagination.page + 1 : undefined),
    enabled,
    ...catalogQueryOptions,
  });
  const options = useMemo((): CatalogEntityOption[] => {
    return (query.data?.pages ?? []).flatMap((page) =>
      page.items.map((p) => ({
        value: p.name,
        title: p.title,
        ...(p.imageUrl ? { imageUrl: p.imageUrl } : {}),
      })),
    );
  }, [query.data]);
  return {
    search,
    setSearch,
    options,
    query,
    hasNextPage: Boolean(query.hasNextPage),
    isLoading: query.isLoading,
    isFetchingNextPage: query.isFetchingNextPage,
    fetchNextPage: () => {
      if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
    },
  };
}

export function useSkugrsInfinite(filters: {
  konkName?: string;
  prodName?: string;
  requireKonk?: boolean;
  enabled?: boolean;
}) {
  const { search, setSearch, debouncedSearch } = useCatalogSearchState();
  const requireKonk = filters.requireKonk !== false;
  const enabled = filters.enabled !== false && (!requireKonk || Boolean(filters.konkName));
  const query = useInfiniteQuery({
    queryKey: [
      'catalog',
      'skugrs',
      'infinite',
      filters.konkName ?? '',
      filters.prodName ?? '',
      debouncedSearch,
    ],
    queryFn: ({ pageParam }) =>
      api.listSkugrs({
        page: pageParam,
        limit: PAGE_LIMIT,
        ...searchQuery(debouncedSearch),
        ...(filters.konkName ? { konkName: filters.konkName } : {}),
        ...(filters.prodName ? { prodName: filters.prodName } : {}),
      }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.pagination.hasNext ? last.pagination.page + 1 : undefined),
    enabled,
    ...catalogQueryOptions,
  });

  const prodsQuery = useQuery({
    queryKey: ['catalog', 'prods', 'image-map'],
    queryFn: async () => {
      const map = new Map<string, string>();
      let page = 1;
      for (;;) {
        const result = await api.listProds({ page, limit: 100 });
        for (const prod of result.items) {
          if (prod.imageUrl) map.set(prod.name, prod.imageUrl);
        }
        if (!result.pagination.hasNext) break;
        page += 1;
      }
      return map;
    },
    enabled,
    ...catalogQueryOptions,
  });

  const options = useMemo((): CatalogEntityOption[] => {
    const imageByProd = prodsQuery.data;
    return (query.data?.pages ?? []).flatMap((page) =>
      page.items.map((g) => {
        const imageUrl = imageByProd?.get(g.prodName);
        return {
          value: g.id,
          title: g.title,
          ...(imageUrl ? { imageUrl } : {}),
        };
      }),
    );
  }, [query.data, prodsQuery.data]);

  return {
    search,
    setSearch,
    options,
    query,
    hasNextPage: Boolean(query.hasNextPage),
    isLoading: query.isLoading,
    isFetchingNextPage: query.isFetchingNextPage,
    fetchNextPage: () => {
      if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
    },
  };
}

export function useSkusInfinite(filters: {
  konkName?: string;
  prodName?: string;
  enabled?: boolean;
}) {
  const { search, setSearch, debouncedSearch } = useCatalogSearchState();
  const enabled = filters.enabled !== false;
  const query = useInfiniteQuery({
    queryKey: [
      'catalog',
      'skus',
      'infinite',
      filters.konkName ?? '',
      filters.prodName ?? '',
      debouncedSearch,
    ],
    queryFn: ({ pageParam }) =>
      api.listSkus({
        page: pageParam,
        limit: PAGE_LIMIT,
        ...searchQuery(debouncedSearch),
        ...(filters.konkName ? { konkName: filters.konkName } : {}),
        ...(filters.prodName ? { prodName: filters.prodName } : {}),
      }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.pagination.hasNext ? last.pagination.page + 1 : undefined),
    enabled,
    ...catalogQueryOptions,
  });
  const options = useMemo((): CatalogEntityOption[] => {
    return (query.data?.pages ?? []).flatMap((page) =>
      page.items.map((s) => ({
        value: s.id,
        title: s.title,
        ...(s.imageUrl ? { imageUrl: s.imageUrl } : {}),
      })),
    );
  }, [query.data]);
  return {
    search,
    setSearch,
    options,
    query,
    hasNextPage: Boolean(query.hasNextPage),
    isLoading: query.isLoading,
    isFetchingNextPage: query.isFetchingNextPage,
    fetchNextPage: () => {
      if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
    },
  };
}

export function useSelectedKonk(name: string) {
  return useQuery({
    queryKey: ['catalog', 'konk', name],
    queryFn: () => api.getKonk(name),
    enabled: Boolean(name),
    ...catalogQueryOptions,
  });
}

export function useSelectedProd(name: string) {
  return useQuery({
    queryKey: ['catalog', 'prod', name],
    queryFn: () => api.getProd(name),
    enabled: Boolean(name),
    ...catalogQueryOptions,
  });
}

export function useSelectedSkugr(id: string) {
  return useQuery({
    queryKey: ['catalog', 'skugr', id],
    queryFn: () => api.getSkugr(id),
    enabled: Boolean(id),
    ...catalogQueryOptions,
  });
}
