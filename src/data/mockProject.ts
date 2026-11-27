import type {
  TeamMember,
  Milestone,
  AuditLogEntry,
  ChapterDocument,
  PeerTokenSubmission,
  ComprehensionResult,
  ProofArtifact,
} from '../types/ledger';
import { computeChainedAuditHash } from '../lib/auditHash';
export {
  CHAPTER_COMPREHENSION_BANK,
  COMPREHENSION_QUESTIONS,
  getQuestionsForMember,
} from '../lib/comprehensionBank';

export const PROJECT_METADATA = {
  courseCode: 'CS301',
  courseTitle: 'Distributed Systems',
  assignmentTitle: 'Final Group Project Report',
  receiptId: 'FRS-2026-0841',
  semester: 'Fall 2026',
  auditTimestampLabel: 'Nov 19, 2026 at 22:00 WIB',
  verifyBaseUrl: 'https://freerider-shield.app/verify/FRS-2026-0841',
};

export const INITIAL_MEMBERS: TeamMember[] = [
  {
    id: 'andi',
    name: 'Andi Pratama',
    shortName: 'Andi',
    initials: 'AP',
    studentId: '13522041',
    department: 'Informatics',
    role: 'LEADER',
    colorKey: 'indigo',
    assignedChapterLabel: 'Ch. 1 Scope (Leader)',
    contributionSummary: 'Authored Ch. 1, coordinated sprint checkpoints, and led Ch. 3 recovery.',
    textSurvivalPct: 38,
    survivingWords: 1420,
    retentionPct: 94,
    retentionNote: 'High technical substance across revisions',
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
    assignedChapterLabel: 'Ch. 2 Literature Review',
    contributionSummary: 'Delivered Paxos and Raft survey ahead of schedule and reviewed Ch. 3.',
    textSurvivalPct: 34,
    survivingWords: 1270,
    retentionPct: 91,
    retentionNote: 'Consistent citations and consensus modeling',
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
    assignedChapterLabel: 'Ch. 4 Evaluation',
    contributionSummary: 'Built benchmark harness and drafted latency and fault-injection evaluation.',
    textSurvivalPct: 23,
    survivingWords: 860,
    retentionPct: 88,
    retentionNote: 'Clear empirical methodology and benchmarks',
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
    assignedChapterLabel: 'Ch. 3 System Methodology',
    contributionSummary: 'Missed Ch. 3 internal deadline by 36 hours; late draft failed peer review.',
    textSurvivalPct: 5,
    survivingWords: 185,
    retentionPct: 18,
    retentionNote: '82% of pasted late draft removed during peer review',
    basePeerTokensReceived: 15,
    hasAnomalyFlag: true,
    anomalyReason:
      'Dodi pasted 940 words 2 hours before the internal checkpoint; 82% was deleted or rewritten by Andi and Budi due to factual mismatch.',
    quizStatus: 'FAILED',
  },
];

export const INITIAL_MILESTONES: Milestone[] = [
  {
    id: 'm1',
    chapterCode: 'Ch. 1',
    title: 'Introduction and Problem Scope',
    description:
      'Distributed consistency motivation, failure assumptions, and formal system boundaries.',
    weightPct: 20,
    assigneeId: 'andi',
    originalAssigneeId: 'andi',
    dueDateLabel: 'Nov 12, 2026',
    status: 'COMPLETED',
  },
  {
    id: 'm2',
    chapterCode: 'Ch. 2',
    title: 'Literature Review and Consensus Models',
    description:
      'Comparative analysis of Paxos, Raft, and PBFT replication trade-offs under network partitions.',
    weightPct: 25,
    assigneeId: 'budi',
    originalAssigneeId: 'budi',
    dueDateLabel: 'Nov 16, 2026',
    status: 'COMPLETED',
  },
  {
    id: 'm3',
    chapterCode: 'Ch. 3',
    title: 'System Methodology and Architecture',
    description:
      'Leader-follower state machine design, PostgreSQL append-only log schema, and RPC recovery protocol.',
    weightPct: 30,
    assigneeId: 'dodi',
    originalAssigneeId: 'dodi',
    dueDateLabel: 'Nov 18, 2026 (36h overdue)',
    overdueHours: 36,
    status: 'OVERDUE',
  },
  {
    id: 'm4',
    chapterCode: 'Ch. 4',
    title: 'Evaluation and Conclusion',
    description:
      'Throughput and tail-latency benchmarks under single-node crash and split-brain injection.',
    weightPct: 25,
    assigneeId: 'citra',
    originalAssigneeId: 'citra',
    dueDateLabel: 'Nov 24, 2026',
    status: 'IN_PROGRESS',
  },
];

