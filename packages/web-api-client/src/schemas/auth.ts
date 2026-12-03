import { z } from 'zod';

export const roleSchema = z.enum(['viewer', 'editor', 'admin']);

export type Role = z.infer<typeof roleSchema>;

export const loginRequestSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

export const authUserSchema = z.object({
  username: z.string(),
  role: roleSchema,
  displayName: z.string(),
  avatarUrl: z.string().nullable(),
});

export const loginResponseSchema = z.object({
  token: z.string(),
  user: authUserSchema,
});

export const meResponseSchema = authUserSchema;
