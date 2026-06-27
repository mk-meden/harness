// Harness Score — a simple, understandable 0..100 weekly score.
// Deliberately NOT over-engineered. Five buckets, weighted.

export interface ScoreInputs {
  workBlocksCompleted: number;
  workBlocksTarget: number; // weekly minimum target
  athleteSessions: number;
  athleteTarget: number; // football + strength + running targets
  reviewsCompleted: number; // daily reviews logged this week (0..7)
  distractionsResolved: number;
  distractionsTotal: number;
  neverMissTwice: boolean; // true = did NOT miss daily minimum twice in a row
}

export interface ScoreBreakdown {
  total: number; // 0..100
  blocks: number; // /35
  athlete: number; // /25
  reviews: number; // /15
  distraction: number; // /15
  neverMissTwiceBonus: number; // /10
}

function clampRatio(n: number, d: number): number {
  if (d <= 0) return n > 0 ? 1 : 0;
  return Math.max(0, Math.min(1, n / d));
}

export function computeHarnessScore(i: ScoreInputs): ScoreBreakdown {
  const blocks = Math.round(clampRatio(i.workBlocksCompleted, i.workBlocksTarget) * 35);
  const athlete = Math.round(clampRatio(i.athleteSessions, i.athleteTarget) * 25);
  const reviews = Math.round(clampRatio(i.reviewsCompleted, 7) * 15);
  // Distraction control: reward resolving what you parked. No distractions = full marks.
  const distraction =
    i.distractionsTotal === 0
      ? 15
      : Math.round(clampRatio(i.distractionsResolved, i.distractionsTotal) * 15);
  const neverMissTwiceBonus = i.neverMissTwice ? 10 : 0;

  const total = Math.min(
    100,
    blocks + athlete + reviews + distraction + neverMissTwiceBonus
  );

  return { total, blocks, athlete, reviews, distraction, neverMissTwiceBonus };
}

// A small qualitative label for the UI.
export function scoreLabel(score: number): string {
  if (score >= 85) return "Elite week";
  if (score >= 70) return "Strong week";
  if (score >= 50) return "Solid, building";
  if (score >= 30) return "Inconsistent";
  return "Reset and restart";
}
