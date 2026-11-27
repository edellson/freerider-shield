import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  calculateMemberScores,
  aggregatePeerTokensByMember,
  projectPreTakeoverMilestones,
  projectPostTakeoverMilestones,
  runMetricStressTests,
} from '../src/lib/scoring.ts';
import {
  countWords,
  computeWordSurvivalDiff,
  applyWordDeltasAndRecalculate,
} from '../src/lib/textSurvival.ts';
import {
  sha256Hex,
  computeChainedAuditHash,
  formatShortHash,
} from '../src/lib/auditHash.ts';
import { getQuestionsForMember } from '../src/lib/comprehensionBank.ts';

const MOCK_MEMBERS = [
  {
    id: 'andi',
    name: 'Andi Pratama',
    shortName: 'Andi',
    initials: 'AP',
    studentId: '13522041',
    department: 'Informatics',
    role: 'LEADER',
    colorKey: 'indigo',
    assignedChapterLabel: 'Ch. 1',
    contributionSummary: '',
    textSurvivalPct: 38,
    survivingWords: 1420,
    retentionPct: 94,
    retentionNote: '',
    basePeerTokensReceived: 140,
    hasAnomalyFlag: false,
    quizStatus: 'PENDING',
  },
  {
    id: 'budi',
    name: 'Budi Santoso',
    shortName: 'Budi',
    initials: 'BS',
    studentId: '13522078',
    department: 'Informatics',
    role: 'MEMBER',
    colorKey: 'emerald',
    assignedChapterLabel: 'Ch. 2',
    contributionSummary: '',
    textSurvivalPct: 34,
    survivingWords: 1270,
    retentionPct: 91,
    retentionNote: '',
    basePeerTokensReceived: 84,
    hasAnomalyFlag: false,
    quizStatus: 'PASSED',
  },
  {
    id: 'citra',
    name: 'Citra Dewi',
    shortName: 'Citra',
    initials: 'CD',
    studentId: '13522102',
    department: 'Information Systems',
    role: 'MEMBER',
    colorKey: 'violet',
    assignedChapterLabel: 'Ch. 4',
    contributionSummary: '',
    textSurvivalPct: 23,
    survivingWords: 860,
    retentionPct: 88,
    retentionNote: '',
    basePeerTokensReceived: 61,
    hasAnomalyFlag: false,
    quizStatus: 'PASSED',
  },
  {
    id: 'dodi',
    name: 'Dodi Saputra',
    shortName: 'Dodi',
    initials: 'DS',
    studentId: '13522144',
    department: 'Informatics',
    role: 'MEMBER',
    colorKey: 'rose',
    assignedChapterLabel: 'Ch. 3',
    contributionSummary: '',
    textSurvivalPct: 5,
    survivingWords: 185,
    retentionPct: 18,
    retentionNote: '',
    basePeerTokensReceived: 15,
    hasAnomalyFlag: true,
    quizStatus: 'FAILED',
  },
];

const PRE_TAKEOVER_MILESTONES = [
  {
    id: 'm1',
    chapterCode: 'Ch. 1',
    title: 'Intro',
    description: '',
    weightPct: 20,
    assigneeId: 'andi',
    originalAssigneeId: 'andi',
    dueDateLabel: 'Nov 12',
    status: 'COMPLETED',
  },
  {
    id: 'm2',
    chapterCode: 'Ch. 2',
    title: 'Lit Review',
    description: '',
    weightPct: 25,
    assigneeId: 'budi',
    originalAssigneeId: 'budi',
    dueDateLabel: 'Nov 16',
    status: 'COMPLETED',
  },
  {
    id: 'm3',
    chapterCode: 'Ch. 3',
    title: 'Methodology',
    description: '',
    weightPct: 30,
    assigneeId: 'dodi',
    originalAssigneeId: 'dodi',
    dueDateLabel: 'Nov 18',
    status: 'OVERDUE',
  },
  {
    id: 'm4',
    chapterCode: 'Ch. 4',
    title: 'Evaluation',
    description: '',
    weightPct: 25,
    assigneeId: 'citra',
    originalAssigneeId: 'citra',
    dueDateLabel: 'Nov 24',
    status: 'IN_PROGRESS',
  },
];

const DEFAULT_ALLOCATIONS = { budi: 48, citra: 47, dodi: 5 };

const ALL_FOUR_BALLOTS = {
  andi: { allocations: { budi: 48, citra: 47, dodi: 5 }, justifications: {}, isLocked: false },
  budi: { allocations: { andi: 50, citra: 40, dodi: 10 }, justifications: {}, isLocked: true },
  citra: { allocations: { andi: 50, budi: 45, dodi: 5 }, justifications: {}, isLocked: true },
  dodi: { allocations: { andi: 40, budi: 39, citra: 21 }, justifications: {}, isLocked: true },
};

