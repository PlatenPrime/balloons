import { existsSync } from 'node:fs';
import path from 'node:path';
import { loadEnvFile } from 'node:process';
import { fileURLToPath } from 'node:url';

/**
 * Resolve `apps/api/.env` from this module (works for both `src/` and `dist/`).
 * Independent of process cwd — so root `npm run dev:api` still finds the file.
 */
export function resolveApiEnvPath(fromModuleUrl: string | URL = import.meta.url): string {
  return path.resolve(path.dirname(fileURLToPath(fromModuleUrl)), '..', '.env');
}

export type LoadApiEnvOptions = {
  envPath?: string;
  /** Injectable for tests; defaults to `process.loadEnvFile`. */
  load?: (envPath: string) => void;
};

/**
 * Optionally load `apps/api/.env` into `process.env`. Missing file is a no-op
 * (memory/CI defaults). Does not override variables already set in the shell.
 */
export function loadApiEnv(options: LoadApiEnvOptions = {}): { loaded: boolean; path: string } {
  const envPath = options.envPath ?? resolveApiEnvPath();
  if (!existsSync(envPath)) {
    return { loaded: false, path: envPath };
  }
  const load = options.load ?? ((p) => loadEnvFile(p));
  load(envPath);
  return { loaded: true, path: envPath };
}
