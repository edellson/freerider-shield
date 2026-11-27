import type {
  TeamMember,
  Milestone,
  MemberScoreBreakdown,
  WeightPresetId,
  ScoringWeights,
  MetricStressScenarioResult,
  PeerTokenSubmission,
  LecturerGradeOverride,
} from '../types/ledger';

export const TOTAL_TEAM_TOKENS = 400;
export const EQUAL_SHARE_PCT = 25;
export const QUIZ_FAILED_PENALTY = 0.15;
export const ANOMALY_DUMP_PENALTY = 0.03;
export const MIN_MULTIPLIER = 0.5;
export const MAX_MULTIPLIER = 1.08;
export const LOW_TOKEN_THRESHOLD = 15;

export const WEIGHT_PRESETS: Record<WeightPresetId, ScoringWeights> = {
  written: {
    id: 'written',
    label: 'Written report (35 / 35 / 30)',
    shortLabel: 'Written 35/35/30',
    description: 'Balanced weights for prose-intensive academic reports and literature reviews.',
    milestone: 0.35,
    textSurvival: 0.35,
    peerTokens: 0.3,
  },
  mixed: {
    id: 'mixed',
    label: 'Technical or mixed project (45 / 20 / 35)',
    shortLabel: 'Mixed 45/20/35',
    description:
      'Reduces prose weight so members leading experiments, diagrams, or code are scored fairly.',
    milestone: 0.45,
    textSurvival: 0.2,
    peerTokens: 0.35,
  },
};

/**
 * Aggregates total peer tokens received per member across all reviewers' 100-token submissions.
 */
export function aggregatePeerTokensByMember(
  members: TeamMember[],
  peerSubmissions: Record<string, PeerTokenSubmission>
): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const member of members) {
    totals[member.id] = 0;
  }

  for (const [reviewerId, submission] of Object.entries(peerSubmissions)) {
    for (const [recipientId, tokens] of Object.entries(submission.allocations)) {
      if (recipientId === reviewerId) continue;
      totals[recipientId] = (totals[recipientId] ?? 0) + Math.max(0, tokens || 0);
    }
  }

  return totals;
}

/**
 * Pure deterministic scoring engine aligned with PRD §7 and STACK 2026 compliance benchmarks.
 * Accepts either Andi's single allocation map (backward-compatible with existing tests)
 * OR a full multi-member peerSubmissions map.
 */
