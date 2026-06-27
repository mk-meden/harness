import { PrismaClient, BlockStatus } from "@prisma/client";
import argon2 from "argon2";
import { DEFAULT_MODES, DEFAULT_SETTINGS } from "../src/lib/default-content.js";

const prisma = new PrismaClient();

// Seeds a demo account so the app shows real, connected data on first run.
// Login:  alex@harness.app  /  harness123
async function main() {
  const email = "alex@harness.app";
  const password = "harness123";

  const passwordHash = await argon2.hash(password, { type: argon2.argon2id });

  const user = await prisma.user.upsert({
    where: { email },
    update: {},
    create: { name: "Alex", email, passwordHash, timezone: "UTC" },
  });
  console.log(`✓ Demo user: ${email} / ${password}`);

  // Default modes
  const existingModes = await prisma.harnessMode.count({ where: { userId: user.id } });
  if (existingModes === 0) {
    await prisma.harnessMode.createMany({
      data: DEFAULT_MODES.map((m) => ({ ...m, userId: user.id })),
    });
    console.log("✓ Seeded 3 default modes");
  }

  // Default settings
  await prisma.userSettings.upsert({
    where: { userId: user.id },
    update: {},
    create: { ...DEFAULT_SETTINGS, user: { connect: { id: user.id } } },
  });
  console.log("✓ Seeded default settings (office Mon–Fri 12:00–20:00)");

  const workMode = await prisma.harnessMode.findFirst({
    where: { userId: user.id, name: { contains: "Work" } },
  });

  // A couple of completed blocks today + an athlete session, so dashboards populate.
  const blockCount = await prisma.harnessBlock.count({ where: { userId: user.id } });
  if (blockCount === 0) {
    const now = new Date();
    const startedAt = new Date(now.getTime() - 90 * 60 * 1000);
    await prisma.harnessBlock.create({
      data: {
        userId: user.id,
        modeId: workMode?.id ?? null,
        target: "SOC analyst study",
        winCondition: "Complete phishing investigation notes + 10 questions",
        nextAction: "Open notes, write first heading",
        durationMinutes: 60,
        startedAt,
        endedAt: new Date(startedAt.getTime() + 60 * 60 * 1000),
        status: BlockStatus.COMPLETED,
        completionResult: "YES",
        visibleOutput: "Completed 12 notes and 10 questions.",
        focusScore: 9,
        energyScore: 7,
        topDistraction: "Texting urge",
      },
    });

    await prisma.parkedDistraction.create({
      data: {
        userId: user.id,
        category: "DATING",
        thought: "I want to text her.",
        returnAction: "Continue SOC notes",
        resolved: false,
      },
    });

    await prisma.athleteSession.create({
      data: {
        userId: user.id,
        sessionType: "FOOTBALL_DRILLS",
        target: "Ball mastery — 100 touches each foot",
        durationMinutes: 35,
        completed: true,
        notes: "Right foot sharp, left needs work.",
        metrics: {
          create: [
            { userId: user.id, metricName: "right_foot_touches", metricValue: "100" },
            { userId: user.id, metricName: "left_foot_touches", metricValue: "100" },
          ],
        },
      },
    });
    console.log("✓ Seeded sample block, parked distraction, athlete session");
  }

  console.log("\nSeed complete. Sign in with alex@harness.app / harness123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
