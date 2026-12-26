import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string({ error: "Required." }),
  BETTER_AUTH_SECRET: z.string({ error: "Required." }),
  BETTER_AUTH_URL: z
    .url({ protocol: /^https?$/, error: "Must be an http(s) URL, e.g. http://localhost:3000." })
    .optional(),
  VERCEL_ENV: z.string().optional(),
  VERCEL_BRANCH_URL: z.string().optional(),
  VERCEL_URL: z.string().optional(),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  AUTH_EMAIL_FILE: z.string().optional(),
  RESEND_API_KEY: z.string().optional(),
  AUTH_EMAIL_FROM: z.string().optional(),
  VAPID_PRIVATE_KEY: z.string().optional(),
  VAPID_SUBJECT: z.string().optional(),
  NEXT_PUBLIC_VAPID_PUBLIC_KEY: z.string().optional(),
  BLOB_STORE_ID: z.string().optional(),
  VERCEL_OIDC_TOKEN: z.string().optional(),
  BLOB_READ_WRITE_TOKEN: z.string().optional(),

  PASSKEY_RP_ID: z
    .string()
    .regex(/^[a-z0-9.-]+$/i, { error: "A bare hostname, like smallgroup.example.org." })
    .optional(),
});

export type Env = z.infer<typeof envSchema>;

export function parseEnv(source: Record<string, string | undefined>): Env {
  const set = Object.fromEntries(Object.entries(source).filter(([, value]) => value !== ""));
  const result = envSchema.safeParse(set);
  if (!result.success) {
    throw new Error(`Invalid environment variables:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

export const env = parseEnv(process.env);