export const INITIAL_PEER_TOKENS: PeerTokenSubmission = {
  allocations: {
    budi: 48,
    citra: 47,
    dodi: 5,
  },
  justifications: {
    dodi: 'Missed Ch. 3 internal deadline by 36h; only 185 words survived peer revision after late paste.',
  },
  isLocked: false,
};

export const INITIAL_ALL_PEER_SUBMISSIONS: Record<string, PeerTokenSubmission> = {
  andi: INITIAL_PEER_TOKENS,
  budi: {
    allocations: { andi: 50, citra: 40, dodi: 10 },
    justifications: {
      dodi: 'Ch. 3 draft arrived two hours before checkpoint with generic text that failed review.',
    },
    isLocked: true,
    submittedAtLabel: 'Nov 19, 2026, sealed and encrypted',
  },
  citra: {
    allocations: { andi: 50, budi: 45, dodi: 5 },
    justifications: {
      dodi: 'Unresponsive during Ch. 3 architecture reviews; Andi and Budi completed the recovery.',
    },
    isLocked: true,
    submittedAtLabel: 'Nov 19, 2026, sealed and encrypted',
  },
  dodi: {
    allocations: { andi: 40, budi: 39, citra: 21 },
    justifications: {},
    isLocked: true,
    submittedAtLabel: 'Nov 19, 2026, sealed and encrypted',
  },
};

export const INITIAL_COMPREHENSION_RESULTS: Record<string, ComprehensionResult> = {
  budi: {
    elapsedSeconds: 58,
    cpm: 176,
    pasteAttempts: 0,
    answers: {
      q1: 'Relational foreign keys and ACID commits guarantee deterministic ordering of milestone takeover events.',
      q2: 'Net text survival credits only prose surviving subsequent peer review, nullifying last-minute text dumps.',
    },
    completedAtLabel: 'Nov 19, 2026, verified',
    passed: true,
  },
  citra: {
    elapsedSeconds: 64,
    cpm: 162,
    pasteAttempts: 0,
    answers: {
      q1: 'PostgreSQL preserves relational integrity between milestones, takeover records, and audit hashes.',
      q2: 'Deleted or rewritten copy-paste blocks lower surviving word share and raise an anomaly flag.',
    },
    completedAtLabel: 'Nov 19, 2026, verified',
    passed: true,
  },
  dodi: {
    elapsedSeconds: 90,
    cpm: 24,
    pasteAttempts: 3,
    answers: {
      q1: 'Because SQL databases are faster for storing documents on the internet.',
      q2: 'It counts who wrote the longest document before submission.',
    },
    completedAtLabel: 'Nov 19, 2026, discrepancy flagged',
    passed: false,
    failureReason: 'Timer expired with 3 blocked paste attempts and inaccurate conceptual answers.',
  },
};

