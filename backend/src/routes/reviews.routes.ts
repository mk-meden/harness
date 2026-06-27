import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { asyncHandler } from "../lib/async-handler.js";
import { requireAuth, getUserId } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { dailyReviewSchema, listDailyReviewsQuery, weeklyReviewSchema } from "../schemas/index.js";
import { dateOnly, startOfWeek } from "../lib/dates.js";
import { getWeek } from "../services/dashboard.service.js";

const router = Router();
router.use(requireAuth);

// POST /api/reviews/daily  — upsert today's (or given date's) shutdown review
router.post(
  "/daily",
  validate(dailyReviewSchema),
  asyncHandler(async (req, res) => {
    const userId = getUserId(req);
    const body = req.body as {
      date?: Date;
      harnessBlocksCompleted?: number;
      athleteWorkDone?: boolean;
      mainOutput?: string;
      biggestDistraction?: string;
      tomorrowFirstTarget?: string;
    };
    const date = dateOnly(body.date ?? new Date());

    const review = await prisma.dailyReview.upsert({
      where: { userId_date: { userId, date } },
      create: {
        userId,
        date,
        harnessBlocksCompleted: body.harnessBlocksCompleted ?? 0,
        athleteWorkDone: body.athleteWorkDone ?? false,
        mainOutput: body.mainOutput ?? null,
        biggestDistraction: body.biggestDistraction ?? null,
        tomorrowFirstTarget: body.tomorrowFirstTarget ?? null,
      },
      update: {
        harnessBlocksCompleted: body.harnessBlocksCompleted,
        athleteWorkDone: body.athleteWorkDone,
        mainOutput: body.mainOutput,
        biggestDistraction: body.biggestDistraction,
        tomorrowFirstTarget: body.tomorrowFirstTarget,
      },
    });
    res.json({ review, message: "Locked in. Rest, earned." });
  })
);

// GET /api/reviews/daily?limit=14
router.get(
  "/daily",
  validate(listDailyReviewsQuery, "query"),
  asyncHandler(async (req, res) => {
    const userId = getUserId(req);
    const { limit } = req.query as unknown as { limit: number };
    const reviews = await prisma.dailyReview.findMany({
      where: { userId },
      orderBy: { date: "desc" },
      take: limit,
    });
    res.json({ reviews });
  })
);

// POST /api/reviews/weekly — upsert; computed stats are filled from the dashboard.
router.post(
  "/weekly",
  validate(weeklyReviewSchema),
  asyncHandler(async (req, res) => {
    const userId = getUserId(req);
    const body = req.body as {
      weekStartDate?: Date;
      biggestDistraction?: string;
      bestOutput?: string;
      nextWeekMainMission?: string;
      whatWorked?: string;
      whatToReduce?: string;
    };
    const weekStartDate = dateOnly(
      body.weekStartDate ? startOfWeek(body.weekStartDate) : startOfWeek(new Date())
    );

    // Pull the computed weekly numbers so the stored review is self-contained.
    const week = await getWeek(userId);

    const review = await prisma.weeklyReview.upsert({
      where: { userId_weekStartDate: { userId, weekStartDate } },
      create: {
        userId,
        weekStartDate,
        workBlocks: week.workBlocks.completed,
        athleteBlocks: week.athleteSessions.total,
        footballSessions: week.football.completed,
        strengthSessions: week.strength.completed,
        neverMissTwice: week.neverMissTwice,
        harnessScore: week.harnessScore,
        biggestDistraction: body.biggestDistraction ?? null,
        bestOutput: body.bestOutput ?? null,
        nextWeekMainMission: body.nextWeekMainMission ?? null,
        whatWorked: body.whatWorked ?? null,
        whatToReduce: body.whatToReduce ?? null,
      },
      update: {
        workBlocks: week.workBlocks.completed,
        athleteBlocks: week.athleteSessions.total,
        footballSessions: week.football.completed,
        strengthSessions: week.strength.completed,
        neverMissTwice: week.neverMissTwice,
        harnessScore: week.harnessScore,
        biggestDistraction: body.biggestDistraction,
        bestOutput: body.bestOutput,
        nextWeekMainMission: body.nextWeekMainMission,
        whatWorked: body.whatWorked,
        whatToReduce: body.whatToReduce,
      },
    });
    res.json({ review, message: "Week closed. +20 XP." });
  })
);

// GET /api/reviews/weekly
router.get(
  "/weekly",
  asyncHandler(async (req, res) => {
    const userId = getUserId(req);
    const reviews = await prisma.weeklyReview.findMany({
      where: { userId },
      orderBy: { weekStartDate: "desc" },
      take: 26,
    });
    res.json({ reviews });
  })
);

export default router;
