import type { SliceStore } from '@balloons/domain';
import type { Db } from 'mongodb';
import { createMongoSliceStore } from './mongoSliceStore.js';
import { banWrite } from './writeBan.js';

/** Read-only SliceStore for analytics URI. Writes throw. */
export function createMongoSliceStoreRo(db: Db): SliceStore {
  const inner = createMongoSliceStore(db);
  return {
    getPoint: (...args) => inner.getPoint(...args),
    listPointsForDay: (...args) => inner.listPointsForDay(...args),
    listPointsForProductRange: (...args) => inner.listPointsForProductRange(...args),
    getDayMeta: (...args) => inner.getDayMeta(...args),
    upsertPoint: async () => banWrite('SliceStore.upsertPoint'),
    upsertDayMeta: async () => banWrite('SliceStore.upsertDayMeta'),
  };
}
