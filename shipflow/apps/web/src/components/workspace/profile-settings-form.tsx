'use client';

import {VStack} from '@astryxdesign/core/VStack';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Card} from '@astryxdesign/core/Card';
import {RadioList} from '@astryxdesign/core/RadioList';
import {RadioListItem} from '@astryxdesign/core/RadioList';
import {useThemeMode} from '@shipflow/ui/themeMode';

export function ProfileSettingsForm({name, email}: {name: string; email: string}) {
  const {mode, setMode} = useThemeMode();

  return (
    <VStack gap={6}>
      <VStack gap={1}>
        <Heading level={1}>Profile & appearance</Heading>
        <Text type="body" color="secondary">{name} · {email}</Text>
      </VStack>

      <Card variant="default" style={{padding: 20}}>
        <RadioList label="Appearance" value={mode} onChange={value => setMode(value as typeof mode)}>
          <RadioListItem label="System" value="system" description="Match your device setting." />
          <RadioListItem label="Light" value="light" />
          <RadioListItem label="Dark" value="dark" />
        </RadioList>
      </Card>
    </VStack>
  );
}
