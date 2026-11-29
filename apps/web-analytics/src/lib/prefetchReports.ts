import type { QueryClient } from '@tanstack/react-query';
import { api } from '../api/client.js';
import { REPORTS_STALE_MS } from './queryDefaults.js';

export function konkProdGroupsQueryKey(applied: {
  konk: string;
  prod: string;
  dateFrom: string;
  dateTo: string;
}) {
  return ['reports', 'konk-prod-groups', applied] as const;
}

export function skugrDrillQueryKeys(applied: {
  skugrId: string;
  dateFrom: string;
  dateTo: string;
}) {
  return {
    daily: ['reports', 'skugr-daily', applied] as const,
    skus: ['reports', 'skugr-skus-sales', applied] as const,
  };
}

export async function prefetchKonkProdGroups(
  client: QueryClient,
  applied: { konk: string; prod: string; dateFrom: string; dateTo: string },
): Promise<void> {
  await client.prefetchQuery({
    queryKey: konkProdGroupsQueryKey(applied),
    queryFn: () =>
      api.reportKonkProdGroups({
        konk: applied.konk,
        prod: applied.prod,
        dateFrom: applied.dateFrom,
        dateTo: applied.dateTo,
      }),
    staleTime: REPORTS_STALE_MS,
  });
}

export async function prefetchSkugrDrill(
  client: QueryClient,
  applied: { skugrId: string; dateFrom: string; dateTo: string },
): Promise<void> {
  if (!applied.skugrId) return;
  const keys = skugrDrillQueryKeys(applied);
  await Promise.all([
    client.prefetchQuery({
      queryKey: keys.daily,
      queryFn: () =>
        api.reportSkugrDaily({
          skugrId: applied.skugrId,
          dateFrom: applied.dateFrom,
          dateTo: applied.dateTo,
        }),
      staleTime: REPORTS_STALE_MS,
    }),
    client.prefetchQuery({
      queryKey: keys.skus,
      queryFn: () =>
        api.reportSkugrSkusSales({
          skugrId: applied.skugrId,
          dateFrom: applied.dateFrom,
          dateTo: applied.dateTo,
        }),
      staleTime: REPORTS_STALE_MS,
    }),
  ]);
}
