import { createFixturePageSource } from '@balloons/browser';
import {
  createNoOpNotifier,
  type CatalogStore,
  type ManufacturerDaySalesStore,
  type SliceStore,
} from '@balloons/domain';
import {
  createInMemoryCatalogStore,
  createInMemoryManufacturerDaySalesStore,
  createInMemorySliceStore,
  createSeededWorld,
} from '@balloons/memory';
import {
  COLLECTIONS,
  connectMongo,
  createMongoCatalogStore,
  createMongoCatalogStoreRo,
  createMongoJobLeaseStore,
  createMongoManufacturerDaySalesStore,
  createMongoManufacturerDaySalesStoreRo,
  createMongoSliceStore,
  createMongoSliceStoreRo,
  ensureIndexes,
  type MongoHandles,
} from '@balloons/mongo';
import {
  createExcelJobQueue,
  createMaterializeOnSliceStockMutated,
  flushScheduledMaterialize,
  type MaterializeDeps,
} from '@balloons/reporting';
import { createSliceJobQueue, noOpDelay } from '@balloons/slice-engine';
import { randomUUID } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCompositionAuth } from './auth/createCompositionAuth.js';
import { resolveAuthMode } from './auth/resolveAuthMode.js';
import type { AppDeps } from './deps.js';
import { resolveNotifierFromEnv } from './notify/telegramNotifier.js';

const defaultFixturesRoot = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../fixtures/pages',
);

export type CreateAppDepsOptions = {
  fixturesRoot?: string;
  jwtSecret?: string;
  username?: string;
  password?: string;
  /** JSON array override for multi-user seed (same shape as AUTH_USERS). */
  authUsersJson?: string;
  corsOrigins?: string[];
  /** Use seeded sample world (tests / local sandbox). Default true when memory ops. */
  seedWorld?: boolean;
  useInProcessExcelBuild?: boolean;
  analyticsMongoUri?: string | undefined;
  slicesMongoUri?: string | undefined;
};

type StoreTrio = {
  catalog: CatalogStore;
  slices: SliceStore;
  sales: ManufacturerDaySalesStore;
};

async function createOpsStores(params: {
  slicesMongoUri: string | undefined;
  onSliceStockMutated: ReturnType<typeof createMaterializeOnSliceStockMutated>;
  seedWorld: boolean;
}): Promise<{ stores: StoreTrio; handles: MongoHandles | null }> {
  if (params.slicesMongoUri) {
    const handles = await connectMongo(params.slicesMongoUri);
    await ensureIndexes(handles.db);
    const catalog = createMongoCatalogStore(handles.db);
    const sales = createMongoManufacturerDaySalesStore(handles.db);
    const slices = createMongoSliceStore(handles.db, {
      onSliceStockMutated: params.onSliceStockMutated,
    });
    return { stores: { catalog, slices, sales }, handles };
  }

  if (params.seedWorld) {
    const world = await createSeededWorld({
      sliceStoreOptions: { onSliceStockMutated: params.onSliceStockMutated },
    });
    return {
      stores: { catalog: world.catalog, slices: world.slices, sales: world.sales },
      handles: null,
    };
  }

  return {
    stores: {
      catalog: createInMemoryCatalogStore(),
      sales: createInMemoryManufacturerDaySalesStore(),
      slices: createInMemorySliceStore({ onSliceStockMutated: params.onSliceStockMutated }),
    },
    handles: null,
  };
}

async function createAnalyticsStores(params: {
  analyticsMongoUri: string | undefined;
  ops: StoreTrio;
}): Promise<{ stores: StoreTrio; handles: MongoHandles | null }> {
  if (params.analyticsMongoUri) {
    // Live indexes already exist in WH. createIndexes here is a write and can stall boot
    // on Atlas before listen(), so login never comes up.
    const handles = await connectMongo(params.analyticsMongoUri, {
      readPreference: 'primaryPreferred',
      serverSelectionTimeoutMS: 10_000,
    });
    return {
      stores: {
        catalog: createMongoCatalogStoreRo(handles.db),
        slices: createMongoSliceStoreRo(handles.db),
        sales: createMongoManufacturerDaySalesStoreRo(handles.db),
      },
      handles,
    };
  }
  return { stores: params.ops, handles: null };
}

