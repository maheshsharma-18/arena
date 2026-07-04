'use client';

import type {ReactNode} from 'react';
import {usePathname} from 'next/navigation';
import {AppShell} from '@astryxdesign/core/AppShell';
import {TopNav} from '@astryxdesign/core/TopNav';
import {TopNavHeading} from '@astryxdesign/core/TopNav';
import {SideNav} from '@astryxdesign/core/SideNav';
import {SideNavItem} from '@astryxdesign/core/SideNav';
import {Avatar} from '@astryxdesign/core/Avatar';
import {DropdownMenu} from '@astryxdesign/core/DropdownMenu';
import {IconButton} from '@astryxdesign/core/IconButton';
import {LayoutDashboard, MessageSquare, FileText, KanbanSquare, GitBranch, History, CreditCard, Settings} from 'lucide-react';
import {signOut} from '@shipflow/auth/client';
import {useRouter} from 'next/navigation';

interface WorkspaceShellProps {
  orgId: string;
  orgName: string;
  userName: string;
  children: ReactNode;
}

/**
 * The shared app chrome for every `/workspace/[org]/*` page (PRD §4/§8):
 * TopNav with org identity + user menu, SideNav with the core delivery-loop
 * sections. Minimal, low-chrome, keyboard-first per the design principles.
 */
export function WorkspaceShell({orgId, orgName, userName, children}: WorkspaceShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const base = `/workspace/${orgId}`;

  const isActive = (href: string) => pathname === href || pathname?.startsWith(`${href}/`);

  const navItems = [
    {href: base, label: 'Dashboard', icon: <LayoutDashboard size={16} />},
    {href: `${base}/chat`, label: 'Chat', icon: <MessageSquare size={16} />},
    {href: `${base}/requests`, label: 'Feature Requests', icon: <FileText size={16} />},
    {href: `${base}/projects`, label: 'Projects', icon: <KanbanSquare size={16} />},
    {href: `${base}/github`, label: 'GitHub', icon: <GitBranch size={16} />},
    {href: `${base}/reviews`, label: 'Review History', icon: <History size={16} />},
    {href: `${base}/billing`, label: 'Billing', icon: <CreditCard size={16} />},
    {href: `${base}/settings`, label: 'Settings', icon: <Settings size={16} />},
  ];

  return (
    <AppShell
      variant="section"
      contentPadding={4}
      topNav={
        <TopNav
          label="Primary"
          heading={<TopNavHeading heading={orgName} superheading="ShipFlow AI" />}
          endContent={
            <DropdownMenu
              button={{
                label: userName,
                variant: 'ghost',
                isIconOnly: true,
                icon: <Avatar name={userName} size="small" />,
              }}
              items={[
                {label: 'Profile & appearance', onClick: () => router.push(`${base}/settings/profile`)},
                {label: 'Sign out', onClick: () => signOut().then(() => router.push('/'))},
              ]}
            />
          }
        />
      }
      sideNav={
        <SideNav>
          {navItems.map(item => (
            <SideNavItem
              key={item.href}
              label={item.label}
              href={item.href}
              isSelected={isActive(item.href)}
              icon={item.icon}
            />
          ))}
        </SideNav>
      }
    >
      {children}
    </AppShell>
  );
}
