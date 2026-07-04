'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {Dialog, DialogHeader} from '@astryxdesign/core/Dialog';
import {Layout} from '@astryxdesign/core/Layout';
import {Button} from '@astryxdesign/core/Button';
import {FormLayout} from '@astryxdesign/core/FormLayout';
import {TextInput} from '@astryxdesign/core/TextInput';
import {trpc} from '@/lib/trpc-client';

export function NewProjectButton() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState('');
  const create = trpc.project.create.useMutation({
    onSuccess: project => {
      setIsOpen(false);
      router.push(`./projects/${project!.id}`);
      router.refresh();
    },
  });

  return (
    <>
      <Button label="New project" variant="primary" onClick={() => setIsOpen(true)} />
      <Dialog isOpen={isOpen} onOpenChange={setIsOpen}>
        <Layout
          header={<DialogHeader title="New project" onOpenChange={setIsOpen} />}
          content={
            <FormLayout>
              <TextInput label="Project name" value={name} onChange={setName} isRequired hasAutoFocus />
              <Button label="Create" variant="primary" isLoading={create.isPending} onClick={() => create.mutate({name})} />
            </FormLayout>
          }
        />
      </Dialog>
    </>
  );
}