function buildInitialAuditLogs(): AuditLogEntry[] {
  const genesisPrev = '0'.repeat(64);
  const h1 = computeChainedAuditHash(
    genesisPrev,
    'INITIALIZED|CS301|4-members|100pct|2026-11-01T09:00+07:00'
  );
  const h2 = computeChainedAuditHash(
    h1,
    'VERIFIED|m1|andi|20pct|2026-11-12T14:15+07:00'
  );
  const h3 = computeChainedAuditHash(
    h2,
    'VERIFIED|m2|budi|25pct|2026-11-16T17:30+07:00'
  );
  const h4 = computeChainedAuditHash(
    h3,
    'OVERDUE_ALERT|m3|dodi|36h-expired|2026-11-18T23:59+07:00'
  );

  return [
    {
      id: 'log-4',
      eventType: 'OVERDUE_ALERT',
      milestoneId: 'm3',
      title: 'Ch. 3 grace period expired, takeover open',
      initiatorName: 'Ledger policy engine',
      outcomeLabel: '36h overdue, claimable',
      weightTransferred: 0,
      timestampLabel: 'Nov 18, 2026, 23:59 WIB',
      prevHash: h3,
      hash: h4,
    },
    {
      id: 'log-3',
      eventType: 'VERIFIED',
      milestoneId: 'm2',
      title: 'Ch. 2 literature review verified',
      initiatorName: 'Budi Santoso',
      outcomeLabel: 'Completed (+25% locked)',
      weightTransferred: 25,
      timestampLabel: 'Nov 16, 2026, 17:30 WIB',
      prevHash: h2,
      hash: h3,
    },
    {
      id: 'log-2',
      eventType: 'VERIFIED',
      milestoneId: 'm1',
      title: 'Ch. 1 introduction and scope verified',
      initiatorName: 'Andi Pratama',
      outcomeLabel: 'Completed (+20% locked)',
      weightTransferred: 20,
      timestampLabel: 'Nov 12, 2026, 14:15 WIB',
      prevHash: h1,
      hash: h2,
    },
    {
      id: 'log-1',
      eventType: 'INITIALIZED',
      milestoneId: 'all',
      title: 'Project ledger and milestone contract created',
      initiatorName: 'Andi Pratama (Leader)',
      outcomeLabel: '100% weight allocated',
      weightTransferred: 100,
      timestampLabel: 'Nov 01, 2026, 09:00 WIB',
      prevHash: genesisPrev,
      hash: h1,
    },
  ];
}

export const INITIAL_ACTIVITY_LOGS: AuditLogEntry[] = buildInitialAuditLogs();

