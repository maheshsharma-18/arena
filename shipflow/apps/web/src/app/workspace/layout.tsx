import {redirect} from 'next/navigation';
import {getServerTrpc} from '@/lib/trpc-server';

/**
 * Top-level workspace gate (PRD §5.2): unauthenticated → sign-in,
 * authenticated-but-not-onboarded → onboarding, otherwise render the app.
 * The per-org shell (AppShell/TopNav/SideNav) lives in
 * `workspace/[org]/layout.tsx` since it needs the org id for nav links.
 */
export default async function WorkspaceRootLayout({children}: {children: React.ReactNode}) {
  const trpc = await getServerTrpc();
  const profile = await trpc.user.getProfile().catch(() => null);

  if (!profile) {
    redirect('/sign-in');
  }
  if (!profile.onboardingCompletedAt) {
    redirect('/onboarding');
  }

  return <>{children}</>;
}
