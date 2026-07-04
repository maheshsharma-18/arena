import {Center} from '@astryxdesign/core/Center';

export default function AuthLayout({children}: {children: React.ReactNode}) {
  return (
    <Center style={{minHeight: '100dvh', background: 'var(--color-background-body)'}}>
      {children}
    </Center>
  );
}