export function calculateMemberScores(
  members: TeamMember[],
  milestones: Milestone[],
  andiAllocationsOrAll: Record<string, number> | Record<string, PeerTokenSubmission>,
  groupBaseScore: number,
  presetId: WeightPresetId = 'written',
  overrides: Record<string, LecturerGradeOverride> = {}
): MemberScoreBreakdown[] {
  const safeBaseScore = Math.max(
    0,
    Math.min(100, Number.isFinite(groupBaseScore) ? groupBaseScore : 85)
  );
  const weights = WEIGHT_PRESETS[presetId] ?? WEIGHT_PRESETS.written;

  // Detect whether caller supplied full peerSubmissions map or Andi's flat allocation record
  const firstVal = Object.values(andiAllocationsOrAll)[0];
  const isFullPeerMap =
    typeof firstVal === 'object' && firstVal !== null && 'allocations' in firstVal;

  const fullTokenTotals = isFullPeerMap
    ? aggregatePeerTokensByMember(
        members,
        andiAllocationsOrAll as Record<string, PeerTokenSubmission>
      )
    : null;

  const totalPool = fullTokenTotals
    ? Math.max(
        1,
        Object.values(fullTokenTotals).reduce((sum, n) => sum + n, 0)
      )
    : TOTAL_TEAM_TOKENS;

  // 1. Sum milestone weights by current assignee (including OVERDUE prior to formal takeover)
  const milestoneWeights: Record<string, number> = {};
  for (const member of members) {
    milestoneWeights[member.id] = 0;
  }

  for (const ms of milestones) {
    milestoneWeights[ms.assigneeId] = (milestoneWeights[ms.assigneeId] ?? 0) + ms.weightPct;
  }

  // 2. Compute composite index, multiplier, penalties, advisory score, and optional lecturer override
  return members.map((member) => {
    const milestoneWeightPct = milestoneWeights[member.id] ?? 0;
    const textSurvivalPct = member.textSurvivalPct;

    let totalTokensReceived: number;
    if (fullTokenTotals) {
      totalTokensReceived = fullTokenTotals[member.id] ?? 0;
    } else {
      const flatAllocations = andiAllocationsOrAll as Record<string, number>;
      const andiTokens = member.id === 'andi' ? 0 : flatAllocations[member.id] ?? 0;
      totalTokensReceived = member.basePeerTokensReceived + andiTokens;
    }

    const peerTokenPct = Number(((totalTokensReceived / totalPool) * 100).toFixed(1));

    const rawContribution = Number(
      (
        weights.milestone * milestoneWeightPct +
        weights.textSurvival * textSurvivalPct +
        weights.peerTokens * peerTokenPct
      ).toFixed(2)
    );

    const baseMultiplier = 0.75 + 0.25 * (rawContribution / EQUAL_SHARE_PCT);

    const flags: string[] = [];
    let penaltiesTotal = 0;

    if (member.quizStatus === 'FAILED') {
      penaltiesTotal += QUIZ_FAILED_PENALTY;
      flags.push('Quiz Gate Failed (-0.15)');
    }

    if (member.hasAnomalyFlag) {
      penaltiesTotal += ANOMALY_DUMP_PENALTY;
      flags.push('Last-Minute Dump Anomaly (-0.03)');
    }

    const unroundedMultiplier = baseMultiplier - penaltiesTotal;
    const clampedMultiplier = Number(
      Math.max(MIN_MULTIPLIER, Math.min(MAX_MULTIPLIER, unroundedMultiplier)).toFixed(2)
    );

    const advisoryScore = Math.min(100, Math.round(safeBaseScore * clampedMultiplier));
    const override = overrides[member.id];
    const finalScore = override
      ? Math.max(0, Math.min(100, Math.round(override.score)))
      : advisoryScore;
    const deltaFromBase = finalScore - Math.round(safeBaseScore);

    return {
      member,
      milestoneWeightPct,
      textSurvivalPct,
      peerTokenPct,
      rawContribution,
      baseMultiplier: Number(baseMultiplier.toFixed(3)),
      penaltiesTotal: Number(penaltiesTotal.toFixed(2)),
      multiplier: clampedMultiplier,
      advisoryScore,
      finalScore,
      override,
      deltaFromBase,
      flags,
    };
  });
}

export function projectPreTakeoverMilestones(milestones: Milestone[]): Milestone[] {
  return milestones.map((ms) =>
    ms.status === 'TAKEN_OVER'
      ? {
          ...ms,
          assigneeId: ms.originalAssigneeId,
          status: 'OVERDUE' as const,
        }
      : ms
  );
}

export function projectPostTakeoverMilestones(
  milestones: Milestone[],
  claimingMemberId = 'andi'
): Milestone[] {
  return milestones.map((ms) =>
    ms.status === 'OVERDUE'
      ? {
          ...ms,
          assigneeId: claimingMemberId,
          status: 'TAKEN_OVER' as const,
        }
      : ms
  );
}

function makeScenarioMember(
  id: string,
  name: string,
  textSurvivalPct: number,
  basePeerTokensReceived: number,
  quizStatus: 'PASSED' | 'FAILED',
  hasAnomalyFlag = false
): TeamMember {
  return {
    id,
    name,
    shortName: name.split(' ')[0] ?? name,
    initials: name.slice(0, 2).toUpperCase(),
    studentId: '13522000',
    department: 'Informatics',
    role: id === 'andi' ? 'LEADER' : 'MEMBER',
    colorKey: 'indigo',
    assignedChapterLabel: '',
    contributionSummary: '',
    textSurvivalPct,
    survivingWords: textSurvivalPct * 35,
    retentionPct: hasAnomalyFlag ? 18 : 92,
    retentionNote: '',
    basePeerTokensReceived,
    hasAnomalyFlag,
    quizStatus,
  };
}

