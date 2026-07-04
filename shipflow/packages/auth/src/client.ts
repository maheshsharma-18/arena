'use client';

import {createAuthClient} from 'better-auth/react';
import {getEnv} from '@shipflow/config';

const env = getEnv();

/**
 * Client-side BetterAuth hooks (`useSession`, `signIn`, `signUp`, `signOut`)
 * consumed directly by the sign-up/sign-in pages and the workspace shell.
 */
export const authClient = createAuthClient({
  baseURL: env.NEXT_PUBLIC_APP_URL,
});

export const {useSession, signIn, signUp, signOut} = authClient;
