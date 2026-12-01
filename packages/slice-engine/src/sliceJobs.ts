import {
  createInMemoryJobLeaseStore,
  DEFAULT_JOB_LEASE_MS,
  type JobLeaseStore,
  type LeasedJobDoc,
  type Notifier,
} from '@balloons/domain';
import { randomUUID } from 'node:crypto';
import { batchCorrectStockBand } from './bandSpike.js';
import { runCompensationForKonk } from './runCompensationForKonk.js';
import { runSliceForKonk } from './runSliceForKonk.js';
import type { SliceEngineDeps } from './types.js';

export type SliceJobKind = 'slice.run' | 'compensation.run' | 'stock-band.batch-correct';

export type SliceJobStatus = 'queued' | 'running' | 'completed' | 'failed' | 'cancelled';

export type SliceJobPayload =
  | { kind: 'slice.run'; konk: string; day: Date }
  | { kind: 'compensation.run'; konk: string; day?: Date }
  | {
      kind: 'stock-band.batch-correct';
      bandId: string;
      productIds: string[];
      dateFrom: Date;
      dateTo: Date;
    };

export type SliceJob = {
  id: string;
  kind: SliceJobKind;
  status: SliceJobStatus;
  createdAt: Date;
  updatedAt: Date;
  payload: SliceJobPayload;
  result?: unknown;
  error?: string;
};

type SliceJobDoc = LeasedJobDoc<SliceJobStatus, SliceJobPayload> & {
  kind: SliceJobKind;
};

export type SliceJobQueue = {
  create(payload: SliceJobPayload): Promise<SliceJob>;
  poll(id: string): Promise<SliceJob | null>;
  cancel(id: string): Promise<boolean>;
  list(): Promise<SliceJob[]>;
  /** Stop background claim loop (tests / shutdown). */
  stop(): void;
};

export type CreateSliceJobQueueOptions = SliceEngineDeps & {
  jobStore?: JobLeaseStore<SliceJobDoc>;
  instanceId?: string;
  leaseMs?: number;
  /** Empty-claim poll interval. Default 100ms. */
  pollIntervalMs?: number;
  notifier?: Notifier;
};

let jobSeq = 0;

function nextJobId(): string {
  jobSeq += 1;
  return `slice-job-${jobSeq}`;
}

function toPublic(job: SliceJobDoc): SliceJob {
  const out: SliceJob = {
    id: job.id,
    kind: job.kind,
    status: job.status,
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
    payload: job.payload,
  };
  if (job.result !== undefined) out.result = job.result;
  if (job.error !== undefined) out.error = job.error;
  return out;
}

/**
 * Lease-backed FIFO queue for slice / compensation / band batch-correct.
 * Share `jobStore` across instances for multi-instance claim/reclaim.
 */
export function createSliceJobQueue(deps: CreateSliceJobQueueOptions): SliceJobQueue {
  const store =
    deps.jobStore ?? createInMemoryJobLeaseStore<SliceJobDoc>({ runningStatus: 'running' });
  const instanceId = deps.instanceId ?? `slice-${randomUUID()}`;
  const leaseMs = deps.leaseMs ?? DEFAULT_JOB_LEASE_MS;
  const pollIntervalMs = deps.pollIntervalMs ?? 100;
  const notifier = deps.notifier;
  const controllers = new Map<string, AbortController>();
  let pumping = false;
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | null = null;

  async function notifyTerminal(job: SliceJobDoc, status: SliceJobStatus): Promise<void> {
    if (!notifier) return;
    if (status !== 'completed' && status !== 'failed' && status !== 'cancelled') return;
    const detail = job.error ? ` error=${job.error}` : '';
    try {
      await notifier.notify(`slice-job ${job.id} ${job.kind} → ${status}${detail}`);
    } catch {
      // never fail the job on notify errors
    }
  }

  async function runJob(job: SliceJobDoc): Promise<void> {
    const controller = new AbortController();
    controllers.set(job.id, controller);
    const heartbeat = setInterval(
      () => {
        void store.heartbeat({ id: job.id, instanceId, leaseMs });
      },
      Math.max(50, Math.floor(leaseMs / 3)),
    );

    try {
      let result: unknown;
      switch (job.payload.kind) {
        case 'slice.run':
          result = await runSliceForKonk({
            konk: job.payload.konk,
            day: job.payload.day,
            deps,
            signal: controller.signal,
          });
          break;
        case 'compensation.run': {
          const payload = job.payload;
          result = await runCompensationForKonk({
            konk: payload.konk,
            deps,
            signal: controller.signal,
            ...(payload.day ? { day: payload.day } : {}),
          });
          break;
        }
        case 'stock-band.batch-correct':
          result = await batchCorrectStockBand({
            catalog: deps.catalog,
            slices: deps.slices,
            bandId: job.payload.bandId,
            productIds: job.payload.productIds,
            dateFrom: job.payload.dateFrom,
            dateTo: job.payload.dateTo,
            signal: controller.signal,
          });
          break;
        default: {
          const _exhaustive: never = job.payload;
          throw new Error(`Unknown job kind: ${JSON.stringify(_exhaustive)}`);
        }
      }

      const current = await store.get(job.id);
      if (current?.status === 'cancelled') {
        await notifyTerminal({ ...job, status: 'cancelled', error: 'cancelled' }, 'cancelled');
        return;
      }
      await store.patch({
        id: job.id,
        instanceId,
        patch: {
          status: 'completed',
          result,
          leaseOwner: null,
          leaseExpiresAt: null,
        },
      });
      await notifyTerminal({ ...job, status: 'completed', result }, 'completed');
    } catch (err) {
      const current = await store.get(job.id);
      if (current?.status === 'cancelled' || (err instanceof Error && err.name === 'AbortError')) {
        await store.patch({
          id: job.id,
          patch: {
            status: 'cancelled',
            error: 'cancelled',
            leaseOwner: null,
            leaseExpiresAt: null,
          },
        });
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
      controllers.delete(job.id);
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
      const now = new Date();
      const job: SliceJobDoc = {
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
      if (job.status === 'completed' || job.status === 'failed' || job.status === 'cancelled') {
        return false;
      }
      if (job.status === 'running') {
        controllers.get(id)?.abort();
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
    stop() {
      stopped = true;
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    },
  };
}
