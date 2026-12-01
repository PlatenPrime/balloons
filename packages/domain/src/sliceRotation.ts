export type SliceRotationConfig = {
  cycleDays: number;
};

const MS_PER_DAY = 86_400_000;

/**
 * Built-in per-konk rotation. Empty = full catalog every day (parity with wh default).
 * Override / extend via `resolveSliceRotationConfig` env overlay.
 */
export const SLICE_ROTATION_BY_KONK: Readonly<Record<string, SliceRotationConfig>> = {};

function normalizeKonkName(konkName: string): string {
  return konkName.trim().toLowerCase();
}

/**
 * Stable bucket 0..cycleDays-1 (FNV-1a 32-bit) — same algorithm as wh.
 */
export function stableStringBucket(value: string, cycleDays: number): number {
  if (cycleDays < 1) {
    throw new Error(`stableStringBucket: cycleDays must be >= 1, got ${cycleDays}`);
  }
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0) % cycleDays;
}

export function getSliceRotationDayIndex(sliceDate: Date, cycleDays: number): number {
  if (cycleDays < 2) {
    throw new Error(`getSliceRotationDayIndex: cycleDays must be >= 2, got ${cycleDays}`);
  }
  const dayNumber = Math.floor(sliceDate.getTime() / MS_PER_DAY);
  return ((dayNumber % cycleDays) + cycleDays) % cycleDays;
}

export function getProductRotationBucket(productId: string, cycleDays: number): number {
  return stableStringBucket(productId.trim(), cycleDays);
}

export function isProductDueForSliceRotation(
  productId: string,
  sliceDate: Date,
  config: SliceRotationConfig,
): boolean {
  const key = productId.trim();
  if (!key) return false;
  const dayIndex = getSliceRotationDayIndex(sliceDate, config.cycleDays);
  return getProductRotationBucket(key, config.cycleDays) === dayIndex;
}

export type SliceRotationInfo = {
  cycleDays: number;
  dayIndex: number;
};

export type ResolveSliceRotationConfigOptions = {
  /** Code map (default `SLICE_ROTATION_BY_KONK`). */
  map?: Readonly<Record<string, SliceRotationConfig>>;
  /** JSON overlay, e.g. process.env.SLICE_ROTATION_BY_KONK. */
  envJson?: string | undefined;
};

function parseEnvOverlay(envJson: string | undefined): Record<string, SliceRotationConfig> {
  if (envJson === undefined || envJson.trim() === '') return {};
  const parsed: unknown = JSON.parse(envJson);
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('SLICE_ROTATION_BY_KONK must be a JSON object');
  }
  const out: Record<string, SliceRotationConfig> = {};
  for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) continue;
    const cycleDays = (value as { cycleDays?: unknown }).cycleDays;
    if (typeof cycleDays !== 'number' || !Number.isInteger(cycleDays) || cycleDays < 2) continue;
    out[normalizeKonkName(key)] = { cycleDays };
  }
  return out;
}

export function resolveSliceRotationConfig(
  konkName: string,
  options: ResolveSliceRotationConfigOptions = {},
): SliceRotationConfig | null {
  const base = options.map ?? SLICE_ROTATION_BY_KONK;
  const overlay = parseEnvOverlay(
    options.envJson !== undefined ? options.envJson : process.env.SLICE_ROTATION_BY_KONK,
  );
  const key = normalizeKonkName(konkName);
  const config = overlay[key] ?? base[key];
  if (!config || config.cycleDays < 2) return null;
  return config;
}

export function resolveSliceRotationInfo(
  konkName: string,
  sliceDate: Date,
  options?: ResolveSliceRotationConfigOptions,
): SliceRotationInfo | null {
  const config = resolveSliceRotationConfig(konkName, options);
  if (!config) return null;
  return {
    cycleDays: config.cycleDays,
    dayIndex: getSliceRotationDayIndex(sliceDate, config.cycleDays),
  };
}

export function filterProductsForSliceRotation<T extends { productId?: string }>(
  items: T[],
  sliceDate: Date,
  konkName: string,
  options?: ResolveSliceRotationConfigOptions,
): { filtered: T[]; rotation: SliceRotationInfo | null } {
  const config = resolveSliceRotationConfig(konkName, options);
  if (!config) {
    return { filtered: items, rotation: null };
  }
  const rotation: SliceRotationInfo = {
    cycleDays: config.cycleDays,
    dayIndex: getSliceRotationDayIndex(sliceDate, config.cycleDays),
  };
  const filtered = items.filter((item) =>
    isProductDueForSliceRotation(item.productId ?? '', sliceDate, config),
  );
  return { filtered, rotation };
}
