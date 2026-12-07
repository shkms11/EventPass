import { config } from "dotenv";
import { sampleEvents } from "../src/features/events/data/events";

config({ path: [".env.local", ".env"] });

async function main() {
  if (
    process.env.NODE_ENV === "production" &&
    process.env.SEED_SAMPLE_EVENTS_CONFIRM !== "true"
  ) {
    throw new Error(
      "Set SEED_SAMPLE_EVENTS_CONFIRM=true to seed sample events in production.",
    );
  }

  const { prisma } = await import("@/lib/prisma");

  try {
    for (const event of sampleEvents) {
      const data = {
        ...event,
        startsAt: new Date(`${event.startsAt}T00:00:00.000Z`),
      };

      await prisma.event.upsert({
        where: { slug: event.slug },
        create: data,
        update: data,
      });
    }

    console.info(`Seeded ${sampleEvents.length} sample events.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
