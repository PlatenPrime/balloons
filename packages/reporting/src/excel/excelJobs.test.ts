import { createInMemoryJobLeaseStore, type LeasedJobDoc } from '@balloons/domain';
import { createSeededWorld } from '@balloons/memory';
import { describe, expect, it } from 'vitest';
import { createExcelJobQueue, type ExcelJobPayload, type ExcelJobStatus } from './excelJobs.js';

async function waitFor(check: () => Promise<boolean> | boolean, timeoutMs = 4000): Promise<void> {
  const start = Date.now();
  while (!(await check())) {
    if (Date.now() - start > timeoutMs) throw new Error('timeout');
    await new Promise((r) => setTimeout(r, 10));
  }
}

describe('excelJobs', () => {
  it('cancels a queued job before it runs', async () => {
    const world = await createSeededWorld();
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });

    const queue = createExcelJobQueue({
      catalog: world.catalog,
      slices: world.slices,
      pollIntervalMs: 20,
      build: async () => {
        await gate;
        return { filename: 'x.xlsx', buffer: Buffer.from('PK') };
      },
    });

    const first = await queue.create({ kind: 'sku-catalog-invalid', params: { konk: 'air' } });
    const second = await queue.create({ kind: 'sku-catalog-invalid', params: { konk: 'air' } });

    await waitFor(async () => (await queue.poll(first.id))?.status === 'running');
    expect(await queue.cancel(second.id)).toBe(true);
    expect((await queue.poll(second.id))?.status).toBe('cancelled');
    expect(await queue.getFile(second.id)).toBeNull();

    release();
    await waitFor(async () => (await queue.poll(first.id))?.status === 'ready');
    queue.stop();
  });

  it('cancels a running job', async () => {
    const world = await createSeededWorld();
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });

    const queue = createExcelJobQueue({
      catalog: world.catalog,
      slices: world.slices,
      pollIntervalMs: 20,
      build: async () => {
        await gate;
        return { filename: 'x.xlsx', buffer: Buffer.from('PK') };
      },
    });

    const job = await queue.create({ kind: 'sku-catalog-invalid', params: { konk: 'air' } });
    await waitFor(async () => (await queue.poll(job.id))?.status === 'running');
    expect(await queue.cancel(job.id)).toBe(true);
    expect((await queue.poll(job.id))?.status).toBe('cancelled');
    expect(await queue.getFile(job.id)).toBeNull();
    release();
    await new Promise((r) => setTimeout(r, 20));
    expect((await queue.poll(job.id))?.status).toBe('cancelled');
    queue.stop();
  });

  it('marks job failed when build throws; getFile only when ready', async () => {
    const world = await createSeededWorld();
    const queue = createExcelJobQueue({
      catalog: world.catalog,
      slices: world.slices,
      pollIntervalMs: 20,
      build: async () => {
        throw new Error('boom');
      },
    });

    const job = await queue.create({ kind: 'sku-catalog-invalid', params: { konk: 'air' } });
    expect(await queue.getFile(job.id)).toBeNull();

    await waitFor(async () => (await queue.poll(job.id))?.status === 'failed');
    expect((await queue.poll(job.id))?.error).toContain('boom');
    expect(await queue.getFile(job.id)).toBeNull();
    queue.stop();

    const okQueue = createExcelJobQueue({
      catalog: world.catalog,
      slices: world.slices,
      pollIntervalMs: 20,
      build: async () => ({ filename: 'ok.xlsx', buffer: Buffer.from('PK') }),
    });
    const ok = await okQueue.create({ kind: 'sku-catalog-invalid', params: { konk: 'air' } });
    await waitFor(async () => (await okQueue.poll(ok.id))?.status === 'ready');
    expect(await okQueue.getFile(ok.id)).toEqual({
      filename: 'ok.xlsx',
      buffer: Buffer.from('PK'),
    });
    okQueue.stop();
  });

  it('second instance does not claim a live lease', async () => {
    type Doc = LeasedJobDoc<ExcelJobStatus, ExcelJobPayload> & { kind: ExcelJobPayload['kind'] };
    const store = createInMemoryJobLeaseStore<Doc>({ runningStatus: 'running' });
    const world = await createSeededWorld();

    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });

    const a = createExcelJobQueue({
      catalog: world.catalog,
      slices: world.slices,
      jobStore: store,
      instanceId: 'excel-a',
      leaseMs: 60_000,
      pollIntervalMs: 20,
      build: async () => {
        await gate;
        return { filename: 'a.xlsx', buffer: Buffer.from('A') };
      },
    });
    const b = createExcelJobQueue({
      catalog: world.catalog,
      slices: world.slices,
      jobStore: store,
      instanceId: 'excel-b',
      leaseMs: 60_000,
      pollIntervalMs: 20,
      build: async () => ({ filename: 'b.xlsx', buffer: Buffer.from('B') }),
    });

    const job = await a.create({ kind: 'sku-catalog-invalid', params: { konk: 'air' } });
    await waitFor(async () => (await a.poll(job.id))?.status === 'running');
    expect(await store.claim({ instanceId: 'excel-b', leaseMs: 60_000 })).toBeNull();

    release();
    await waitFor(async () => (await a.poll(job.id))?.status === 'ready');
    a.stop();
    b.stop();
  });
});