export const CHAPTER_DOCUMENTS: ChapterDocument[] = [
  {
    id: 'ch1',
    code: 'Ch. 1',
    tabLabel: 'Ch. 1 Scope',
    sectionHeading: '1.1 Problem scope and reliability guarantees',
    ownerSummary: 'Primary owner: Andi Pratama (Completed)',
    baseWordCount: 685,
    paragraphs: [
      {
        id: 'ch1-p1',
        authorId: 'andi',
        authorName: 'Andi Pratama',
        colorKey: 'indigo',
        revisionTag: 'Rev #4',
        survivalLabel: '97% survival',
        content:
          'Modern cloud applications rely on replicated state machines to remain available despite hardware crashes and transient network partitions. This report specifies and evaluates a crash-fault-tolerant key-value store designed for predictable failover under commodity university lab clusters.',
      },
      {
        id: 'ch1-p2',
        authorId: 'andi',
        authorName: 'Andi Pratama',
        colorKey: 'indigo',
        revisionTag: 'Rev #6',
        survivalLabel: '95% survival',
        content:
          'We scope our design strictly to non-Byzantine crash-recovery failures across a five-node quorum. By bounding leader election timeouts and persisting write-ahead logs before acknowledgment, the cluster preserves linearizability for all committed writes without sacrificing read throughput.',
      },
      {
        id: 'ch1-p3',
        authorId: 'citra',
        authorName: 'Citra Dewi',
        colorKey: 'violet',
        revisionTag: 'Rev #8',
        survivalLabel: '91% survival',
        content:
          'Success criteria are verified through reproducible fault-injection benchmarks in Chapter 4, targeting sub-250 ms failover latency and zero committed record loss across 50 consecutive leader kills.',
      },
    ],
  },
  {
    id: 'ch2',
    code: 'Ch. 2',
    tabLabel: 'Ch. 2 Lit review',
    sectionHeading: '2.1 Comparative consensus protocol analysis',
    ownerSummary: 'Primary owner: Budi Santoso (Completed)',
    baseWordCount: 940,
    paragraphs: [
      {
        id: 'ch2-p1',
        authorId: 'budi',
        authorName: 'Budi Santoso',
        colorKey: 'emerald',
        revisionTag: 'Rev #9',
        survivalLabel: '94% survival',
        content:
          'Lamport’s Multi-Paxos establishes theoretical safety guarantees under asynchronous networks, yet its underspecified log-compaction and membership-change routines frequently lead to divergent production implementations. Ongaro and Ousterhout’s Raft decomposes consensus into leader election, log replication, and safety invariants.',
      },
      {
        id: 'ch2-p2',
        authorId: 'budi',
        authorName: 'Budi Santoso',
        colorKey: 'emerald',
        revisionTag: 'Rev #11',
        survivalLabel: '92% survival',
        content:
          'Unlike Practical Byzantine Fault Tolerance (PBFT), which incurs O(n²) message complexity to defend against malicious nodes, Raft achieves O(n) steady-state replication overhead per commit. For trusted internal campus cluster environments, Raft offers the strongest clarity-to-performance ratio.',
      },
      {
        id: 'ch2-p3',
        authorId: 'andi',
        authorName: 'Andi Pratama',
        colorKey: 'indigo',
        revisionTag: 'Rev #13',
        survivalLabel: '96% survival',
        content:
          'Building on Budi’s comparison table, we adopt Raft’s strong leader model paired with PostgreSQL relational checkpoints so audit queries remain deterministic across restarts.',
      },
    ],
  },
  {
    id: 'ch3',
    code: 'Ch. 3',
    tabLabel: 'Ch. 3 Methodology',
    sectionHeading: '3.1 System architecture and state replication model',
    ownerSummary: 'Assigned to Dodi Saputra (flagged for low survival and takeover)',
    baseWordCount: 1250,
    postDiffWordCount: 1325,
    paragraphs: [
      {
        id: 'ch3-p1',
        authorId: 'andi',
        authorName: 'Andi Pratama',
        colorKey: 'indigo',
        revisionTag: 'Rev #15',
        survivalLabel: '96% survival',
        content:
          'The proposed architecture utilizes a leader-follower consensus cluster with Raft-backed state machines. Each replica node persists an append-only write-ahead log inside a relational PostgreSQL schema, guaranteeing ACID crash recovery and deterministic replay after node restarts.',
      },
      {
        id: 'ch3-p2',
        authorId: 'budi',
        authorName: 'Budi Santoso',
        colorKey: 'emerald',
        revisionTag: 'Rev #16',
        survivalLabel: '92% survival',
        content:
          'Heartbeat intervals are fixed at 150 ms with randomized election timeouts between 300 ms and 500 ms to prevent split-vote livelocks. Leader leases prevent stale reads whenever asymmetric network partitions isolate the outgoing primary from the active majority quorum.',
      },
      {
        id: 'ch3-p3',
        authorId: 'dodi',
        authorName: 'Dodi Saputra',
        colorKey: 'rose',
        revisionTag: 'Rev #18',
        survivalLabel: '18% survival (rejected dump)',
        isRejected: true,
        auditNote:
          'Removed during peer review by Andi and Budi: unsubstantiated generic copy pasted 2h before checkpoint.',
        content:
          'The distributed system is very fast and works reliably using cloud computers connected over internet cables with many servers doing automatic backups and syncing database files whenever someone uploads new data.',
      },
      {
        id: 'ch3-p4',
        authorId: 'andi',
        authorName: 'Andi Pratama',
        colorKey: 'indigo',
        revisionTag: 'Rev #21',
        survivalLabel: '98% survival',
        content:
          'To guarantee linearizable reads without writing to disk, clients issue ReadIndex checks to the leader, which confirms majority heartbeat agreement before serving the committed state. Log compaction triggers automatically at 10,000-entry snapshots to bound heap utilization.',
      },
      {
        id: 'ch3-p5',
        authorId: 'andi',
        authorName: 'Andi Pratama',
        colorKey: 'indigo',
        revisionTag: 'Rev #22 (Diff pass)',
        survivalLabel: '100% survival (new)',
        onlyAfterDiff: true,
        content:
          'Post-diff revision pass: replaced Dodi’s remaining unverified failover bullet points with formal AppendEntries RPC preconditions, term monotonicity assertions, and bounded snapshot transfer chunking (64 KB frames).',
      },
    ],
  },
  {
    id: 'ch4',
    code: 'Ch. 4',
    tabLabel: 'Ch. 4 Evaluation',
    sectionHeading: '4.1 Fault-injection benchmarks and findings',
    ownerSummary: 'Primary owner: Citra Dewi (In progress)',
    baseWordCount: 860,
    paragraphs: [
      {
        id: 'ch4-p1',
        authorId: 'citra',
        authorName: 'Citra Dewi',
        colorKey: 'violet',
        revisionTag: 'Rev #19',
        survivalLabel: '90% survival',
        content:
          'We benchmarked our five-node cluster under YCSB Workload A (50% reads, 50% updates) across 200 concurrent client threads. Median commit latency remained at 6.4 ms (p99: 18.2 ms) during healthy operation, sustaining 14,200 operations per second.',
      },
      {
        id: 'ch4-p2',
        authorId: 'citra',
        authorName: 'Citra Dewi',
        colorKey: 'violet',
        revisionTag: 'Rev #20',
        survivalLabel: '87% survival',
        content:
          'Under automated SIGKILL leader termination tests, quorum re-election converged in 214 ms on average, staying inside our 250 ms target with zero acknowledged write losses verified by a linearizability checker.',
      },
    ],
  },
];

