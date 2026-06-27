import { Router } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { asyncHandler } from "../lib/async-handler.js";
import { requireAuth, getUserId } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { updateSettingsSchema } from "../schemas/index.js";

const router = Router();
router.use(requireAuth);

// GET /api/settings
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const userId = getUserId(req);
    const settings =
      (await prisma.userSettings.findUnique({ where: { userId } })) ??
      (await prisma.userSettings.create({ data: { user: { connect: { id: userId } } } }));
    res.json({ settings });
  })
);

// PATCH /api/settings
router.patch(
  "/",
  validate(updateSettingsSchema),
  asyncHandler(async (req, res) => {
    const userId = getUserId(req);
    const data = req.body as Prisma.UserSettingsUncheckedUpdateInput;
    const settings = await prisma.userSettings.upsert({
      where: { userId },
      create: { userId, ...data } as Prisma.UserSettingsUncheckedCreateInput,
      update: data,
    });
    res.json({ settings });
  })
);

export default router;
