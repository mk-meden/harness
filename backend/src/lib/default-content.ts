import type { Prisma } from "@prisma/client";

// The three default modes seeded for every new user. Colors mirror the design:
// Work = electric blue (focus), Athlete = neon green (proof), Human = silver.
export const DEFAULT_MODES: Omit<Prisma.HarnessModeCreateManyInput, "userId">[] = [
  {
    name: "Work Harness",
    purpose:
      "SOC study, AI automation, YouTube, client work, portfolio, career growth.",
    identityLine: "I execute one target until the block ends.",
    activationPhrase:
      "Harness activated. For the next block, I am not available to distraction. I choose one target. I only need the next correct action. Distractions are parked, not obeyed. Execute.",
    rules: [
      "One target per block.",
      "Distractions are parked, not obeyed.",
      "Visible output required.",
      "Only the next correct action matters.",
    ],
    color: "#6A98F0",
  },
  {
    name: "Athlete Harness",
    purpose:
      "Football, running, strength training, dribbling drills, lean body development.",
    identityLine: "I train even when I do not feel like training.",
    activationPhrase:
      "Athlete Harness activated. The body trains regardless of mood. Complete the mission, log the proof.",
    rules: [
      "Train even when you do not feel like it.",
      "Technique before intensity.",
      "Log the session as proof.",
      "Your mood is not the boss.",
    ],
    color: "#46E0A0",
  },
  {
    name: "Human Mode",
    purpose: "Dating, friends, rest, entertainment, family, recovery.",
    identityLine: "I enjoy life after earning control of the day.",
    activationPhrase:
      "Human Mode unlocked. The work is done. Be present, recover, and enjoy life — you earned it.",
    rules: [
      "Earned after the daily minimum.",
      "Be fully present.",
      "Recovery is part of the system.",
    ],
    color: "#C9D1DC",
  },
];

// Default settings: office Mon–Fri 12:00–20:00; minimums and athlete targets.
export const DEFAULT_SETTINGS: Omit<
  Prisma.UserSettingsCreateInput,
  "user" | "id"
> = {
  officeDays: [1, 2, 3, 4, 5],
  officeStartTime: "12:00",
  officeEndTime: "20:00",
  weekdayMinimumBlocks: 1,
  weekendMinimumBlocks: 3,
  footballTargetPerWeek: 2,
  strengthTargetPerWeek: 2,
  runningTargetPerWeek: 1,
};
