import { prisma } from "../lib/prisma.js";
import {
  addDays,
  endOfDay,
  endOfWeek,
  startOfDay,
  startOfWeek,
} from "../lib/dates.js";
import { computeHarnessScore, scoreLabel } from "../lib/score.js";
import { computeTotalXp, levelFromXp } from "../lib/xp.js";
import { BlockStatus, type UserSettings } from "@prisma/client";

const WEEKDAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const FOOTBALL_TYPES = ["FOOTBALL_MATCH", "FOOTBALL_DRILLS"] as const;

async function getSettings(userId: string): Promise<UserSettings> {
  const settings = await prisma.userSettings.findUnique({ where: { userId } });
  if (settings) return settings;
  // Defensive: create defaults if missing (e.g. legacy users).
  return prisma.userSettings.create({
    data: { user: { connect: { id: userId } } },
  });
}

function dailyMinimumFor(date: Date, settings: UserSettings): number {
  const isOfficeDay = settings.officeDays.includes(date.getDay());
  return isOfficeDay ? settings.weekdayMinimumBlocks : settings.weekendMinimumBlocks;
}

function isoWeekNumber(d: Date): number {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - dayNum + 3);
  const firstThursday = new Date(Date.UTC(date.getUTCFullYear(), 0, 4));
  const diff = date.getTime() - firstThursday.getTime();
  return 1 + Math.round(diff / (7 * 24 * 3600 * 1000));
}

// Count blocks that "count" toward the daily minimum: completed or partial.
function isCountedBlock(status: BlockStatus): boolean {
  return status === BlockStatus.COMPLETED || status === BlockStatus.PARTIAL;
}

// ─────────────────────── TODAY / COMMAND CENTER ───────────────────────

export async function getToday(userId: string) {
  const settings = await getSettings(userId);
  const now = new Date();
  const dayStart = startOfDay(now);
  const dayEnd = endOfDay(now);

  const [todayBlocks, activeBlock, modes, athleteToday, yesterdayReview] =
    await Promise.all([
      prisma.harnessBlock.findMany({
        where: { userId, startedAt: { gte: dayStart, lte: dayEnd } },
        orderBy: { startedAt: "asc" },
        include: { mode: true },
      }),
      prisma.harnessBlock.findFirst({
        where: { userId, status: BlockStatus.ACTIVE },
        orderBy: { startedAt: "desc" },
        include: { mode: true },
      }),
      prisma.harnessMode.findMany({ where: { userId }, orderBy: { createdAt: "asc" } }),
      prisma.athleteSession.count({
        where: { userId, createdAt: { gte: dayStart, lte: dayEnd } },
      }),
      prisma.dailyReview.findFirst({
        where: { userId, date: addDays(dayStart, -1) },
      }),
    ]);

  const completedBlocks = todayBlocks.filter((b) => isCountedBlock(b.status)).length;
  const dailyMinimum = dailyMinimumFor(now, settings);
  const minimumMet = completedBlocks >= dailyMinimum;
  const isOfficeDay = settings.officeDays.includes(now.getDay());

  // Next suggested mode: Work until minimum met, then Human Mode.
  const workMode = modes.find((m) => /work/i.test(m.name)) ?? modes[0] ?? null;
  const humanMode = modes.find((m) => /human/i.test(m.name)) ?? null;
  const nextMode = minimumMet ? humanMode ?? workMode : workMode;

  // First target: prefer an existing active block, else yesterday's planned target.
  const firstTarget =
    activeBlock?.target ??
    todayBlocks.find((b) => b.status === BlockStatus.ACTIVE)?.target ??
    yesterdayReview?.tomorrowFirstTarget ??
    null;

  const xp = await computeUserXp(userId);

  return {
    date: now.toISOString(),
    weekday: WEEKDAY[now.getDay()],
    dateLabel: `${MONTH[now.getMonth()]} ${now.getDate()}`,
    isOfficeDay,
    office: {
      start: settings.officeStartTime,
      end: settings.officeEndTime,
      isOfficeDay,
    },
    dailyMinimum,
    completedBlocks,
    minimumMet,
    activeBlock: activeBlock
      ? {
          id: activeBlock.id,
          target: activeBlock.target,
          winCondition: activeBlock.winCondition,
          durationMinutes: activeBlock.durationMinutes,
          startedAt: activeBlock.startedAt.toISOString(),
          mode: activeBlock.mode
            ? { id: activeBlock.mode.id, name: activeBlock.mode.name, color: activeBlock.mode.color }
            : null,
        }
      : null,
    nextSuggestedMode: nextMode
      ? {
          id: nextMode.id,
          name: nextMode.name,
          identityLine: nextMode.identityLine,
          color: nextMode.color,
        }
      : null,
    firstTarget,
    socialMode: {
      unlocked: minimumMet,
      label: minimumMet
        ? "You earned Human Mode."
        : "Locked until daily minimum is complete",
    },
    athleteToday: { sessions: athleteToday },
    level: {
      value: xp.level,
      title: xp.title,
      progress: xp.progress,
      totalXp: xp.totalXp,
    },
  };
}

// ─────────────────────────── WEEK ───────────────────────────

