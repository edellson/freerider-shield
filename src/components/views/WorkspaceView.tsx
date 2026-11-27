'use client';

import React, { useState } from 'react';
import { useLedger } from '@/context/LedgerContext';
import type { AuthorColorKey } from '@/types/ledger';
import { countWords } from '@/lib/textSurvival';
import {
  AlertTriangle,
  GitCompareArrows,
  RotateCcw,
  Pencil,
  Ban,
  Undo2,
  Plus,
} from 'lucide-react';

const AUTHOR_SEGMENT_CLASS: Record<AuthorColorKey, string> = {
  indigo: 'prose-segment--andi',
  emerald: 'prose-segment--budi',
  violet: 'prose-segment--citra',
  rose: 'prose-segment--dodi',
};

const AUTHOR_BAR_CLASS: Record<AuthorColorKey, string> = {
  indigo: 'scale-fill--andi',
  emerald: 'scale-fill--budi',
  violet: 'scale-fill--citra',
  rose: 'scale-fill--dodi',
};

const AUTHOR_INK_VAR: Record<AuthorColorKey, string> = {
  indigo: 'var(--color-author-andi)',
  emerald: 'var(--color-author-budi)',
  violet: 'var(--color-author-citra)',
  rose: 'var(--color-author-dodi)',
};

