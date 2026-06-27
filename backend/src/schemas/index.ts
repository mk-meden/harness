import { z } from "zod";

// ─────────────────────────── Auth ───────────────────────────

export const registerSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80),
  email: z.string().trim().toLowerCase().email("Valid email required"),
  password: z.string().min(8, "Password must be at least 8 characters").max(200),
  timezone: z.string().trim().max(64).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Valid email required"),
  password: z.string().min(1, "Password is required"),
});

// ─────────────────────────── Modes ───────────────────────────

export const createModeSchema = z.object({
  name: z.string().trim().min(1).max(60),
  purpose: z.string().trim().min(1).max(400),
  identityLine: z.string().trim().min(1).max(200),
  activationPhrase: z.string().trim().min(1).max(600),
  rules: z.array(z.string().trim().min(1).max(200)).max(20).optional(),
  color: z
    .string()
    .regex(/^#([0-9a-fA-F]{6})$/, "Color must be a hex like #6A98F0")
    .optional(),
});

export const updateModeSchema = createModeSchema.partial();

// ─────────────────────────── Blocks ───────────────────────────

export const startBlockSchema = z.object({
  modeId: z.string().cuid().optional(),
  target: z.string().trim().min(1, "A target is required").max(200),
  winCondition: z.string().trim().min(1, "A win condition is required").max(300),
  nextAction: z.string().trim().max(300).optional(),
  durationMinutes: z.coerce.number().int().min(1).max(480).default(60),
});

export const completeBlockSchema = z.object({
  completionResult: z.enum(["YES", "PARTIAL", "NO"]),
  visibleOutput: z.string().trim().max(600).optional(),
  focusScore: z.coerce.number().int().min(1).max(10).optional(),
  energyScore: z.coerce.number().int().min(1).max(10).optional(),
  topDistraction: z.string().trim().max(200).optional(),
});

export const listBlocksQuery = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(30),
  status: z.enum(["ACTIVE", "COMPLETED", "PARTIAL", "FAILED", "CANCELLED"]).optional(),
});

// ─────────────────────── Distractions ───────────────────────

export const distractionCategories = [
  "DATING",
  "YOUTUBE_IDEA",
  "AI_IDEA",
  "WORRY",
  "SOCIAL_MEDIA",
  "FOOTBALL",
  "OTHER",
] as const;

export const createDistractionSchema = z.object({
  blockId: z.string().cuid().optional(),
  category: z.enum(distractionCategories).default("OTHER"),
  thought: z.string().trim().min(1, "Describe the thought").max(400),
  parkUntil: z.coerce.date().optional(),
  returnAction: z.string().trim().max(300).optional(),
});

export const updateDistractionSchema = z.object({
  category: z.enum(distractionCategories).optional(),
  thought: z.string().trim().min(1).max(400).optional(),
  parkUntil: z.coerce.date().nullable().optional(),
  returnAction: z.string().trim().max(300).nullable().optional(),
  resolved: z.boolean().optional(),
});

export const listDistractionsQuery = z.object({
  resolved: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
});

// ─────────────────────────── Athlete ───────────────────────────

export const athleteSessionTypes = [
  "FOOTBALL_MATCH",
  "FOOTBALL_DRILLS",
  "STRENGTH",
  "RUN",
  "MOBILITY",
] as const;

export const createAthleteSessionSchema = z.object({
  sessionType: z.enum(athleteSessionTypes),
  target: z.string().trim().max(200).optional(),
  durationMinutes: z.coerce.number().int().min(1).max(480).optional(),
  completed: z.boolean().default(true),
  notes: z.string().trim().max(600).optional(),
  metrics: z
    .array(
      z.object({
        metricName: z.string().trim().min(1).max(60),
        metricValue: z.string().trim().min(1).max(60),
      })
    )
    .max(20)
    .optional(),
});

export const addMetricSchema = z.object({
  metricName: z.string().trim().min(1).max(60),
  metricValue: z.string().trim().min(1).max(60),
});

// ─────────────────────────── Reviews ───────────────────────────

export const dailyReviewSchema = z.object({
  date: z.coerce.date().optional(), // defaults to today
  harnessBlocksCompleted: z.coerce.number().int().min(0).max(50).optional(),
  athleteWorkDone: z.boolean().optional(),
  mainOutput: z.string().trim().max(600).optional(),
  biggestDistraction: z.string().trim().max(300).optional(),
  tomorrowFirstTarget: z.string().trim().max(300).optional(),
});

export const weeklyReviewSchema = z.object({
  weekStartDate: z.coerce.date().optional(), // defaults to this week's Monday
  biggestDistraction: z.string().trim().max(300).optional(),
  bestOutput: z.string().trim().max(600).optional(),
  nextWeekMainMission: z.string().trim().max(400).optional(),
  whatWorked: z.string().trim().max(600).optional(),
  whatToReduce: z.string().trim().max(600).optional(),
});

export const listDailyReviewsQuery = z.object({
  limit: z.coerce.number().int().min(1).max(60).default(14),
});

// ─────────────────────────── Settings ───────────────────────────

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM (24h)");

export const updateSettingsSchema = z.object({
  officeDays: z.array(z.number().int().min(0).max(6)).max(7).optional(),
  officeStartTime: hhmm.optional(),
  officeEndTime: hhmm.optional(),
  weekdayMinimumBlocks: z.coerce.number().int().min(0).max(12).optional(),
  weekendMinimumBlocks: z.coerce.number().int().min(0).max(12).optional(),
  footballTargetPerWeek: z.coerce.number().int().min(0).max(14).optional(),
  strengthTargetPerWeek: z.coerce.number().int().min(0).max(14).optional(),
  runningTargetPerWeek: z.coerce.number().int().min(0).max(14).optional(),
});
