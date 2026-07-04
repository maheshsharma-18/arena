import {redirect} from 'next/navigation';
import {getServerTrpc} from '@/lib/trpc-server';

/**
 * PRD §4/§5.2: `/workspace` resolves the user's active organization and
 * redirects to `/workspace/[org]`. The onboarding gate lives one level up
 * so this only ever runs for users who already have an org.
 */
export default async function WorkspaceIndexPage() {
  const trpc = await getServerTrpc();
  const orgs = await trpc.organization.list();

  if (orgs.length === 0) {
    redirect('/onboarding');
  }

  redirect(`/workspace/${orgs[0]!.id}`);
}
