import type {
  JobLeaseClaimOptions,
  JobLeaseHeartbeatOptions,
  JobLeasePatchOptions,
  JobLeaseStore,
  LeasedJobDoc,
} from './jobLease.js';

export type InMemoryJobLeaseStoreOptions = {
  /** Status value written on successful claim (default `running`). */
  runningStatus?: string;
  /** Statuses that are claimable when lease expired (default `running`). */
  reclaimStatuses?: readonly string[];
  /** Queued status (default `queued`). */
  queuedStatus?: string;
};

/**
 * Process-local job lease store. Share one instance across queue workers to simulate multi-instance.
 */
export function createInMemoryJobLeaseStore<TJob extends LeasedJobDoc<string, unknown>>(
  options: InMemoryJobLeaseStoreOptions = {},
): JobLeaseStore<TJob> {
  const jobs = new Map<string, TJob>();
  const runningStatus = (options.runningStatus ?? 'running') as TJob['status'];
  const queuedStatus = options.queuedStatus ?? 'queued';
  const reclaimStatuses = new Set(options.reclaimStatuses ?? ['running']);

  function clone(job: TJob): TJob {
    return {
      ...job,
      ...(job.buffer ? { buffer: Buffer.from(job.buffer) } : {}),
      createdAt: new Date(job.createdAt),
      updatedAt: new Date(job.updatedAt),
      leaseExpiresAt: job.leaseExpiresAt ? new Date(job.leaseExpiresAt) : null,
    };
  }

  return {
    async insert(job) {
      const stored = clone(job);
      jobs.set(stored.id, stored);
      return clone(stored);
    },

    async get(id) {
      const job = jobs.get(id);
      return job ? clone(job) : null;
    },

    async list() {
      return [...jobs.values()].map(clone);
    },

    async claim(opts: JobLeaseClaimOptions) {
      const now = opts.now ?? new Date();
      for (const job of jobs.values()) {
        const expired =
          job.leaseExpiresAt !== null && job.leaseExpiresAt.getTime() <= now.getTime();
        const canClaimQueued = job.status === queuedStatus;
        const canReclaim = reclaimStatuses.has(job.status) && expired;
        if (!canClaimQueued && !canReclaim) continue;

        const next = clone(job);
        next.status = runningStatus;
        next.leaseOwner = opts.instanceId;
        next.leaseExpiresAt = new Date(now.getTime() + opts.leaseMs);
        next.updatedAt = now;
        jobs.set(next.id, next);
        return clone(next);
      }
      return null;
    },

    async heartbeat(opts: JobLeaseHeartbeatOptions) {
      const now = opts.now ?? new Date();
      const job = jobs.get(opts.id);
      if (!job) return false;
      if (job.leaseOwner !== opts.instanceId) return false;
      job.leaseExpiresAt = new Date(now.getTime() + opts.leaseMs);
      job.updatedAt = now;
      return true;
    },

    async patch(opts: JobLeasePatchOptions<TJob>) {
      const now = opts.now ?? new Date();
      const job = jobs.get(opts.id);
      if (!job) return null;
      if (opts.instanceId !== undefined) {
        const expired =
          job.leaseExpiresAt !== null && job.leaseExpiresAt.getTime() <= now.getTime();
        if (job.leaseOwner !== opts.instanceId && !expired) return null;
      }
      const next = clone({ ...job, ...opts.patch, updatedAt: now });
      jobs.set(next.id, next);
      return clone(next);
    },
  };
}
