'use client';

import {useRouter} from 'next/navigation';
import {Button} from '@astryxdesign/core/Button';
import {useToast} from '@astryxdesign/core/Toast';
import {trpc} from '@/lib/trpc-client';

export function ReReviewButton({pullRequestId}: {pullRequestId: string}) {
  const router = useRouter();
  const toast = useToast();
  const trigger = trpc.review.triggerReReview.useMutation({
    onSuccess: () => {
      toast({body: 'Re-review queued', type: 'info'});
      router.refresh();
    },
  });

  return (
    <Button
      label="Request re-review"
      variant="secondary"
      isLoading={trigger.isPending}
      onClick={() => trigger.mutate({pullRequestId})}
    />
  );
}
