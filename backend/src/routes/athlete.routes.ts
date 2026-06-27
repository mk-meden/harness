import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { asyncHandler } from "../lib/async-handler.js";
import { requireAuth, getUserId } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { notFound } from "../lib/http-error.js";
import {
  addMetricSchema,
  createAthleteSessionSchema,
} from "../schemas/index.js";
import { startOfWeek, endOfWeek } from "../lib/dates.js";

const router = Router();
router.use(requireAuth);

const FOOTBALL = ["FOOTBALL_MATCH", "FOOTBALL_DRILLS"];

// POST /api/athlete/sessions
router.post(
  "/sessions",
  validate(createAthleteSessionSchema),
  asyncHandler(async (req, res) => {
    const userId = getUserId(req);
    const body = req.body as {
      sessionType: string;
      target?: string;
      durationMinutes?: number;
      completed: boolean;
      notes?: string;
      metrics?: { metricName: string; metricValue: string }[];
    };

    const session = await prisma.athleteSession.create({
      data: {
        userId,
        sessionType: body.sessionType as never,
        target: body.target ?? null,
        durationMinutes: body.durationMinutes ?? null,
        completed: body.completed,
        notes: body.notes ?? null,
        metrics: body.metrics?.length
          ? {
              create: body.metrics.map((m) => ({
                userId,
                metricName: m.metricName,
                metricValue: m.metricValue,
              })),
            }
          : undefined,
      },
      include: { metrics: true },
    });
    res.status(201).json({ session });
  })
);

// GET /api/athlete/sessions
router.get(
  "/sessions",
  asyncHandler(async (req, res) => {
    const userId = getUserId(req);
    const sessions = await prisma.athleteSession.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { metrics: true },
    });
    res.json({ sessions });
  })
);

// GET /api/athlete/stats  — this week's counts vs targets
router.get(
  "/stats",
  asyncHandler(async (req, res) => {
    const userId = getUserId(req);
    const now = new Date();
    const [settings, sessions] = await Promise.all([
      prisma.userSettings.findUnique({ where: { userId } }),
      prisma.athleteSession.findMany({
        where: { userId, createdAt: { gte: startOfWeek(now), lte: endOfWeek(now) } },
      }),
    ]);

    const football = sessions.filter((s) => FOOTBALL.includes(s.sessionType)).length;
    const strength = sessions.filter((s) => s.sessionType === "STRENGTH").length;
    const running = sessions.filter((s) => s.sessionType === "RUN").length;
    const mobility = sessions.filter((s) => s.sessionType === "MOBILITY").length;

    res.json({
      week: {
        football: { completed: football, target: settings?.footballTargetPerWeek ?? 2 },
        strength: { completed: strength, target: settings?.strengthTargetPerWeek ?? 2 },
        running: { completed: running, target: settings?.runningTargetPerWeek ?? 1 },
        mobility: { completed: mobility, target: 0 },
        total: sessions.length,
      },
    });
  })
);

// POST /api/athlete/sessions/:id/metrics
router.post(
  "/sessions/:id/metrics",
  validate(addMetricSchema),
  asyncHandler(async (req, res) => {
    const userId = getUserId(req);
    const session = await prisma.athleteSession.findFirst({
      where: { id: req.params.id, userId },
    });
    if (!session) throw notFound("Session not found");

    const body = req.body as { metricName: string; metricValue: string };
    const metric = await prisma.athleteMetric.create({
      data: {
        userId,
        sessionId: session.id,
        metricName: body.metricName,
        metricValue: body.metricValue,
      },
    });
    res.status(201).json({ metric });
  })
);

export default router;
