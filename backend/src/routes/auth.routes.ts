import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { asyncHandler } from "../lib/async-handler.js";
import { validate } from "../middleware/validate.js";
import { requireAuth, getUserId } from "../middleware/auth.js";
import { hashPassword, verifyPassword } from "../lib/password.js";
import { signToken } from "../lib/jwt.js";
import { conflict, unauthorized } from "../lib/http-error.js";
import { provisionDefaults } from "../services/provision.service.js";
import { loginSchema, registerSchema } from "../schemas/index.js";

const router = Router();

function publicUser(u: { id: string; name: string; email: string; timezone: string; createdAt: Date }) {
  return { id: u.id, name: u.name, email: u.email, timezone: u.timezone, createdAt: u.createdAt };
}

// POST /api/auth/register
router.post(
  "/register",
  validate(registerSchema),
  asyncHandler(async (req, res) => {
    const { name, email, password, timezone } = req.body as {
      name: string;
      email: string;
      password: string;
      timezone?: string;
    };

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) throw conflict("An account with that email already exists");

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: { name, email, passwordHash, timezone: timezone ?? "UTC" },
    });

    // Seed default modes + settings for the new user.
    await provisionDefaults(user.id);

    const token = signToken({ sub: user.id, email: user.email });
    res.status(201).json({ token, user: publicUser(user) });
  })
);

// POST /api/auth/login
router.post(
  "/login",
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body as { email: string; password: string };
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) throw unauthorized("Invalid email or password");

    const ok = await verifyPassword(user.passwordHash, password);
    if (!ok) throw unauthorized("Invalid email or password");

    const token = signToken({ sub: user.id, email: user.email });
    res.json({ token, user: publicUser(user) });
  })
);

// GET /api/auth/me
router.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({ where: { id: getUserId(req) } });
    if (!user) throw unauthorized();
    res.json({ user: publicUser(user) });
  })
);

export default router;
