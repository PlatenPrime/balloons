import type { Notifier } from './ports.js';

export function createNoOpNotifier(): Notifier {
  return {
    async notify() {
      // intentional no-op
    },
  };
}

export function createRecordingNotifier(): Notifier & { messages: string[] } {
  const messages: string[] = [];
  return {
    messages,
    async notify(message) {
      messages.push(message);
    },
  };
}