export async function createAppDeps(options: CreateAppDepsOptions = {}): Promise<AppDeps> {
  const fixturesRoot = options.fixturesRoot ?? defaultFixturesRoot;
  const jwtSecret = options.jwtSecret ?? process.env.JWT_SECRET ?? 'balloons-dev-secret';
  const corsOrigins = options.corsOrigins ?? [
    process.env.WEB_SLICES_ORIGIN ?? 'http://localhost:5173',
    process.env.WEB_ANALYTICS_ORIGIN ?? 'http://localhost:5174',
  ];
  const useInProcessExcelBuild = options.useInProcessExcelBuild ?? true;
  const analyticsMongoUri = Object.hasOwn(options, 'analyticsMongoUri')
    ? options.analyticsMongoUri
    : process.env.ANALYTICS_MONGO_URI;
  const slicesMongoUri = Object.hasOwn(options, 'slicesMongoUri')
    ? options.slicesMongoUri
    : process.env.SLICES_MONGO_URI;
  const authMode = resolveAuthMode({
    authUsersJson: options.authUsersJson,
    username: options.username,
    password: options.password,
    analyticsMongoUri,
  });

  // Seed demo world only for memory ops (not when slices URI is set).
  const seedWorld = options.seedWorld !== false && !slicesMongoUri;

  const materializeDeps: MaterializeDeps = {
    catalog: undefined as unknown as CatalogStore,
    slices: undefined as unknown as SliceStore,
    sales: undefined as unknown as ManufacturerDaySalesStore,
  };
  const onSliceStockMutated = createMaterializeOnSliceStockMutated(materializeDeps);

  const ops = await createOpsStores({
    slicesMongoUri,
    onSliceStockMutated,
    seedWorld,
  });
  materializeDeps.catalog = ops.stores.catalog;
  materializeDeps.slices = ops.stores.slices;
  materializeDeps.sales = ops.stores.sales;

  if (seedWorld && !slicesMongoUri) {
    const { items: skus } = await ops.stores.catalog.listSkus({ limit: 1 });
    const sku = skus[0];
    if (sku) {
      const demoDays = [
        { date: new Date('2026-07-14T00:00:00.000Z'), stock: 100, price: 10 },
        { date: new Date('2026-07-15T00:00:00.000Z'), stock: 70, price: 10 },
        { date: new Date('2026-07-16T00:00:00.000Z'), stock: 50, price: 10 },
      ];
      for (const p of demoDays) {
        await ops.stores.slices.upsertPoint({
          konkName: sku.konkName,
          productId: sku.productId,
          date: p.date,
          point: { stock: p.stock, price: p.price },
        });
      }
      await flushScheduledMaterialize();
    }
  }

  const analytics = await createAnalyticsStores({
    analyticsMongoUri,
    ops: ops.stores,
  });

  const pageSource = createFixturePageSource({ fixturesRoot });
  const instanceId = `api-${randomUUID()}`;
  const resolvedNotify = resolveNotifierFromEnv();
  const notifier = resolvedNotify.notifier ?? createNoOpNotifier();
  const sliceJobStore = ops.handles
    ? createMongoJobLeaseStore(ops.handles.db, {
        collectionName: COLLECTIONS.sliceJobs,
        runningStatus: 'running',
      })
    : undefined;
  const excelJobStore = ops.handles
    ? createMongoJobLeaseStore(ops.handles.db, {
        collectionName: COLLECTIONS.excelJobs,
        runningStatus: 'running',
      })
    : undefined;
  const sliceJobs = createSliceJobQueue({
    catalog: ops.stores.catalog,
    slices: ops.stores.slices,
    pageSource,
    delay: noOpDelay,
    instanceId: `${instanceId}-slice`,
    notifier,
    ...(sliceJobStore ? { jobStore: sliceJobStore as never } : {}),
  });
  const excelJobs = createExcelJobQueue({
    catalog: analytics.stores.catalog,
    slices: analytics.stores.slices,
    instanceId: `${instanceId}-excel`,
    notifier,
    ...(useInProcessExcelBuild ? { useInProcessBuild: true } : {}),
    ...(excelJobStore ? { jobStore: excelJobStore as never } : {}),
  });

  const closers = [ops.handles, analytics.handles].filter((h): h is MongoHandles => h !== null);

  const auth = createCompositionAuth({
    jwtSecret,
    authMode,
    analyticsDb: analytics.handles?.db ?? null,
  });

  return {
    catalog: ops.stores.catalog,
    slices: ops.stores.slices,
    sales: ops.stores.sales,
    analytics: analytics.stores,
    pageSource,
    sliceJobs,
    excelJobs,
    auth,
    corsOrigins,
    ...(closers.length > 0
      ? {
          close: async () => {
            await Promise.all(closers.map((h) => h.close()));
          },
        }
      : {}),
  };
}
