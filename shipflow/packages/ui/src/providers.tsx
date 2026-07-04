'use client';

import Link from 'next/link';
import type {ReactNode} from 'react';
import {Theme} from '@astryxdesign/core/theme';
import {LinkProvider} from '@astryxdesign/core/Link';
import {ToastViewport} from '@astryxdesign/core/Toast';
import {shipflowTheme} from './brandTheme';
import {ThemeModeProvider} from './themeMode';

/**
 * Single shared Astryx provider tree used by every route group (landing,
 * auth, onboarding, workspace) — see PRD §3.2 "one system for the whole
 * product". Wires Next.js's <Link> into Astryx so internal navigation
 * components (NavItem, Breadcrumbs, etc.) get client-side transitions, and
 * mounts the toast viewport once so any client component can call
 * `useToast()` for transient feedback (save confirmations, errors, etc).
 * `ThemeModeProvider` supplies the persisted light/dark/system mode toggled
 * from workspace settings (PRD §3.1).
 */
export function AstryxProviders({children}: {children: ReactNode}) {
  return (
    <ThemeModeProvider>
      {mode => (
        <Theme theme={shipflowTheme} mode={mode}>
          <LinkProvider component={Link}>
            <ToastViewport position="bottomEnd">{children}</ToastViewport>
          </LinkProvider>
        </Theme>
      )}
    </ThemeModeProvider>
  );
}