export default function WorkspaceView() {
  const {
    activeRole,
    activeMember,
    members,
    chapters,
    hasSimulatedDiff,
    toggleRevisionDiff,
    addDraftParagraph,
    editDraftParagraph,
    toggleRejectParagraph,
  } = useLedger();

  const [activeChapterId, setActiveChapterId] = useState<string>('ch3');
  const [showHighlights, setShowHighlights] = useState<boolean>(true);

  // Composer state for publishing new paragraphs
  const [composerText, setComposerText] = useState<string>('');
  const [composerWasPasted, setComposerWasPasted] = useState<boolean>(false);

  // Inline paragraph edit state
  const [editingParaId, setEditingParaId] = useState<string | null>(null);
  const [editDraftText, setEditDraftText] = useState<string>('');

  const activeChapter =
    chapters.find((c) => c.id === activeChapterId) ?? chapters[2] ?? chapters[0];

  const visibleParagraphs = activeChapter.paragraphs.filter(
    (p) => !p.onlyAfterDiff || hasSimulatedDiff
  );

  const rankedMembers = [...members].sort(
    (a, b) => b.textSurvivalPct - a.textSurvivalPct
  );

  const totalSurvivingWords = members.reduce((acc, m) => acc + m.survivingWords, 0);
  const currentChapterWords =
    hasSimulatedDiff && activeChapter.postDiffWordCount
      ? activeChapter.postDiffWordCount
      : activeChapter.baseWordCount;

  const flaggedMembers = members.filter((m) => m.hasAnomalyFlag);
  const composerWords = countWords(composerText);

  const handlePublishParagraph = (e: React.FormEvent) => {
    e.preventDefault();
    if (!composerText.trim()) return;
    addDraftParagraph(activeChapter.id, composerText, composerWasPasted);
    setComposerText('');
    setComposerWasPasted(false);
  };

  const handleComposerPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const pasted = e.clipboardData.getData('text');
    if (countWords(pasted) >= 40) {
      setComposerWasPasted(true);
    }
  };

  const startEditParagraph = (paraId: string, currentContent: string) => {
    setEditingParaId(paraId);
    setEditDraftText(currentContent);
  };

  const handleSaveParagraphEdit = (paraId: string) => {
    if (!editDraftText.trim()) return;
    editDraftParagraph(activeChapter.id, paraId, editDraftText);
    setEditingParaId(null);
    setEditDraftText('');
  };

  return (
    <div className="view-stack">
      {/* View Header */}
      <div className="view-head">
        <div className="view-head-copy">
          <h1>Draft workspace and text survival</h1>
          <p className="view-subtitle">
            Write, edit, or reject chapter paragraphs live. Word-level survival recalculates each author’s surviving share across the ledger.
          </p>
        </div>

        <label className="inline-flex items-center gap-2 text-sm cursor-pointer select-none">
          <input
            type="checkbox"
            checked={showHighlights}
            onChange={(e) => setShowHighlights(e.target.checked)}
            className="w-4 h-4 cursor-pointer"
            style={{ accentColor: 'var(--color-accent)' }}
          />
          <span>Show author color highlights</span>
        </label>
      </div>

      {/* 2-Column Split: Document Editor & Net Text Survival Ledger */}
      <div className="workspace-grid">
        {/* Left: Collaborative Document Editor */}
        <section aria-label="Chapter draft editor" className="flex flex-col gap-5">
          <div role="tablist" aria-label="Report chapters" className="chapter-tabs">
            {chapters.map((chapter) => {
              const selected = chapter.id === activeChapter.id;
              return (
                <button
                  key={chapter.id}
                  role="tab"
                  type="button"
                  aria-selected={selected}
                  onClick={() => {
                    setActiveChapterId(chapter.id);
                    setEditingParaId(null);
                  }}
                  className="chapter-tab"
                >
                  {chapter.tabLabel}
                </button>
              );
            })}
          </div>

          {showHighlights && (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
              <span style={{ color: 'var(--color-muted)' }}>Author ink key</span>
              {members.map((member) => (
                <span key={member.id} className="inline-flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    style={{
                      width: '10px',
                      height: '10px',
                      backgroundColor: AUTHOR_INK_VAR[member.colorKey],
                      display: 'inline-block',
                    }}
                  />
                  <span style={{ color: AUTHOR_INK_VAR[member.colorKey], fontWeight: 500 }}>
                    {member.shortName}
                    {member.role === 'LEADER' ? ' (Leader)' : ''}
                    {member.hasAnomalyFlag ? ' (Flagged)' : ''}
                  </span>
                </span>
              ))}
            </div>
          )}

          <div role="tabpanel" className="flex flex-col gap-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="section-heading">{activeChapter.sectionHeading}</h2>
              <span className="section-caption">{activeChapter.ownerSummary}</span>
            </div>

            <div className="flex flex-col gap-3">
              {visibleParagraphs.map((para) => {
                const isEditing = editingParaId === para.id;

                return (
                  <div
                    key={para.id}
                    className={`prose-segment ${showHighlights ? AUTHOR_SEGMENT_CLASS[para.colorKey] : ''
                      }`}
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2 text-xs">
                      <span
                        style={{
                          color: showHighlights
                            ? AUTHOR_INK_VAR[para.colorKey]
                            : 'var(--color-ink-2)',
                          fontWeight: 500,
                        }}
                      >
                        {para.authorName}, {para.revisionTag}
                        {para.editedByName ? ` (edited by ${para.editedByName})` : ''}
                      </span>

                      <div className="flex flex-wrap items-center gap-3">
                        <span
                          className="num"
                          style={{
                            color: para.isRejected
                              ? 'var(--color-error)'
                              : 'var(--color-muted)',
                          }}
                        >
                          {para.survivalLabel}
                        </span>

                        {!para.isRejected && (
                          <button
                            type="button"
                            onClick={() =>
                              isEditing
                                ? setEditingParaId(null)
                                : startEditParagraph(para.id, para.content)
                            }
                            className="btn-link whitespace-nowrap"
                            style={{ minHeight: '24px', fontSize: 'var(--text-xs)' }}
                          >
                            <Pencil className="w-3 h-3" aria-hidden="true" />
                            <span>{isEditing ? 'Cancel' : 'Edit'}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            toggleRejectParagraph(
                              activeChapter.id,
                              para.id,
                              `Marked as low-substance or superseded during review by ${activeMember?.shortName ?? 'Lecturer'}.`
                            )
                          }
                          className="btn-link whitespace-nowrap"
                          style={{
                            minHeight: '24px',
                            fontSize: 'var(--text-xs)',
                            color: para.isRejected
                              ? 'var(--color-success)'
                              : 'var(--color-error)',
                          }}
                        >
                          {para.isRejected ? (
                            <>
                              <Undo2 className="w-3 h-3" aria-hidden="true" />
                              <span>Restore</span>
                            </>
                          ) : (
                            <>
                              <Ban className="w-3 h-3" aria-hidden="true" />
                              <span>Reject</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {isEditing ? (
                      <div className="flex flex-col gap-3">
                        <textarea
                          rows={4}
                          value={editDraftText}
                          onChange={(e) => setEditDraftText(e.target.value)}
                          aria-label={`Edit paragraph by ${para.authorName}`}
                          className="field-textarea text-sm"
                        />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs" style={{ color: 'var(--color-muted)' }}>
                            Word-level diff will re-credit surviving vs newly added words to{' '}
                            {activeMember?.shortName ?? 'Andi'}.
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingParaId(null)}
                              className="btn-secondary whitespace-nowrap"
                              style={{ minHeight: '34px' }}
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSaveParagraphEdit(para.id)}
                              className="btn-primary whitespace-nowrap"
                              style={{ minHeight: '34px' }}
                            >
                              Save revision
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <p
                        className="text-base leading-relaxed"
                        style={{
                          textDecoration: para.isRejected ? 'line-through' : 'none',
                          color: para.isRejected ? 'var(--color-error)' : 'var(--color-ink)',
                          opacity: para.isRejected ? 0.8 : 1,
                        }}
                      >
                        {para.content}
                      </p>
                    )}

                    {para.auditNote && (
                      <p
                        className="mt-3 pt-2 text-xs flex items-start gap-2"
                        style={{
                          borderTop: 'var(--rule-hair) solid var(--color-error)',
                          color: 'var(--color-error)',
                        }}
                      >
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{para.auditNote}</span>
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Live Collaborative Paragraph Composer */}
            <form onSubmit={handlePublishParagraph} className="paper-well flex flex-col gap-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <label htmlFor="draft-composer" className="text-sm font-medium">
                  Add paragraph to {activeChapter.code} as{' '}
                  {activeRole === 'lecturer'
                    ? 'Andi Pratama (switch role above to author as another student)'
                    : activeMember?.name}
                </label>
                <span className="num text-xs" style={{ color: 'var(--color-muted)' }}>
                  {composerWords} words
                  {composerWasPasted ? ' (large paste detected)' : ''}
                </span>
              </div>

              <textarea
                id="draft-composer"
                rows={3}
                value={composerText}
                onPaste={handleComposerPaste}
                onChange={(e) => {
                  setComposerText(e.target.value);
                  if (!e.target.value.trim()) setComposerWasPasted(false);
                }}
                placeholder={`Write new academic prose for ${activeChapter.code} (try pasting a 60+ word block to test automatic paste-anomaly flagging)`}
                className="field-textarea text-sm"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="submit"
                  disabled={composerWords === 0}
                  className="btn-primary whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Publish paragraph</span>
                </button>
                <span className="text-xs" style={{ color: 'var(--color-muted)' }}>
                  Updates Net Text Survival and Receipt scores immediately
                </span>
              </div>
            </form>
          </div>

          {/* Bottom Quick-Demo Diff Bar */}
          <div
            className="flex flex-wrap items-center justify-between gap-4 pt-4"
            style={{ borderTop: 'var(--rule-hair) solid var(--color-rule)' }}
          >
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => {
                  setActiveChapterId('ch3');
                  toggleRevisionDiff();
                }}
                className="btn-secondary whitespace-nowrap"
              >
                {hasSimulatedDiff ? (
                  <>
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    <span>Revert Ch. 3 pass</span>
                  </>
                ) : (
                  <>
                    <GitCompareArrows className="w-4 h-4" aria-hidden="true" />
                    <span>Run Ch. 3 diff pass</span>
                  </>
                )}
              </button>
              <span className="text-xs" style={{ color: 'var(--color-muted)' }}>
                Word-level diff active locally; multi-user PostgreSQL revision sync in Phase 2
              </span>
            </div>

            <p className="num text-xs" style={{ color: 'var(--color-ink-2)' }}>
              {activeChapter.code}: {currentChapterWords.toLocaleString('en-US')}w (Report total:{' '}
              {totalSurvivingWords.toLocaleString('en-US')}w)
            </p>
          </div>
        </section>

        {/* Right: Net Text Survival Ledger */}
        <aside aria-label="Net text survival ledger" className="flex flex-col gap-5">
          <div className="paper-well flex flex-col gap-5">
            <div className="flex flex-col gap-1">
              <h2 className="section-heading">Net text survival ledger</h2>
              <p className="text-xs" style={{ color: 'var(--color-muted)' }}>
                Recalculates live whenever paragraphs are published, rewritten, or rejected.
              </p>
            </div>

            <div
              className="flex items-baseline justify-between gap-3 py-3"
              style={{
                borderTop: 'var(--rule-ink) solid var(--color-rule-ink)',
                borderBottom: 'var(--rule-hair) solid var(--color-rule)',
              }}
            >
              <span className="stat-figure">{totalSurvivingWords.toLocaleString('en-US')}</span>
              <span className="text-xs" style={{ color: 'var(--color-muted)' }}>
                verified surviving words
              </span>
            </div>

            <div className="flex flex-col gap-4">
              {rankedMembers.map((member, index) => (
                <div key={member.id} className="flex flex-col gap-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span
                      style={{
                        fontWeight: 500,
                        color: member.hasAnomalyFlag
                          ? 'var(--color-error)'
                          : 'var(--color-ink)',
                      }}
                    >
                      {index + 1}. {member.name}
                    </span>
                    <span
                      className="num text-xs"
                      style={{ color: AUTHOR_INK_VAR[member.colorKey], fontWeight: 500 }}
                    >
                      {member.textSurvivalPct}% ({member.survivingWords.toLocaleString('en-US')}w)
                    </span>
                  </div>

                  <div
                    className="scale-track"
                    role="progressbar"
                    aria-label={`${member.name} net text survival`}
                    aria-valuenow={member.textSurvivalPct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className={`scale-fill ${AUTHOR_BAR_CLASS[member.colorKey]}`}
                      style={{ width: `${member.textSurvivalPct}%` }}
                    />
                  </div>

                  <p
                    className="text-xs"
                    style={{
                      color: member.hasAnomalyFlag
                        ? 'var(--color-error)'
                        : 'var(--color-muted)',
                    }}
                  >
                    Retention {member.retentionPct}%: {member.retentionNote}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {flaggedMembers.map((flagged) => (
            <div key={flagged.id} className="paper-well--danger flex flex-col gap-2">
              <div
                className="flex items-center gap-2 text-sm font-medium"
                style={{ color: 'var(--color-error)' }}
              >
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Anomaly flag: {flagged.shortName}</span>
              </div>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--color-ink)' }}>
                {flagged.anomalyReason}
              </p>
              <p
                className="num text-xs pt-2"
                style={{
                  borderTop: 'var(--rule-hair) solid var(--color-error)',
                  color: 'var(--color-error)',
                }}
              >
                Multiplier penalty: -0.03 (synced to Lecturer Receipt)
              </p>
            </div>
          ))}
        </aside>
      </div>
    </div>
  );
}
