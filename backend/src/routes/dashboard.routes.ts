import { Router } from "express";
import { asyncHandler } from "../lib/async-handler.js";
import { requireAuth, getUserId } from "../middleware/auth.js";
import { getToday, getWeek } from "../services/dashboard.service.js";

const router = Router();
router.use(requireAuth);

// GET /api/dashboard/today
router.get(
  "/today",
  asyncHandler(async (req, res) => {
    res.json(await getToday(getUserId(req)));
  })
);

// GET /api/dashboard/week
router.get(
  "/week",
  asyncHandler(async (req, res) => {
    res.json(await getWeek(getUserId(req)));
  })
);

export default router;
