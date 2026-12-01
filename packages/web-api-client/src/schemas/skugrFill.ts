import { z } from 'zod';

export const skugrFillPendingResponseSchema = z.object({
  konkName: z.string(),
  items: z.array(
    z.object({
      skugrId: z.string(),
      title: z.string(),
      url: z.string(),
      skuCount: z.number(),
    }),
  ),
});

export const ingestSkugrFillRequestSchema = z.object({
  skugrId: z.string().min(1),
  html: z.string().min(1),
  sourceUrl: z.string().min(1),
});

export const ingestSkugrFillResponseSchema = z.discriminatedUnion('ok', [
  z.object({
    ok: z.literal(true),
    skugrId: z.string(),
    productCount: z.number(),
    createdSkuIds: z.array(z.string()),
    skuIds: z.array(z.string()),
  }),
  z.object({
    ok: z.literal(false),
    code: z.enum([
      'SKUGR_NOT_FOUND',
      'KONK_MISMATCH',
      'URL_MISMATCH',
      'PARSE_FAILED',
      'NO_PRODUCTS',
    ]),
    message: z.string(),
  }),
]);
