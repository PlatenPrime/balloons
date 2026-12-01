import type {
  JobLeaseClaimOptions,
  JobLeaseHeartbeatOptions,
  JobLeasePatchOptions,
  JobLeaseStore,
  LeasedJobDoc,
} from '@balloons/domain';
import type { Collection, Db, Document } from 'mongodb';
import { Binary as MongoBinary } from 'mongodb';

export type MongoJobLeaseStoreOptions = {
  collectionName: string;
  runningStatus?: string;
  queuedStatus?: string;
  reclaimStatuses?: readonly string[];
};

type JobDoc = Document & {
  id: string;
  kind: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  payload: unknown;
  leaseOwner: string | null;
  leaseExpiresAt: Date | null;
  result?: unknown;
  error?: string;
  filename?: string;
  buffer?: unknown;
};

function readBuffer(value: unknown): Buffer | undefined {
  if (value instanceof Buffer) return value;
  if (value instanceof MongoBinary) return Buffer.from(value.buffer);
  if (value instanceof Uint8Array) return Buffer.from(value);
  return undefined;
}

function toJob<TJob extends LeasedJobDoc<string, unknown>>(doc: JobDoc): TJob {
  const { _id: _unused, buffer: rawBuffer, ...rest } = doc as JobDoc & { _id?: unknown };
  void _unused;
  const buffer = readBuffer(rawBuffer);
  return {
    ...rest,
    createdAt: new Date(rest.createdAt),
    updatedAt: new Date(rest.updatedAt),
    leaseExpiresAt: rest.leaseExpiresAt ? new Date(rest.leaseExpiresAt) : null,
    ...(buffer ? { buffer } : {}),
  } as TJob;
}

function toMongoDoc(job: LeasedJobDoc<string, unknown>): JobDoc {
  const { buffer, ...rest } = job;
  const doc: JobDoc = { ...rest };
  if (buffer) {
    doc.buffer = new MongoBinary(buffer);
  }
  return doc;
}

export function createMongoJobLeaseStore<TJob extends LeasedJobDoc<string, unknown>>(
  db: Db,
  options: MongoJobLeaseStoreOptions,
): JobLeaseStore<TJob> {
  const col = db.collection(options.collectionName) as Collection<JobDoc>;
  const runningStatus = options.runningStatus ?? 'running';
  const queuedStatus = options.queuedStatus ?? 'queued';
  const reclaimStatuses = options.reclaimStatuses ?? ['running'];

  return {
    async insert(job) {
      const doc = toMongoDoc(job);
      await col.insertOne(doc);
      return toJob<TJob>(doc);
    },

    async get(id) {
      const doc = await col.findOne({ id });
      return doc ? toJob<TJob>(doc) : null;
    },

    async list() {
      const docs = await col.find({}).sort({ createdAt: 1 }).toArray();
      return docs.map((d) => toJob<TJob>(d));
    },

    async claim(opts: JobLeaseClaimOptions) {
      const now = opts.now ?? new Date();
      const leaseExpiresAt = new Date(now.getTime() + opts.leaseMs);
      const filter = {
        $or: [
          { status: queuedStatus },
          {
            status: { $in: [...reclaimStatuses] },
            leaseExpiresAt: { $lte: now },
          },
        ],
      };
      const doc = await col.findOneAndUpdate(
        filter,
        {
          $set: {
            status: runningStatus,
            leaseOwner: opts.instanceId,
            leaseExpiresAt,
            updatedAt: now,
          },
        },
        { sort: { createdAt: 1 }, returnDocument: 'after' },
      );
      return doc ? toJob<TJob>(doc) : null;
    },

    async heartbeat(opts: JobLeaseHeartbeatOptions) {
      const now = opts.now ?? new Date();
      const result = await col.updateOne(
        { id: opts.id, leaseOwner: opts.instanceId },
        {
          $set: {
            leaseExpiresAt: new Date(now.getTime() + opts.leaseMs),
            updatedAt: now,
          },
        },
      );
      return result.modifiedCount === 1 || result.matchedCount === 1;
    },

    async patch(opts: JobLeasePatchOptions<TJob>) {
      const now = opts.now ?? new Date();
      const filter: Document =
        opts.instanceId !== undefined
          ? {
              id: opts.id,
              $or: [
                { leaseOwner: opts.instanceId },
                { leaseExpiresAt: { $lte: now } },
                { leaseOwner: null },
              ],
            }
          : { id: opts.id };

      const $set: Document = { ...opts.patch, updatedAt: now };
      if ($set.buffer instanceof Buffer) {
        $set.buffer = new MongoBinary($set.buffer);
      }

      const doc = await col.findOneAndUpdate(filter, { $set }, { returnDocument: 'after' });
      return doc ? toJob<TJob>(doc) : null;
    },
  };
}
