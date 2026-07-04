import {redirect} from 'next/navigation';
import {Center} from '@astryxdesign/core/Center';
import {getServerTrpc} from '@/lib/trpc-server';

/**
 * PRD §5.2/§5.3: gate on `onboardingCompletedAt`. Already-onboarded users
 * who land here (e.g. bookmarked URL) get bounced straight to the workspace.
 */
export default async function OnboardingLayout({children}: {children: React.ReactNode}) {
  const trpc = await getServerTrpc();
  const profile = await trpc.user.getProfile().catch(() => null);

  if (!profile) {
    redirect('/sign-in');
  }
  if (profile.onboardingCompletedAt) {
    redirect('/workspace');
  }

  return (
    <Center style={{minHeight: '100dvh', background: 'var(--color-background-body)', padding: 24}}>
      {children}
    </Center>
  );
}
