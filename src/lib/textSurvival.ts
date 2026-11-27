import type { TeamMember } from '../types/ledger';

/**
 * Counts meaningful word tokens in a prose string.
 */
export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

/**
 * Computes word-level survival overlap between original text and edited text
 * using token multiset intersection so rewrites accurately credit surviving vs new words.
 */
export function computeWordSurvivalDiff(
  originalText: string,
  revisedText: string
): {
  originalWords: number;
  revisedWords: number;
  survivingOriginalWords: number;
  addedNewWords: number;
  survivalRatioPct: number;
} {
  const tokenize = (input: string) =>
    input
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(Boolean);

  const origTokens = tokenize(originalText);
  const revTokens = tokenize(revisedText);

  const origFreq = new Map<string, number>();
  for (const tok of origTokens) {
    origFreq.set(tok, (origFreq.get(tok) ?? 0) + 1);
  }

  let survivingOriginalWords = 0;
  for (const tok of revTokens) {
    const count = origFreq.get(tok) ?? 0;
    if (count > 0) {
      survivingOriginalWords++;
      origFreq.set(tok, count - 1);
    }
  }

  const originalWords = origTokens.length;
  const revisedWords = revTokens.length;
  const addedNewWords = Math.max(0, revisedWords - survivingOriginalWords);
  const survivalRatioPct =
    originalWords === 0 ? 100 : Math.round((survivingOriginalWords / originalWords) * 100);

  return {
    originalWords,
    revisedWords,
    survivingOriginalWords,
    addedNewWords,
    survivalRatioPct,
  };
}

/**
 * Applies surviving-word deltas across team members and re-normalizes
 * textSurvivalPct so the team shares always sum cleanly to 100%.
 */
export function applyWordDeltasAndRecalculate(
  members: TeamMember[],
  wordDeltas: Record<string, number>,
  retentionAdjustments: Record<string, number> = {},
  anomalyNotes: Record<string, string | undefined> = {}
): TeamMember[] {
  const updated = members.map((m) => {
    const delta = wordDeltas[m.id] ?? 0;
    const nextWords = Math.max(0, m.survivingWords + delta);
    const retentionDelta = retentionAdjustments[m.id] ?? 0;
    const nextRetention = Math.max(5, Math.min(100, m.retentionPct + retentionDelta));
    const anomalyUpdate = anomalyNotes[m.id];

    return {
      ...m,
      survivingWords: nextWords,
      retentionPct: nextRetention,
      ...(anomalyUpdate !== undefined
        ? { hasAnomalyFlag: true, anomalyReason: anomalyUpdate }
        : {}),
    };
  });

  const totalWords = updated.reduce((sum, m) => sum + m.survivingWords, 0);
  if (totalWords <= 0) {
    return updated.map((m) => ({ ...m, textSurvivalPct: 0 }));
  }

  // Largest-remainder rounding so percentages sum to exactly 100%
  const rawShares = updated.map((m) => {
    const exact = (m.survivingWords / totalWords) * 100;
    const floor = Math.floor(exact);
    return { id: m.id, floor, remainder: exact - floor };
  });

  let remaining = 100 - rawShares.reduce((s, r) => s + r.floor, 0);
  const sortedByRemainder = [...rawShares].sort((a, b) => b.remainder - a.remainder);
  const pctMap: Record<string, number> = {};
  for (const r of rawShares) {
    pctMap[r.id] = r.floor;
  }
  for (const r of sortedByRemainder) {
    if (remaining <= 0) break;
    pctMap[r.id] += 1;
    remaining -= 1;
  }

  return updated.map((m) => ({
    ...m,
    textSurvivalPct: pctMap[m.id] ?? 0,
  }));
}