test('Pre-Takeover benchmark scores match PRD at Group Base Score = 85', () => {
  const results = calculateMemberScores(
    MOCK_MEMBERS,
    PRE_TAKEOVER_MILESTONES,
    DEFAULT_ALLOCATIONS,
    85
  );

  const totalMilestoneWeight = results.reduce((sum, r) => sum + r.milestoneWeightPct, 0);
  assert.equal(totalMilestoneWeight, 100);

  const byId = Object.fromEntries(results.map((r) => [r.member.id, r]));

  assert.equal(byId.andi.milestoneWeightPct, 20);
  assert.equal(byId.andi.peerTokenPct, 35);
  assert.equal(byId.andi.multiplier, 1.06);
  assert.equal(byId.andi.finalScore, 90);

  assert.equal(byId.budi.multiplier, 1.06);
  assert.equal(byId.budi.finalScore, 90);

  assert.equal(byId.citra.multiplier, 1.0);
  assert.equal(byId.citra.finalScore, 85);

  assert.equal(byId.dodi.milestoneWeightPct, 30);
  assert.equal(byId.dodi.multiplier, 0.71);
  assert.equal(byId.dodi.finalScore, 60);
});

test('Post-Takeover benchmark scores match PRD with full 4-ballot peer aggregation', () => {
  const totals = aggregatePeerTokensByMember(MOCK_MEMBERS, ALL_FOUR_BALLOTS);
  assert.deepEqual(totals, { andi: 140, budi: 132, citra: 108, dodi: 20 });

  const postMilestones = projectPostTakeoverMilestones(PRE_TAKEOVER_MILESTONES, 'andi');
  const results = calculateMemberScores(
    MOCK_MEMBERS,
    postMilestones,
    ALL_FOUR_BALLOTS,
    85
  );

  const byId = Object.fromEntries(results.map((r) => [r.member.id, r]));

  assert.equal(byId.andi.multiplier, 1.08);
  assert.equal(byId.andi.finalScore, 92);
  assert.equal(byId.budi.multiplier, 1.06);
  assert.equal(byId.budi.finalScore, 90);
  assert.equal(byId.citra.multiplier, 1.0);
  assert.equal(byId.citra.finalScore, 85);
  assert.equal(byId.dodi.multiplier, 0.6);
  assert.equal(byId.dodi.finalScore, 51);
});

test('Lecturer override replaces finalScore while preserving advisoryScore', () => {
  const postMilestones = projectPostTakeoverMilestones(PRE_TAKEOVER_MILESTONES, 'andi');
  const results = calculateMemberScores(
    MOCK_MEMBERS,
    postMilestones,
    ALL_FOUR_BALLOTS,
    85,
    'written',
    {
      dodi: {
        score: 65,
        reason: 'Documented medical note submitted.',
        updatedAtLabel: 'Nov 19, 2026',
      },
    }
  );
  const dodi = results.find((r) => r.member.id === 'dodi');
  assert.equal(dodi?.advisoryScore, 51);
  assert.equal(dodi?.finalScore, 65);
  assert.equal(dodi?.override?.score, 65);
});

test('Word-level survival diff and recalculation preserve 100% total share', () => {
  assert.equal(countWords('Raft uses leader election for fault tolerance.'), 7);

  const diff = computeWordSurvivalDiff(
    'The system uses cloud computers and cables for backups',
    'The cluster uses Raft consensus and PostgreSQL logs for backups'
  );
  assert.equal(diff.originalWords, 9);
  assert.equal(diff.survivingOriginalWords, 5);
  assert.equal(diff.addedNewWords, 5);
  assert.equal(diff.survivalRatioPct, 56);

  const updated = applyWordDeltasAndRecalculate(MOCK_MEMBERS, { citra: 300, dodi: -50 });
  const sumPct = updated.reduce((acc, m) => acc + m.textSurvivalPct, 0);
  assert.equal(sumPct, 100);
  assert.equal(updated.find((m) => m.id === 'citra')?.survivingWords, 1160);
  assert.equal(updated.find((m) => m.id === 'dodi')?.survivingWords, 135);
});

test('Pre/Post projection round-trip restores original overdue assignee', () => {
  const post = projectPostTakeoverMilestones(PRE_TAKEOVER_MILESTONES, 'andi');
  const restored = projectPreTakeoverMilestones(post);
  const ch3 = restored.find((m) => m.id === 'm3');
  assert.equal(ch3?.assigneeId, 'dodi');
  assert.equal(ch3?.status, 'OVERDUE');
});

