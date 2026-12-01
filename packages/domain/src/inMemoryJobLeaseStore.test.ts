import { describe, expect, it } from 'vitest';
import { createInMemoryJobLeaseStore } from './inMemoryJobLeaseStore.js';
import type { LeasedJobDoc } from './jobLease.js';

type Doc = LeasedJobDoc<'queued' | 'running' | 'completed', { n: number }> & {
  kind: 't';
};

function makeJob(id: string): Doc {
  const now = new Date();
  return {
    id,
    kind: 't',
    status: 'queued',
    createdAt: now,
    updatedAt: now,
    payload: { n: 1 },
    leaseOwner: null,
    leaseExpiresAt: null,
  };
}

describe('inMemoryJobLeaseStore', () => {
  it('rejects second claim while lease is live', async () => {
    const store = createInMemoryJobLeaseStore<Doc>();
    await store.insert(makeJob('j1'));

    const a = await store.claim({ instanceId: 'a', leaseMs: 60_000 });
    expect(a?.leaseOwner).toBe('a');
    expect(a?.status).toBe('running');

    const b = await store.claim({ instanceId: 'b', leaseMs: 60_000 });
    expect(b).toBeNull();
  });

  it('reclaims after lease expiry', async () => {
    const store = createInMemoryJobLeaseStore<Doc>();
    await store.insert(makeJob('j1'));
    const t0 = new Date('2026-01-01T00:00:00.000Z');
    await store.claim({ instanceId: 'a', leaseMs: 1000, now: t0 });

    const t1 = new Date(t0.getTime() + 2000);
    const reclaimed = await store.claim({ instanceId: 'b', leaseMs: 1000, now: t1 });
    expect(reclaimed?.leaseOwner).toBe('b');
  });

  it('heartbeat renews lease for owner only', async () => {
    const store = createInMemoryJobLeaseStore<Doc>();
    await store.insert(makeJob('j1'));
    const t0 = new Date('2026-01-01T00:00:00.000Z');
    await store.claim({ instanceId: 'a', leaseMs: 1000, now: t0 });

    expect(
      await store.heartbeat({
        id: 'j1',
        instanceId: 'b',
        leaseMs: 5000,
        now: new Date(t0.getTime() + 100),
      }),
    ).toBe(false);

    expect(
      await store.heartbeat({
        id: 'j1',
        instanceId: 'a',
        leaseMs: 5000,
        now: new Date(t0.getTime() + 100),
      }),
    ).toBe(true);
  });
});
