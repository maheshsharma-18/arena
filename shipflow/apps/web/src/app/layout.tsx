import type {Metadata} from 'next';
import './globals.css';
import {AstryxProviders} from '@shipflow/ui/providers';
import {TrpcProvider} from '@/lib/trpc-client';

export const metadata: Metadata = {
  title: 'ShipFlow AI — From feature request to shipped, with an AI copilot',
  description:
    'ShipFlow AI turns a feature idea into a structured PRD, tasks, code, AI review, and a human-approved release — all in one place.',
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en" data-astryx-theme="shipflow">
      <body>
        <AstryxProviders>
          <TrpcProvider>{children}</TrpcProvider>
        </AstryxProviders>
      </body>
    </html>
  );
}
