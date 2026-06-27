import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { asyncHandler } from "../lib/async-handler.js";
import { requireAuth, getUserId } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { notFound } from "../lib/http-error.js";
import { createModeSchema, updateModeSchema } from "../schemas/index.js";

const router = Router();
router.use(requireAuth);

// GET /api/modes
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const modes = await prisma.harnessMode.findMany({
      where: { userId: getUserId(req) },
      orderBy: { createdAt: "asc" },
    });
    res.json({ modes });
  })
);

// POST /api/modes
router.post(
  "/",
  validate(createModeSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as Record<string, unknown>;
    const mode = await prisma.harnessMode.create({
      data: {
        userId: getUserId(req),
        name: body.name as string,
        purpose: body.purpose as string,
        identityLine: body.identityLine as string,
        activationPhrase: body.activationPhrase as string,
        rules: (body.rules as string[]) ?? [],
        color: (body.color as string) ?? "#6A98F0",
      },
    });
    res.status(201).json({ mode });
  })
);

// PATCH /api/modes/:id
router.patch(
  "/:id",
  validate(updateModeSchema),
  asyncHandler(async (req, res) => {
    const userId = getUserId(req);
    const existing = await prisma.harnessMode.findFirst({
      where: { id: req.params.id, userId },
    });
    if (!existing) throw notFound("Mode not found");

    const mode = await prisma.harnessMode.update({
      where: { id: existing.id },
      data: req.body as Record<string, unknown>,
    });
    res.json({ mode });
  })
);

// DELETE /api/modes/:id
router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const userId = getUserId(req);
    const existing = await prisma.harnessMode.findFirst({
      where: { id: req.params.id, userId },
    });
    if (!existing) throw notFound("Mode not found");
    await prisma.harnessMode.delete({ where: { id: existing.id } });
    res.status(204).send();
  })
);

export default router;
