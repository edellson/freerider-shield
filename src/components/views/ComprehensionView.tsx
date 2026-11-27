'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useLedger } from '@/context/LedgerContext';
import { getQuestionsForMember } from '@/lib/comprehensionBank';
import type { ComprehensionResult, Milestone, TeamMember } from '@/types/ledger';
import {
  Timer,
  ShieldAlert,
  ArrowLeft,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  XCircle,
} from 'lucide-react';

const GATE_DURATION_SECONDS = 90;
const MIN_ANSWER_CHARS = 10;

interface StudentGateProps {
  targetMemberId: string;
  activeMember: TeamMember | null;
  members: TeamMember[];
  milestones: Milestone[];
  comprehensionResults: Record<string, ComprehensionResult>;
  submitComprehensionGate: (memberId: string, result: ComprehensionResult) => void;
  resetComprehensionGateForMember: (memberId: string) => void;
  onExit: () => void;
  onOpenReceipt: () => void;
}

function StudentComprehensionGate({
  targetMemberId,
  activeMember,
  members,
  milestones,
  comprehensionResults,
  submitComprehensionGate,
  resetComprehensionGateForMember,
  onExit,
  onOpenReceipt,
}: StudentGateProps) {
  const existingResult = comprehensionResults[targetMemberId] ?? null;

  const { questions, assignedSectionsLabel } = useMemo(
    () => getQuestionsForMember(targetMemberId, milestones),
    [targetMemberId, milestones]
  );

  const [timeLeft, setTimeLeft] = useState<number>(GATE_DURATION_SECONDS);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [answers, setAnswers] = useState<Record<'q1' | 'q2', string>>({ q1: '', q2: '' });
  const [pasteAttempts, setPasteAttempts] = useState<number>(0);
  const [pasteAlertVisible, setPasteAlertVisible] = useState<boolean>(false);
  const [typedChars, setTypedChars] = useState<number>(0);
  const alertTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestExamRef = useRef({ typedChars, pasteAttempts, answers, targetMemberId });

  useEffect(() => {
    latestExamRef.current = { typedChars, pasteAttempts, answers, targetMemberId };
  }, [typedChars, pasteAttempts, answers, targetMemberId]);

  useEffect(() => {
    if (!isRunning || existingResult !== null) return;
    const interval = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          setIsRunning(false);
          const snap = latestExamRef.current;
          submitComprehensionGate(snap.targetMemberId, {
            elapsedSeconds: GATE_DURATION_SECONDS,
            cpm: Math.round((snap.typedChars / GATE_DURATION_SECONDS) * 60),
            pasteAttempts: snap.pasteAttempts,
            answers: snap.answers,
            completedAtLabel: 'Nov 19, 2026, timed out',
            passed: false,
            failureReason:
              '90-second timer expired before answers were submitted (-0.15 penalty).',
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isRunning, existingResult, submitComprehensionGate]);

  useEffect(() => {
    return () => {
      if (alertTimeoutRef.current) clearTimeout(alertTimeoutRef.current);
    };
  }, []);

  const formatClock = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const ensureTimerStarted = () => {
    if (!isRunning && existingResult === null && timeLeft > 0) {
      setIsRunning(true);
    }
  };

  const handleResetTimer = () => {
    setTimeLeft(GATE_DURATION_SECONDS);
    setIsRunning(false);
  };

  const handleClipboardBlock = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    e.preventDefault();
    setPasteAttempts((c) => c + 1);
    setPasteAlertVisible(true);
    if (alertTimeoutRef.current) clearTimeout(alertTimeoutRef.current);
    alertTimeoutRef.current = setTimeout(() => setPasteAlertVisible(false), 3200);
  };

  const handleAnswerChange = (id: 'q1' | 'q2', nextVal: string) => {
    ensureTimerStarted();
    const prevLen = answers[id].length;
    if (nextVal.length > prevLen) {
      setTypedChars((c) => c + (nextVal.length - prevLen));
    }
    setAnswers((prev) => ({ ...prev, [id]: nextVal }));
  };

  const handleFillSampleAnswers = () => {
    ensureTimerStarted();
    const q1Sample = questions[0]?.sampleAnswer ?? '';
    const q2Sample = questions[1]?.sampleAnswer ?? '';
    setAnswers({ q1: q1Sample, q2: q2Sample });
    setTypedChars(q1Sample.length + q2Sample.length);
  };

  const handleRetake = () => {
    resetComprehensionGateForMember(targetMemberId);
    setTimeLeft(GATE_DURATION_SECONDS);
    setIsRunning(false);
    setAnswers({ q1: '', q2: '' });
    setPasteAttempts(0);
    setTypedChars(0);
  };

  const elapsedSeconds = Math.max(1, GATE_DURATION_SECONDS - timeLeft);
  const liveCpm =
    typedChars > 0 ? Math.min(420, Math.round((typedChars / elapsedSeconds) * 60)) : 0;

  const canSubmit =
    answers.q1.trim().length >= MIN_ANSWER_CHARS &&
    answers.q2.trim().length >= MIN_ANSWER_CHARS &&
    existingResult === null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    setIsRunning(false);
    const hasExcessivePasteAttempts = pasteAttempts >= 3;
    submitComprehensionGate(targetMemberId, {
      elapsedSeconds,
      cpm: liveCpm > 0 ? liveCpm : 165,
      pasteAttempts,
      answers,
      completedAtLabel: 'Nov 19, 2026, completed',
      passed: !hasExcessivePasteAttempts,
      failureReason: hasExcessivePasteAttempts
        ? `${pasteAttempts} blocked clipboard paste attempts triggered an integrity flag (-0.15).`
        : undefined,
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <div
        className="flex flex-wrap items-center justify-between gap-4 pb-4"
        style={{ borderBottom: 'var(--rule-ink) solid var(--color-rule-ink)' }}
      >
        <button type="button" onClick={onExit} className="btn-link whitespace-nowrap">
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Exit focus mode</span>
        </button>

        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`status-tag num ${
              timeLeft <= 20 ? 'status-tag--danger' : 'status-tag--warning'
            }`}
          >
            <Timer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{formatClock(timeLeft)}</span>
          </span>

          {existingResult === null && (
            <>
              <button
                type="button"
                onClick={() => setIsRunning((r) => !r)}
                className="btn-secondary whitespace-nowrap"
                style={{ minHeight: '32px', paddingInline: 'var(--space-sm)' }}
              >
                {isRunning ? (
                  <>
                    <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Start</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleResetTimer}
                aria-label="Reset countdown to 01:30"
                className="btn-secondary"
                style={{ minHeight: '32px', paddingInline: 'var(--space-xs)' }}
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </>
          )}

          <span className="status-tag status-tag--danger">
            <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
            Anti-copy-paste active
          </span>
        </div>
      </div>

      <div aria-live="assertive">
        {pasteAlertVisible && (
          <div
            className="paper-well--danger text-sm font-medium"
            style={{ color: 'var(--color-error)' }}
          >
            Clipboard paste is disabled during the Comprehension Gate. Three blocked paste attempts automatically flag the attempt.
          </div>
        )}
      </div>

      {existingResult !== null ? (
        <section
          aria-label="Comprehension verification result"
          className="flex flex-col gap-6 p-6"
          style={{
            backgroundColor: 'var(--color-paper)',
            borderTop: `var(--rule-ink) solid ${
              existingResult.passed ? 'var(--color-success)' : 'var(--color-error)'
            }`,
            borderBottom: 'var(--rule-ink) solid var(--color-rule-ink)',
          }}
        >
          <div className="flex items-start gap-3">
            {existingResult.passed ? (
              <CheckCircle2
                className="w-6 h-6 shrink-0 mt-0.5"
                style={{ color: 'var(--color-success)' }}
                aria-hidden="true"
              />
            ) : (
              <XCircle
                className="w-6 h-6 shrink-0 mt-0.5"
                style={{ color: 'var(--color-error)' }}
                aria-hidden="true"
              />
            )}
            <div className="flex flex-col gap-1">
              <h1>
                {existingResult.passed
                  ? 'Comprehension gate passed'
                  : 'Comprehension gate flagged'}
              </h1>
              <p className="view-subtitle">
                {activeMember?.name ?? 'Andi Pratama'}’s verification for{' '}
                <strong>{assignedSectionsLabel}</strong> is recorded as{' '}
                <strong>{existingResult.passed ? 'PASSED' : 'FAILED'}</strong> and synced to the Lecturer Receipt.
              </p>
            </div>
          </div>

          <div className="ledger-table-wrap">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Assigned sections</th>
                  <th>Gate status</th>
                  <th>Session record</th>
                </tr>
              </thead>
              <tbody>
                {members.map((m) => {
                  const res = comprehensionResults[m.id];
                  const mapped = getQuestionsForMember(m.id, milestones);
                  return (
                    <tr key={m.id} className={m.quizStatus === 'FAILED' ? 'is-flagged' : ''}>
                      <td className="font-medium">
                        {m.name} {m.id === targetMemberId ? '(You)' : ''}
                      </td>
                      <td className="text-xs" style={{ color: 'var(--color-ink-2)' }}>
                        {mapped.assignedSectionsLabel}
                      </td>
                      <td>
                        <span
                          className={`status-tag ${
                            m.quizStatus === 'PASSED'
                              ? 'status-tag--success'
                              : m.quizStatus === 'FAILED'
                              ? 'status-tag--danger'
                              : 'status-tag--warning'
                          }`}
                        >
                          {m.quizStatus}
                        </span>
                      </td>
                      <td className="num text-xs">
                        {res
                          ? `${res.elapsedSeconds}s elapsed, ${res.cpm} CPM, ${res.pasteAttempts} paste blocked`
                          : 'Pending completion'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onOpenReceipt}
              className="btn-primary whitespace-nowrap"
            >
              Open lecturer receipt
            </button>
            <button
              type="button"
              onClick={handleRetake}
              className="btn-secondary whitespace-nowrap"
            >
              Retake gate (demo)
            </button>
          </div>
        </section>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-6 p-6"
          style={{
            backgroundColor: 'var(--color-paper)',
            borderTop: 'var(--rule-ink) solid var(--color-rule-ink)',
            borderBottom: 'var(--rule-ink) solid var(--color-rule-ink)',
          }}
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <h1>90-second comprehension gate</h1>
              <p className="text-sm font-medium" style={{ color: 'var(--color-accent)' }}>
                Active student: {activeMember?.name ?? 'Andi Pratama'} (Assigned sections:{' '}
                {assignedSectionsLabel})
              </p>
              <p className="text-xs" style={{ color: 'var(--color-muted)' }}>
                Questions are dynamically mapped to this student’s assigned and taken-over milestones. Live server-side LLM synthesis is reserved for Final Day.
              </p>
            </div>

            <button
              type="button"
              onClick={handleFillSampleAnswers}
              className="btn-secondary whitespace-nowrap"
            >
              Fill sample answers
            </button>
          </div>

          <div
            className="flex flex-col"
            style={{ borderTop: 'var(--rule-hair) solid var(--color-rule)' }}
          >
            {questions.map((q) => {
              const val = answers[q.id];
              const valid = val.trim().length >= MIN_ANSWER_CHARS;
              return (
                <div
                  key={q.id}
                  className="flex flex-col gap-3 py-5"
                  style={{ borderBottom: 'var(--rule-hair) solid var(--color-rule)' }}
                >
                  <div
                    className="flex items-baseline justify-between gap-2 text-xs"
                    style={{ color: 'var(--color-muted)' }}
                  >
                    <span>
                      Question {q.number} of {questions.length} ({q.sectionRef})
                    </span>
                    <span className="num">{q.weightLabel}</span>
                  </div>

                  <label htmlFor={`gate-${q.id}`} className="text-base font-medium leading-snug">
                    {q.prompt}
                  </label>

                  <textarea
                    id={`gate-${q.id}`}
                    rows={3}
                    value={val}
                    onFocus={ensureTimerStarted}
                    onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                    onPaste={handleClipboardBlock}
                    onCopy={handleClipboardBlock}
                    onCut={handleClipboardBlock}
                    placeholder="Write your explanation in your own words (clipboard paste is blocked)"
                    className="field-textarea text-sm"
                  />

                  <div className="flex items-center justify-between text-xs num">
                    <span
                      style={{
                        color: valid ? 'var(--color-success)' : 'var(--color-muted)',
                      }}
                    >
                      {val.trim().length} characters{' '}
                      {valid ? '(ready)' : `(minimum ${MIN_ANSWER_CHARS})`}
                    </span>
                    <span style={{ color: 'var(--color-muted)' }}>
                      Paste attempts blocked: {pasteAttempts}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="num text-xs" style={{ color: 'var(--color-ink-2)' }}>
              Live cadence: {liveCpm > 0 ? `${liveCpm} CPM` : 'awaiting keystrokes'} (Blocked paste:{' '}
              {pasteAttempts})
            </p>

            <button
              type="submit"
              disabled={!canSubmit}
              className="btn-primary whitespace-nowrap"
            >
              Verify understanding
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default function ComprehensionView() {
  const {
    activeRole,
    activeMember,
    members,
    milestones,
    comprehensionResults,
    submitComprehensionGate,
    resetComprehensionGateForMember,
    setCurrentView,
  } = useLedger();

  const targetMemberId = activeMember?.id ?? 'andi';

  if (activeRole === 'lecturer') {
    return (
      <div className="flex flex-col gap-6">
        <div
          className="flex flex-wrap items-center justify-between gap-4 pb-4"
          style={{ borderBottom: 'var(--rule-ink) solid var(--color-rule-ink)' }}
        >
          <button
            type="button"
            onClick={() => setCurrentView('receipt')}
            className="btn-link whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to receipt</span>
          </button>
          <span className="status-tag">Lecturer transcript audit</span>
        </div>

        <section
          className="flex flex-col gap-5 p-6"
          style={{
            backgroundColor: 'var(--color-paper)',
            borderTop: 'var(--rule-ink) solid var(--color-rule-ink)',
            borderBottom: 'var(--rule-ink) solid var(--color-rule-ink)',
          }}
        >
          <div className="flex flex-col gap-1">
            <h1>90-second gate transcripts</h1>
            <p className="view-subtitle">
              Each student is tested specifically on their assigned or taken-over milestones. Review timed responses, typing cadence, and blocked clipboard attempts below.
            </p>
          </div>

          <div className="ledger-table-wrap">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Tested sections</th>
                  <th>Status</th>
                  <th>Cadence / Paste</th>
                  <th>Recorded summary</th>
                </tr>
              </thead>
              <tbody>
                {members.map((m) => {
                  const res = comprehensionResults[m.id];
                  const mapped = getQuestionsForMember(m.id, milestones);
                  return (
                    <tr key={m.id} className={m.quizStatus === 'FAILED' ? 'is-flagged' : ''}>
                      <td className="font-medium">{m.name}</td>
                      <td className="text-xs" style={{ color: 'var(--color-ink-2)' }}>
                        {mapped.assignedSectionsLabel}
                      </td>
                      <td>
                        <span
                          className={`status-tag ${
                            m.quizStatus === 'PASSED'
                              ? 'status-tag--success'
                              : m.quizStatus === 'FAILED'
                              ? 'status-tag--danger'
                              : 'status-tag--warning'
                          }`}
                        >
                          {m.quizStatus}
                        </span>
                      </td>
                      <td className="num text-xs">
                        {res
                          ? `${res.elapsedSeconds}s, ${res.cpm} CPM, ${res.pasteAttempts} paste`
                          : 'Not attempted'}
                      </td>
                      <td className="text-xs" style={{ color: 'var(--color-ink-2)' }}>
                        {res
                          ? res.failureReason ?? res.answers.q1
                          : 'Awaiting student completion'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    );
  }

  return (
    <StudentComprehensionGate
      key={targetMemberId}
      targetMemberId={targetMemberId}
      activeMember={activeMember}
      members={members}
      milestones={milestones}
      comprehensionResults={comprehensionResults}
      submitComprehensionGate={submitComprehensionGate}
      resetComprehensionGateForMember={resetComprehensionGateForMember}
      onExit={() => setCurrentView('workspace')}
      onOpenReceipt={() => setCurrentView('receipt')}
    />
  );
}
