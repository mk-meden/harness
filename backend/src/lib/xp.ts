// Lightweight XP + level system — the reward layer shown in the design
// (LVL 4 · Focused Operator, +25 XP, progress bar). Derived from activity
// counts so we never have to store a mutable XP balance.

export const XP = {
  BLOCK_COMPLETED: 10,
  WIN_CONDITION_MET: 15,
  DISTRACTION_PARKED: 5,
  ATHLETE_SESSION: 20,
  DAILY_REVIEW: 10,
  WEEKLY_REVIEW: 20,
} as const;

export interface XpCounts {
  blocksCompleted: number;
  winConditionsMet: number;
  distractionsParked: number;
  athleteSessions: number;
  dailyReviews: number;
  weeklyReviews: number;
}

export function computeTotalXp(c: XpCounts): number {
  return (
    c.blocksCompleted * XP.BLOCK_COMPLETED +
    c.winConditionsMet * XP.WIN_CONDITION_MET +
    c.distractionsParked * XP.DISTRACTION_PARKED +
    c.athleteSessions * XP.ATHLETE_SESSION +
    c.dailyReviews * XP.DAILY_REVIEW +
    c.weeklyReviews * XP.WEEKLY_REVIEW
  );
}

const TITLES = [
  "Initiate",
  "Operator",
  "Disciplined Operator",
  "Focused Operator",
  "Relentless Operator",
  "Mission Lead",
  "Commander",
  "Vanguard",
];

// Each level costs 250 XP more than the previous (1->2 = 250, 2->3 = 500, ...).
function xpForLevel(level: number): number {
  // cumulative XP required to *reach* `level`
  let total = 0;
  for (let l = 1; l < level; l++) total += l * 250;
  return total;
}

export interface LevelInfo {
  level: number;
  title: string;
  totalXp: number;
  intoLevel: number; // xp earned within the current level
  span: number; // xp needed to clear the current level
  progress: number; // 0..1
}

export function levelFromXp(totalXp: number): LevelInfo {
  let level = 1;
  while (xpForLevel(level + 1) <= totalXp && level < 99) level++;
  const floor = xpForLevel(level);
  const span = level * 250;
  const intoLevel = totalXp - floor;
  return {
    level,
    title: TITLES[Math.min(level - 1, TITLES.length - 1)],
    totalXp,
    intoLevel,
    span,
    progress: span > 0 ? Math.max(0, Math.min(1, intoLevel / span)) : 0,
  };
}
