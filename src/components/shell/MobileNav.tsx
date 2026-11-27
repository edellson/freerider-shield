'use client';

import React from 'react';
import Link from 'next/link';
import { useLedger, VIEW_ROUTES } from '@/context/LedgerContext';
import type { ViewId } from '@/types/ledger';
import {
  CheckSquare,
  FileText,
  Scale,
  GraduationCap,
  FileSpreadsheet,
} from 'lucide-react';

const MOBILE_TABS: { id: ViewId; label: string; icon: React.ElementType }[] = [
  { id: 'milestones', label: 'Tasks', icon: CheckSquare },
  { id: 'workspace', label: 'Draft', icon: FileText },
  { id: 'tokens', label: 'Tokens', icon: Scale },
  { id: 'comprehension', label: 'Gate', icon: GraduationCap },
  { id: 'receipt', label: 'Receipt', icon: FileSpreadsheet },
];

export default function MobileNav() {
  const { currentView } = useLedger();

  return (
    <nav aria-label="Mobile workflow navigation" className="mobile-bar no-print">
      {MOBILE_TABS.map((tab) => {
        const Icon = tab.icon;
        const isActive = currentView === tab.id;
        return (
          <Link
            key={tab.id}
            href={VIEW_ROUTES[tab.id]}
            aria-current={isActive ? 'page' : undefined}
            className="mobile-bar-item"
          >
            <Icon className="w-4 h-4" aria-hidden="true" />
            <span>{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
