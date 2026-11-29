import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const root = path.dirname(fileURLToPath(import.meta.url));

/** Content scripts must be a single classic IIFE (no ES module imports). */
export default defineConfig({
  publicDir: false,
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    sourcemap: true,
    lib: {
      entry: path.join(root, 'src/content/web-slices-bridge.ts'),
      name: 'BalloonsWebSlicesBridge',
      formats: ['iife'],
      fileName: () => 'content.js',
    },
    // MV3 content scripts must be one classic IIFE file (no ES chunks).
    // Vite defaults IIFE to codeSplitting:false; set it explicitly so we do not rely on that.
    // Prefer codeSplitting over deprecated inlineDynamicImports (ignored when splitting is off).
    rolldownOptions: {
      output: {
        codeSplitting: false,
      },
    },
  },
});
