'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useLedger } from '@/context/LedgerContext';
import { PROJECT_METADATA } from '@/data/mockProject';
import { formatShortHash } from '@/lib/auditHash';
import { buildQrMatrix } from '@/lib/qrMatrix';
import { WEIGHT_PRESETS, runMetricStressTests } from '@/lib/scoring';
import {
  Printer,
  AlertTriangle,
  CheckCircle2,
  Lock,
  Download,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

type PreviewMode = 'live' | 'before' | 'after';

export default function LecturerReceiptView() {
  const {
    groupBaseScore,
    setGroupBaseScore,
    weightPreset,
    setWeightPreset,
    hasExecutedTakeover,
    members,
    milestones,
    proofArtifacts,
    peerSubmissions,
    comprehensionResults,
    activityLogs,
    scoreBreakdowns,
    preTakeoverBreakdowns,
    postTakeoverBreakdowns,
    latestChainHash,
    receiptId,
    setGradeOverride,
    clearGradeOverride,
    setCurrentView,
  } = useLedger();

  const [previewMode, setPreviewMode] = useState<PreviewMode>('live');
  const [showStressTests, setShowStressTests] = useState<boolean>(true);
  const [expandedMemberId, setExpandedMemberId] = useState<string | null>(null);
  const [overrideScoreInput, setOverrideScoreInput] = useState<number>(80);
  const [overrideReasonInput, setOverrideReasonInput] = useState<string>('');

  const activePreset = WEIGHT_PRESETS[weightPreset];

  const activeBreakdowns =
    previewMode === 'before'
      ? preTakeoverBreakdowns
      : previewMode === 'after'
        ? postTakeoverBreakdowns
        : scoreBreakdowns;

  const isShowingPostTakeover =
    previewMode === 'after' || (previewMode === 'live' && hasExecutedTakeover);

  const discrepancyCount = activeBreakdowns.filter((b) => b.flags.length > 0).length;
  const dodiRow = activeBreakdowns.find((b) => b.member.id === 'dodi');
  const andiRow = activeBreakdowns.find((b) => b.member.id === 'andi');

  const stressTests = useMemo(
    () => runMetricStressTests(groupBaseScore),
    [groupBaseScore]
  );

  const qrPayload = `${PROJECT_METADATA.verifyBaseUrl}#${latestChainHash.slice(0, 16)}`;
  const qrMatrix = useMemo(() => buildQrMatrix(qrPayload), [qrPayload]);

  const handleToggleInspect = (memberId: string, currentScore: number, existingReason?: string) => {
    if (expandedMemberId === memberId) {
      setExpandedMemberId(null);
    } else {
      setExpandedMemberId(memberId);
      setOverrideScoreInput(currentScore);
      setOverrideReasonInput(existingReason ?? '');
    }
  };

  const handleExportAuditJson = () => {
    const bundle = {
      receiptId,
      course: `${PROJECT_METADATA.courseCode} ${PROJECT_METADATA.courseTitle}`,
      assignment: PROJECT_METADATA.assignmentTitle,
      exportedAt: new Date().toISOString(),
      groupBaseScore,
      weightPreset: activePreset,
      ledgerChainHead: latestChainHash,
      memberBreakdowns: activeBreakdowns.map((b) => ({
        memberId: b.member.id,
        name: b.member.name,
        studentId: b.member.studentId,
        milestoneWeightPct: b.milestoneWeightPct,
        textSurvivalPct: b.textSurvivalPct,
        peerTokenPct: b.peerTokenPct,
        rawContribution: b.rawContribution,
        multiplier: b.multiplier,
        advisoryScore: b.advisoryScore,
        finalScore: b.finalScore,
        override: b.override ?? null,
        flags: b.flags,
      })),
      milestones,
      proofArtifacts,
      activityLogs,
    };

    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `freerider-shield-${receiptId.toLowerCase()}-audit.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="view-stack">
      {/* Screen Header (Hidden when printing) */}
      <div className="view-head no-print">
        <div className="view-head-copy">
          <h1>Lecturer grading receipt</h1>
          <p className="view-subtitle">
            One-page advisory grading sheet with lecturer weight calibration, per-student evidence audit, manual grade overrides, and SHA-256 verification.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportAuditJson}
            className="btn-secondary whitespace-nowrap"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-primary whitespace-nowrap"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>Print PDF receipt</span>
          </button>
        </div>
      </div>

      {/* Pre-Takeover Notice if not yet executed */}
      {!hasExecutedTakeover && (
        <div className="no-print paper-well--warning flex flex-wrap items-center justify-between gap-3 text-sm">
          <span>
            Pre-takeover state is active: Ch. 3 remains assigned to Dodi (30% overdue). Execute formal takeover in Milestones or switch preview below.
          </span>
          <button
            type="button"
            onClick={() => setCurrentView('milestones')}
            className="btn-link whitespace-nowrap"
          >
            Go to Milestones
          </button>
        </div>
      )}

      {/* Ruled Lecturer Control Strip (Hidden when printing) */}
      <div
        className="no-print flex flex-col gap-4 pb-5"
        style={{ borderBottom: 'var(--rule-hair) solid var(--color-rule)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="flex flex-wrap items-center gap-4">
            <label htmlFor="group-base-score" className="text-sm font-medium whitespace-nowrap">
              Group base score
            </label>
            <input
              id="group-base-score"
              type="number"
              min={0}
              max={100}
              value={groupBaseScore}
              onChange={(e) => setGroupBaseScore(Number(e.target.value))}
              className="field-input num text-center"
              style={{ width: '5rem' }}
            />
            <input
              type="range"
              aria-label="Group base score slider"
              min={50}
              max={100}
              value={groupBaseScore}
              onChange={(e) => setGroupBaseScore(Number(e.target.value))}
              className="field-range"
              style={{ width: '10rem' }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div role="group" aria-label="Lecturer weight calibration preset" className="segmented">
              {Object.values(WEIGHT_PRESETS).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={weightPreset === preset.id}
                  onClick={() => setWeightPreset(preset.id)}
                  className="segmented-btn"
                  title={preset.description}
                >
                  {preset.shortLabel}
                </button>
              ))}
            </div>

            <div role="group" aria-label="Takeover comparison preview" className="segmented">
              {(
                [
                  { id: 'live', label: 'Live state' },
                  { id: 'before', label: 'Before takeover' },
                  { id: 'after', label: 'After takeover' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={previewMode === opt.id}
                  onClick={() => setPreviewMode(opt.id)}
                  className="segmented-btn"
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="text-xs" style={{ color: 'var(--color-muted)' }}>
          Active calibration ({activePreset.label}): {activePreset.description} Click any student’s Audit link below to inspect raw evidence or apply a lecturer grade override.
        </p>
      </div>

      {/* 1-Page Printable Verified Contribution Receipt */}
      <article className="receipt-sheet print-only-receipt">
        {/* Archival Receipt Title Row */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 'var(--text-display-s)',
                fontWeight: 400,
                lineHeight: 1.08,
              }}
            >
              Verified Contribution Receipt
            </h2>
            <p className="text-xs" style={{ color: 'var(--color-muted)' }}>
              FreeRider Shield academic ledger (
              {isShowingPostTakeover ? 'post-takeover evaluation' : 'pre-takeover evaluation'},{' '}
              {activePreset.shortLabel})
            </p>
          </div>

          <div className="flex flex-col items-start sm:items-end gap-1">
            <span className="status-tag status-tag--danger">
              <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
              {discrepancyCount} discrepancy flagged
            </span>
            <span className="num text-xs" style={{ color: 'var(--color-muted)' }}>
              Receipt #{receiptId}
            </span>
          </div>
        </div>

        {/* Course & Base Score Metadata */}
        <dl className="paper-well grid grid-cols-2 sm:grid-cols-4 gap-4 m-0 text-sm">
          <div className="flex flex-col gap-0.5">
            <dt className="text-xs" style={{ color: 'var(--color-muted)' }}>
              Course
            </dt>
            <dd className="m-0 font-medium">
              {PROJECT_METADATA.courseCode} {PROJECT_METADATA.courseTitle}
            </dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-xs" style={{ color: 'var(--color-muted)' }}>
              Assignment
            </dt>
            <dd className="m-0 font-medium">{PROJECT_METADATA.assignmentTitle}</dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-xs" style={{ color: 'var(--color-muted)' }}>
              Group base score
            </dt>
            <dd className="m-0 num font-medium" style={{ color: 'var(--color-accent)' }}>
              {groupBaseScore} / 100
            </dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-xs" style={{ color: 'var(--color-muted)' }}>
              Audit timestamp
            </dt>
            <dd className="m-0 num text-xs">{PROJECT_METADATA.auditTimestampLabel}</dd>
          </div>
        </dl>

        {/* Summary Grading Table with Expandable Evidence Drawer */}
        <div className="ledger-table-wrap">
          <table className="ledger-table">
            <thead>
              <tr>
                <th>Member</th>
                <th>Milestone wt.</th>
                <th>Text survival</th>
                <th>Peer tokens</th>
                <th>Quiz gate</th>
                <th>Multiplier</th>
                <th>Final score</th>
                <th>Audit status</th>
                <th className="no-print">Evidence</th>
              </tr>
            </thead>
            <tbody>
              {activeBreakdowns.map((item) => {
                const isFlagged = item.flags.length > 0;
                const isExpanded = expandedMemberId === item.member.id;
                const memberMilestones = milestones.filter(
                  (m) => m.assigneeId === item.member.id
                );
                const peerFeedbackReceived = members
                  .filter((reviewer) => reviewer.id !== item.member.id)
                  .map((reviewer) => {
                    const sub = peerSubmissions[reviewer.id];
                    return {
                      reviewerName: reviewer.shortName,
                      tokens: sub?.allocations[item.member.id] ?? 0,
                      justification: sub?.justifications[item.member.id] ?? '',
                    };
                  });
                const quizRecord = comprehensionResults[item.member.id];
                const memberArtifacts = proofArtifacts.filter(
                  (a) => a.authorId === item.member.id
                );

                return (
                  <React.Fragment key={item.member.id}>
                    <tr className={isFlagged ? 'is-flagged' : ''}>
                      <td>
                        <div className="flex flex-col">
                          <span className="font-medium">
                            {item.member.name}
                            {item.member.role === 'LEADER' ? ' (Leader)' : ''}
                          </span>
                          <span className="num text-xs" style={{ color: 'var(--color-muted)' }}>
                            {item.member.studentId}
                          </span>
                        </div>
                      </td>
                      <td className="num">{item.milestoneWeightPct}%</td>
                      <td className="num">
                        {item.textSurvivalPct}% ({item.member.survivingWords.toLocaleString('en-US')}w)
                      </td>
                      <td className="num">{item.peerTokenPct.toFixed(1)}%</td>
                      <td>
                        <span
                          className={`status-tag ${item.member.quizStatus === 'PASSED'
                            ? 'status-tag--success'
                            : item.member.quizStatus === 'FAILED'
                              ? 'status-tag--danger'
                              : 'status-tag--warning'
                            }`}
                        >
                          {item.member.quizStatus}
                        </span>
                      </td>
                      <td className="num font-medium">{item.multiplier.toFixed(2)}x</td>
                      <td
                        className="num font-medium"
                        style={{
                          color:
                            item.finalScore >= groupBaseScore
                              ? 'var(--color-accent)'
                              : 'var(--color-error)',
                        }}
                      >
                        <div className="flex flex-col">
                          <span>{item.finalScore} / 100</span>
                          {item.override && (
                            <span className="text-xs" style={{ color: 'var(--color-warning)' }}>
                              Override (was {item.advisoryScore})
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        {item.override ? (
                          <span className="status-tag status-tag--warning">Lecturer override</span>
                        ) : isFlagged ? (
                          <span className="status-tag status-tag--danger">
                            {isShowingPostTakeover ? 'Takeover + quiz flag' : 'Dump + quiz flag'}
                          </span>
                        ) : (
                          <span className="status-tag status-tag--success">
                            <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                            Verified
                          </span>
                        )}
                      </td>
                      <td className="no-print">
                        <button
                          type="button"
                          onClick={() =>
                            handleToggleInspect(
                              item.member.id,
                              item.finalScore,
                              item.override?.reason
                            )
                          }
                          className="btn-link whitespace-nowrap"
                          style={{ minHeight: '28px', fontSize: 'var(--text-xs)' }}
                        >
                          <span>{isExpanded ? 'Hide' : 'Audit'}</span>
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                        </button>
                      </td>
                    </tr>

                    {/* Expandable Evidence & Lecturer Override Panel (Hidden on Print) */}
                    {isExpanded && (
                      <tr className="no-print">
                        <td colSpan={9} style={{ padding: 0 }}>
                          <div className="paper-well flex flex-col gap-5">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
                              {/* Formula Breakdown */}
                              <div className="flex flex-col gap-1.5">
                                <span className="font-medium text-sm">Scoring math</span>
                                <p className="num">
                                  C = {activePreset.milestone.toFixed(2)}({item.milestoneWeightPct}) +{' '}
                                  {activePreset.textSurvival.toFixed(2)}({item.textSurvivalPct}) +{' '}
                                  {activePreset.peerTokens.toFixed(2)}({item.peerTokenPct}) ={' '}
                                  {item.rawContribution}
                                </p>
                                <p className="num">
                                  M_base = {item.baseMultiplier.toFixed(3)}, Penalties = -
                                  {item.penaltiesTotal.toFixed(2)}, Clamped ={' '}
                                  {item.multiplier.toFixed(2)}x
                                </p>
                                <p style={{ color: 'var(--color-muted)' }}>
                                  Milestones owned:{' '}
                                  {memberMilestones.length > 0
                                    ? memberMilestones
                                      .map((m) => `${m.chapterCode} (${m.weightPct}%)`)
                                      .join(', ')
                                    : 'None (forfeited)'}
                                </p>
                              </div>

                              {/* Peer Ballots Received */}
                              <div className="flex flex-col gap-1.5">
                                <span className="font-medium text-sm">Peer tokens received</span>
                                {peerFeedbackReceived.map((pf) => (
                                  <div key={pf.reviewerName} className="flex flex-col">
                                    <span className="num font-medium">
                                      From {pf.reviewerName}: {pf.tokens} tokens
                                    </span>
                                    {pf.justification && (
                                      <span style={{ color: 'var(--color-ink-2)' }}>
                                        “{pf.justification}”
                                      </span>
                                    )}
                                  </div>
                                ))}
                              </div>

                              {/* Quiz Record */}
                              <div className="flex flex-col gap-1.5">
                                <span className="font-medium text-sm">Comprehension record</span>
                                {quizRecord ? (
                                  <>
                                    <p className="num">
                                      {quizRecord.elapsedSeconds}s elapsed, {quizRecord.cpm} CPM,{' '}
                                      {quizRecord.pasteAttempts} paste blocked
                                    </p>
                                    <p style={{ color: 'var(--color-ink-2)' }}>
                                      {quizRecord.failureReason ?? quizRecord.answers.q1}
                                    </p>
                                  </>
                                ) : (
                                  <p style={{ color: 'var(--color-muted)' }}>
                                    Gate attempt pending completion.
                                  </p>
                                )}
                              </div>
                            </div>

                            {/* Supporting Proof Artifacts Attached by This Student */}
                            <div
                              className="flex flex-col gap-2 pt-4 text-xs"
                              style={{ borderTop: 'var(--rule-hair) solid var(--color-rule)' }}
                            >
                              <span className="font-medium text-sm">
                                Supporting proof artifacts ({memberArtifacts.length})
                              </span>
                              {memberArtifacts.length > 0 ? (
                                <div className="flex flex-col gap-1.5">
                                  {memberArtifacts.map((art) => (
                                    <div
                                      key={art.id}
                                      className="flex flex-wrap items-baseline justify-between gap-2"
                                    >
                                      <span className="font-medium">
                                        [{art.chapterId.toUpperCase()}] {art.title}
                                      </span>
                                      <span className="num" style={{ color: 'var(--color-muted)' }}>
                                        {art.kind === 'FILE'
                                          ? `${art.fileName ?? 'file'} (${art.fileSizeLabel ?? 'local'})`
                                          : art.url}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <p style={{ color: 'var(--color-muted)' }}>
                                  No supporting files or external links attached by this student.
                                </p>
                              )}
                            </div>

                            {/* Lecturer Human-in-the-Loop Override Control */}
                            <div
                              className="flex flex-wrap items-end gap-3 pt-4"
                              style={{ borderTop: 'var(--rule-hair) solid var(--color-rule)' }}
                            >
                              <div className="flex flex-col gap-1">
                                <label
                                  htmlFor={`ovr-score-${item.member.id}`}
                                  className="text-xs font-medium"
                                >
                                  Lecturer override score (0 to 100)
                                </label>
                                <input
                                  id={`ovr-score-${item.member.id}`}
                                  type="number"
                                  min={0}
                                  max={100}
                                  value={overrideScoreInput}
                                  onChange={(e) => setOverrideScoreInput(Number(e.target.value))}
                                  className="field-input num text-sm"
                                  style={{ width: '8rem' }}
                                />
                              </div>

                              <div className="flex-1 min-w-[200px] flex flex-col gap-1">
                                <label
                                  htmlFor={`ovr-reason-${item.member.id}`}
                                  className="text-xs font-medium"
                                >
                                  Override rationale (recorded in SHA-256 log)
                                </label>
                                <input
                                  id={`ovr-reason-${item.member.id}`}
                                  type="text"
                                  value={overrideReasonInput}
                                  onChange={(e) => setOverrideReasonInput(e.target.value)}
                                  placeholder="Example: Verified oral defense or documented medical excuse"
                                  className="field-input text-sm"
                                />
                              </div>

                              <button
                                type="button"
                                onClick={() =>
                                  setGradeOverride(
                                    item.member.id,
                                    overrideScoreInput,
                                    overrideReasonInput
                                  )
                                }
                                className="btn-primary whitespace-nowrap"
                              >
                                Apply override
                              </button>

                              {item.override && (
                                <button
                                  type="button"
                                  onClick={() => clearGradeOverride(item.member.id)}
                                  className="btn-secondary whitespace-nowrap"
                                >
                                  Clear override
                                </button>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Ruled Score Divergence Scale with Vertical Dashed Baseline */}
        <section
          aria-label="Score differentiation scale"
          className="paper-well flex flex-col gap-4"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-sm font-medium">
              Individual final score relative to group baseline ({groupBaseScore} pts)
            </h3>
            <span
              className="inline-flex items-center gap-2 text-xs"
              style={{ color: 'var(--color-muted)' }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: '18px',
                  borderTop: 'var(--rule-ink) dashed var(--color-rule-ink)',
                  display: 'inline-block',
                }}
              />
              <span>Group baseline ({groupBaseScore})</span>
            </span>
          </div>

          <div className="flex flex-col gap-3">
            {activeBreakdowns.map((item) => {
              const delta = item.deltaFromBase;
              return (
                <div key={item.member.id} className="flex flex-col gap-1">
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="font-medium">
                      {item.member.name}
                      {item.override ? ' (Lecturer override)' : ''}
                    </span>
                    <span
                      className="num text-xs font-medium"
                      style={{
                        color: delta >= 0 ? 'var(--color-accent)' : 'var(--color-error)',
                      }}
                    >
                      {item.finalScore} pts ({delta >= 0 ? `+${delta}` : delta})
                    </span>
                  </div>
                  <div className="scale-track">
                    <div
                      className={`scale-fill ${delta >= 0 ? 'scale-fill--positive' : 'scale-fill--negative'
                        }`}
                      style={{ width: `${item.finalScore}%` }}
                    />
                    <div
                      aria-hidden="true"
                      className="scale-baseline"
                      style={{ left: `${groupBaseScore}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {andiRow && dodiRow && (
            <p className="text-xs" style={{ color: 'var(--color-ink-2)' }}>
              At base score {groupBaseScore}, {andiRow.member.shortName} earns {andiRow.finalScore} (
              {andiRow.multiplier.toFixed(2)}x), while {dodiRow.member.shortName} receives{' '}
              {dodiRow.finalScore} ({dodiRow.multiplier.toFixed(2)}x, {dodiRow.deltaFromBase} pts)
              due to {isShowingPostTakeover ? 'forfeited Ch. 3 milestone credit, ' : ''}
              {dodiRow.textSurvivalPct}% text survival, and a failed comprehension gate.
            </p>
          )}
        </section>

        {/* Verification Footer: Formula + Clickable Vector QR Code */}
        <div
          className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 items-center"
          style={{ borderTop: 'var(--rule-hair) solid var(--color-rule)' }}
        >
          <div className="md:col-span-2 flex flex-col gap-1.5 text-xs">
            <span className="font-medium text-sm">Deterministic multiplier formula</span>
            <p className="num" style={{ color: 'var(--color-accent)' }}>
              C_i = {activePreset.milestone.toFixed(2)} W_i +{' '}
              {activePreset.textSurvival.toFixed(2)} S_i + {activePreset.peerTokens.toFixed(2)} P_i,
              M_base = 0.75 + 0.25 (C_i / 25)
            </p>
            <p style={{ color: 'var(--color-muted)' }}>
              Penalties: failed quiz (-0.15), dump anomaly (-0.03). Multipliers clamp to [0.50x, 1.08x]; final scores cap at 100.
            </p>
            <p
              className="num inline-flex items-center gap-1.5 pt-1"
              style={{ color: 'var(--color-success)' }}
            >
              <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span title={`SHA-256 chain head: ${latestChainHash}`}>
                Ledger chain head: SHA-256 {formatShortHash(latestChainHash)}
              </span>
            </p>
          </div>

          <Link
            href={`/verify/${receiptId}`}
            className="paper-well flex items-center gap-3"
            style={{ padding: 'var(--space-sm)', textDecoration: 'none' }}
            title="Open live SHA-256 receipt chain verification page"
          >
            <svg
              viewBox={`0 0 ${qrMatrix.length + 2} ${qrMatrix.length + 2}`}
              role="img"
              aria-label={`Verification QR code for receipt ${receiptId}`}
              style={{
                width: '72px',
                height: '72px',
                flexShrink: 0,
                border: 'var(--rule-hair) solid var(--color-rule-ink)',
              }}
            >
              <rect
                x={0}
                y={0}
                width={qrMatrix.length + 2}
                height={qrMatrix.length + 2}
                fill="var(--color-paper)"
              />
              {qrMatrix.map((row, r) =>
                row.map((filled, c) =>
                  filled ? (
                    <rect
                      key={`${r}-${c}`}
                      x={c + 1}
                      y={r + 1}
                      width={1}
                      height={1}
                      fill="var(--color-ink)"
                    />
                  ) : null
                )
              )}
            </svg>
            <div className="flex flex-col gap-0.5 min-w-0">
              <span className="text-xs font-medium">Open verification page</span>
              <span className="num text-xs truncate" style={{ color: 'var(--color-accent)' }}>
                /verify/{receiptId}
              </span>
              <span className="text-xs" style={{ color: 'var(--color-muted)' }}>
                Click to inspect SHA-256 chain (remote DB on Final Day)
              </span>
            </div>
          </Link>
        </div>
      </article>

      {/* Screen-Only Metric Validity Calibration & Edge-Case Stress Test Register */}
      <section
        aria-label="Metric validity calibration stress tests"
        className="no-print flex flex-col gap-4"
      >
        <div className="section-bar">
          <div className="flex flex-col gap-1">
            <h2 className="section-heading">
              Metric validity calibration (4 edge-case stress tests)
            </h2>
            <p className="section-caption">
              Deterministic simulations computed live at Group Base Score {groupBaseScore} to test fairness across real student work patterns.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowStressTests((v) => !v)}
            className="btn-link whitespace-nowrap"
          >
            {showStressTests ? 'Hide register' : 'Show register'}
          </button>
        </div>

        {showStressTests && (
          <div className="ledger-table-wrap">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Scenario</th>
                  <th>Subject (W / S / P)</th>
                  <th>Preset</th>
                  <th>Multiplier</th>
                  <th>Final score</th>
                  <th>Calibration outcome</th>
                </tr>
              </thead>
              <tbody>
                {stressTests.map((sc) => (
                  <tr key={sc.id}>
                    <td>
                      <div className="flex flex-col gap-0.5">
                        <span className="font-medium">{sc.title}</span>
                        <span className="text-xs" style={{ color: 'var(--color-muted)' }}>
                          {sc.concernAddressed}
                        </span>
                      </div>
                    </td>
                    <td className="num text-xs">
                      <div className="flex flex-col">
                        <span>{sc.focusMemberName}</span>
                        <span style={{ color: 'var(--color-muted)' }}>
                          {sc.focusMilestonePct}% / {sc.focusSurvivalPct}% / {sc.focusPeerPct}%
                        </span>
                      </div>
                    </td>
                    <td className="text-xs whitespace-nowrap">
                      {WEIGHT_PRESETS[sc.presetId].shortLabel}
                    </td>
                    <td className="num font-medium">{sc.focusMultiplier.toFixed(2)}x</td>
                    <td
                      className="num font-medium"
                      style={{
                        color:
                          sc.focusFinalScore >= groupBaseScore
                            ? 'var(--color-accent)'
                            : 'var(--color-error)',
                      }}
                    >
                      {sc.focusFinalScore} / 100
                    </td>
                    <td className="text-xs" style={{ color: 'var(--color-ink-2)' }}>
                      {sc.verdict}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