export async function getWeek(userId: string) {
  const settings = await getSettings(userId);
  const now = new Date();
  const weekStart = startOfWeek(now);
  const weekEnd = endOfWeek(now);

  const [blocks, sessions, distractions, dailyReviews] = await Promise.all([
    prisma.harnessBlock.findMany({
      where: { userId, startedAt: { gte: weekStart, lte: weekEnd } },
    }),
    prisma.athleteSession.findMany({
      where: { userId, createdAt: { gte: weekStart, lte: weekEnd } },
    }),
    prisma.parkedDistraction.findMany({
      where: { userId, createdAt: { gte: weekStart, lte: weekEnd } },
    }),
    prisma.dailyReview.findMany({
      where: { userId, date: { gte: weekStart, lte: weekEnd } },
    }),
  ]);

  const workBlocksCompleted = blocks.filter((b) => isCountedBlock(b.status)).length;
  const footballSessions = sessions.filter((s) =>
    (FOOTBALL_TYPES as readonly string[]).includes(s.sessionType)
  ).length;
  const strengthSessions = sessions.filter((s) => s.sessionType === "STRENGTH").length;
  const runningSessions = sessions.filter((s) => s.sessionType === "RUN").length;

  // Weekly work target = sum of daily minimums across the week.
  let workTarget = 0;
  for (let i = 0; i < 7; i++) workTarget += dailyMinimumFor(addDays(weekStart, i), settings);

  const athleteTarget =
    settings.footballTargetPerWeek +
    settings.strengthTargetPerWeek +
    settings.runningTargetPerWeek;

  const nmt = await computeNeverMissTwice(userId, settings);
  const distractionsResolved = distractions.filter((d) => d.resolved).length;

  const breakdown = computeHarnessScore({
    workBlocksCompleted,
    workBlocksTarget: workTarget,
    athleteSessions: sessions.length,
    athleteTarget,
    reviewsCompleted: dailyReviews.length,
    distractionsResolved,
    distractionsTotal: distractions.length,
    neverMissTwice: nmt.neverMissTwice,
  });

  return {
    weekStart: weekStart.toISOString(),
    weekEnd: weekEnd.toISOString(),
    weekNumber: isoWeekNumber(now),
    workBlocks: { completed: workBlocksCompleted, target: workTarget },
    athleteSessions: { total: sessions.length, target: athleteTarget },
    football: { completed: footballSessions, target: settings.footballTargetPerWeek },
    strength: { completed: strengthSessions, target: settings.strengthTargetPerWeek },
    running: { completed: runningSessions, target: settings.runningTargetPerWeek },
    distractions: { total: distractions.length, resolved: distractionsResolved },
    neverMissTwice: nmt.neverMissTwice,
    missedDays: nmt.missedDays,
    harnessScore: breakdown.total,
    scoreLabel: scoreLabel(breakdown.total),
    breakdown,
  };
}

// ─────────────────── NEVER MISS TWICE (trailing 14d) ───────────────────

export async function computeNeverMissTwice(userId: string, settings: UserSettings) {
  const now = new Date();
  const windowStart = startOfDay(addDays(now, -13));
  const blocks = await prisma.harnessBlock.findMany({
    where: { userId, startedAt: { gte: windowStart, lte: endOfDay(now) } },
    select: { startedAt: true, status: true },
  });

  // Map each of the last 14 days -> completed counted blocks.
  const missedDays: string[] = [];
  let missedStreak = 0;
  let missedTwiceInARow = false;

  for (let i = 13; i >= 0; i--) {
    const day = startOfDay(addDays(now, -i));
    const dayEnd = endOfDay(day);
    const count = blocks.filter(
      (b) => isCountedBlock(b.status) && b.startedAt >= day && b.startedAt <= dayEnd
    ).length;
    const minimum = dailyMinimumFor(day, settings);
    // Don't count today as "missed" (still in progress).
    const isToday = i === 0;
    const missed = !isToday && count < minimum;
    if (missed) {
      missedDays.push(day.toISOString());
      missedStreak++;
      if (missedStreak >= 2) missedTwiceInARow = true;
    } else {
      missedStreak = 0;
    }
  }

  return { neverMissTwice: !missedTwiceInARow, missedDays };
}

// ─────────────────────────── XP ───────────────────────────

export async function computeUserXp(userId: string) {
  const [blocksCompleted, winConditionsMet, distractionsParked, athleteSessions, dailyReviews, weeklyReviews] =
    await Promise.all([
      prisma.harnessBlock.count({
        where: { userId, status: { in: [BlockStatus.COMPLETED, BlockStatus.PARTIAL] } },
      }),
      prisma.harnessBlock.count({ where: { userId, completionResult: "YES" } }),
      prisma.parkedDistraction.count({ where: { userId } }),
      prisma.athleteSession.count({ where: { userId } }),
      prisma.dailyReview.count({ where: { userId } }),
      prisma.weeklyReview.count({ where: { userId } }),
    ]);

  const totalXp = computeTotalXp({
    blocksCompleted,
    winConditionsMet,
    distractionsParked,
    athleteSessions,
    dailyReviews,
    weeklyReviews,
  });
  return levelFromXp(totalXp);
}
