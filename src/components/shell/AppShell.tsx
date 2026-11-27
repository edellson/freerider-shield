'use client';

import React from 'react';
import LedgerTopBar from '@/components/shell/LedgerTopBar';
import MobileNav from '@/components/shell/MobileNav';

export default function AppShell({
  children,
  focusMode = false,
}: {
  children: React.ReactNode;
  focusMode?: boolean;
}) {
  if (focusMode) {
    return (
      <div className="focus-shell">
        <main className="focus-main">{children}</main>
        <MobileNav />
      </div>
    );
  }

  return (
    <div className="ledger-shell">
      <LedgerTopBar />
      <main className="ledger-main">
        <div className="ledger-container">{children}</div>
      </main>
      <MobileNav />
    </div>
  );
}
