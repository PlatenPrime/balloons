import {
  createInMemoryJobLeaseStore,
  DEFAULT_JOB_LEASE_MS,
  type CatalogStore,
  type JobLeaseStore,
  type LeasedJobDoc,
  type Notifier,
  type SliceStore,
} from '@balloons/domain';
import { randomUUID } from 'node:crypto';
import { Worker } from 'node:worker_threads';
import { buildExcelFromSnapshot, type ExcelBuildResult } from './builders.js';
import { isExcelSkuKind, type ExcelSkuKind } from './kinds.js';
import { buildExcelSnapshot, type ExcelSnapshot } from './snapshot.js';

export type ExcelJobStatus = 'queued' | 'running' | 'ready' | 'failed' | 'cancelled';

export type ExcelJobPayload = {
  kind: ExcelSkuKind;
  params: Record<string, unknown>;
};

export type ExcelJob = {
  id: string;
  kind: ExcelSkuKind;
  status: ExcelJobStatus;
  createdAt: Date;
  updatedAt: Date;
  payload: ExcelJobPayload;
  filename?: string;
  buffer?: Buffer;
  error?: string;
};

type ExcelJobDoc = LeasedJobDoc<ExcelJobStatus, ExcelJobPayload> & {
  kind: ExcelSkuKind;
};

export type ExcelJobQueueDeps = {
  catalog: CatalogStore;
  slices: SliceStore;
  /**
   * Injectable builder for unit tests (sync path, no worker).
   * Default: load snapshot on main, build in worker_threads.
   */
  build?: (kind: ExcelSkuKind, params: Record<string, unknown>) => Promise<ExcelBuildResult>;
  /** Force in-process build even without custom `build` (tests). */
  useInProcessBuild?: boolean;
  workerUrl?: URL;
  jobStore?: JobLeaseStore<ExcelJobDoc>;
  instanceId?: string;
  leaseMs?: number;
  pollIntervalMs?: number;
  notifier?: Notifier;
};

export type ExcelJobQueue = {
  create(payload: ExcelJobPayload): Promise<ExcelJob>;
  poll(id: string): Promise<ExcelJob | null>;
  cancel(id: string): Promise<boolean>;
  list(): Promise<ExcelJob[]>;
  getFile(id: string): Promise<{ filename: string; buffer: Buffer } | null>;
  stop(): void;
};

let jobSeq = 0;

function nextJobId(): string {
  jobSeq += 1;
  return `excel-job-${jobSeq}`;
}

function defaultWorkerUrl(): URL {
  return new URL('./excelJobWorker.js', import.meta.url);
}

function toPublic(job: ExcelJobDoc): ExcelJob {
  const out: ExcelJob = {
    id: job.id,
    kind: job.kind,
    status: job.status,
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
    payload: job.payload,
  };
  if (job.filename !== undefined) out.filename = job.filename;
  if (job.buffer !== undefined) out.buffer = job.buffer;
  if (job.error !== undefined) out.error = job.error;
  return out;
}

async function runInWorker(
  workerUrl: URL,
  kind: ExcelSkuKind,
  params: Record<string, unknown>,
  snapshot: ExcelSnapshot,
): Promise<ExcelBuildResult> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(workerUrl, {
      workerData: { kind, params, snapshot },
    });
    worker.on(
      'message',
      (msg: { ok: boolean; filename?: string; buffer?: ArrayBuffer; error?: string }) => {
        if (!msg.ok) {
          reject(new Error(msg.error ?? 'excel worker failed'));
          return;
        }
        resolve({
          filename: msg.filename ?? `${kind}.xlsx`,
          buffer: Buffer.from(msg.buffer ?? new ArrayBuffer(0)),
        });
      },
    );
    worker.on('error', reject);
    worker.on('exit', (code) => {
      if (code !== 0) reject(new Error(`excel worker exited with code ${code}`));
    });
  });
}

/**
 * Lease-backed excel queue. Build runs in worker_threads by default.
 * Share `jobStore` across instances for multi-instance claim/reclaim.
 */
