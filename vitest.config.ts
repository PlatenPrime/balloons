import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      '@balloons/domain': path.join(root, 'packages/domain/src/index.ts'),
      '@balloons/memory': path.join(root, 'packages/memory/src/index.ts'),
      '@balloons/mongo': path.join(root, 'packages/mongo/src/index.ts'),
      '@balloons/browser': path.join(root, 'packages/browser/src/index.ts'),
      '@balloons/slice-engine': path.join(root, 'packages/slice-engine/src/index.ts'),
      '@balloons/reporting': path.join(root, 'packages/reporting/src/index.ts'),
      '@balloons/web-api-client': path.join(root, 'packages/web-api-client/src/index.ts'),
      '@balloons/ui': path.join(root, 'packages/ui/src/index.ts'),
    },
  },
  test: {
    include: [
      'apps/**/*.test.ts',
      'apps/**/*.test.tsx',
      'packages/**/*.test.ts',
      'packages/**/*.test.tsx',
    ],
    environment: 'node',
  },
});
