import { prisma } from "../lib/prisma.js";
import { DEFAULT_MODES, DEFAULT_SETTINGS } from "../lib/default-content.js";

// Creates the three default modes + default settings for a freshly registered
// user. Idempotent: skips anything that already exists.
export async function provisionDefaults(userId: string): Promise<void> {
  const existingModes = await prisma.harnessMode.count({ where: { userId } });
  if (existingModes === 0) {
    await prisma.harnessMode.createMany({
      data: DEFAULT_MODES.map((m) => ({ ...m, userId })),
    });
  }

  const existingSettings = await prisma.userSettings.findUnique({
    where: { userId },
  });
  if (!existingSettings) {
    await prisma.userSettings.create({
      data: { ...DEFAULT_SETTINGS, user: { connect: { id: userId } } },
    });
  }
}