export function runMetricStressTests(groupBaseScore = 85): MetricStressScenarioResult[] {
  const safeBase = Math.max(0, Math.min(100, Number.isFinite(groupBaseScore) ? groupBaseScore : 85));

  const balancedMembers = [
    makeScenarioMember('andi', 'Andi Pratama', 25, 100, 'PASSED'),
    makeScenarioMember('budi', 'Budi Santoso', 25, 67, 'PASSED'),
    makeScenarioMember('citra', 'Citra Dewi', 25, 67, 'PASSED'),
    makeScenarioMember('dodi', 'Dodi Saputra', 25, 66, 'PASSED'),
  ];
  const balancedMilestones: Milestone[] = [
    { id: 's1', chapterCode: 'Ch. 1', title: 'C1', description: '', weightPct: 25, assigneeId: 'andi', originalAssigneeId: 'andi', dueDateLabel: '', status: 'COMPLETED' },
    { id: 's2', chapterCode: 'Ch. 2', title: 'C2', description: '', weightPct: 25, assigneeId: 'budi', originalAssigneeId: 'budi', dueDateLabel: '', status: 'COMPLETED' },
    { id: 's3', chapterCode: 'Ch. 3', title: 'C3', description: '', weightPct: 25, assigneeId: 'citra', originalAssigneeId: 'citra', dueDateLabel: '', status: 'COMPLETED' },
    { id: 's4', chapterCode: 'Ch. 4', title: 'C4', description: '', weightPct: 25, assigneeId: 'dodi', originalAssigneeId: 'dodi', dueDateLabel: '', status: 'COMPLETED' },
  ];
  const s1Res = calculateMemberScores(
    balancedMembers,
    balancedMilestones,
    { budi: 33, citra: 33, dodi: 34 },
    safeBase,
    'written'
  )[0];

  const lowProseMembers = [
    makeScenarioMember('andi', 'Andi Pratama', 34, 100, 'PASSED'),
    makeScenarioMember('budi', 'Budi Santoso', 28, 72, 'PASSED'),
    makeScenarioMember('citra', 'Citra Dewi (Technical)', 14, 88, 'PASSED'),
    makeScenarioMember('dodi', 'Dodi Saputra', 24, 40, 'PASSED'),
  ];
  const lowProseMilestones: Milestone[] = [
    { id: 's1', chapterCode: 'Ch. 1', title: 'C1', description: '', weightPct: 25, assigneeId: 'andi', originalAssigneeId: 'andi', dueDateLabel: '', status: 'COMPLETED' },
    { id: 's2', chapterCode: 'Ch. 2', title: 'C2', description: '', weightPct: 25, assigneeId: 'budi', originalAssigneeId: 'budi', dueDateLabel: '', status: 'COMPLETED' },
    { id: 's3', chapterCode: 'Ch. 3', title: 'C3', description: '', weightPct: 30, assigneeId: 'citra', originalAssigneeId: 'citra', dueDateLabel: '', status: 'COMPLETED' },
    { id: 's4', chapterCode: 'Ch. 4', title: 'C4', description: '', weightPct: 20, assigneeId: 'dodi', originalAssigneeId: 'dodi', dueDateLabel: '', status: 'COMPLETED' },
  ];
  const s2Res = calculateMemberScores(
    lowProseMembers,
    lowProseMilestones,
    { budi: 30, citra: 40, dodi: 30 },
    safeBase,
    'mixed'
  ).find((r) => r.member.id === 'citra')!;

  const collusionMembers = [
    makeScenarioMember('andi', 'Andi Pratama', 38, 100, 'PASSED'),
    makeScenarioMember('budi', 'Budi Santoso', 34, 67, 'PASSED'),
    makeScenarioMember('citra', 'Citra Dewi', 23, 67, 'PASSED'),
    makeScenarioMember('dodi', 'Dodi Saputra (Collusion)', 5, 66, 'FAILED', true),
  ];
  const postTakeoverMilestones: Milestone[] = [
    { id: 's1', chapterCode: 'Ch. 1', title: 'C1', description: '', weightPct: 20, assigneeId: 'andi', originalAssigneeId: 'andi', dueDateLabel: '', status: 'COMPLETED' },
    { id: 's2', chapterCode: 'Ch. 2', title: 'C2', description: '', weightPct: 25, assigneeId: 'budi', originalAssigneeId: 'budi', dueDateLabel: '', status: 'COMPLETED' },
    { id: 's3', chapterCode: 'Ch. 3', title: 'C3', description: '', weightPct: 30, assigneeId: 'andi', originalAssigneeId: 'dodi', dueDateLabel: '', status: 'TAKEN_OVER' },
    { id: 's4', chapterCode: 'Ch. 4', title: 'C4', description: '', weightPct: 25, assigneeId: 'citra', originalAssigneeId: 'citra', dueDateLabel: '', status: 'IN_PROGRESS' },
  ];
  const s3Res = calculateMemberScores(
    collusionMembers,
    postTakeoverMilestones,
    { budi: 33, citra: 33, dodi: 34 },
    safeBase,
    'written'
  ).find((r) => r.member.id === 'dodi')!;

  const dumperMembers = [
    makeScenarioMember('andi', 'Andi Pratama', 38, 140, 'PASSED'),
    makeScenarioMember('budi', 'Budi Santoso', 34, 84, 'PASSED'),
    makeScenarioMember('citra', 'Citra Dewi', 23, 61, 'PASSED'),
    makeScenarioMember('dodi', 'Dodi Saputra (Dumper)', 5, 15, 'FAILED', true),
  ];
  const s4Res = calculateMemberScores(
    dumperMembers,
    postTakeoverMilestones,
    { budi: 48, citra: 47, dodi: 5 },
    safeBase,
    'written'
  ).find((r) => r.member.id === 'dodi')!;

  return [
    {
      id: 'balanced',
      title: 'Balanced four-member team',
      concernAddressed: 'Ensures equal contributors receive no artificial grade distortion.',
      presetId: 'written',
      focusMemberName: 'All 4 members',
      focusMilestonePct: s1Res.milestoneWeightPct,
      focusSurvivalPct: s1Res.textSurvivalPct,
      focusPeerPct: s1Res.peerTokenPct,
      focusQuizStatus: 'PASSED',
      focusMultiplier: s1Res.multiplier,
      focusFinalScore: s1Res.finalScore,
      verdict: 'Neutral 1.00x baseline preserved for every member.',
    },
    {
      id: 'low-prose',
      title: 'Low-prose technical contributor',
      concernAddressed: 'Prevents unfair penalty when a member leads code, diagrams, or lab runs instead of prose.',
      presetId: 'mixed',
      focusMemberName: 'Citra Dewi (Technical)',
      focusMilestonePct: s2Res.milestoneWeightPct,
      focusSurvivalPct: s2Res.textSurvivalPct,
      focusPeerPct: s2Res.peerTokenPct,
      focusQuizStatus: 'PASSED',
      focusMultiplier: s2Res.multiplier,
      focusFinalScore: s2Res.finalScore,
      verdict: 'Protected above baseline via milestone weight, peer tokens, and Mixed preset.',
    },
    {
      id: 'collusion',
      title: 'Friendship collusion (split-even truce)',
      concernAddressed: 'Tests whether uniform peer ratings (25% each) can hide an inactive teammate.',
      presetId: 'written',
      focusMemberName: 'Dodi Saputra',
      focusMilestonePct: s3Res.milestoneWeightPct,
      focusSurvivalPct: s3Res.textSurvivalPct,
      focusPeerPct: s3Res.peerTokenPct,
      focusQuizStatus: 'FAILED',
      focusMultiplier: s3Res.multiplier,
      focusFinalScore: s3Res.finalScore,
      verdict: 'Still flagged and differentiated by Layers 1, 2A, and 3 despite 25% peer tokens.',
    },
    {
      id: 'dumper',
      title: 'Last-minute junk dumper (CS301 case)',
      concernAddressed: 'Verifies detection when 940 low-substance words are pasted 2h before deadline.',
      presetId: 'written',
      focusMemberName: 'Dodi Saputra',
      focusMilestonePct: s4Res.milestoneWeightPct,
      focusSurvivalPct: s4Res.textSurvivalPct,
      focusPeerPct: s4Res.peerTokenPct,
      focusQuizStatus: 'FAILED',
      focusMultiplier: s4Res.multiplier,
      focusFinalScore: s4Res.finalScore,
      verdict: 'Decisive differentiation (-0.40x) with full audit evidence for lecturer review.',
    },
  ];
}