export function createExcelJobQueue(deps: ExcelJobQueueDeps): ExcelJobQueue {
  const store =
    deps.jobStore ??
    createInMemoryJobLeaseStore<ExcelJobDoc>({
      runningStatus: 'running',
      reclaimStatuses: ['running'],
    });
  const instanceId = deps.instanceId ?? `excel-${randomUUID()}`;
  const leaseMs = deps.leaseMs ?? DEFAULT_JOB_LEASE_MS;
  const pollIntervalMs = deps.pollIntervalMs ?? 100;
  const notifier = deps.notifier;
  const workers = new Map<string, Worker>();
  const workerUrl = deps.workerUrl ?? defaultWorkerUrl();
  let pumping = false;
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | null = null;

  async function notifyTerminal(job: ExcelJobDoc, status: ExcelJobStatus): Promise<void> {
    if (!notifier) return;
    if (status !== 'ready' && status !== 'failed' && status !== 'cancelled') return;
    const detail = job.error ? ` error=${job.error}` : '';
    try {
      await notifier.notify(`excel-job ${job.id} ${job.kind} → ${status}${detail}`);
    } catch {
      // never fail the job on notify errors
    }
  }

  async function buildJob(payload: ExcelJobPayload): Promise<ExcelBuildResult> {
    if (deps.build) {
      return deps.build(payload.kind, payload.params);
    }
    const snapshot = await buildExcelSnapshot({
      kind: payload.kind,
      jobParams: payload.params,
      catalog: deps.catalog,
      slices: deps.slices,
    });
    if (deps.useInProcessBuild) {
      return buildExcelFromSnapshot(payload.kind, payload.params, snapshot);
    }
    try {
      return await runInWorker(workerUrl, payload.kind, payload.params, snapshot);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('Cannot find module') || msg.includes('ENOENT')) {
        return buildExcelFromSnapshot(payload.kind, payload.params, snapshot);
      }
      throw err;
    }
  }

  async function runJob(job: ExcelJobDoc): Promise<void> {
    const heartbeat = setInterval(
      () => {
        void store.heartbeat({ id: job.id, instanceId, leaseMs });
      },
      Math.max(50, Math.floor(leaseMs / 3)),
    );

    try {
      const result = await buildJob(job.payload);
      const current = await store.get(job.id);
      if (current?.status === 'cancelled') {
        await notifyTerminal({ ...job, status: 'cancelled', error: 'cancelled' }, 'cancelled');
        return;
      }
      await store.patch({
        id: job.id,
        instanceId,
        patch: {
          status: 'ready',
          filename: result.filename,
          buffer: result.buffer,
          leaseOwner: null,
          leaseExpiresAt: null,
        },
      });
      await notifyTerminal(
        { ...job, status: 'ready', filename: result.filename, buffer: result.buffer },
        'ready',
      );
    } catch (err) {
      const current = await store.get(job.id);
      if (current?.status === 'cancelled') {
        await notifyTerminal({ ...job, status: 'cancelled', error: 'cancelled' }, 'cancelled');
        return;
      }
      const error = err instanceof Error ? err.message : String(err);
      await store.patch({
        id: job.id,
        instanceId,
        patch: {
          status: 'failed',
          error,
          leaseOwner: null,
          leaseExpiresAt: null,
        },
      });
      await notifyTerminal({ ...job, status: 'failed', error }, 'failed');
    } finally {
      clearInterval(heartbeat);
      workers.delete(job.id);
    }
  }

  async function pumpOnce(): Promise<boolean> {
    if (stopped) return false;
    const claimed = await store.claim({ instanceId, leaseMs });
    if (!claimed) return false;
    await runJob(claimed);
    return true;
  }

  async function pump(): Promise<void> {
    if (pumping) return;
    pumping = true;
    try {
      while (!stopped) {
        const worked = await pumpOnce();
        if (!worked) break;
      }
    } finally {
      pumping = false;
      schedulePoll();
    }
  }

  function schedulePoll(): void {
    if (stopped || timer) return;
    timer = setTimeout(() => {
      timer = null;
      void pump();
    }, pollIntervalMs);
  }

  schedulePoll();

  return {
    async create(payload) {
      if (!isExcelSkuKind(payload.kind)) {
        throw new Error(`Unsupported excel kind: ${payload.kind}`);
      }
      const now = new Date();
      const job: ExcelJobDoc = {
        id: nextJobId(),
        kind: payload.kind,
        status: 'queued',
        createdAt: now,
        updatedAt: now,
        payload,
        leaseOwner: null,
        leaseExpiresAt: null,
      };
      const stored = await store.insert(job);
      void pump();
      return toPublic(stored);
    },
    async poll(id) {
      const job = await store.get(id);
      return job ? toPublic(job) : null;
    },
    async cancel(id) {
      const job = await store.get(id);
      if (!job) return false;
      if (job.status === 'ready' || job.status === 'failed' || job.status === 'cancelled') {
        return false;
      }
      if (job.status === 'running') {
        workers.get(id)?.terminate();
      }
      await store.patch({
        id,
        patch: {
          status: 'cancelled',
          error: 'cancelled',
          leaseOwner: null,
          leaseExpiresAt: null,
        },
      });
      return true;
    },
    async list() {
      const jobs = await store.list();
      return jobs.map(toPublic);
    },
    async getFile(id) {
      const job = await store.get(id);
      if (!job || job.status !== 'ready' || !job.buffer || !job.filename) return null;
      return { filename: job.filename, buffer: job.buffer };
    },
    stop() {
      stopped = true;
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    },
  };
}
