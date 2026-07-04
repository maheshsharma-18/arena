import {notFound} from 'next/navigation';
import {WorkspaceShell} from '@/components/workspace/workspace-shell';
import {getServerTrpc} from '@/lib/trpc-server';

export default async function OrgWorkspaceLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{org: string}>;
}) {
  const {org} = await params;
  const trpc = await getServerTrpc();

  const [orgData, profile] = await Promise.all([
    trpc.organization.list().then(orgs => orgs.find(o => o.id === org)),
    trpc.user.getProfile(),
  ]);

  if (!orgData) {
    notFound();
  }

  return (
    <WorkspaceShell orgId={org} orgName={orgData.name} userName={profile?.name ?? 'You'}>
      {children}
    </WorkspaceShell>
  );
}
