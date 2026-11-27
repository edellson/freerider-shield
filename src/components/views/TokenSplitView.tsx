'use client';

import React from 'react';
import { useLedger } from '@/context/LedgerContext';
import { LOW_TOKEN_THRESHOLD } from '@/lib/scoring';
import { ShieldCheck, Lock, Unlock, AlertTriangle, CheckCircle2 } from 'lucide-react';

const MIN_JUSTIFICATION_CHARS = 15;

export default function TokenSplitView() {
  const {
    activeRole,
    activeMember,
    members,
    peerSubmissions,
    activePeerTokens,
    updatePeerAllocation,
    updatePeerJustification,
    autoBalancePeerTokens,
    lockPeerAllocation,
    unlockPeerAllocation,
    setCurrentView,
  } = useLedger();

  // Lecturer View: inspect all 4 sealed blind submissions in one overview matrix
  if (activeRole === 'lecturer') {
    return (
      <div className="view-stack">
        <div className="view-head">
          <div className="view-head-copy">
            <h1>Peer token split (lecturer audit view)</h1>
            <p className="view-subtitle">
              Overview of all four blind 100-token allocations and mandatory low-score justifications. Switch to any student role above to edit their individual ballot.
            </p>
          </div>
          <span className="status-tag">400 total team tokens</span>
        </div>

        <div className="ledger-table-wrap">
          <table className="ledger-table">
            <thead>
              <tr>
                <th>Reviewer</th>
                {members.map((m) => (
                  <th key={m.id}>To {m.shortName}</th>
                ))}
                <th>Ballot status</th>
                <th>Low-score evidence recorded</th>
              </tr>
            </thead>
            <tbody>
              {members.map((reviewer) => {
                const sub = peerSubmissions[reviewer.id];
                const lowReasons = Object.entries(sub?.justifications ?? {}).filter(
                  ([, text]) => text.trim().length > 0
                );
                return (
                  <tr key={reviewer.id}>
                    <td className="font-medium">{reviewer.name}</td>
                    {members.map((recipient) => (
                      <td key={recipient.id} className="num">
                        {recipient.id === reviewer.id
                          ? 'Self (0)'
                          : `${sub?.allocations[recipient.id] ?? 0}`}
                      </td>
                    ))}
                    <td>
                      <span
                        className={`status-tag ${
                          sub?.isLocked ? 'status-tag--success' : 'status-tag--warning'
                        }`}
                      >
                        {sub?.isLocked ? 'Sealed' : 'Draft open'}
                      </span>
                    </td>
                    <td className="text-xs" style={{ color: 'var(--color-ink-2)' }}>
                      {lowReasons.length > 0
                        ? lowReasons.map(([id, text]) => `${id}: ${text}`).join(' | ')
                        : 'None required (all >= 15)'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  const reviewerId = activeMember?.id ?? 'andi';
  const teammates = members.filter((m) => m.id !== reviewerId);
  const totalAssigned = teammates.reduce(
    (sum, m) => sum + (activePeerTokens.allocations[m.id] ?? 0),
    0
  );
  const remaining = 100 - totalAssigned;
  const isBalanced = remaining === 0;

  const lowScoreMembers = teammates.filter(
    (m) => (activePeerTokens.allocations[m.id] ?? 0) < LOW_TOKEN_THRESHOLD
  );
  const missingJustifications = lowScoreMembers.filter(
    (m) => (activePeerTokens.justifications[m.id] ?? '').trim().length < MIN_JUSTIFICATION_CHARS
  );

  const canSubmit = isBalanced && missingJustifications.length === 0 && !activePeerTokens.isLocked;
  const sealedCount = Object.values(peerSubmissions).filter((s) => s.isLocked).length;

  return (
    <div className="view-stack">
      <div className="view-head">
        <div className="view-head-copy">
          <h1>Peer token split</h1>
          <p className="view-subtitle">
            Voting as <strong>{activeMember?.name ?? 'Andi Pratama'}</strong>. Distribute exactly 100 fixed tokens across your three teammates; self-allocation is disabled.
          </p>
        </div>
        <span className="status-tag">
          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
          Double-blind ({sealedCount} of {members.length} sealed)
        </span>
      </div>

      <div className="max-w-3xl flex flex-col gap-6">
        {/* Live Constant-Sum Pool Status */}
        <div
          aria-live="polite"
          className={`flex flex-wrap items-center justify-between gap-4 ${
            isBalanced
              ? 'paper-well--success'
              : remaining < 0
              ? 'paper-well--danger'
              : 'paper-well--warning'
          }`}
        >
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium" style={{ color: 'var(--color-ink-2)' }}>
              Remaining token balance ({activeMember?.shortName ?? 'Andi'})
            </span>
            <span className="stat-figure">{remaining} / 100</span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {!isBalanced && !activePeerTokens.isLocked && (
              <button
                type="button"
                onClick={autoBalancePeerTokens}
                className="btn-secondary whitespace-nowrap"
                style={{ minHeight: '34px' }}
              >
                Auto-balance to 100
              </button>
            )}
            <span
              className={`status-tag ${
                isBalanced
                  ? 'status-tag--success'
                  : remaining < 0
                  ? 'status-tag--danger'
                  : 'status-tag--warning'
              }`}
            >
              {isBalanced
                ? 'Balanced and ready'
                : remaining < 0
                ? `Over by ${Math.abs(remaining)}`
                : `${remaining} unallocated`}
            </span>
          </div>
        </div>

        {/* Ruled Allocation Rows */}
        <div
          className="flex flex-col"
          style={{ borderTop: 'var(--rule-ink) solid var(--color-rule-ink)' }}
        >
          {teammates.map((member, index) => {
            const value = activePeerTokens.allocations[member.id] ?? 0;
            const needsJustification = value < LOW_TOKEN_THRESHOLD;
            const justification = activePeerTokens.justifications[member.id] ?? '';
            const justificationValid = justification.trim().length >= MIN_JUSTIFICATION_CHARS;

            return (
              <div
                key={member.id}
                className="flex flex-col gap-4 py-5"
                style={{ borderBottom: 'var(--rule-hair) solid var(--color-rule)' }}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="flex flex-col gap-0.5">
                    <label
                      htmlFor={`token-slider-${member.id}`}
                      className="text-base font-medium"
                      style={{
                        color: needsJustification ? 'var(--color-error)' : 'var(--color-ink)',
                      }}
                    >
                      {index + 1}. {member.name}
                    </label>
                    <span className="text-xs" style={{ color: 'var(--color-muted)' }}>
                      {member.assignedChapterLabel}: {member.contributionSummary}
                    </span>
                  </div>

                  <span
                    className="num text-base font-medium"
                    style={{
                      color: needsJustification ? 'var(--color-error)' : 'var(--color-accent)',
                    }}
                  >
                    {value} tokens
                  </span>
                </div>

                <div className="flex items-center gap-4">
                  <input
                    id={`token-slider-${member.id}`}
                    type="range"
                    min={0}
                    max={100}
                    value={value}
                    disabled={activePeerTokens.isLocked}
                    onChange={(e) => updatePeerAllocation(member.id, Number(e.target.value))}
                    className="field-range"
                  />
                  <input
                    type="number"
                    aria-label={`Tokens for ${member.name}`}
                    min={0}
                    max={100}
                    value={value}
                    disabled={activePeerTokens.isLocked}
                    onChange={(e) => updatePeerAllocation(member.id, Number(e.target.value))}
                    className="field-input num text-center"
                    style={{ width: '5rem', flexShrink: 0 }}
                  />
                </div>

                {needsJustification && (
                  <div className="paper-well--warning flex flex-col gap-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium">
                      <span
                        className="inline-flex items-center gap-1.5"
                        style={{ color: 'var(--color-warning)' }}
                      >
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          Mandatory justification required (under {LOW_TOKEN_THRESHOLD} tokens)
                        </span>
                      </span>
                      <span
                        className="num"
                        style={{
                          color: justificationValid
                            ? 'var(--color-success)'
                            : 'var(--color-warning)',
                        }}
                      >
                        {justification.trim().length} / {MIN_JUSTIFICATION_CHARS}+ chars
                      </span>
                    </div>
                    <textarea
                      rows={2}
                      disabled={activePeerTokens.isLocked}
                      value={justification}
                      onChange={(e) => updatePeerJustification(member.id, e.target.value)}
                      placeholder={`Cite milestone deadlines or draft workspace evidence for ${member.shortName}`}
                      className="field-textarea text-sm"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Submission Controls */}
        {!activePeerTokens.isLocked ? (
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              disabled={!canSubmit}
              onClick={lockPeerAllocation}
              className="btn-primary whitespace-nowrap"
            >
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span>Lock allocation</span>
            </button>
            <span className="helper-slot">
              {!isBalanced
                ? 'Balance allocations until remaining equals 0 / 100.'
                : missingJustifications.length > 0
                ? `Provide at least ${MIN_JUSTIFICATION_CHARS} characters of evidence for every score under ${LOW_TOKEN_THRESHOLD}.`
                : 'Ready to seal and update Lecturer Receipt.'}
            </span>
          </div>
        ) : (
          <div className="paper-well--success flex flex-col gap-4">
            <div className="flex items-start gap-3">
              <CheckCircle2
                className="w-5 h-5 shrink-0 mt-0.5"
                style={{ color: 'var(--color-success)' }}
                aria-hidden="true"
              />
              <div className="flex flex-col gap-1">
                <p className="text-sm font-medium">
                  {activeMember?.name ?? 'Andi'}’s ballot submitted and encrypted
                </p>
                <p className="text-xs" style={{ color: 'var(--color-ink-2)' }}>
                  {activePeerTokens.submittedAtLabel}. Aggregated across all four ballots in the Lecturer Receipt.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setCurrentView('comprehension')}
                className="btn-primary whitespace-nowrap"
              >
                Open 90s gate
              </button>
              <button
                type="button"
                onClick={unlockPeerAllocation}
                className="btn-secondary whitespace-nowrap"
              >
                <Unlock className="w-4 h-4" aria-hidden="true" />
                <span>Reopen ballot</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
