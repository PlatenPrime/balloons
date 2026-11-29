import type {
  OnSliceStockMutated,
  SliceDayMeta,
  SlicePoint,
  SliceStore,
  UpsertSliceDayMetaInput,
  UpsertSlicePointInput,
} from '@balloons/domain';
import { toSliceDate } from '@balloons/domain';
import type { Db } from 'mongodb';
import { COLLECTIONS } from './collections.js';
import { asSlicePoint, mapDayMeta, type SliceDayMetaDoc, type SliceMonthDoc } from './mappers.js';
import { listMonthDatesInRange, toSliceMonthDate, toSliceMonthDayKey } from './monthKeys.js';

export type MongoSliceStoreOptions = {
  onSliceStockMutated?: OnSliceStockMutated;
};

export function createMongoSliceStore(db: Db, options: MongoSliceStoreOptions = {}): SliceStore {
  const months = db.collection<SliceMonthDoc>(COLLECTIONS.skuSliceMonths);
  const metas = db.collection<SliceDayMetaDoc>(COLLECTIONS.skuSliceDayMetas);
  const { onSliceStockMutated } = options;

  return {
    async getPoint(konkName, productId, date) {
      const day = toSliceDate(date);
      const month = toSliceMonthDate(day);
      const dayKey = toSliceMonthDayKey(day);
      const doc = await months.findOne(
        { konkName, productId, month },
        { projection: { [`days.${dayKey}`]: 1 } },
      );
      if (!doc?.days) return null;
      return asSlicePoint(doc.days[dayKey]);
    },

    async upsertPoint(input: UpsertSlicePointInput) {
      const date = toSliceDate(input.date);
      const month = toSliceMonthDate(date);
      const dayKey = toSliceMonthDayKey(date);
      await months.updateOne(
        { konkName: input.konkName, productId: input.productId, month },
        {
          $set: { [`days.${dayKey}`]: input.point },
          $setOnInsert: {
            konkName: input.konkName,
            productId: input.productId,
            month,
          },
        },
        { upsert: true },
      );
      if (onSliceStockMutated) {
        await onSliceStockMutated({
          konkName: input.konkName,
          day: date,
          productId: input.productId,
        });
      }
      return input.point;
    },

    async listPointsForDay(konkName, date) {
      const day = toSliceDate(date);
      const month = toSliceMonthDate(day);
      const dayKey = toSliceMonthDayKey(day);
      const docs = await months
        .find({ konkName, month }, { projection: { productId: 1, [`days.${dayKey}`]: 1 } })
        .toArray();
      const result: Array<{ productId: string; point: SlicePoint }> = [];
      for (const doc of docs) {
        const point = asSlicePoint(doc.days?.[dayKey]);
        if (!point) continue;
        result.push({ productId: doc.productId, point });
      }
      return result;
    },

    async listPointsForProductRange(konkName, productId, from, to) {
      const fromDay = toSliceDate(from);
      const toDay = toSliceDate(to);
      const fromMs = fromDay.getTime();
      const toMs = toDay.getTime();
      const monthDates = listMonthDatesInRange(fromDay, toDay);
      const docs = await months
        .find({
          konkName,
          productId,
          month: { $in: monthDates },
        })
        .toArray();
      const result: Array<{ date: Date; point: SlicePoint }> = [];
      for (const doc of docs) {
        for (const [dayKey, raw] of Object.entries(doc.days ?? {})) {
          const point = asSlicePoint(raw);
          if (!point) continue;
          const date = new Date(`${dayKey}T00:00:00.000Z`);
          const t = date.getTime();
          if (t < fromMs || t > toMs) continue;
          result.push({ date, point });
        }
      }
      result.sort((a, b) => a.date.getTime() - b.date.getTime());
      return result;
    },

    async getDayMeta(konkName, date) {
      const day = toSliceDate(date);
      const doc = await metas.findOne({ konkName, date: day });
      return doc ? mapDayMeta(doc) : null;
    },

    async upsertDayMeta(input: UpsertSliceDayMetaInput) {
      const date = toSliceDate(input.date);
      const $set: Record<string, unknown> = {};
      const $unset: Record<string, 1> = {};

      if (input.rotationMeta !== undefined) {
        if (input.rotationMeta === null) $unset.rotationMeta = 1;
        else $set.rotationMeta = input.rotationMeta;
      }
      if (input.stats !== undefined) {
        if (input.stats === null) $unset.stats = 1;
        else $set.stats = input.stats;
      }

      const update: Record<string, unknown> = {
        $setOnInsert: { konkName: input.konkName, date },
      };
      if (Object.keys($set).length > 0) update.$set = $set;
      if (Object.keys($unset).length > 0) update.$unset = $unset;

      const doc = await metas.findOneAndUpdate({ konkName: input.konkName, date }, update, {
        upsert: true,
        returnDocument: 'after',
      });
      if (!doc) {
        const empty: SliceDayMeta = { konkName: input.konkName, date };
        return empty;
      }
      return mapDayMeta(doc);
    },
  };
}
