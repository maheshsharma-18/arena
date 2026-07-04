'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {ArrowRight} from 'lucide-react';
import {TextArea} from '@astryxdesign/core/TextArea';
import {IconButton} from '@astryxdesign/core/IconButton';
import {HStack} from '@astryxdesign/core/HStack';
import {VStack} from '@astryxdesign/core/VStack';
import {Kbd} from '@astryxdesign/core/Kbd';
import {Text} from '@astryxdesign/core/Text';
import {saveDraftPrompt} from '@/lib/draft-prompt';

/**
 * The landing page's hero interaction (PRD §5.1): a single, prominent
 * textbox. Pressing Enter (without Shift) stores the draft and routes
 * straight to sign-up — no account or API call happens before auth exists.
 */
export function HeroPromptBox() {
  const router = useRouter();
  const [value, setValue] = useState('');

  function submit() {
    const trimmed = value.trim();
    if (!trimmed) return;
    saveDraftPrompt(trimmed);
    router.push('/sign-up?draft=1');
  }

  return (
    <VStack gap={2} style={{width: '100%'}}>
      <div
        style={{
          width: '100%',
          background: 'var(--color-background-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-container)',
          boxShadow: 'var(--shadow-low)',
          padding: 8,
        }}
      >
        <HStack gap={2} align="end">
          <div style={{flex: 1}}>
            <TextArea
              label="Describe a feature you want to ship"
              isLabelHidden
              value={value}
              onChange={setValue}
              placeholder="Describe a feature you want to ship…"
              rows={2}
              size="lg"
              hasAutoFocus
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  submit();
                }
              }}
            />
          </div>
          <IconButton
            label="Submit"
            icon={<ArrowRight size={18} aria-hidden />}
            variant="primary"
            size="lg"
            isDisabled={value.trim().length === 0}
            onClick={submit}
          />
        </HStack>
      </div>
      <Text type="supporting" color="secondary">
        Press <Kbd keys="enter" /> to continue — Shift+Enter for a new line.
      </Text>
    </VStack>
  );
}
