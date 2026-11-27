'use client';

import React, {
  createContext,
  useContext,
  useState,
  useMemo,
  useCallback,
  useEffect,
} from 'react';
import { usePathname, useRouter } from 'next/navigation';
import type {
  ViewId,
  ActiveRoleId,
  TeamMember,
  Milestone,
  MilestoneStatus,
  AuditLogEntry,
  ChapterDocument,
  PeerTokenSubmission,
  MemberScoreBreakdown,
  ComprehensionResult,
  WeightPresetId,
  LecturerGradeOverride,
  ProofArtifact,
  ProofArtifactKind,
} from '@/types/ledger';
import {
  INITIAL_MEMBERS,
  INITIAL_MILESTONES,
  INITIAL_ACTIVITY_LOGS,
  INITIAL_ALL_PEER_SUBMISSIONS,
  INITIAL_COMPREHENSION_RESULTS,
  INITIAL_PROOF_ARTIFACTS,
  CHAPTER_DOCUMENTS,
  PROJECT_METADATA,
} from '@/data/mockProject';
import {
  calculateMemberScores,
  projectPreTakeoverMilestones,
  projectPostTakeoverMilestones,
} from '@/lib/scoring';
import {
  countWords,
  computeWordSurvivalDiff,
  applyWordDeltasAndRecalculate,
} from '@/lib/textSurvival';
import { computeChainedAuditHash } from '@/lib/auditHash';

export const STORAGE_KEY = 'freerider-shield-ledger-v2';

export const VIEW_ROUTES: Record<ViewId, string> = {
  milestones: '/',
  workspace: '/workspace',
  tokens: '/tokens',
  comprehension: '/comprehension',
  receipt: '/receipt',
};

function pathnameToView(pathname: string): ViewId {
  if (pathname.startsWith('/workspace')) return 'workspace';
  if (pathname.startsWith('/tokens')) return 'tokens';
  if (pathname.startsWith('/comprehension')) return 'comprehension';
  if (pathname.startsWith('/receipt')) return 'receipt';
  return 'milestones';
}

interface PersistedLedgerState {
  activeRole: ActiveRoleId;
  members: TeamMember[];
  milestones: Milestone[];
  chapters: ChapterDocument[];
  proofArtifacts: ProofArtifact[];
  activityLogs: AuditLogEntry[];
  peerSubmissions: Record<string, PeerTokenSubmission>;
  comprehensionResults: Record<string, ComprehensionResult>;
  gradeOverrides: Record<string, LecturerGradeOverride>;
  groupBaseScore: number;
  weightPreset: WeightPresetId;
  hasExecutedTakeover: boolean;
  hasSimulatedDiff: boolean;
}

export interface NewProofArtifactInput {
  chapterId: string;
  kind: ProofArtifactKind;
  title: string;
  description: string;
  fileName?: string;
  fileSizeLabel?: string;
  url?: string;
  previewDataUrl?: string;
}

export interface NewMilestoneInput {
  chapterCode: string;
  title: string;
  description: string;
  weightPct: number;
  assigneeId: string;
  dueDateLabel: string;
}

interface LedgerContextValue {
  currentView: ViewId;
  setCurrentView: (view: ViewId) => void;
  activeRole: ActiveRoleId;
  setActiveRole: (role: ActiveRoleId) => void;
  activeMember: TeamMember | null;
  members: TeamMember[];
  milestones: Milestone[];
  chapters: ChapterDocument[];
  proofArtifacts: ProofArtifact[];
  activityLogs: AuditLogEntry[];
  peerSubmissions: Record<string, PeerTokenSubmission>;
  activePeerTokens: PeerTokenSubmission;
  comprehensionResults: Record<string, ComprehensionResult>;
  gradeOverrides: Record<string, LecturerGradeOverride>;
  groupBaseScore: number;
  weightPreset: WeightPresetId;
  hasExecutedTakeover: boolean;
  hasSimulatedDiff: boolean;
  isHydratedFromStorage: boolean;
  latestChainHash: string;
  receiptId: string;
  scoreBreakdowns: MemberScoreBreakdown[];
  preTakeoverBreakdowns: MemberScoreBreakdown[];
  postTakeoverBreakdowns: MemberScoreBreakdown[];
  // Milestone actions
  executeTaskTakeover: (milestoneId: string) => void;
  addMilestone: (input: NewMilestoneInput) => void;
  updateMilestone: (
    milestoneId: string,
    patch: Partial<Pick<Milestone, 'weightPct' | 'assigneeId' | 'status' | 'dueDateLabel'>>
  ) => void;
  deleteMilestone: (milestoneId: string) => void;
  normalizeMilestoneWeights: () => void;
  // Draft workspace actions
  toggleRevisionDiff: () => void;
  addDraftParagraph: (chapterId: string, content: string, wasLargePaste: boolean) => void;
  editDraftParagraph: (chapterId: string, paragraphId: string, newContent: string) => void;
  toggleRejectParagraph: (chapterId: string, paragraphId: string, reason: string) => void;
  addProofArtifact: (input: NewProofArtifactInput) => void;
  removeProofArtifact: (artifactId: string) => void;
  // Peer token actions (for active student reviewer)
  updatePeerAllocation: (recipientId: string, tokens: number) => void;
  updatePeerJustification: (recipientId: string, text: string) => void;
  autoBalancePeerTokens: () => void;
  lockPeerAllocation: () => void;
  unlockPeerAllocation: () => void;
  // Comprehension gate actions (for active student)
  submitComprehensionGate: (memberId: string, result: ComprehensionResult) => void;
  resetComprehensionGateForMember: (memberId: string) => void;
  // Lecturer Receipt actions
  setGroupBaseScore: (score: number) => void;
  setWeightPreset: (preset: WeightPresetId) => void;
  setGradeOverride: (memberId: string, score: number, reason: string) => void;
  clearGradeOverride: (memberId: string) => void;
  resetDemoState: () => void;
}

