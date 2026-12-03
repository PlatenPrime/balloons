import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { loadApiEnv, resolveApiEnvPath } from './loadApiEnv.js';

describe('loadApiEnv', () => {
  it('resolves package-root .env from src/ or dist/ module url', () => {
    const pkgRoot = path.join(tmpdir(), `balloons-api-${Date.now()}`);
    const moduleFile = path.join(pkgRoot, 'src', 'loadApiEnv.js');
    expect(resolveApiEnvPath(pathToFileURL(moduleFile))).toBe(path.join(pkgRoot, '.env'));
  });

  it('no-ops when .env is missing', () => {
    const load = vi.fn();
    const missing = path.join(tmpdir(), `missing-${Date.now()}.env`);
    const result = loadApiEnv({ envPath: missing, load });
    expect(result.loaded).toBe(false);
    expect(result.path).toBe(missing);
    expect(load).not.toHaveBeenCalled();
  });

  it('loads existing .env via injectable loader', () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'balloons-env-'));
    const envPath = path.join(dir, '.env');
    writeFileSync(envPath, 'ANALYTICS_MONGO_URI=mongodb://example\n', 'utf8');
    const load = vi.fn();
    const result = loadApiEnv({ envPath, load });
    expect(result).toEqual({ loaded: true, path: envPath });
    expect(load).toHaveBeenCalledWith(envPath);
  });
});
