import { urlsMatch } from '../shared/urls.js';
import { CaptureScriptError } from './captureHtmlResult.js';

export type SkugrFillIngestSuccess = {
  ok: true;
  productCount: number;
  skugrId: string;
  skuIds: string[];
};

export type SkugrFillIngestFailure = {
  ok: false;
  code: string;
  message: string;
};

export type SkugrFillIngestResult = SkugrFillIngestSuccess | SkugrFillIngestFailure;

export type SkugrFillCaptureDeps = {
  queryTabs: () => Promise<Array<{ id?: number; url?: string }>>;
  createTab: (url: string) => Promise<{ id?: number }>;
  waitForTabComplete: (tabId: number) => Promise<void>;
  captureHtml: (tabId: number) => Promise<string>;
  ingestSkugrFill: (input: {
    konk: string;
    skugrId: string;
    html: string;
    sourceUrl: string;
  }) => Promise<SkugrFillIngestResult>;
};

export type RunSkugrFillCaptureInput = {
  requestId: string;
  konk: string;
  skugrId: string;
  sourceUrl: string;
};

export type RunSkugrFillCaptureOutput =
  | {
      ok: true;
      requestId: string;
      productCount: number;
      skugrId: string;
      skuIds: string[];
      konk: string;
    }
  | {
      ok: false;
      requestId: string;
      code: string;
      message: string;
      konk: string;
      skugrId: string;
    };

async function resolveTabId(deps: SkugrFillCaptureDeps, sourceUrl: string): Promise<number> {
  const tabs = await deps.queryTabs();
  const existing = tabs.find((tab) => typeof tab.url === 'string' && urlsMatch(tab.url, sourceUrl));
  if (existing?.id !== undefined) return existing.id;

  const created = await deps.createTab(sourceUrl);
  if (created.id === undefined) throw new Error('Failed to open capture tab');
  await deps.waitForTabComplete(created.id);
  return created.id;
}

export async function runSkugrFillCapture(
  deps: SkugrFillCaptureDeps,
  input: RunSkugrFillCaptureInput,
): Promise<RunSkugrFillCaptureOutput> {
  try {
    const tabId = await resolveTabId(deps, input.sourceUrl);
    const html = await deps.captureHtml(tabId);
    const result = await deps.ingestSkugrFill({
      konk: input.konk,
      skugrId: input.skugrId,
      html,
      sourceUrl: input.sourceUrl,
    });
    if (!result.ok) {
      return {
        ok: false,
        requestId: input.requestId,
        code: result.code,
        message: result.message,
        konk: input.konk,
        skugrId: input.skugrId,
      };
    }
    return {
      ok: true,
      requestId: input.requestId,
      productCount: result.productCount,
      skugrId: result.skugrId,
      skuIds: result.skuIds,
      konk: input.konk,
    };
  } catch (err) {
    const code = err instanceof CaptureScriptError ? err.code : 'CAPTURE_FAILED';
    return {
      ok: false,
      requestId: input.requestId,
      code,
      message: err instanceof Error ? err.message : 'Skugr fill capture failed',
      konk: input.konk,
      skugrId: input.skugrId,
    };
  }
}
