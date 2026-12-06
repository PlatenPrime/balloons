import { parseSkugrPage } from '@balloons/browser';
import { collectCatalogPages, type CatalogStore, type Sku, type Skugr } from '@balloons/domain';
import { randomUUID } from 'node:crypto';

export type SkugrFillPendingItem = {
  skugrId: string;
  title: string;
  url: string;
  skuCount: number;
};

export type ListSkugrFillPendingResult = {
  konkName: string;
  items: SkugrFillPendingItem[];
};

export type IngestSkugrFillHtmlInput = {
  konk: string;
  skugrId: string;
  html: string;
  sourceUrl: string;
  catalog: CatalogStore;
};

export type IngestSkugrFillHtmlResult =
  | {
      ok: true;
      skugrId: string;
      productCount: number;
      createdSkuIds: string[];
      skuIds: string[];
    }
  | {
      ok: false;
      code: 'SKUGR_NOT_FOUND' | 'KONK_MISMATCH' | 'URL_MISMATCH' | 'PARSE_FAILED' | 'NO_PRODUCTS';
      message: string;
    };

function normalizeUrl(url: string): string {
  return url.trim().replace(/\/+$/, '').toLowerCase();
}

function urlsMatch(a: string, b: string): boolean {
  return normalizeUrl(a) === normalizeUrl(b);
}

function canonicalProductId(konk: string, raw: string): string {
  const trimmed = raw.trim();
  const prefix = `${konk.trim().toLowerCase()}-`;
  if (trimmed.toLowerCase().startsWith(prefix)) return trimmed;
  return `${prefix}${trimmed}`;
}

/**
 * Skugrs for `konk` with a listing URL and empty `skuIds` (need client fill).
 */
export async function listSkugrFillPending(input: {
  konk: string;
  catalog: CatalogStore;
}): Promise<ListSkugrFillPendingResult> {
  const skugrs = await collectCatalogPages((page, limit) =>
    input.catalog.listSkugrs({ konkName: input.konk, page, limit }),
  );
  const items: SkugrFillPendingItem[] = [];
  for (const skugr of skugrs) {
    if (!skugr.url.trim()) continue;
    if (skugr.skuIds.length > 0) continue;
    items.push({
      skugrId: skugr.id,
      title: skugr.title,
      url: skugr.url,
      skuCount: skugr.skuIds.length,
    });
  }
  return { konkName: input.konk, items };
}

async function ensureSku(params: {
  catalog: CatalogStore;
  konk: string;
  prodName: string;
  productId: string;
  title?: string;
  url?: string;
}): Promise<{ sku: Sku; created: boolean }> {
  const existing = await params.catalog.getSkuByProductId(params.productId);
  if (existing) return { sku: existing, created: false };

  const sku: Sku = {
    id: randomUUID(),
    konkName: params.konk,
    prodName: params.prodName,
    productId: params.productId,
    artikul: params.productId,
    title: params.title?.trim() || params.productId,
    url: params.url?.trim() || '',
    imageUrl: '',
    isInvalid: false,
  };
  const seeded = await params.catalog.seedSku(sku);
  return { sku: seeded, created: true };
}

/**
 * Parse listing HTML and set skugr.skuIds from products (create missing SKUs).
 */
export async function ingestSkugrFillHtml(
  input: IngestSkugrFillHtmlInput,
): Promise<IngestSkugrFillHtmlResult> {
  const skugr = await input.catalog.getSkugrById(input.skugrId);
  if (!skugr) {
    return { ok: false, code: 'SKUGR_NOT_FOUND', message: 'Skugr not found' };
  }
  if (skugr.konkName !== input.konk) {
    return { ok: false, code: 'KONK_MISMATCH', message: 'Skugr competitor does not match konk' };
  }
  if (!urlsMatch(input.sourceUrl, skugr.url)) {
    return { ok: false, code: 'URL_MISMATCH', message: 'sourceUrl does not match Skugr.url' };
  }

  let products: { productId: string; url?: string; title?: string }[];
  try {
    const parsed = parseSkugrPage(input.html, {
      konk: input.konk,
      url: skugr.url,
    });
    products = parsed.products;
  } catch (err) {
    return {
      ok: false,
      code: 'PARSE_FAILED',
      message: err instanceof Error ? err.message : 'parse_failed',
    };
  }

  if (products.length === 0) {
    return { ok: false, code: 'NO_PRODUCTS', message: 'No products parsed from page' };
  }

  const createdSkuIds: string[] = [];
  const skuIds: string[] = [];

  for (const product of products) {
    const productId = canonicalProductId(input.konk, product.productId);
    const { sku, created } = await ensureSku({
      catalog: input.catalog,
      konk: input.konk,
      prodName: skugr.prodName,
      productId,
      ...(product.title !== undefined ? { title: product.title } : {}),
      ...(product.url !== undefined ? { url: product.url } : {}),
    });
    skuIds.push(sku.id);
    if (created) createdSkuIds.push(sku.id);
  }

  const uniqueIds = [...new Set(skuIds)];
  const next: Skugr = { ...skugr, skuIds: uniqueIds };
  await input.catalog.updateSkugr(next);

  return {
    ok: true,
    skugrId: skugr.id,
    productCount: uniqueIds.length,
    createdSkuIds,
    skuIds: uniqueIds,
  };
}
