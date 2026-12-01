import { z } from 'zod';

/** Must match `@balloons/extension` `src/shared/protocol.ts`. */
export const BRIDGE_SOURCE = 'balloons-extension-bridge' as const;

export const captureRequestMessageSchema = z.object({
  source: z.literal(BRIDGE_SOURCE),
  type: z.literal('CAPTURE_REQUEST'),
  requestId: z.string().min(1),
  konk: z.string().min(1),
  skuId: z.string().min(1),
  sourceUrl: z.string().min(1),
  token: z.string().min(1).optional(),
  apiBaseUrl: z.string().min(1).optional(),
});

export const captureResultSuccessSchema = z.object({
  source: z.literal(BRIDGE_SOURCE),
  type: z.literal('CAPTURE_RESULT'),
  requestId: z.string().min(1),
  ok: z.literal(true),
  status: z.enum(['saved', 'skipped']),
  productId: z.string(),
  stock: z.number(),
  price: z.number(),
  konk: z.string(),
  skuId: z.string(),
});

export const captureResultErrorSchema = z.object({
  source: z.literal(BRIDGE_SOURCE),
  type: z.literal('CAPTURE_RESULT'),
  requestId: z.string().min(1),
  ok: z.literal(false),
  code: z.string().min(1),
  message: z.string().min(1),
  konk: z.string().optional(),
  skuId: z.string().optional(),
});

export const captureResultMessageSchema = z.discriminatedUnion('ok', [
  captureResultSuccessSchema,
  captureResultErrorSchema,
]);

export const fillCaptureResultSuccessSchema = z.object({
  source: z.literal(BRIDGE_SOURCE),
  type: z.literal('FILL_CAPTURE_RESULT'),
  requestId: z.string().min(1),
  ok: z.literal(true),
  productCount: z.number(),
  skugrId: z.string(),
  skuIds: z.array(z.string()),
  konk: z.string(),
});

export const fillCaptureResultErrorSchema = z.object({
  source: z.literal(BRIDGE_SOURCE),
  type: z.literal('FILL_CAPTURE_RESULT'),
  requestId: z.string().min(1),
  ok: z.literal(false),
  code: z.string().min(1),
  message: z.string().min(1),
  konk: z.string().optional(),
  skugrId: z.string().optional(),
});

export const fillCaptureResultMessageSchema = z.discriminatedUnion('ok', [
  fillCaptureResultSuccessSchema,
  fillCaptureResultErrorSchema,
]);

export type CaptureResultMessage = z.infer<typeof captureResultMessageSchema>;
export type FillCaptureResultMessage = z.infer<typeof fillCaptureResultMessageSchema>;

export function parseCaptureResultMessage(data: unknown): CaptureResultMessage | null {
  const parsed = captureResultMessageSchema.safeParse(data);
  return parsed.success ? parsed.data : null;
}

export function parseFillCaptureResultMessage(data: unknown): FillCaptureResultMessage | null {
  const parsed = fillCaptureResultMessageSchema.safeParse(data);
  return parsed.success ? parsed.data : null;
}
