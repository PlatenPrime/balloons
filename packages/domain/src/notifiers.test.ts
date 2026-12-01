import { describe, expect, it } from 'vitest';
import { createNoOpNotifier, createRecordingNotifier } from './notifiers.js';

describe('notifiers', () => {
  it('recording captures messages; no-op swallows', async () => {
    const rec = createRecordingNotifier();
    await rec.notify('a');
    await rec.notify('b');
    expect(rec.messages).toEqual(['a', 'b']);

    await expect(createNoOpNotifier().notify('x')).resolves.toBeUndefined();
  });
});
