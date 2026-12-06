import {
  buildCatalogPagination,
  normalizeCatalogLimit,
  normalizeCatalogPage,
  type CatalogStore,
  type Konk,
  type ListKonksQuery,
  type ListProdsQuery,
  type ListSkusQuery,
  type ListSkugrsQuery,
  type Prod,
  type Sku,
  type Skugr,
  type StockBand,
} from '@balloons/domain';

function matchesSearch(haystack: string, search: string | undefined): boolean {
  if (!search || search.trim() === '') return true;
  return haystack.toLowerCase().includes(search.trim().toLowerCase());
}

function paginateByTitle<T extends { title: string }>(
  list: T[],
  query: { page?: number; limit?: number },
) {
  const sorted = [...list].sort((a, b) => a.title.localeCompare(b.title, 'uk'));
  const page = normalizeCatalogPage(query.page);
  const limit = normalizeCatalogLimit(query.limit);
  const total = sorted.length;
  const start = (page - 1) * limit;
  return {
    items: sorted.slice(start, start + limit),
    pagination: buildCatalogPagination(page, limit, total),
  };
}

export function createInMemoryCatalogStore(): CatalogStore {
  const konks = new Map<string, Konk>();
  const prods = new Map<string, Prod>();
  const skusById = new Map<string, Sku>();
  const skusByProductId = new Map<string, Sku>();
  const skugrs = new Map<string, Skugr>();
  const bands = new Map<string, StockBand>();

  return {
    async listKonks(query: ListKonksQuery = {}) {
      const list = [...konks.values()].filter((k) => matchesSearch(k.title, query.search));
      return paginateByTitle(list, query);
    },
    async getKonkByName(name) {
      return konks.get(name) ?? null;
    },
    async listProds(query: ListProdsQuery = {}) {
      const list = [...prods.values()].filter((p) => matchesSearch(p.title, query.search));
      return paginateByTitle(list, query);
    },
    async getProdByName(name) {
      return prods.get(name) ?? null;
    },
    async listSkus(query: ListSkusQuery = {}) {
      let list = [...skusById.values()];
      if (query.konkName !== undefined) {
        list = list.filter((s) => s.konkName === query.konkName);
      }
      if (query.prodName !== undefined) {
        list = list.filter((s) => s.prodName === query.prodName);
      }
      if (query.isInvalid !== undefined) {
        list = list.filter((s) => s.isInvalid === query.isInvalid);
      }
      if (query.search && query.search.trim() !== '') {
        const q = query.search.trim().toLowerCase();
        list = list.filter(
          (s) =>
            s.title.toLowerCase().includes(q) ||
            s.productId.toLowerCase().includes(q) ||
            s.artikul.toLowerCase().includes(q),
        );
      }
      return paginateByTitle(list, query);
    },
    async getSkuById(id) {
      return skusById.get(id) ?? null;
    },
    async getSkuByProductId(productId) {
      return skusByProductId.get(productId) ?? null;
    },
    async listSkugrs(query: ListSkugrsQuery = {}) {
      let list = [...skugrs.values()];
      if (query.konkName !== undefined) {
        list = list.filter((g) => g.konkName === query.konkName);
      }
      if (query.prodName !== undefined) {
        list = list.filter((g) => g.prodName === query.prodName);
      }
      if (query.isSliced !== undefined) {
        list = list.filter((g) => g.isSliced === query.isSliced);
      }
      if (query.search && query.search.trim() !== '') {
        list = list.filter((g) => matchesSearch(g.title, query.search));
      }
      return paginateByTitle(list, query);
    },
    async getSkugrById(id) {
      return skugrs.get(id) ?? null;
    },
    async listStockBands(filter) {
      let list = [...bands.values()];
      if (filter?.konkName !== undefined) {
        list = list.filter((b) => b.konk.name === filter.konkName);
      }
      return list;
    },
    async getStockBandById(id) {
      return bands.get(id) ?? null;
    },
    async updateKonk(konk) {
      if (!konks.has(konk.name)) {
        throw new Error(`Konk not found: ${konk.name}`);
      }
      konks.set(konk.name, konk);
      return konk;
    },
    async deleteKonk(name) {
      return konks.delete(name);
    },
    async updateProd(prod) {
      if (!prods.has(prod.name)) {
        throw new Error(`Prod not found: ${prod.name}`);
      }
      prods.set(prod.name, prod);
      return prod;
    },
    async deleteProd(name) {
      return prods.delete(name);
    },
    async updateSku(sku) {
      const existing = skusById.get(sku.id);
      if (!existing) {
        throw new Error(`Sku not found: ${sku.id}`);
      }
      if (existing.productId !== sku.productId) {
        skusByProductId.delete(existing.productId);
      }
      skusById.set(sku.id, sku);
      skusByProductId.set(sku.productId, sku);
      return sku;
    },
    async deleteSku(id) {
      const existing = skusById.get(id);
      if (!existing) return false;
      skusById.delete(id);
      skusByProductId.delete(existing.productId);
      return true;
    },
    async updateSkugr(skugr) {
      if (!skugrs.has(skugr.id)) {
        throw new Error(`Skugr not found: ${skugr.id}`);
      }
      skugrs.set(skugr.id, skugr);
      return skugr;
    },
    async deleteSkugr(id) {
      return skugrs.delete(id);
    },
    async updateStockBand(band) {
      if (!bands.has(band.id)) {
        throw new Error(`StockBand not found: ${band.id}`);
      }
      bands.set(band.id, band);
      return band;
    },
    async deleteStockBand(id) {
      return bands.delete(id);
    },
    async seedKonk(konk) {
      konks.set(konk.name, konk);
      return konk;
    },
    async seedProd(prod) {
      prods.set(prod.name, prod);
      return prod;
    },
    async seedSku(sku) {
      skusById.set(sku.id, sku);
      skusByProductId.set(sku.productId, sku);
      return sku;
    },
    async seedSkugr(skugr) {
      skugrs.set(skugr.id, skugr);
      return skugr;
    },
    async seedStockBand(band) {
      bands.set(band.id, band);
      return band;
    },
  };
}
