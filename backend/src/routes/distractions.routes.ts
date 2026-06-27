import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { asyncHandler } from "../lib/async-handler.js";
import { requireAuth, getUserId } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { badRequest, notFound } from "../lib/http-error.js";
import {
  createDistractionSchema,
  listDistractionsQuery,
  updateDistractionSchema,
} from "../schemas/index.js";

const router = Router();
router.use(requireAuth);

// POST /api/distractions  — park a thought
router.post(
  "/",
  validate(createDistractionSchema),
  asyncHandler(async (req, res) => {
    const userId = getUserId(req);
    const body = req.body as {
      blockId?: string;
      category: string;
      thought: string;
      parkUntil?: Date;
      returnAction?: string;
    };

    if (body.blockId) {
      const block = await prisma.harnessBlock.findFirst({
        where: { id: body.blockId, userId },
      });
      if (!block) throw badRequest("Block does not belong to you");
    }

    const distraction = await prisma.parkedDistraction.create({
      data: {
        userId,
        blockId: body.blockId ?? null,
        category: body.category as never,
        thought: body.thought,
        parkUntil: body.parkUntil ?? null,
        returnAction: body.returnAction ?? null,
      },
    });
    res.status(201).json({ distraction, message: "Park the thought. Return to mission." });
  })
);

// GET /api/distractions?resolved=true|false
router.get(
  "/",
  validate(listDistractionsQuery, "query"),
  asyncHandler(async (req, res) => {
    const userId = getUserId(req);
    const { resolved } = req.query as unknown as { resolved?: boolean };
    const distractions = await prisma.parkedDistraction.findMany({
      where: { userId, ...(resolved === undefined ? {} : { resolved }) },
      orderBy: [{ resolved: "asc" }, { createdAt: "desc" }],
    });
    res.json({ distractions });
  })
);

// PATCH /api/distractions/:id/resolve
router.patch(
  "/:id/resolve",
  asyncHandler(async (req, res) => {
    const userId = getUserId(req);
    const existing = await prisma.parkedDistraction.findFirst({
      where: { id: req.params.id, userId },
    });
    if (!existing) throw notFound("Distraction not found");

    const distraction = await prisma.parkedDistraction.update({
      where: { id: existing.id },
      data: { resolved: true, resolvedAt: new Date() },
    });
    res.json({ distraction });
  })
);

// PATCH /api/distractions/:id  — edit / toggle
router.patch(
  "/:id",
  validate(updateDistractionSchema),
  asyncHandler(async (req, res) => {
    const userId = getUserId(req);
    const existing = await prisma.parkedDistraction.findFirst({
      where: { id: req.params.id, userId },
    });
    if (!existing) throw notFound("Distraction not found");

    const body = req.body as Record<string, unknown>;
    const data: Record<string, unknown> = { ...body };
    // Keep resolvedAt in sync when resolved flips.
    if (body.resolved === true && !existing.resolved) data.resolvedAt = new Date();
    if (body.resolved === false) data.resolvedAt = null;

    const distraction = await prisma.parkedDistraction.update({
      where: { id: existing.id },
      data: data as never,
    });
    res.json({ distraction });
  })
);

export default router;
