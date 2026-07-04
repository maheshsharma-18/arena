import {getServerTrpc} from '@/lib/trpc-server';
import {PrdEditor} from '@/components/workspace/prd-editor';
import {notFound} from 'next/navigation';

/**
 * `[id]` here is the feature request id (a PRD is 1:1 with a feature
 * request per PRD §7.2), matching the sitemap `/prd/[id]` route.
 */
export default async function PrdPage({params}: {params: Promise<{org: string; id: string}>}) {
  const {org, id} = await params;
  const trpc = await getServerTrpc();
  const prd = await trpc.prd.getByFeatureRequest({featureRequestId: id}).catch(() => null);

  if (!prd) {
    notFound();
  }

  return <PrdEditor orgId={org} prd={prd} />;
}
