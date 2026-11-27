'use client';

import React, { useState, useEffect } from 'react';
import { useLedger } from '@/context/LedgerContext';
import { formatShortHash } from '@/lib/auditHash';
import type { MilestoneStatus } from '@/types/ledger';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Lock,
  Plus,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';

export default function MilestonesView() {
  const {
    activeRole,
    activeMember,
    members,
    milestones,
    activityLogs,
    executeTaskTakeover,
    addMilestone,
    updateMilestone,
    deleteMilestone,
    normalizeMilestoneWeights,
    setCurrentView,
  } = useLedger();

  const [pendingMilestoneId, setPendingMilestoneId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Add Milestone form state
  const [newCode, setNewCode] = useState('Ch. 5');
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newWeight, setNewWeight] = useState(15);
  const [newAssignee, setNewAssignee] = useState('citra');
  const [newDue, setNewDue] = useState('Nov 28, 2026');

  // Inline Edit state
  const [editWeight, setEditWeight] = useState<number>(20);
  const [editAssignee, setEditAssignee] = useState<string>('andi');
  const [editStatus, setEditStatus] = useState<MilestoneStatus>('IN_PROGRESS');

  const overdueCount = milestones.filter((m) => m.status === 'OVERDUE').length;
  const takeoverCount = milestones.filter((m) => m.status === 'TAKEN_OVER').length;
  const totalWeight = milestones.reduce((acc, m) => acc + m.weightPct, 0);
  const weightBalanced = totalWeight === 100;

  const pendingMilestone = milestones.find((m) => m.id === pendingMilestoneId) ?? null;

  const getMemberName = (memberId: string): string => {
    const member = members.find((m) => m.id === memberId);
    if (!member) return memberId;
    return member.role === 'LEADER' ? `${member.name} (Leader)` : member.name;
  };

  useEffect(() => {
    if (!pendingMilestoneId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPendingMilestoneId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingMilestoneId]);

  const handleConfirmTakeover = () => {
    if (!pendingMilestoneId) return;
    executeTaskTakeover(pendingMilestoneId);
    setPendingMilestoneId(null);
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    addMilestone({
      chapterCode: newCode,
      title: newTitle,
      description: newDesc,
      weightPct: newWeight,
      assigneeId: newAssignee,
      dueDateLabel: newDue,
    });
    setNewCode(`Ch. ${milestones.length + 2}`);
    setNewTitle('');
    setNewDesc('');
    setNewWeight(10);
    setShowAddForm(false);
  };

  const startEditing = (ms: (typeof milestones)[number]) => {
    setEditingId(ms.id);
    setEditWeight(ms.weightPct);
    setEditAssignee(ms.assigneeId);
    setEditStatus(ms.status);
  };

  const saveEdit = (milestoneId: string) => {
    updateMilestone(milestoneId, {
      weightPct: editWeight,
      assigneeId: editAssignee,
      status: editStatus,
    });
    setEditingId(null);
  };

  return (
    <div className="view-stack">
      {/* View Header */}
      <div className="view-head">
        <div className="view-head-copy">
          <h1>Milestones and task takeover</h1>
          <p className="view-subtitle">
            Create weighted chapter contracts, update progress, and reclaim overdue tasks formally with SHA-256 credit transfer logs.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="btn-primary whitespace-nowrap"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{showAddForm ? 'Close form' : 'Add milestone'}</span>
        </button>
      </div>

      {/* Unbalanced Weight Warning Strip */}
      {!weightBalanced && (
        <div className="paper-well--warning flex flex-wrap items-center justify-between gap-3 text-sm">
          <span>
            Total milestone weight is currently <strong className="num">{totalWeight}%</strong> (recommended contract sum is 100%).
          </span>
          <button
            type="button"
            onClick={normalizeMilestoneWeights}
            className="btn-link whitespace-nowrap"
          >
            Normalize to 100%
          </button>
        </div>
      )}

      {/* Collapsible Add Milestone Form */}
      {showAddForm && (
        <form onSubmit={handleAddSubmit} className="paper-well flex flex-col gap-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="section-heading">New chapter milestone</h2>
            <span className="text-xs" style={{ color: 'var(--color-muted)' }}>
              Logged immediately in the SHA-256 activity trail
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="flex flex-col gap-1">
              <label htmlFor="ms-code" className="text-xs font-medium">
                Chapter code
              </label>
              <input
                id="ms-code"
                type="text"
                required
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                className="field-input text-sm"
              />
            </div>

            <div className="flex flex-col gap-1 sm:col-span-2">
              <label htmlFor="ms-title" className="text-xs font-medium">
                Milestone title
              </label>
              <input
                id="ms-title"
                type="text"
                required
                placeholder="Example: Appendix and Deployment Guide"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="field-input text-sm"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="ms-weight" className="text-xs font-medium">
                Weight (%)
              </label>
              <input
                id="ms-weight"
                type="number"
                min={1}
                max={100}
                required
                value={newWeight}
                onChange={(e) => setNewWeight(Number(e.target.value))}
                className="field-input num text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="flex flex-col gap-1">
              <label htmlFor="ms-assignee" className="text-xs font-medium">
                Assignee
              </label>
              <select
                id="ms-assignee"
                value={newAssignee}
                onChange={(e) => setNewAssignee(e.target.value)}
                className="field-select text-sm"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="ms-due" className="text-xs font-medium">
                Due date
              </label>
              <input
                id="ms-due"
                type="text"
                value={newDue}
                onChange={(e) => setNewDue(e.target.value)}
                className="field-input text-sm"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="ms-desc" className="text-xs font-medium">
                Scope summary
              </label>
              <input
                id="ms-desc"
                type="text"
                placeholder="Key deliverable expectations"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                className="field-input text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className="btn-primary whitespace-nowrap">
              Save milestone
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="btn-secondary whitespace-nowrap"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Ruled Stat Strip */}
      <section aria-label="Milestone summary figures" className="stat-strip">
        <div className="stat-cell">
          <span className="stat-label">Total milestones</span>
          <span className="stat-figure">{milestones.length}</span>
          <span className="stat-note">Active deliverables</span>
        </div>

        <div className="stat-cell">
          <span className="stat-label">Assigned weight</span>
          <span className={`stat-figure ${!weightBalanced ? 'stat-figure--alert' : ''}`}>
            {totalWeight}%
          </span>
          <span className={`stat-note ${weightBalanced ? 'stat-note--ok' : 'stat-note--alert'}`}>
            {weightBalanced ? 'Contract balanced' : 'Needs normalization'}
          </span>
        </div>

        <div className="stat-cell">
          <span className="stat-label">Overdue alerts</span>
          <span className={`stat-figure ${overdueCount > 0 ? 'stat-figure--alert' : ''}`}>
            {overdueCount}
          </span>
          <span
            className={`stat-note ${
              overdueCount > 0 ? 'stat-note--alert' : 'stat-note--ok'
            }`}
          >
            {overdueCount > 0 ? 'Eligible for peer takeover' : 'All deadlines resolved'}
          </span>
        </div>

        <div className="stat-cell">
          <span className="stat-label">Formal takeovers</span>
          <span className="stat-figure stat-figure--accent">{takeoverCount}</span>
          <span className="stat-note">
            {takeoverCount > 0 ? 'Recorded in SHA-256 chain' : 'None claimed yet'}
          </span>
        </div>
      </section>

      {/* Weighted Milestone Register */}
      <section aria-label="Weighted chapter milestones" className="flex flex-col gap-4">
        <div className="section-bar">
          <h2 className="section-heading">Chapter contract register</h2>
          <span className="section-caption">
            Click Edit to adjust weight or status, or trigger Task Takeover on any overdue chapter.
          </span>
        </div>

        <div className="milestone-grid">
          {milestones.map((ms) => {
            const isOverdue = ms.status === 'OVERDUE';
            const isTakenOver = ms.status === 'TAKEN_OVER';
            const isCompleted = ms.status === 'COMPLETED';
            const isEditing = editingId === ms.id;
            const canCurrentUserClaim =
              isOverdue && activeRole !== 'lecturer' && activeMember?.id !== ms.assigneeId;

            return (
              <article
                key={ms.id}
                className={`milestone-item ${
                  isOverdue
                    ? 'milestone-item--overdue'
                    : isTakenOver
                    ? 'milestone-item--taken'
                    : ''
                }`}
              >
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="status-tag num">{ms.weightPct}% weight</span>

                      {isCompleted && (
                        <span className="status-tag status-tag--success">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Completed
                        </span>
                      )}

                      {isOverdue && (
                        <span className="status-tag status-tag--danger">
                          <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                          Overdue
                        </span>
                      )}

                      {isTakenOver && (
                        <span className="status-tag status-tag--accent">
                          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                          Taken over
                        </span>
                      )}

                      {ms.status === 'IN_PROGRESS' && (
                        <span className="status-tag">
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          In progress
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="num text-xs" style={{ color: 'var(--color-muted)' }}>
                        {ms.chapterCode}
                      </span>
                      <button
                        type="button"
                        onClick={() => (isEditing ? setEditingId(null) : startEditing(ms))}
                        aria-label={`Edit ${ms.chapterCode}`}
                        className="btn-link"
                        style={{ minHeight: '28px', fontSize: 'var(--text-xs)' }}
                      >
                        <Pencil className="w-3 h-3" aria-hidden="true" />
                        <span>{isEditing ? 'Cancel' : 'Edit'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <h3 className="text-base font-medium">
                      {ms.chapterCode} {ms.title}
                    </h3>
                    <p className="text-sm" style={{ color: 'var(--color-ink-2)' }}>
                      {ms.description}
                    </p>
                  </div>

                  {/* Inline Edit Panel */}
                  {isEditing && (
                    <div
                      className="flex flex-col gap-3 pt-3"
                      style={{ borderTop: 'var(--rule-hair) solid var(--color-rule)' }}
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <div className="flex flex-col gap-1">
                          <label htmlFor={`edit-w-${ms.id}`} className="text-xs">
                            Weight (%)
                          </label>
                          <input
                            id={`edit-w-${ms.id}`}
                            type="number"
                            min={0}
                            max={100}
                            value={editWeight}
                            onChange={(e) => setEditWeight(Number(e.target.value))}
                            className="field-input num text-xs"
                          />
                        </div>

                        <div className="flex flex-col gap-1">
                          <label htmlFor={`edit-a-${ms.id}`} className="text-xs">
                            Assignee
                          </label>
                          <select
                            id={`edit-a-${ms.id}`}
                            value={editAssignee}
                            onChange={(e) => setEditAssignee(e.target.value)}
                            className="field-select text-xs"
                          >
                            {members.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.shortName}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="flex flex-col gap-1">
                          <label htmlFor={`edit-s-${ms.id}`} className="text-xs">
                            Status
                          </label>
                          <select
                            id={`edit-s-${ms.id}`}
                            value={editStatus}
                            onChange={(e) => setEditStatus(e.target.value as MilestoneStatus)}
                            className="field-select text-xs"
                          >
                            <option value="IN_PROGRESS">In progress</option>
                            <option value="COMPLETED">Completed</option>
                            <option value="OVERDUE">Overdue (claimable)</option>
                          </select>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => saveEdit(ms.id)}
                          className="btn-primary whitespace-nowrap"
                          style={{ minHeight: '34px' }}
                        >
                          Save changes
                        </button>
                        {milestones.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              deleteMilestone(ms.id);
                              setEditingId(null);
                            }}
                            className="btn-link whitespace-nowrap"
                            style={{ color: 'var(--color-error)', fontSize: 'var(--text-xs)' }}
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Remove</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div
                  className="flex flex-col gap-3 pt-3"
                  style={{ borderTop: 'var(--rule-hair) solid var(--color-rule)' }}
                >
                  <dl className="flex flex-wrap items-baseline justify-between gap-2 m-0 text-sm">
                    <div className="flex items-baseline gap-2">
                      <dt className="text-xs" style={{ color: 'var(--color-muted)' }}>
                        Assignee
                      </dt>
                      <dd className="m-0 font-medium">{getMemberName(ms.assigneeId)}</dd>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <dt className="text-xs" style={{ color: 'var(--color-muted)' }}>
                        Due
                      </dt>
                      <dd
                        className="m-0 num text-xs"
                        style={{
                          color: isOverdue
                            ? 'var(--color-error)'
                            : isTakenOver
                            ? 'var(--color-accent)'
                            : 'var(--color-ink-2)',
                        }}
                      >
                        {ms.dueDateLabel}
                      </dd>
                    </div>
                  </dl>

                  {/* Quick Lifecycle Actions */}
                  {ms.status === 'IN_PROGRESS' && !isEditing && (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => updateMilestone(ms.id, { status: 'COMPLETED' })}
                        className="btn-secondary whitespace-nowrap"
                        style={{ minHeight: '34px' }}
                      >
                        Mark completed
                      </button>
                      <button
                        type="button"
                        onClick={() => updateMilestone(ms.id, { status: 'OVERDUE' })}
                        className="btn-link whitespace-nowrap"
                        style={{ fontSize: 'var(--text-xs)', color: 'var(--color-muted)' }}
                      >
                        Simulate overdue
                      </button>
                    </div>
                  )}

                  {isOverdue && (
                    <div className="flex flex-col gap-2">
                      {canCurrentUserClaim ? (
                        <>
                          <button
                            type="button"
                            onClick={() => setPendingMilestoneId(ms.id)}
                            className="btn-danger w-full whitespace-nowrap"
                          >
                            Claim takeover (+{ms.weightPct}%)
                          </button>
                          <p className="text-xs" style={{ color: 'var(--color-error)' }}>
                            Reassigns +{ms.weightPct}% credit to {activeMember?.shortName ?? 'Andi'} and seals a SHA-256 entry.
                          </p>
                        </>
                      ) : (
                        <p className="text-xs" style={{ color: 'var(--color-error)' }}>
                          {activeRole === 'lecturer'
                            ? 'Switch to a teammate role above to execute peer takeover.'
                            : 'Overdue task owned by your account. Switch to a teammate to claim takeover, or mark completed via Edit.'}
                        </p>
                      )}
                    </div>
                  )}

                  {isTakenOver && (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span style={{ color: 'var(--color-accent)' }}>
                        {ms.takenOverSummary}
                      </span>
                      <button
                        type="button"
                        onClick={() => setCurrentView('receipt')}
                        className="btn-link whitespace-nowrap"
                      >
                        Inspect receipt
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Immutable Activity Log Table */}
      <section aria-label="Immutable activity log" className="flex flex-col gap-4">
        <div className="section-bar">
          <div className="flex flex-col gap-1">
            <h2 className="section-heading">Immutable activity log</h2>
            <p className="section-caption">
              Chained SHA-256 event hashes recording every contract edit, draft review, and formal credit transfer.
            </p>
          </div>
          <span className="status-tag status-tag--success">
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            SHA-256 chain ({activityLogs.length} entries)
          </span>
        </div>

        <div className="ledger-table-wrap">
          <table className="ledger-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Event</th>
                <th>Actor</th>
                <th>Outcome</th>
                <th>Block hash</th>
              </tr>
            </thead>
            <tbody>
              {activityLogs.map((log) => (
                <tr key={log.id}>
                  <td className="num text-xs whitespace-nowrap">{log.timestampLabel}</td>
                  <td className="font-medium">{log.title}</td>
                  <td style={{ color: 'var(--color-ink-2)' }}>{log.initiatorName}</td>
                  <td>
                    <span
                      className={`status-tag ${
                        log.eventType === 'OVERDUE_ALERT' || log.eventType === 'COMPREHENSION_FAIL'
                          ? 'status-tag--danger'
                          : log.eventType === 'TASK_TAKEOVER' ||
                            log.eventType === 'LECTURER_OVERRIDE'
                          ? 'status-tag--accent'
                          : 'status-tag--success'
                      }`}
                    >
                      {log.outcomeLabel}
                    </span>
                  </td>
                  <td className="num text-xs" style={{ color: 'var(--color-muted)' }}>
                    <span title={`Full SHA-256 digest: ${log.hash}`}>
                      {formatShortHash(log.hash)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Confirmation Modal */}
      {pendingMilestone && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="takeover-dialog-title"
          className="modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPendingMilestoneId(null);
          }}
        >
          <div className="modal-sheet">
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-col gap-1">
                <h3 id="takeover-dialog-title" className="text-lg font-medium">
                  Confirm formal task takeover
                </h3>
                <p className="text-sm" style={{ color: 'var(--color-muted)' }}>
                  Layer 1 credit transfer protocol
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPendingMilestoneId(null)}
                aria-label="Close confirmation dialog"
                className="btn-secondary"
                style={{ minHeight: '36px', paddingInline: 'var(--space-xs)' }}
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <dl
              className="paper-well flex flex-col gap-3 m-0 text-sm"
              style={{ padding: 'var(--space-md)' }}
            >
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-xs" style={{ color: 'var(--color-muted)' }}>
                  Target milestone
                </dt>
                <dd className="m-0 font-medium text-right">
                  {pendingMilestone.chapterCode} {pendingMilestone.title}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-xs" style={{ color: 'var(--color-muted)' }}>
                  Original assignee
                </dt>
                <dd className="m-0 font-medium" style={{ color: 'var(--color-error)' }}>
                  {getMemberName(pendingMilestone.assigneeId)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-xs" style={{ color: 'var(--color-muted)' }}>
                  New assignee
                </dt>
                <dd className="m-0 font-medium" style={{ color: 'var(--color-accent)' }}>
                  {activeMember ? getMemberName(activeMember.id) : 'Andi Pratama (Leader)'}
                </dd>
              </div>
              <div
                className="flex items-baseline justify-between gap-4 pt-2"
                style={{ borderTop: 'var(--rule-hair) solid var(--color-rule)' }}
              >
                <dt className="text-xs font-medium">Weight transferred</dt>
                <dd className="m-0 num font-medium" style={{ color: 'var(--color-accent)' }}>
                  +{pendingMilestone.weightPct}%
                </dd>
              </div>
            </dl>

            <p className="text-sm" style={{ color: 'var(--color-ink-2)' }}>
              This action is permanently recorded in the Immutable Activity Log and immediately recalculates the Lecturer Grading Multiplier.
            </p>

            <div className="flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setPendingMilestoneId(null)}
                className="btn-secondary whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmTakeover}
                className="btn-danger whitespace-nowrap"
              >
                Confirm claim (+{pendingMilestone.weightPct}%)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
