import {ProfileSettingsForm} from '@/components/workspace/profile-settings-form';
import {getServerTrpc} from '@/lib/trpc-server';

export default async function ProfileSettingsPage() {
  const trpc = await getServerTrpc();
  const profile = await trpc.user.getProfile();

  return <ProfileSettingsForm name={profile?.name ?? ''} email={profile?.email ?? ''} />;
}