test('Final score clamps to [0, 100] and multiplier clamps to [0.50, 1.08]', () => {
  const postMilestones = projectPostTakeoverMilestones(PRE_TAKEOVER_MILESTONES, 'andi');
  const at100 = calculateMemberScores(MOCK_MEMBERS, postMilestones, DEFAULT_ALLOCATIONS, 100);
  const andiAt100 = at100.find((r) => r.member.id === 'andi');
  assert.equal(andiAt100?.multiplier, 1.08);
  assert.equal(andiAt100?.finalScore, 100);
});

test('Metric validity stress tests verify fairness across 4 real-world edge cases', () => {
  const scenarios = runMetricStressTests(85);
  assert.equal(scenarios.length, 4);

  const byId = Object.fromEntries(scenarios.map((s) => [s.id, s]));
  assert.equal(byId.balanced.focusMultiplier, 1.0);
  assert.equal(byId.balanced.focusFinalScore, 85);
  assert.ok(byId['low-prose'].focusMultiplier >= 1.02);
  assert.equal(byId.collusion.focusPeerPct, 25);
  assert.equal(byId.collusion.focusMultiplier, 0.66);
  assert.equal(byId.collusion.focusFinalScore, 56);
  assert.equal(byId.dumper.focusMultiplier, 0.6);
  assert.equal(byId.dumper.focusFinalScore, 51);
});

test('Mixed project weight preset (45/20/35) reduces prose dependence while preserving bounds', () => {
  const postMilestones = projectPostTakeoverMilestones(PRE_TAKEOVER_MILESTONES, 'andi');
  const mixed = calculateMemberScores(
    MOCK_MEMBERS,
    postMilestones,
    DEFAULT_ALLOCATIONS,
    85,
    'mixed'
  );
  const byId = Object.fromEntries(mixed.map((r) => [r.member.id, r]));

  assert.ok(byId.citra.rawContribution > 24.9);
  assert.equal(byId.andi.multiplier, 1.08);
  assert.ok(byId.dodi.multiplier <= 0.65);
});

test('Pure SHA-256 implementation matches Node.js crypto FIPS 180-4 digest', () => {
  const inputs = [
    '',
    'FreeRider Shield STACK 2026',
    'TASK_TAKEOVER|m3|Andi Pratama|30|5',
  ];
  for (const input of inputs) {
    const expected = crypto.createHash('sha256').update(input, 'utf8').digest('hex');
    assert.equal(sha256Hex(input), expected);
  }

  const chained = computeChainedAuditHash('0'.repeat(64), 'GENESIS');
  assert.equal(chained.length, 64);
  assert.match(formatShortHash(chained), /^0x[0-9A-F]{8}$/);
});

test('90s Comprehension Gate dynamically maps questions to each member assigned and taken-over milestones', () => {
  const andiPre = getQuestionsForMember('andi', PRE_TAKEOVER_MILESTONES);
  assert.equal(andiPre.questions.length, 2);
  assert.match(andiPre.questions[0].sectionRef, /Ch\. 1/);
  assert.match(andiPre.questions[1].sectionRef, /Ch\. 1/);

  const budi = getQuestionsForMember('budi', PRE_TAKEOVER_MILESTONES);
  assert.match(budi.questions[0].sectionRef, /Ch\. 2/);

  const citra = getQuestionsForMember('citra', PRE_TAKEOVER_MILESTONES);
  assert.match(citra.questions[0].sectionRef, /Ch\. 4/);

  const dodi = getQuestionsForMember('dodi', PRE_TAKEOVER_MILESTONES);
  assert.match(dodi.questions[0].sectionRef, /Ch\. 3/);

  const postMilestones = projectPostTakeoverMilestones(PRE_TAKEOVER_MILESTONES, 'andi');
  const andiPost = getQuestionsForMember('andi', postMilestones);
  assert.match(andiPost.questions[0].sectionRef, /Ch\. 1/);
  assert.match(andiPost.questions[1].sectionRef, /Ch\. 3/);

  const customMilestones = [
    {
      id: 'm9',
      chapterCode: 'Ch. 5',
      title: 'Security Threat Modeling',
      description: '',
      weightPct: 100,
      assigneeId: 'budi',
      originalAssigneeId: 'budi',
      dueDateLabel: 'Nov 28',
      status: 'IN_PROGRESS',
    },
  ];
  const custom = getQuestionsForMember('budi', customMilestones);
  assert.match(custom.questions[0].prompt, /Security Threat Modeling/);
});