const LedgerContext = createContext<LedgerContextValue | undefined>(undefined);

export function LedgerProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const currentView = pathnameToView(pathname ?? '/');

  const [activeRole, setActiveRole] = useState<ActiveRoleId>('andi');
  const [members, setMembers] = useState<TeamMember[]>(INITIAL_MEMBERS);
  const [milestones, setMilestones] = useState<Milestone[]>(INITIAL_MILESTONES);
  const [chapters, setChapters] = useState<ChapterDocument[]>(CHAPTER_DOCUMENTS);
  const [proofArtifacts, setProofArtifacts] = useState<ProofArtifact[]>(INITIAL_PROOF_ARTIFACTS);
  const [activityLogs, setActivityLogs] = useState<AuditLogEntry[]>(INITIAL_ACTIVITY_LOGS);
  const [peerSubmissions, setPeerSubmissions] = useState<Record<string, PeerTokenSubmission>>(
    INITIAL_ALL_PEER_SUBMISSIONS
  );
  const [comprehensionResults, setComprehensionResults] = useState<
    Record<string, ComprehensionResult>
  >(INITIAL_COMPREHENSION_RESULTS);
  const [gradeOverrides, setGradeOverrides] = useState<Record<string, LecturerGradeOverride>>({});
  const [groupBaseScore, setGroupBaseScoreState] = useState<number>(85);
  const [weightPreset, setWeightPreset] = useState<WeightPresetId>('written');
  const [hasExecutedTakeover, setHasExecutedTakeover] = useState<boolean>(false);
  const [hasSimulatedDiff, setHasSimulatedDiff] = useState<boolean>(false);
  const [isHydratedFromStorage, setIsHydratedFromStorage] = useState<boolean>(false);

  // Hydrate persisted state asynchronously from localStorage after mount (zero SSR hydration mismatch)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<PersistedLedgerState>;
          if (parsed.activeRole) setActiveRole(parsed.activeRole);
          if (Array.isArray(parsed.members) && parsed.members.length > 0) setMembers(parsed.members);
          if (Array.isArray(parsed.milestones) && parsed.milestones.length > 0)
            setMilestones(parsed.milestones);
          if (Array.isArray(parsed.chapters) && parsed.chapters.length > 0)
            setChapters(parsed.chapters);
          if (Array.isArray(parsed.proofArtifacts))
            setProofArtifacts(parsed.proofArtifacts);
          if (Array.isArray(parsed.activityLogs) && parsed.activityLogs.length > 0)
            setActivityLogs(parsed.activityLogs);
          if (parsed.peerSubmissions) setPeerSubmissions(parsed.peerSubmissions);
          if (parsed.comprehensionResults) setComprehensionResults(parsed.comprehensionResults);
          if (parsed.gradeOverrides) setGradeOverrides(parsed.gradeOverrides);
          if (typeof parsed.groupBaseScore === 'number')
            setGroupBaseScoreState(parsed.groupBaseScore);
          if (parsed.weightPreset) setWeightPreset(parsed.weightPreset);
          if (typeof parsed.hasExecutedTakeover === 'boolean')
            setHasExecutedTakeover(parsed.hasExecutedTakeover);
          if (typeof parsed.hasSimulatedDiff === 'boolean')
            setHasSimulatedDiff(parsed.hasSimulatedDiff);
        }
      } catch {
        // Ignore corrupt localStorage and continue with defaults
      } finally {
        setIsHydratedFromStorage(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  // Persist state updates after hydration
  useEffect(() => {
    if (!isHydratedFromStorage) return;
    try {
      const snapshot: PersistedLedgerState = {
        activeRole,
        members,
        milestones,
        chapters,
        proofArtifacts,
        activityLogs,
        peerSubmissions,
        comprehensionResults,
        gradeOverrides,
        groupBaseScore,
        weightPreset,
        hasExecutedTakeover,
        hasSimulatedDiff,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // Ignore quota errors
    }
  }, [
    isHydratedFromStorage,
    activeRole,
    members,
    milestones,
    chapters,
    proofArtifacts,
    activityLogs,
    peerSubmissions,
    comprehensionResults,
    gradeOverrides,
    groupBaseScore,
    weightPreset,
    hasExecutedTakeover,
    hasSimulatedDiff,
  ]);

  const setCurrentView = useCallback(
    (view: ViewId) => {
      router.push(VIEW_ROUTES[view]);
    },
    [router]
  );

  const activeMember = useMemo(
    () => members.find((m) => m.id === activeRole) ?? null,
    [members, activeRole]
  );

  const activeActorLabel =
    activeRole === 'lecturer'
      ? 'Course Lecturer'
      : activeMember
        ? activeMember.role === 'LEADER'
          ? `${activeMember.name} (Leader)`
          : activeMember.name
        : 'Andi Pratama (Leader)';

  const activeReviewerId = activeRole === 'lecturer' ? 'andi' : activeRole;
  const activePeerTokens =
    peerSubmissions[activeReviewerId] ?? INITIAL_ALL_PEER_SUBMISSIONS.andi;

  const latestChainHash = activityLogs[0]?.hash ?? '0'.repeat(64);

  const appendAuditLog = useCallback(
    (entry: Omit<AuditLogEntry, 'id' | 'prevHash' | 'hash'>) => {
      setActivityLogs((prev) => {
        const prevHash = prev[0]?.hash ?? '0'.repeat(64);
        const payload = `${entry.eventType}|${entry.milestoneId}|${entry.initiatorName}|${entry.weightTransferred}|${entry.outcomeLabel}|${prev.length + 1}`;
        const hash = computeChainedAuditHash(prevHash, payload);
        const newLog: AuditLogEntry = {
          ...entry,
          id: `log-${prev.length + 1}`,
          prevHash,
          hash,
        };
        return [newLog, ...prev];
      });
    },
    []
  );

  const scoreBreakdowns = useMemo(
    () =>
      calculateMemberScores(
        members,
        milestones,
        peerSubmissions,
        groupBaseScore,
        weightPreset,
        gradeOverrides
      ),
    [members, milestones, peerSubmissions, groupBaseScore, weightPreset, gradeOverrides]
  );

  const preTakeoverBreakdowns = useMemo(
    () =>
      calculateMemberScores(
        members,
        projectPreTakeoverMilestones(milestones),
        peerSubmissions,
        groupBaseScore,
        weightPreset,
        gradeOverrides
      ),
    [members, milestones, peerSubmissions, groupBaseScore, weightPreset, gradeOverrides]
  );

  const postTakeoverBreakdowns = useMemo(
    () =>
      calculateMemberScores(
        members,
        projectPostTakeoverMilestones(milestones, activeMember?.id ?? 'andi'),
        peerSubmissions,
        groupBaseScore,
        weightPreset,
        gradeOverrides
      ),
    [members, milestones, peerSubmissions, groupBaseScore, weightPreset, gradeOverrides, activeMember]
  );

  // --- MILESTONE ACTIONS ---
  const executeTaskTakeover = useCallback(
    (milestoneId: string) => {
      const target = milestones.find((m) => m.id === milestoneId);
      if (!target || target.status !== 'OVERDUE') return;
      const claimer = activeMember ?? members[0];
      if (!claimer || claimer.id === target.assigneeId) return;

      const prevOwner = members.find((m) => m.id === target.assigneeId);

      setMilestones((prev) =>
        prev.map((m) =>
          m.id === milestoneId
            ? {
              ...m,
              assigneeId: claimer.id,
              status: 'TAKEN_OVER' as const,
              dueDateLabel: `Taken over by ${claimer.shortName}`,
              takenOverSummary: `Claimed by ${claimer.name}. +${m.weightPct}% weight transferred permanently.`,
            }
            : m
        )
      );

      setHasExecutedTakeover(true);

      appendAuditLog({
        eventType: 'TASK_TAKEOVER',
        milestoneId: target.id,
        title: `Formal Task Takeover: ${target.chapterCode} ${target.title}`,
        initiatorName: activeActorLabel,
        outcomeLabel: `+${target.weightPct}% weight transferred from ${prevOwner?.shortName ?? target.assigneeId}`,
        weightTransferred: target.weightPct,
        timestampLabel: 'Nov 19, 2026, live audit',
      });
    },
    [milestones, activeMember, members, activeActorLabel, appendAuditLog]
  );

  const addMilestone = useCallback(
    (input: NewMilestoneInput) => {
      const safeWeight = Math.max(1, Math.min(100, Math.round(input.weightPct)));
      const newId = `m-${Date.now().toString(36)}`;
      const assignee = members.find((m) => m.id === input.assigneeId) ?? members[0];

      const created: Milestone = {
        id: newId,
        chapterCode: input.chapterCode.trim() || `Ch. ${milestones.length + 1}`,
        title: input.title.trim(),
        description: input.description.trim() || 'Added during active sprint planning.',
        weightPct: safeWeight,
        assigneeId: assignee.id,
        originalAssigneeId: assignee.id,
        dueDateLabel: input.dueDateLabel.trim() || 'Nov 28, 2026',
        status: 'IN_PROGRESS',
      };

      setMilestones((prev) => [...prev, created]);

      appendAuditLog({
        eventType: 'MILESTONE_UPDATED',
        milestoneId: newId,
        title: `Added milestone: ${created.chapterCode} ${created.title}`,
        initiatorName: activeActorLabel,
        outcomeLabel: `Assigned ${safeWeight}% to ${assignee.shortName}`,
        weightTransferred: safeWeight,
        timestampLabel: 'Nov 19, 2026, live audit',
      });
    },
    [members, milestones.length, activeActorLabel, appendAuditLog]
  );

  const updateMilestone = useCallback(
    (
      milestoneId: string,
      patch: Partial<Pick<Milestone, 'weightPct' | 'assigneeId' | 'status' | 'dueDateLabel'>>
    ) => {
      const target = milestones.find((m) => m.id === milestoneId);
      if (!target) return;

      const nextStatus: MilestoneStatus = patch.status ?? target.status;
      setMilestones((prev) =>
        prev.map((m) => {
          if (m.id !== milestoneId) return m;
          const safeWeight =
            patch.weightPct !== undefined
              ? Math.max(0, Math.min(100, Math.round(patch.weightPct)))
              : m.weightPct;
          const nextDue =
            patch.dueDateLabel ??
            (patch.status === 'OVERDUE'
              ? 'Past due (36h overdue)'
              : patch.status === 'COMPLETED'
                ? 'Completed on time'
                : m.dueDateLabel);
          return {
            ...m,
            ...patch,
            weightPct: safeWeight,
            dueDateLabel: nextDue,
            takenOverSummary: nextStatus === 'TAKEN_OVER' ? m.takenOverSummary : undefined,
          };
        })
      );

      appendAuditLog({
        eventType: patch.status === 'OVERDUE' ? 'OVERDUE_ALERT' : 'MILESTONE_UPDATED',
        milestoneId,
        title: `Updated ${target.chapterCode} (${nextStatus.replace('_', ' ').toLowerCase()})`,
        initiatorName: activeActorLabel,
        outcomeLabel:
          patch.weightPct !== undefined
            ? `Weight set to ${patch.weightPct}%`
            : `Status set to ${nextStatus}`,
        weightTransferred: 0,
        timestampLabel: 'Nov 19, 2026, live audit',
      });
    },
    [milestones, activeActorLabel, appendAuditLog]
  );

  const deleteMilestone = useCallback(
    (milestoneId: string) => {
      if (milestones.length <= 1) return;
      const target = milestones.find((m) => m.id === milestoneId);
      if (!target) return;
      setMilestones((prev) => prev.filter((m) => m.id !== milestoneId));
      appendAuditLog({
        eventType: 'MILESTONE_UPDATED',
        milestoneId,
        title: `Removed milestone: ${target.chapterCode} ${target.title}`,
        initiatorName: activeActorLabel,
        outcomeLabel: `Freed ${target.weightPct}% weight`,
        weightTransferred: 0,
        timestampLabel: 'Nov 19, 2026, live audit',
      });
    },
    [milestones, activeActorLabel, appendAuditLog]
  );

  const normalizeMilestoneWeights = useCallback(() => {
    setMilestones((prev) => {
      const sum = prev.reduce((acc, m) => acc + m.weightPct, 0);
      if (sum <= 0 || sum === 100) return prev;
      const scaled = prev.map((m) => {
        const exact = (m.weightPct / sum) * 100;
        return { id: m.id, floor: Math.floor(exact), rem: exact - Math.floor(exact) };
      });
      let rem = 100 - scaled.reduce((a, b) => a + b.floor, 0);
      const order = [...scaled].sort((a, b) => b.rem - a.rem);
      const map: Record<string, number> = {};
      for (const s of scaled) map[s.id] = s.floor;
      for (const s of order) {
        if (rem <= 0) break;
        map[s.id] += 1;
        rem -= 1;
      }
      return prev.map((m) => ({ ...m, weightPct: map[m.id] ?? m.weightPct }));
    });
  }, []);

  // --- DRAFT WORKSPACE ACTIONS ---
  const toggleRevisionDiff = useCallback(() => {
    setHasSimulatedDiff((wasSimulated) => {
      const next = !wasSimulated;
      setMembers((prev) =>
        applyWordDeltasAndRecalculate(
          prev,
          next ? { andi: 75, dodi: -75 } : { andi: -75, dodi: 75 },
          next ? { andi: 1, dodi: -6 } : { andi: -1, dodi: 6 }
        )
      );

      if (next) {
        appendAuditLog({
          eventType: 'REVISION_DIFF',
          milestoneId: 'm3',
          title: 'Ch. 3 revision diff pass executed',
          initiatorName: activeActorLabel,
          outcomeLabel: 'Andi +75 surviving words, Dodi -75 words',
          weightTransferred: 0,
          timestampLabel: 'Nov 19, 2026, live audit',
        });
      }

      return next;
    });
  }, [activeActorLabel, appendAuditLog]);

  const addDraftParagraph = useCallback(
    (chapterId: string, content: string, wasLargePaste: boolean) => {
      const trimmed = content.trim();
      if (!trimmed) return;
      const author = activeMember ?? members[0];
      const addedWords = countWords(trimmed);
      const newParaId = `p-${Date.now().toString(36)}`;

      setChapters((prev) =>
        prev.map((ch) => {
          if (ch.id !== chapterId) return ch;
          return {
            ...ch,
            baseWordCount: ch.baseWordCount + addedWords,
            paragraphs: [
              ...ch.paragraphs,
              {
                id: newParaId,
                authorId: author.id,
                authorName: author.name,
                colorKey: author.colorKey,
                revisionTag: `Rev #${23 + ch.paragraphs.length}`,
                survivalLabel: wasLargePaste
                  ? `100% survival (pasted ${addedWords}w)`
                  : `100% survival (+${addedWords}w)`,
                content: trimmed,
                wasLargePaste,
              },
            ],
          };
        })
      );

      setMembers((prev) =>
        applyWordDeltasAndRecalculate(
          prev,
          { [author.id]: addedWords },
          { [author.id]: wasLargePaste ? -4 : 1 },
          wasLargePaste && addedWords >= 60
            ? {
              [author.id]: `${author.shortName} pasted a ${addedWords}-word block directly into the workspace; flagged for peer survival review.`,
            }
            : {}
        )
      );

      appendAuditLog({
        eventType: 'DRAFT_EDIT',
        milestoneId: chapterId,
        title: `Published paragraph in ${chapterId.toUpperCase()} (+${addedWords} words)`,
        initiatorName: activeActorLabel,
        outcomeLabel: wasLargePaste
          ? `Large paste flagged (${addedWords}w)`
          : `Added ${addedWords} surviving words`,
        weightTransferred: 0,
        timestampLabel: 'Nov 19, 2026, live audit',
      });
    },
    [activeMember, members, activeActorLabel, appendAuditLog]
  );

  const editDraftParagraph = useCallback(
    (chapterId: string, paragraphId: string, newContent: string) => {
      const trimmed = newContent.trim();
      if (!trimmed) return;
      const editor = activeMember ?? members[0];

      const chapter = chapters.find((c) => c.id === chapterId);
      const existing = chapter?.paragraphs.find((p) => p.id === paragraphId);
      if (!existing || existing.content === trimmed) return;

      const diff = computeWordSurvivalDiff(existing.content, trimmed);
      const removedOrigWords = Math.max(0, diff.originalWords - diff.survivingOriginalWords);
      const wordDeltaTotal = diff.revisedWords - diff.originalWords;

      const deltas: Record<string, number> = {};
      const retentionAdj: Record<string, number> = {};

      if (editor.id === existing.authorId) {
        deltas[editor.id] = wordDeltaTotal;
      } else {
        deltas[existing.authorId] = -removedOrigWords;
        deltas[editor.id] = diff.addedNewWords;
        if (removedOrigWords > 0) {
          retentionAdj[existing.authorId] = -Math.min(12, Math.ceil(removedOrigWords / 8));
        }
      }

      setChapters((prev) =>
        prev.map((ch) => {
          if (ch.id !== chapterId) return ch;
          return {
            ...ch,
            baseWordCount: Math.max(0, ch.baseWordCount + wordDeltaTotal),
            paragraphs: ch.paragraphs.map((p) =>
              p.id === paragraphId
                ? {
                  ...p,
                  content: trimmed,
                  survivalLabel: `${diff.survivalRatioPct}% original words survived`,
                  editedByName: editor.id !== p.authorId ? editor.name : p.editedByName,
                }
                : p
            ),
          };
        })
      );

      setMembers((prev) => applyWordDeltasAndRecalculate(prev, deltas, retentionAdj));

      appendAuditLog({
        eventType: 'DRAFT_EDIT',
        milestoneId: chapterId,
        title: `Edited ${existing.authorName}’s paragraph in ${chapterId.toUpperCase()}`,
        initiatorName: activeActorLabel,
        outcomeLabel: `${diff.survivalRatioPct}% survived, +${diff.addedNewWords}w by ${editor.shortName}`,
        weightTransferred: 0,
        timestampLabel: 'Nov 19, 2026, live audit',
      });
    },
    [activeMember, members, chapters, activeActorLabel, appendAuditLog]
  );

  const toggleRejectParagraph = useCallback(
    (chapterId: string, paragraphId: string, reason: string) => {
      const chapter = chapters.find((c) => c.id === chapterId);
      const existing = chapter?.paragraphs.find((p) => p.id === paragraphId);
      if (!existing) return;

      const nextRejected = !existing.isRejected;
      const paraWords = countWords(existing.content);

      setChapters((prev) =>
        prev.map((ch) => {
          if (ch.id !== chapterId) return ch;
          return {
            ...ch,
            baseWordCount: Math.max(
              0,
              ch.baseWordCount + (nextRejected ? -paraWords : paraWords)
            ),
            paragraphs: ch.paragraphs.map((p) =>
              p.id === paragraphId
                ? {
                  ...p,
                  isRejected: nextRejected,
                  survivalLabel: nextRejected
                    ? '0% survival (rejected in review)'
                    : '100% survival (restored)',
                  auditNote: nextRejected
                    ? reason.trim() || `Rejected in peer review by ${activeActorLabel}.`
                    : undefined,
                }
                : p
            ),
          };
        })
      );

      setMembers((prev) =>
        applyWordDeltasAndRecalculate(
          prev,
          { [existing.authorId]: nextRejected ? -paraWords : paraWords },
          { [existing.authorId]: nextRejected ? -8 : 6 }
        )
      );

      appendAuditLog({
        eventType: 'DRAFT_EDIT',
        milestoneId: chapterId,
        title: `${nextRejected ? 'Rejected' : 'Restored'} paragraph by ${existing.authorName}`,
        initiatorName: activeActorLabel,
        outcomeLabel: `${nextRejected ? '-' : '+'}${paraWords} surviving words`,
        weightTransferred: 0,
        timestampLabel: 'Nov 19, 2026, live audit',
      });
    },
    [chapters, activeActorLabel, appendAuditLog]
  );

  const addProofArtifact = useCallback(
    (input: NewProofArtifactInput) => {
      const trimmedTitle = input.title.trim();
      if (!trimmedTitle) return;
      const author = activeMember ?? members[0];
      const artifact: ProofArtifact = {
        id: `art-${Date.now().toString(36)}`,
        chapterId: input.chapterId,
        authorId: author.id,
        authorName: author.name,
        kind: input.kind,
        title: trimmedTitle,
        description:
          input.description.trim() ||
          (input.kind === 'FILE'
            ? 'Uploaded supporting deliverable file.'
            : 'Attached external repository or dataset link.'),
        fileName: input.fileName,
        fileSizeLabel: input.fileSizeLabel,
        url: input.url?.trim(),
        previewDataUrl: input.previewDataUrl,
        createdAtLabel: 'Nov 19, 2026',
      };

      setProofArtifacts((prev) => [artifact, ...prev]);

      appendAuditLog({
        eventType: 'EVIDENCE_ATTACHED',
        milestoneId: input.chapterId,
        title: `Attached ${input.kind === 'FILE' ? 'file' : 'link'} proof to ${input.chapterId.toUpperCase()}: ${trimmedTitle}`,
        initiatorName: activeActorLabel,
        outcomeLabel:
          input.kind === 'FILE'
            ? `${input.fileName ?? 'file'} (${input.fileSizeLabel ?? 'local'})`
            : 'External proof link verified',
        weightTransferred: 0,
        timestampLabel: 'Nov 19, 2026, live audit',
      });
    },
    [activeMember, members, activeActorLabel, appendAuditLog]
  );

  const removeProofArtifact = useCallback(
    (artifactId: string) => {
      const target = proofArtifacts.find((a) => a.id === artifactId);
      if (!target) return;
      setProofArtifacts((prev) => prev.filter((a) => a.id !== artifactId));
      appendAuditLog({
        eventType: 'EVIDENCE_ATTACHED',
        milestoneId: target.chapterId,
        title: `Removed proof artifact from ${target.chapterId.toUpperCase()}: ${target.title}`,
        initiatorName: activeActorLabel,
        outcomeLabel: 'Artifact detached from ledger',
        weightTransferred: 0,
        timestampLabel: 'Nov 19, 2026, live audit',
      });
    },
    [proofArtifacts, activeActorLabel, appendAuditLog]
  );

  // --- PEER TOKEN ACTIONS ---
  const updatePeerAllocation = useCallback(
    (recipientId: string, tokens: number) => {
      const safeTokens = Math.max(
        0,
        Math.min(100, Math.round(Number.isFinite(tokens) ? tokens : 0))
      );
      setPeerSubmissions((prev) => {
        const current = prev[activeReviewerId];
        if (!current || current.isLocked) return prev;
        return {
          ...prev,
          [activeReviewerId]: {
            ...current,
            allocations: {
              ...current.allocations,
              [recipientId]: safeTokens,
            },
          },
        };
      });
    },
    [activeReviewerId]
  );

  const updatePeerJustification = useCallback(
    (recipientId: string, text: string) => {
      setPeerSubmissions((prev) => {
        const current = prev[activeReviewerId];
        if (!current || current.isLocked) return prev;
        return {
          ...prev,
          [activeReviewerId]: {
            ...current,
            justifications: {
              ...current.justifications,
              [recipientId]: text,
            },
          },
        };
      });
    },
    [activeReviewerId]
  );

  const autoBalancePeerTokens = useCallback(() => {
    setPeerSubmissions((prev) => {
      const current = prev[activeReviewerId];
      if (!current || current.isLocked) return prev;
      const peers = members.filter((m) => m.id !== activeReviewerId);
      const sum = peers.reduce((acc, p) => acc + (current.allocations[p.id] ?? 0), 0);
      if (sum === 100 || peers.length === 0) return prev;

      const nextAlloc: Record<string, number> = {};
      if (sum === 0) {
        const even = Math.floor(100 / peers.length);
        let rem = 100 - even * peers.length;
        for (const p of peers) {
          nextAlloc[p.id] = even + (rem > 0 ? 1 : 0);
          rem = Math.max(0, rem - 1);
        }
      } else {
        let running = 0;
        peers.forEach((p, idx) => {
          if (idx === peers.length - 1) {
            nextAlloc[p.id] = Math.max(0, 100 - running);
          } else {
            const scaled = Math.round(((current.allocations[p.id] ?? 0) / sum) * 100);
            nextAlloc[p.id] = scaled;
            running += scaled;
          }
        });
      }

      return {
        ...prev,
        [activeReviewerId]: {
          ...current,
          allocations: nextAlloc,
        },
      };
    });
  }, [activeReviewerId, members]);

  const lockPeerAllocation = useCallback(() => {
    setPeerSubmissions((prev) => {
      const current = prev[activeReviewerId];
      if (!current) return prev;
      return {
        ...prev,
        [activeReviewerId]: {
          ...current,
          isLocked: true,
          submittedAtLabel: 'Nov 19, 2026, sealed and encrypted',
        },
      };
    });

    appendAuditLog({
      eventType: 'TOKEN_SPLIT',
      milestoneId: 'all',
      title: `Double-blind peer token allocation sealed`,
      initiatorName: activeActorLabel,
      outcomeLabel: '100 / 100 tokens verified',
      weightTransferred: 0,
      timestampLabel: 'Nov 19, 2026, live audit',
    });
  }, [activeReviewerId, activeActorLabel, appendAuditLog]);

  const unlockPeerAllocation = useCallback(() => {
    setPeerSubmissions((prev) => {
      const current = prev[activeReviewerId];
      if (!current) return prev;
      return {
        ...prev,
        [activeReviewerId]: {
          ...current,
          isLocked: false,
          submittedAtLabel: undefined,
        },
      };
    });
  }, [activeReviewerId]);

  // --- COMPREHENSION GATE ACTIONS ---
  const submitComprehensionGate = useCallback(
    (memberId: string, result: ComprehensionResult) => {
      const target = members.find((m) => m.id === memberId);
      setComprehensionResults((prev) => ({
        ...prev,
        [memberId]: result,
      }));
      setMembers((prev) =>
        prev.map((m) =>
          m.id === memberId
            ? { ...m, quizStatus: result.passed ? ('PASSED' as const) : ('FAILED' as const) }
            : m
        )
      );

      appendAuditLog({
        eventType: result.passed ? 'COMPREHENSION_PASS' : 'COMPREHENSION_FAIL',
        milestoneId: 'm3',
        title: `90-second comprehension gate ${result.passed ? 'passed' : 'failed'} (${target?.shortName ?? memberId})`,
        initiatorName: target?.name ?? activeActorLabel,
        outcomeLabel: result.passed
          ? `Verified (${result.cpm} CPM, ${result.pasteAttempts} paste blocked)`
          : result.failureReason ?? 'Discrepancy flag (-0.15)',
        weightTransferred: 0,
        timestampLabel: 'Nov 19, 2026, live audit',
      });
    },
    [members, activeActorLabel, appendAuditLog]
  );

  const resetComprehensionGateForMember = useCallback((memberId: string) => {
    setComprehensionResults((prev) => {
      const next = { ...prev };
      delete next[memberId];
      return next;
    });
    setMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, quizStatus: 'PENDING' as const } : m))
    );
  }, []);

  // --- LECTURER RECEIPT ACTIONS ---
  const setGroupBaseScore = useCallback((score: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(Number.isFinite(score) ? score : 85)));
    setGroupBaseScoreState(clamped);
  }, []);

  const setGradeOverride = useCallback(
    (memberId: string, score: number, reason: string) => {
      const safeScore = Math.max(0, Math.min(100, Math.round(score)));
      const target = members.find((m) => m.id === memberId);
      setGradeOverrides((prev) => ({
        ...prev,
        [memberId]: {
          score: safeScore,
          reason: reason.trim() || 'Lecturer manual calibration override.',
          updatedAtLabel: 'Nov 19, 2026, lecturer override',
        },
      }));

      appendAuditLog({
        eventType: 'LECTURER_OVERRIDE',
        milestoneId: 'all',
        title: `Lecturer grade override for ${target?.name ?? memberId}`,
        initiatorName: 'Course Lecturer',
        outcomeLabel: `Final score set to ${safeScore} / 100`,
        weightTransferred: 0,
        timestampLabel: 'Nov 19, 2026, live audit',
      });
    },
    [members, appendAuditLog]
  );

  const clearGradeOverride = useCallback((memberId: string) => {
    setGradeOverrides((prev) => {
      const next = { ...prev };
      delete next[memberId];
      return next;
    });
  }, []);

  const resetDemoState = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setActiveRole('andi');
    setMembers(INITIAL_MEMBERS);
    setMilestones(INITIAL_MILESTONES);
    setChapters(CHAPTER_DOCUMENTS);
    setProofArtifacts(INITIAL_PROOF_ARTIFACTS);
    setActivityLogs(INITIAL_ACTIVITY_LOGS);
    setPeerSubmissions(INITIAL_ALL_PEER_SUBMISSIONS);
    setComprehensionResults(INITIAL_COMPREHENSION_RESULTS);
    setGradeOverrides({});
    setGroupBaseScoreState(85);
    setWeightPreset('written');
    setHasExecutedTakeover(false);
    setHasSimulatedDiff(false);
    router.push('/');
  }, [router]);

  const value = useMemo<LedgerContextValue>(
    () => ({
      currentView,
      setCurrentView,
      activeRole,
      setActiveRole,
      activeMember,
      members,
      milestones,
      chapters,
      proofArtifacts,
      activityLogs,
      peerSubmissions,
      activePeerTokens,
      comprehensionResults,
      gradeOverrides,
      groupBaseScore,
      weightPreset,
      hasExecutedTakeover,
      hasSimulatedDiff,
      isHydratedFromStorage,
      latestChainHash,
      receiptId: PROJECT_METADATA.receiptId,
      scoreBreakdowns,
      preTakeoverBreakdowns,
      postTakeoverBreakdowns,
      executeTaskTakeover,
      addMilestone,
      updateMilestone,
      deleteMilestone,
      normalizeMilestoneWeights,
      toggleRevisionDiff,
      addDraftParagraph,
      editDraftParagraph,
      toggleRejectParagraph,
      addProofArtifact,
      removeProofArtifact,
      updatePeerAllocation,
      updatePeerJustification,
      autoBalancePeerTokens,
      lockPeerAllocation,
      unlockPeerAllocation,
      submitComprehensionGate,
      resetComprehensionGateForMember,
      setGroupBaseScore,
      setWeightPreset,
      setGradeOverride,
      clearGradeOverride,
      resetDemoState,
    }),
    [
      currentView,
      setCurrentView,
      activeRole,
      activeMember,
      members,
      milestones,
      chapters,
      proofArtifacts,
      activityLogs,
      peerSubmissions,
      activePeerTokens,
      comprehensionResults,
      gradeOverrides,
      groupBaseScore,
      weightPreset,
      hasExecutedTakeover,
      hasSimulatedDiff,
      isHydratedFromStorage,
      latestChainHash,
      scoreBreakdowns,
      preTakeoverBreakdowns,
      postTakeoverBreakdowns,
      executeTaskTakeover,
      addMilestone,
      updateMilestone,
      deleteMilestone,
      normalizeMilestoneWeights,
      toggleRevisionDiff,
      addDraftParagraph,
      editDraftParagraph,
      toggleRejectParagraph,
      addProofArtifact,
      removeProofArtifact,
      updatePeerAllocation,
      updatePeerJustification,
      autoBalancePeerTokens,
      lockPeerAllocation,
      unlockPeerAllocation,
      submitComprehensionGate,
      resetComprehensionGateForMember,
      setGroupBaseScore,
      setGradeOverride,
      clearGradeOverride,
      resetDemoState,
    ]
  );

  return <LedgerContext.Provider value={value}>{children}</LedgerContext.Provider>;
}

export function useLedger(): LedgerContextValue {
  const ctx = useContext(LedgerContext);
  if (!ctx) {
    throw new Error('useLedger must be used within a LedgerProvider');
  }
  return ctx;
}
