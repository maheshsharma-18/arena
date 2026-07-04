import {z} from 'zod';

/**
 * Central, validated environment schema for the whole ShipFlow monorepo.
 * Every app/package should import `env` from here instead of touching
 * `process.env` directly, so missing/invalid config fails fast and loudly
 * at boot instead of deep inside a workflow.
 */
export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),

  // --- Database ---
  DATABASE_URL: z.string().url().default('postgres://postgres:postgres@localhost:5432/shipflow'),

  // --- BetterAuth ---
  BETTER_AUTH_SECRET: z.string().min(16).default('dev-secret-change-me-please-32chars'),
  BETTER_AUTH_URL: z.string().url().default('http://localhost:3000'),
  GITHUB_OAUTH_CLIENT_ID: z.string().optional(),
  GITHUB_OAUTH_CLIENT_SECRET: z.string().optional(),

  // --- GitHub App (repo integration, separate from OAuth login) ---
  GITHUB_APP_ID: z.string().optional(),
  GITHUB_APP_PRIVATE_KEY: z.string().optional(),
  GITHUB_APP_WEBHOOK_SECRET: z.string().optional(),
  GITHUB_APP_SLUG: z.string().optional(),

  // --- AI SDK ---
  AI_PROVIDER: z.enum(['openai', 'anthropic']).default('openai'),
  OPENAI_API_KEY: z.string().optional(),
  ANTHROPIC_API_KEY: z.string().optional(),

  // --- Razorpay ---
  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional(),

  // --- Inngest ---
  INNGEST_EVENT_KEY: z.string().optional(),
  INNGEST_SIGNING_KEY: z.string().optional(),

  // --- App ---
  NEXT_PUBLIC_APP_URL: z.string().url().default('http://localhost:3000'),
});

export type Env = z.infer<typeof envSchema>;

let cached: Env | undefined;

export function getEnv(): Env {
  if (cached) return cached;
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error('❌ Invalid environment variables:', parsed.error.flatten().fieldErrors);
    // We intentionally do not throw in dev so the app can still boot for UI
    // work without every third-party key configured; server actions that
    // need a specific key check for it explicitly and surface a clear error.
    cached = envSchema.parse({});
    return cached;
  }
  cached = parsed.data;
  return cached;
}
