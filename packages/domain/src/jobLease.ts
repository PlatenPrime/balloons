/**
 * Durable job document with multi-instance lease fields.
 * `buffer` is excel-only; slice jobs use `result`.
 */
export type LeasedJobDoc<TStatus extends string, TPayload> = {
  id: string;
  kind: string;
  status: TStatus;
  createdAt: Date;
  updatedAt: Date;
  payload: TPayload;
  result?: unknown;
  error?: string;
  filename?: string;
  buffer?: Buffer;
  leaseOwner: string | null;
  leaseExpiresAt: Date | null;
};

export type JobLeaseClaimOptions = {
  instanceId: string;
  leaseMs: number;
  now?: Date;
};

export type JobLeaseHeartbeatOptions = {
  id: string;
  instanceId: string;
  leaseMs: number;
  now?: Date;
};

export type JobLeasePatchOptions<TJob> = {
  id: string;
  patch: Partial<TJob>;
  /** When set, patch only if leaseOwner matches (or lease expired). */
  instanceId?: string;
  now?: Date;
};

export type JobLeaseStore<TJob extends LeasedJobDoc<string, unknown>> = {
  insert(job: TJob): Promise<TJob>;
  get(id: string): Promise<TJob | null>;
  list(): Promise<TJob[]>;
  /**
   * Atomically claim next `queued` job, or reclaim `running` with expired lease.
   * Sets status to the store's running status via caller-provided transition in patch after claim…
   * Claim sets leaseOwner + leaseExpiresAt and leaves status for the queue to set to running,
   * OR claim itself transitions queued→running.
   */
  claim(options: JobLeaseClaimOptions): Promise<TJob | null>;
  heartbeat(options: JobLeaseHeartbeatOptions): Promise<boolean>;
  patch(options: JobLeasePatchOptions<TJob>): Promise<TJob | null>;
};

export const DEFAULT_JOB_LEASE_MS = 30_000;
