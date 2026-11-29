import type { CatalogStore } from '@balloons/domain';
import type { Db } from 'mongodb';
import { createMongoCatalogStore } from './mongoCatalogStore.js';
import { banWrite } from './writeBan.js';

/** Read-only CatalogStore for analytics URI. Writes throw. */
export function createMongoCatalogStoreRo(db: Db): CatalogStore {
  const inner = createMongoCatalogStore(db);
  return {
    listKonks: (...args) => inner.listKonks(...args),
    getKonkByName: (...args) => inner.getKonkByName(...args),
    listProds: (...args) => inner.listProds(...args),
    getProdByName: (...args) => inner.getProdByName(...args),
    listSkus: (...args) => inner.listSkus(...args),
    getSkuById: (...args) => inner.getSkuById(...args),
    getSkuByProductId: (...args) => inner.getSkuByProductId(...args),
    listSkugrs: (...args) => inner.listSkugrs(...args),
    getSkugrById: (...args) => inner.getSkugrById(...args),
    listStockBands: (...args) => inner.listStockBands(...args),
    getStockBandById: (...args) => inner.getStockBandById(...args),
    updateKonk: async () => banWrite('CatalogStore.updateKonk'),
    deleteKonk: async () => banWrite('CatalogStore.deleteKonk'),
    updateProd: async () => banWrite('CatalogStore.updateProd'),
    deleteProd: async () => banWrite('CatalogStore.deleteProd'),
    updateSku: async () => banWrite('CatalogStore.updateSku'),
    deleteSku: async () => banWrite('CatalogStore.deleteSku'),
    updateSkugr: async () => banWrite('CatalogStore.updateSkugr'),
    deleteSkugr: async () => banWrite('CatalogStore.deleteSkugr'),
    updateStockBand: async () => banWrite('CatalogStore.updateStockBand'),
    deleteStockBand: async () => banWrite('CatalogStore.deleteStockBand'),
    seedKonk: async () => banWrite('CatalogStore.seedKonk'),
    seedProd: async () => banWrite('CatalogStore.seedProd'),
    seedSku: async () => banWrite('CatalogStore.seedSku'),
    seedSkugr: async () => banWrite('CatalogStore.seedSkugr'),
    seedStockBand: async () => banWrite('CatalogStore.seedStockBand'),
  };
}
