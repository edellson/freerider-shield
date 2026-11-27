export type MilestoneStatus = 'COMPLETED' | 'IN_PROGRESS' | 'OVERDUE' | 'TAKEN_OVER';
export type QuizStatus = 'PASSED' | 'FAILED' | 'PENDING';
export type ViewId = 'milestones' | 'workspace' | 'tokens' | 'comprehension' | 'receipt';
export type AuthorColorKey = 'indigo' | 'emerald' | 'violet' | 'rose';
export type WeightPresetId = 'written' | 'mixed';
export type ActiveRoleId = 'andi' | 'budi' | 'citra' | 'dodi' | 'lecturer';

export type AuditEventType =
  | 'INITIALIZED'
  | 'VERIFIED'
  | 'OVERDUE_ALERT'
  | 'TASK_TAKEOVER'
  | 'MILESTONE_UPDATED'
  | 'REVISION_DIFF'
  | 'DRAFT_EDIT'
  | 'EVIDENCE_ATTACHED'
  | 'TOKEN_SPLIT'
  | 'COMPREHENSION_PASS'
  | 'COMPREHENSION_FAIL'
  | 'LECTURER_OVERRIDE';

export interface ScoringWeights {
  id: WeightPresetId;
  label: string;
  shortLabel: string;
  description: string;
  milestone: number;
  textSurvival: number;
  peerTokens: number;
}

export interface MetricStressScenarioResult {
  id: string;
  title: string;
  concernAddressed: string;
  presetId: WeightPresetId;
  focusMemberName: string;
  focusMilestonePct: number;
  focusSurvivalPct: number;
  focusPeerPct: number;
  focusQuizStatus: QuizStatus;
  focusMultiplier: number;
  focusFinalScore: number;
  verdict: string;
}

export interface TeamMember {
  id: string;
  name: string;
  shortName: string;
  initials: string;
  studentId: string;
  department: string;
  role: 'LEADER' | 'MEMBER';
  colorKey: AuthorColorKey;
  assignedChapterLabel: string;
  contributionSummary: string;
  textSurvivalPct: number;
  survivingWords: number;
  retentionPct: number;
  retentionNote: string;
  basePeerTokensReceived: number; // Derived or pre-seeded fallback
  hasAnomalyFlag: boolean;
  anomalyReason?: string;
  quizStatus: QuizStatus;
}

export interface Milestone {
  id: string;
  chapterCode: string;
  title: string;
  description: string;
  weightPct: number;
  assigneeId: string;
  originalAssigneeId: string;
  dueDateLabel: string;
  overdueHours?: number;
  status: MilestoneStatus;
  takenOverSummary?: string;
}

export interface AuditLogEntry {
  id: string;
  eventType: AuditEventType;
  milestoneId: string;
  title: string;
  initiatorName: string;
  outcomeLabel: string;
  weightTransferred: number;
  timestampLabel: string;
  prevHash: string;
  hash: string;
}

export interface DocumentParagraph {
  id: string;
  authorId: string;
  authorName: string;
  colorKey: AuthorColorKey;
  revisionTag: string;
  survivalLabel: string;
  content: string;
  isRejected?: boolean;
  auditNote?: string;
  onlyAfterDiff?: boolean;
  wasLargePaste?: boolean;
  editedByName?: string;
}

export type ProofArtifactKind = 'FILE' | 'LINK';

export interface ProofArtifact {
  id: string;
  chapterId: string;
  authorId: string;
  authorName: string;
  kind: ProofArtifactKind;
  title: string;
  description: string;
  fileName?: string;
  fileSizeLabel?: string;
  url?: string;
  previewDataUrl?: string;
  createdAtLabel: string;
}

export interface ChapterDocument {
  id: string;
  code: string;
  tabLabel: string;
  sectionHeading: string;
  ownerSummary: string;
  baseWordCount: number;
  postDiffWordCount?: number;
  paragraphs: DocumentParagraph[];
}

export interface PeerTokenSubmission {
  allocations: Record<string, number>; // recipientMemberId -> tokens (sums to 100)
  justifications: Record<string, string>;
  isLocked: boolean;
  submittedAtLabel?: string;
}

export interface ComprehensionQuestion {
  id: 'q1' | 'q2';
  number: number;
  weightLabel: string;
  sectionRef: string;
  prompt: string;
  sampleAnswer: string;
}

export interface ComprehensionResult {
  elapsedSeconds: number;
  cpm: number;
  pasteAttempts: number;
  answers: Record<'q1' | 'q2', string>;
  completedAtLabel: string;
  passed: boolean;
  failureReason?: string;
}

export interface LecturerGradeOverride {
  score: number;
  reason: string;
  updatedAtLabel: string;
}

export interface MemberScoreBreakdown {
  member: TeamMember;
  milestoneWeightPct: number;
  textSurvivalPct: number;
  peerTokenPct: number;
  rawContribution: number;
  baseMultiplier: number;
  penaltiesTotal: number;
  multiplier: number;
  advisoryScore: number;
  finalScore: number;
  override?: LecturerGradeOverride;
  deltaFromBase: number;
  flags: string[];
}
