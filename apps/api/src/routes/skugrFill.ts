import { ingestSkugrFillRequestSchema } from '@balloons/web-api-client';
import { ingestSkugrFillHtml, listSkugrFillPending } from '@balloons/slice-engine';
import { Router } from 'express';
import type { AppDeps } from '../deps.js';
import { asyncHandler } from '../http/errors.js';
import { pathParam } from '../http/params.js';

export function createSkugrFillRouter(deps: AppDeps): Router {
  const router = Router();

  router.get(
    '/skugrs/:konk/fill/pending',
    asyncHandler(async (req, res) => {
      const konk = pathParam(req, 'konk');
      const result = await listSkugrFillPending({
        konk,
        catalog: deps.catalog,
      });
      res.status(200).json(result);
    }),
  );

  router.post(
    '/skugrs/:konk/fill/ingest',
    asyncHandler(async (req, res) => {
      const konk = pathParam(req, 'konk');
      const body = ingestSkugrFillRequestSchema.parse(req.body);
      const result = await ingestSkugrFillHtml({
        konk,
        skugrId: body.skugrId,
        html: body.html,
        sourceUrl: body.sourceUrl,
        catalog: deps.catalog,
      });
      res.status(result.ok ? 200 : 400).json(result);
    }),
  );

  return router;
}
