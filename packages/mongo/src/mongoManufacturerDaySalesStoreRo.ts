import type { ManufacturerDaySalesStore } from '@balloons/domain';
import type { Db } from 'mongodb';
import { createMongoManufacturerDaySalesStore } from './mongoManufacturerDaySalesStore.js';
import { banWrite } from './writeBan.js';

/** Read-only ManufacturerDaySalesStore for analytics URI. replaceDay throws. */
export function createMongoManufacturerDaySalesStoreRo(db: Db): ManufacturerDaySalesStore {
  const inner = createMongoManufacturerDaySalesStore(db);
  return {
    listByKonkDateRange: (...args) => inner.listByKonkDateRange(...args),
    listByKonkProdDateRange: (...args) => inner.listByKonkProdDateRange(...args),
    listByProdDateRange: (...args) => inner.listByProdDateRange(...args),
    replaceDay: async () => banWrite('ManufacturerDaySalesStore.replaceDay'),
  };
}
