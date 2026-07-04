import {betterAuth} from 'better-auth';
import {drizzleAdapter} from 'better-auth/adapters/drizzle';
import {db, schema} from '@shipflow/db';
import {getEnv} from '@shipflow/config';

const env = getEnv();

/**
 * Server-side BetterAuth instance shared by the Next.js route handler
 * (`apps/web/src/app/api/auth/[...all]/route.ts`) and any server code that
 * needs to read a session (tRPC context, middleware).
 *
 * - Email/password is enabled for the classic sign-up/sign-in flow requested
 *   in the PRD.
 * - GitHub OAuth is enabled both as a login method AND, later, reused for the
 *   "Connect GitHub" step in onboarding/settings.
 * - `onboardingCompletedAt` lives on the `users` table directly (see
 *   packages/db/src/schema/auth.ts) — BetterAuth's `user.additionalFields`
 *   exposes it on the session's user object without extra joins.
 */
export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema,
    // Our tables are named `users`, `sessions`, `accounts`, `verifications`
    // (plural) — see packages/db/src/schema/auth.ts.
    usePlural: true,
  }),
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
    minPasswordLength: 8,
  },
  socialProviders: {
    github: {
      clientId: env.GITHUB_OAUTH_CLIENT_ID ?? '',
      clientSecret: env.GITHUB_OAUTH_CLIENT_SECRET ?? '',
    },
  },
  user: {
    additionalFields: {
      onboardingCompletedAt: {
        type: 'date',
        required: false,
        input: false,
      },
      rolePref: {
        type: 'string',
        required: false,
      },
      teamSizePref: {
        type: 'string',
        required: false,
      },
      activeOrganizationId: {
        type: 'string',
        required: false,
      },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 days
    updateAge: 60 * 60 * 24, // refresh once per day of activity
  },
});

export type Auth = typeof auth;
export type Session = typeof auth.$Infer.Session;
