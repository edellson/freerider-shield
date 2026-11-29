'use client';

import React from 'react';
import Link from 'next/link';
import { useLedger, VIEW_ROUTES } from '@/context/LedgerContext';
import type { ViewId, ActiveRoleId } from '@/types/ledger';
import { PROJECT_METADATA } from '@/data/mockProject';
import { Check, RotateCcw } from 'lucide-react';

interface NavStep {
  id: ViewId;
  step: string;
  label: string;
}

const NAV_STEPS: NavStep[] = [
  { id: 'milestones', step: '01', label: 'Milestones' },
  { id: 'workspace', step: '02', label: 'Draft' },
  { id: 'tokens', step: '03', label: 'Tokens' },
  { id: 'comprehension', step: '04', label: '90s Gate' },
  { id: 'receipt', step: '05', label: 'Receipt' },
];

export default function LedgerTopBar() {
  const {
    currentView,
    activeRole,
    setActiveRole,
    activeMember,
    members,
    milestones,
    hasExecutedTakeover,
    hasSimulatedDiff,
    activePeerTokens,
    resetDemoState,
  } = useLedger();

  const overdueCount = milestones.filter((m) => m.status === 'OVERDUE').length;

  const isComplete = (id: ViewId): boolean => {
    switch (id) {
      case 'milestones':
        return hasExecutedTakeover && overdueCount === 0;
      case 'workspace':
        return hasSimulatedDiff;
      case 'tokens':
        return activePeerTokens.isLocked;
      case 'comprehension':
        return activeMember ? activeMember.quizStatus === 'PASSED' : true;
      case 'receipt':
        return hasExecutedTakeover && activePeerTokens.isLocked;
    }
  };

  return (
    <div className="no-print">
      <header className="ledger-header">
        <div className="ledger-container ledger-header-inner">
          <Link href="/" className="ledger-brand" aria-label="FreeRider Shield home">
            <svg
              viewBox="0 0 512 512"
              width="28"
              height="28"
              aria-hidden="true"
              style={{ flexShrink: 0, display: 'block' }}
            >
              <path
                d="M108 88 H348 C348 144 302 184 246 184 H184 V246 H276 C276 296 238 332 184 332 V428 C134 396 108 342 108 268 Z"
                fill="var(--color-ink)"
              />
              <path
                d="M404 126 V268 C404 358 340 416 256 446 C238 440 222 432 208 424 V356 C276 350 326 306 326 238 V196 C374 186 404 158 404 126 Z"
                fill="var(--color-accent)"
              />
              <circle cx="366" cy="116" r="24" fill="var(--color-warning)" />
            </svg>
            <span className="ledger-wordmark">FreeRider Shield</span>
          </Link>

          <nav className="ledger-nav" aria-label="Verification workflow">
            {NAV_STEPS.map((item) => {
              const active = currentView === item.id;
              const done = isComplete(item.id);
              const alert = item.id === 'milestones' && overdueCount > 0;

              return (
                <Link
                  key={item.id}
                  href={VIEW_ROUTES[item.id]}
                  aria-current={active ? 'page' : undefined}
                  className="ledger-nav-item"
                >
                  <span className="ledger-nav-step">{item.step}</span>
                  <span>{item.label}</span>
                  {done && (
                    <Check
                      className="w-3.5 h-3.5 ledger-nav-done"
                      aria-label="Completed"
                    />
                  )}
                  {!done && alert && (
                    <span className="ledger-nav-alert" title={`${overdueCount} overdue milestone`}>
                      {overdueCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={resetDemoState}
            className="btn-link whitespace-nowrap"
            title="Clear saved local changes and restore initial CS301 state"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset demo</span>
          </button>
        </div>
      </header>

      <div className="ledger-folio">
        <div className="ledger-container ledger-folio-inner">
          <dl className="ledger-folio-meta">
            <div className="ledger-folio-pair">
              <dt>Course</dt>
              <dd>
                {PROJECT_METADATA.courseCode} {PROJECT_METADATA.courseTitle}
              </dd>
            </div>
            <div className="ledger-folio-pair">
              <dt>Deliverable</dt>
              <dd>{PROJECT_METADATA.assignmentTitle}</dd>
            </div>
            <div className="ledger-folio-pair">
              <dt>
                <label htmlFor="active-role-select">Signed in as</label>
              </dt>
              <dd>
                <select
                  id="active-role-select"
                  value={activeRole}
                  onChange={(e) => setActiveRole(e.target.value as ActiveRoleId)}
                  className="field-select field-select--compact"
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} {m.role === 'LEADER' ? '(Leader)' : '(Student)'}
                    </option>
                  ))}
                  <option value="lecturer">Dr. Hartono (Course Lecturer)</option>
                </select>
              </dd>
            </div>
          </dl>

          <span className="section-caption">
            Saved locally in browser (synthetic CS301 data)
          </span>
        </div>
      </div>
    </div>
  );
}
