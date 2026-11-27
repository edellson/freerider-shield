import type { ComprehensionQuestion, Milestone } from '../types/ledger';

export const CHAPTER_COMPREHENSION_BANK: Record<string, ComprehensionQuestion[]> = {
  'Ch. 1': [
    {
      id: 'q1',
      number: 1,
      weightLabel: '50% weight',
      sectionRef: 'Ch. 1 Introduction & Scope',
      prompt:
        'Why did your team scope the cluster specifically to non-Byzantine crash-recovery failures across a five-node quorum?',
      sampleAnswer:
        'Campus cluster replicas operate in a trusted environment where nodes crash rather than act maliciously, so a five-node crash-fault quorum tolerates two simultaneous node failures without PBFT overhead.',
    },
    {
      id: 'q2',
      number: 2,
      weightLabel: '50% weight',
      sectionRef: 'Ch. 1 Reliability Guarantees',
      prompt:
        'How does persisting the write-ahead log before client acknowledgment preserve linearizability during leader crashes?',
      sampleAnswer:
        'Flushing committed entries to durable storage before acknowledging writes ensures a newly elected leader can replay every acknowledged state transition with zero committed record loss.',
    },
  ],
  'Ch. 2': [
    {
      id: 'q1',
      number: 1,
      weightLabel: '50% weight',
      sectionRef: 'Ch. 2 Consensus Models',
      prompt:
        'What practical advantage does Raft offer over Multi-Paxos for student-engineered replicated state machines?',
      sampleAnswer:
        'Raft explicitly decomposes consensus into leader election, log replication, and safety invariants with defined log-compaction and membership-change rules, reducing divergent implementation bugs.',
    },
    {
      id: 'q2',
      number: 2,
      weightLabel: '50% weight',
      sectionRef: 'Ch. 2 Complexity Trade-Offs',
      prompt:
        'Why was Practical Byzantine Fault Tolerance (PBFT) rejected in favor of Raft for this coursework cluster?',
      sampleAnswer:
        'PBFT incurs O(n^2) all-to-all message overhead to defend against malicious nodes, whereas Raft achieves O(n) steady-state replication overhead suitable for trusted internal clusters.',
    },
  ],
  'Ch. 3': [
    {
      id: 'q1',
      number: 1,
      weightLabel: '50% weight',
      sectionRef: 'Ch. 3 System Methodology',
      prompt:
        'Why did your team select a relational PostgreSQL schema over a NoSQL document store for recording milestone takeover logs?',
      sampleAnswer:
        'PostgreSQL enforces strict ACID transactions, foreign-key integrity, and deterministic ordering so milestone takeover timestamps, reassigned credit weights, and hash-chained audit logs cannot be corrupted or forked under concurrent updates.',
    },
    {
      id: 'q2',
      number: 2,
      weightLabel: '50% weight',
      sectionRef: 'Ch. 3 State Replication',
      prompt:
        'How do ReadIndex quorum checks and randomized 300-500 ms election timeouts protect consistency during network partitions?',
      sampleAnswer:
        'Randomized election timeouts prevent split-vote livelocks, while ReadIndex forces the leader to verify majority heartbeat agreement before serving reads so an isolated former leader cannot return stale data.',
    },
  ],
  'Ch. 4': [
    {
      id: 'q1',
      number: 1,
      weightLabel: '50% weight',
      sectionRef: 'Ch. 4 Evaluation Benchmarks',
      prompt:
        'What did your YCSB Workload A benchmark reveal about median versus p99 commit latency across 200 concurrent clients?',
      sampleAnswer:
        'Under 50% reads and 50% updates across 200 threads, median commit latency stayed at 6.4 ms with 18.2 ms p99 latency while sustaining 14,200 operations per second.',
    },
    {
      id: 'q2',
      number: 2,
      weightLabel: '50% weight',
      sectionRef: 'Ch. 4 Fault Injection',
      prompt:
        'How did you verify that leader SIGKILL termination caused zero acknowledged write losses during failover?',
      sampleAnswer:
        'We ran an automated linearizability checker alongside 50 consecutive SIGKILL leader kills, confirming quorum re-election converged in 214 ms on average with every acknowledged write preserved.',
    },
  ],
};

function buildCustomQuestionBank(milestone: Milestone): ComprehensionQuestion[] {
  return [
    {
      id: 'q1',
      number: 1,
      weightLabel: '50% weight',
      sectionRef: `${milestone.chapterCode} ${milestone.title}`,
      prompt: `Explain the core technical or analytical decision you made while completing "${milestone.title}".`,
      sampleAnswer: `For ${milestone.title}, we structured the deliverable around verifiable milestones, documented our design trade-offs clearly, and validated the outputs with teammates prior to final review.`,
    },
    {
      id: 'q2',
      number: 2,
      weightLabel: '50% weight',
      sectionRef: `${milestone.chapterCode} Verification`,
      prompt: `What supporting evidence or revision in "${milestone.title}" best demonstrates your individual contribution?`,
      sampleAnswer: `My surviving paragraphs and attached proof artifacts in ${milestone.chapterCode} were peer-reviewed without major rewrites and directly support the report's conclusions.`,
    },
  ];
}

/**
 * Selects 2 comprehension questions matched dynamically to the chapters/milestones
 * assigned to (or formally taken over by) the given team member.
 */
export function getQuestionsForMember(
  memberId: string,
  milestones: Milestone[]
): { questions: ComprehensionQuestion[]; assignedSectionsLabel: string } {
  const owned = milestones.filter((m) => m.assigneeId === memberId);
  const fallbackOriginal = milestones.filter((m) => m.originalAssigneeId === memberId);
  const relevant = owned.length > 0 ? owned : fallbackOriginal;

  if (relevant.length === 0) {
    return {
      questions: CHAPTER_COMPREHENSION_BANK['Ch. 3'],
      assignedSectionsLabel: 'Ch. 3 System Methodology (default)',
    };
  }

  if (relevant.length >= 2) {
    const first = relevant[0];
    const takenOver = relevant.find((m) => m.status === 'TAKEN_OVER') ?? relevant[1];
    const bankA = CHAPTER_COMPREHENSION_BANK[first.chapterCode] ?? buildCustomQuestionBank(first);
    const bankB =
      CHAPTER_COMPREHENSION_BANK[takenOver.chapterCode] ?? buildCustomQuestionBank(takenOver);

    const q1: ComprehensionQuestion = { ...bankA[0], id: 'q1', number: 1 };
    const q2: ComprehensionQuestion = { ...bankB[0], id: 'q2', number: 2 };
    return {
      questions: [q1, q2],
      assignedSectionsLabel: relevant.map((m) => `${m.chapterCode} ${m.title}`).join(' + '),
    };
  }

  const single = relevant[0];
  const matchedBank = CHAPTER_COMPREHENSION_BANK[single.chapterCode];
  if (matchedBank) {
    return {
      questions: matchedBank,
      assignedSectionsLabel: `${single.chapterCode} ${single.title}`,
    };
  }

  return {
    questions: buildCustomQuestionBank(single),
    assignedSectionsLabel: `${single.chapterCode} ${single.title}`,
  };
}

export const COMPREHENSION_QUESTIONS: ComprehensionQuestion[] = CHAPTER_COMPREHENSION_BANK['Ch. 3'];

