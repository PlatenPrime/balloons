import { createFixturePageSource } from '@balloons/browser';
import { createNoOpNotifier } from '@balloons/domain';
import {
  createInMemoryCatalogStore,
  createInMemoryManufacturerDaySalesStore,
  createInMemorySliceStore,
} from '@balloons/memory';
import { createExcelJobQueue } from '@balloons/reporting';
import { createSliceJobQueue, noOpDelay } from '@balloons/slice-engine';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { createAuthService } from '../auth/authService.js';
import type { AppDeps } from '../deps.js';
import { loginToken } from '../test/createTestApp.js';

const fixturesRoot = join(dirname(fileURLToPath(import.meta.url)), '../../../../fixtures/pages');

function emptyKonk(partial: { id: string; name: string; title: string }) {
  return {
    url: `https://${partial.name}.example`,
    imageUrl: '',
    recountDays: [] as string[],
    ...partial,
  };
}

async function createDualCatalogApp(): Promise<{
  app: ReturnType<typeof createApp>;
  deps: AppDeps;
}> {
  const opsCatalog = createInMemoryCatalogStore();
  await opsCatalog.seedKonk(emptyKonk({ id: 'ops-air', name: 'air', title: 'Air' }));

  const analyticsCatalog = createInMemoryCatalogStore();
  await analyticsCatalog.seedKonk(emptyKonk({ id: 'live-air', name: 'air', title: 'Air' }));
  await analyticsCatalog.seedKonk(emptyKonk({ id: 'live-balun', name: 'balun', title: 'Balun' }));
  await analyticsCatalog.seedKonk(
    emptyKonk({ id: 'live-sharte', name: 'sharte', title: 'Sharte' }),
  );

  const opsSlices = createInMemorySliceStore();
  const opsSales = createInMemoryManufacturerDaySalesStore();
  const analyticsSlices = createInMemorySliceStore();
  const analyticsSales = createInMemoryManufacturerDaySalesStore();
  const pageSource = createFixturePageSource({ fixturesRoot });
  const notifier = createNoOpNotifier();

  const deps: AppDeps = {
    catalog: opsCatalog,
    slices: opsSlices,
    sales: opsSales,
    analytics: {
      catalog: analyticsCatalog,
      slices: analyticsSlices,
      sales: analyticsSales,
    },
    pageSource,
    sliceJobs: createSliceJobQueue({
      catalog: opsCatalog,
      slices: opsSlices,
      pageSource,
      delay: noOpDelay,
      instanceId: 'test-slice',
      notifier,
    }),
    excelJobs: createExcelJobQueue({
      catalog: analyticsCatalog,
      slices: analyticsSlices,
      instanceId: 'test-excel',
      notifier,
      useInProcessBuild: true,
    }),
    auth: createAuthService({
      users: [{ username: 'admin', password: 'admin', role: 'admin' }],
      jwtSecret: 'catalog-dual-test-secret',
    }),
    corsOrigins: ['http://localhost:5174'],
  };

  return { app: createApp(deps), deps };
}

describe('catalog dual persistence', () => {
  it('GET /catalog/konks reads analytics catalog, POST seeds ops only', async () => {
    const { app, deps } = await createDualCatalogApp();
    const token = await loginToken(app);
    const auth = { authorization: `Bearer ${token}` };

    const listed = await request(app).get('/catalog/konks').set(auth);
    expect(listed.status).toBe(200);
    const names = (listed.body.items as Array<{ name: string }>).map((k) => k.name).sort();
    expect(names).toEqual(['air', 'balun', 'sharte']);

    const opsBefore = await deps.catalog.listKonks();
    expect(opsBefore.items.map((k) => k.name)).toEqual(['air']);

    const seeded = await request(app)
      .post('/catalog/konks')
      .set(auth)
      .send({ name: 'perfect', title: 'Perfect', url: 'https://perfect.example' });
    expect(seeded.status).toBe(201);
    expect(seeded.body.name).toBe('perfect');

    const opsAfter = await deps.catalog.listKonks();
    expect(opsAfter.items.map((k) => k.name).sort()).toEqual(['air', 'perfect']);

    const analyticsAfter = await deps.analytics.catalog.listKonks();
    expect(analyticsAfter.items.map((k) => k.name).sort()).toEqual(['air', 'balun', 'sharte']);

    const listedAfter = await request(app).get('/catalog/konks').set(auth);
    expect(listedAfter.status).toBe(200);
    expect((listedAfter.body.items as Array<{ name: string }>).map((k) => k.name).sort()).toEqual([
      'air',
      'balun',
      'sharte',
    ]);
  });

  it('GET /catalog/konks/:name resolves from analytics, not ops-only seed', async () => {
    const { app, deps } = await createDualCatalogApp();
    const token = await loginToken(app);
    const auth = { authorization: `Bearer ${token}` };

    await deps.catalog.seedKonk(emptyKonk({ id: 'ops-only', name: 'svbum', title: 'Svbum' }));

    const live = await request(app).get('/catalog/konks/balun').set(auth);
    expect(live.status).toBe(200);
    expect(live.body.name).toBe('balun');

    const opsOnly = await request(app).get('/catalog/konks/svbum').set(auth);
    expect(opsOnly.status).toBe(404);
  });
});
