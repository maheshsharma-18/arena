'use client';

import {useRouter} from 'next/navigation';
import {HStack} from '@astryxdesign/core/HStack';
import {Button} from '@astryxdesign/core/Button';
import {trpc} from '@/lib/trpc-client';

export function ReleaseActions({releaseId, status}: {releaseId: string; status: string}) {
  const router = useRouter();

  const approve = trpc.release.approve.useMutation({onSuccess: () => router.refresh()});
  const reject = trpc.release.reject.useMutation({onSuccess: () => router.refresh()});
  const markShipped = trpc.release.markShipped.useMutation({onSuccess: () => router.refresh()});

  if (status === 'pending') {
    return (
      <HStack gap={2}>
        <Button
          label="Reject"
          variant="secondary"
          onClick={() => {
            const notes = window.prompt('Reason for rejecting?');
            if (notes) reject.mutate({id: releaseId, notes});
          }}
          isLoading={reject.isPending}
        />
        <Button label="Approve & Ship" variant="primary" onClick={() => approve.mutate({id: releaseId})} isLoading={approve.isPending} />
      </HStack>
    );
  }

  if (status === 'approved') {
    return <Button label="Mark as shipped" variant="primary" onClick={() => markShipped.mutate({id: releaseId})} isLoading={markShipped.isPending} />;
  }

  return null;
}
