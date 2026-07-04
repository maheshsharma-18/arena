'use client';

import {Button} from '@astryxdesign/core/Button';
import {trpc} from '@/lib/trpc-client';

export function ConnectGithubButton() {
  const {data} = trpc.github.getInstallUrl.useQuery();

  return (
    <Button
      label="Connect GitHub"
      variant="primary"
      isDisabled={!data?.url}
      onClick={() => {
        if (data?.url) window.location.href = data.url;
      }}
    />
  );
}
