import type { createWebApiClient } from '@balloons/web-api-client';

type Api = ReturnType<typeof createWebApiClient>;

/** Small catalogs (konk/prod) for form selects — walk pages with max limit. */
export async function listAllKonks(api: Api) {
  const items: Awaited<ReturnType<Api['listKonks']>>['items'] = [];
  let page = 1;
  for (;;) {
    const result = await api.listKonks({ page, limit: 100 });
    items.push(...result.items);
    if (!result.pagination.hasNext) break;
    page += 1;
  }
  return { items };
}

export async function listAllProds(api: Api) {
  const items: Awaited<ReturnType<Api['listProds']>>['items'] = [];
  let page = 1;
  for (;;) {
    const result = await api.listProds({ page, limit: 100 });
    items.push(...result.items);
    if (!result.pagination.hasNext) break;
    page += 1;
  }
  return { items };
}
