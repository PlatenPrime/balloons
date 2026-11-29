import type { CatalogStore, Konk, Prod, Sku, Skugr, StockBand } from '@balloons/domain';

export function createInMemoryCatalogStore(): CatalogStore {
  const konks = new Map<string, Konk>();
  const prods = new Map<string, Prod>();
  const skusById = new Map<string, Sku>();
  const skusByProductId = new Map<string, Sku>();
  const skugrs = new Map<string, Skugr>();
  const bands = new Map<string, StockBand>();

  return {
    async listKonks() {
      return [...konks.values()];
    },
    async getKonkByName(name) {
      return konks.get(name) ?? null;
    },
    async listProds() {
      return [...prods.values()];
    },
    async getProdByName(name) {
      return prods.get(name) ?? null;
    },
    async listSkus(filter) {
      let list = [...skusById.values()];
      if (filter?.konkName !== undefined) {
        list = list.filter((s) => s.konkName === filter.konkName);
      }
      if (filter?.isInvalid !== undefined) {
        list = list.filter((s) => s.isInvalid === filter.isInvalid);
      }
      return list;
    },
    async getSkuById(id) {
      return skusById.get(id) ?? null;
    },
    async getSkuByProductId(productId) {
      return skusByProductId.get(productId) ?? null;
    },
    async listSkugrs(filter) {
      let list = [...skugrs.values()];
      if (filter?.konkName !== undefined) {
        list = list.filter((g) => g.konkName === filter.konkName);
      }
      if (filter?.isSliced !== undefined) {
        list = list.filter((g) => g.isSliced === filter.isSliced);
      }
      return list;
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
