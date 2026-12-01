import type { ManufacturerDaySalesStore } from '@balloons/domain';
import { toSliceDate } from '@balloons/domain';
import { ObjectId, type Db } from 'mongodb';
import { COLLECTIONS } from './collections.js';
import { mapManufacturerDaySales, type ManufacturerDaySalesDoc } from './mappers.js';

export function createMongoManufacturerDaySalesStore(db: Db): ManufacturerDaySalesStore {
  const col = db.collection<ManufacturerDaySalesDoc>(COLLECTIONS.skuManufacturerDaySales);

  return {
    async replaceDay(konkName, date, rows) {
      const day = toSliceDate(date);
      await col.deleteMany({ konkName, date: day });
      if (rows.length === 0) return;
      const docs: ManufacturerDaySalesDoc[] = rows.map((row) => ({
        _id: new ObjectId(),
        konkName,
        date: day,
        prodName: row.prodName,
        salesPcs: row.salesPcs,
        salesUah: row.salesUah,
      }));
      await col.insertMany(docs);
    },

    async listByKonkDateRange(konkName, from, to) {
      const fromDay = toSliceDate(from);
      const toDay = toSliceDate(to);
      const docs = await col
        .find({
          konkName,
          date: { $gte: fromDay, $lte: toDay },
        })
        .sort({ date: 1, prodName: 1 })
        .toArray();
      return docs.map(mapManufacturerDaySales);
    },

    async listByKonkProdDateRange(konkName, prodName, from, to) {
      const fromDay = toSliceDate(from);
      const toDay = toSliceDate(to);
      const docs = await col
        .find({
          konkName,
          prodName,
          date: { $gte: fromDay, $lte: toDay },
        })
        .sort({ date: 1 })
        .toArray();
      return docs.map(mapManufacturerDaySales);
    },

    async listByProdDateRange(prodName, from, to) {
      const fromDay = toSliceDate(from);
      const toDay = toSliceDate(to);
      const docs = await col
        .find({
          prodName,
          date: { $gte: fromDay, $lte: toDay },
        })
        .sort({ date: 1, konkName: 1 })
        .toArray();
      return docs.map(mapManufacturerDaySales);
    },
  };
}
