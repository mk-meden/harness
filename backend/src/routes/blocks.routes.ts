import { Router } from "express";
import { BlockStatus } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { asyncHandler } from "../lib/async-handler.js";
import { requireAuth, getUserId } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { badRequest, notFound } from "../lib/http-error.js";
import {
  completeBlockSchema,
  listBlocksQuery,
  startBlockSchema,
} from "../schemas/index.js";

const router = Router();
router.use(requireAuth);

// Map the reported completion result to a stored block status.
function statusFromResult(result: "YES" | "PARTIAL" | "NO"): BlockStatus {
  if (result === "YES") return BlockStatus.COMPLETED;
  if (result === "PARTIAL") return BlockStatus.PARTIAL;
  return BlockStatus.FAILED;
}

// POST /api/blocks/start
router.post(
  "/start",
  validate(startBlockSchema),
  asyncHandler(async (req, res) => {
    const userId = getUserId(req);
    const body = req.body as {
      modeId?: string;
      target: string;
      winCondition: string;
      nextAction?: string;
      durationMinutes: number;
    };

    // Validate mode ownership if provided.
    if (body.modeId) {
      const mode = await prisma.harnessMode.findFirst({
        where: { id: body.modeId, userId },
      });
      if (!mode) throw badRequest("Mode does not belong to you");
    }

    // Auto-cancel any dangling active block so there's only one live block.
    await prisma.harnessBlock.updateMany({
      where: { userId, status: BlockStatus.ACTIVE },
      data: { status: BlockStatus.CANCELLED, endedAt: new Date() },
    });

    const block = await prisma.harnessBlock.create({
      data: {
        userId,
        modeId: body.modeId ?? null,
        target: body.target,
        winCondition: body.winCondition,
        nextAction: body.nextAction ?? null,
        durationMinutes: body.durationMinutes,
        startedAt: new Date(),
        status: BlockStatus.ACTIVE,
      },
      include: { mode: true },
    });

    res.status(201).json({ block });
  })
);

// POST /api/blocks/:id/complete
router.post(
  "/:id/complete",
  validate(completeBlockSchema),
  asyncHandler(async (req, res) => {
    const userId = getUserId(req);
    const body = req.body as {
      completionResult: "YES" | "PARTIAL" | "NO";
      visibleOutput?: string;
      focusScore?: number;
      energyScore?: number;
      topDistraction?: string;
    };

    const existing = await prisma.harnessBlock.findFirst({
      where: { id: req.params.id, userId },
    });
    if (!existing) throw notFound("Block not found");
    if (existing.status !== BlockStatus.ACTIVE) {
      throw badRequest("Block is not active");
    }

    const block = await prisma.harnessBlock.update({
      where: { id: existing.id },
      data: {
        status: statusFromResult(body.completionResult),
        completionResult: body.completionResult,
        visibleOutput: body.visibleOutput ?? null,
        focusScore: body.focusScore ?? null,
        energyScore: body.energyScore ?? null,
        topDistraction: body.topDistraction ?? null,
        endedAt: new Date(),
      },
      include: { mode: true },
    });

    res.json({ block, message: "Block complete. Proof added." });
  })
);

// PATCH /api/blocks/:id/cancel
router.patch(
  "/:id/cancel",
  asyncHandler(async (req, res) => {
    const userId = getUserId(req);
    const existing = await prisma.harnessBlock.findFirst({
      where: { id: req.params.id, userId },
    });
    if (!existing) throw notFound("Block not found");

    const block = await prisma.harnessBlock.update({
      where: { id: existing.id },
      data: { status: BlockStatus.CANCELLED, endedAt: new Date() },
    });
    res.json({ block });
  })
);

// GET /api/blocks
router.get(
  "/",
  validate(listBlocksQuery, "query"),
  asyncHandler(async (req, res) => {
    const userId = getUserId(req);
    const { limit, status } = req.query as unknown as {
      limit: number;
      status?: BlockStatus;
    };
    const blocks = await prisma.harnessBlock.findMany({
      where: { userId, ...(status ? { status } : {}) },
      orderBy: { startedAt: "desc" },
      take: limit,
      include: { mode: true },
    });
    res.json({ blocks });
  })
);

// GET /api/blocks/:id
router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const userId = getUserId(req);
    const block = await prisma.harnessBlock.findFirst({
      where: { id: req.params.id, userId },
      include: { mode: true, distractions: true },
    });
    if (!block) throw notFound("Block not found");
    res.json({ block });
  })
);

export default router;
