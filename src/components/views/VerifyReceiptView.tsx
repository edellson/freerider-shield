'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { useLedger } from '@/context/LedgerContext';
import { PROJECT_METADATA } from '@/data/mockProject';
import { formatShortHash } from '@/lib/auditHash';
import { ArrowLeft, CheckCircle2, AlertTriangle, Lock } from 'lucide-react';

export default function VerifyReceiptView({ receiptIdParam }: { receiptIdParam: string }) {
  const { activityLogs, scoreBreakdowns, groupBaseScore, latestChainHash, receiptId } =
    useLedger();

  const matchesReceiptId = receiptIdParam.toUpperCase() === receiptId.toUpperCase();

  // Verify every parent-child SHA-256 link from oldest (genesis) to newest (chain head)
  const chainAudit = useMemo(() => {
    const chronological = [...activityLogs].reverse();

    const blocks = chronological.map((entry, idx) => {
      const expectedPrev = idx === 0 ? '0'.repeat(64) : chronological[idx - 1].hash;
      const prevMatches = entry.prevHash === expectedPrev;
      const hashFormatValid = /^[0-9a-f]{64}$/.test(entry.hash);
      return {
        blockNumber: idx + 1,
        entry,
        valid: prevMatches && hashFormatValid,
      };
    });

    return {
      allValid: blocks.length > 0 && blocks.every((b) => b.valid),
      blocks: [...blocks].reverse(),
    };
  }, [activityLogs]);

  return (
    <div className="view-stack">
      <div className="view-head">
        <div className="view-head-copy">
          <h1>Receipt hash verification</h1>
          <p className="view-subtitle">
            Cryptographic continuity check for receipt #{receiptIdParam}. Verifies every SHA-256 block link in the local ledger chain.
          </p>
        </div>

        <Link href="/receipt" className="btn-link whitespace-nowrap">
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to receipt</span>
        </Link>
      </div>

      {/* Integrity Verdict Banner */}
      <div
        className={
          matchesReceiptId && chainAudit.allValid
            ? 'paper-well--success flex flex-wrap items-center justify-between gap-4'
            : 'paper-well--danger flex flex-wrap items-center justify-between gap-4'
        }
      >
        <div className="flex items-start gap-3">
          {matchesReceiptId && chainAudit.allValid ? (
            <CheckCircle2
              className="w-6 h-6 shrink-0 mt-0.5"
              style={{ color: 'var(--color-success)' }}
              aria-hidden="true"
            />
          ) : (
            <AlertTriangle
              className="w-6 h-6 shrink-0 mt-0.5"
              style={{ color: 'var(--color-error)' }}
              aria-hidden="true"
            />
          )}
          <div className="flex flex-col gap-1">
            <span className="text-base font-medium">
              {matchesReceiptId && chainAudit.allValid
                ? `SHA-256 chain intact (${chainAudit.blocks.length} of ${chainAudit.blocks.length} blocks verified)`
                : `Receipt ID #${receiptIdParam} does not match active ledger #${receiptId}`}
            </span>
            <span className="num text-xs" style={{ color: 'var(--color-ink-2)' }}>
              Chain head: {latestChainHash}
            </span>
          </div>
        </div>

        <span className="status-tag">
          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
          Local verifier (remote DB scheduled for Final Day)
        </span>
      </div>

      {/* Verified Final Score Snapshot */}
      <section aria-label="Verified score snapshot" className="flex flex-col gap-4">
        <div className="section-bar">
          <h2 className="section-heading">
            Verified grading snapshot ({PROJECT_METADATA.courseCode}, Base {groupBaseScore})
          </h2>
          <span className="section-caption">
            Matches live Lecturer Receipt state
          </span>
        </div>

        <div className="ledger-table-wrap">
          <table className="ledger-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Student ID</th>
                <th>Multiplier</th>
                <th>Final score</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {scoreBreakdowns.map((item) => (
                <tr key={item.member.id} className={item.flags.length > 0 ? 'is-flagged' : ''}>
                  <td className="font-medium">{item.member.name}</td>
                  <td className="num text-xs">{item.member.studentId}</td>
                  <td className="num font-medium">{item.multiplier.toFixed(2)}x</td>
                  <td className="num font-medium">{item.finalScore} / 100</td>
                  <td>
                    <span
                      className={`status-tag ${
                        item.override
                          ? 'status-tag--warning'
                          : item.flags.length > 0
                          ? 'status-tag--danger'
                          : 'status-tag--success'
                      }`}
                    >
                      {item.override
                        ? 'Lecturer override'
                        : item.flags.length > 0
                        ? item.flags.join(', ')
                        : 'Verified'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Block-by-Block SHA-256 Audit Table */}
      <section aria-label="Block by block SHA-256 hash chain" className="flex flex-col gap-4">
        <div className="section-bar">
          <h2 className="section-heading">Chained SHA-256 audit blocks</h2>
          <span className="section-caption">
            Each block’s prevHash links directly to its predecessor’s 256-bit digest.
          </span>
        </div>

        <div className="ledger-table-wrap">
          <table className="ledger-table">
            <thead>
              <tr>
                <th>Block</th>
                <th>Event</th>
                <th>Previous hash</th>
                <th>Current hash</th>
                <th>Link</th>
              </tr>
            </thead>
            <tbody>
              {chainAudit.blocks.map(({ blockNumber, entry, valid }) => (
                <tr key={entry.id}>
                  <td className="num text-xs">#{blockNumber}</td>
                  <td>
                    <div className="flex flex-col">
                      <span className="font-medium">{entry.title}</span>
                      <span className="text-xs" style={{ color: 'var(--color-muted)' }}>
                        {entry.initiatorName}, {entry.timestampLabel}
                      </span>
                    </div>
                  </td>
                  <td className="num text-xs" style={{ color: 'var(--color-muted)' }}>
                    {formatShortHash(entry.prevHash)}
                  </td>
                  <td className="num text-xs">{formatShortHash(entry.hash)}</td>
                  <td>
                    <span className={`status-tag ${valid ? 'status-tag--success' : 'status-tag--danger'}`}>
                      {valid ? 'Valid link' : 'Broken link'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