export const INITIAL_PROOF_ARTIFACTS: ProofArtifact[] = [
  {
    id: 'art-1',
    chapterId: 'ch1',
    authorId: 'andi',
    authorName: 'Andi Pratama',
    kind: 'LINK',
    title: 'System boundary specification & failure assumptions',
    description: 'Architecture decision record defining the 5-node crash-recovery scope.',
    url: 'https://github.com/cs301-team/raft-kv/blob/main/docs/adr-01-scope.md',
    createdAtLabel: 'Nov 11, 2026',
  },
  {
    id: 'art-2',
    chapterId: 'ch2',
    authorId: 'budi',
    authorName: 'Budi Santoso',
    kind: 'FILE',
    title: 'Paxos vs. Raft vs. PBFT comparison matrix',
    description: 'Structured literature matrix comparing message complexity and failover guarantees.',
    fileName: 'consensus-comparison-matrix.pdf',
    fileSizeLabel: '418 KB',
    createdAtLabel: 'Nov 15, 2026',
  },
  {
    id: 'art-3',
    chapterId: 'ch3',
    authorId: 'andi',
    authorName: 'Andi Pratama',
    kind: 'FILE',
    title: 'PostgreSQL append-only WAL & RPC sequence diagram',
    description: 'State-machine replication diagram authored during Ch. 3 recovery.',
    fileName: 'raft-wal-architecture.png',
    fileSizeLabel: '264 KB',
    createdAtLabel: 'Nov 19, 2026',
  },
  {
    id: 'art-4',
    chapterId: 'ch4',
    authorId: 'citra',
    authorName: 'Citra Dewi',
    kind: 'LINK',
    title: 'YCSB Workload A latency & SIGKILL failover benchmark repo',
    description: 'Reproducible benchmark harness and raw p99 latency CSV measurements.',
    url: 'https://github.com/cs301-team/raft-kv/tree/main/benchmarks',
    createdAtLabel: 'Nov 19, 2026',
  },
];
