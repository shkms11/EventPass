import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getRedisClient, reportRedisFailure } from "@/lib/redis";
import {
  EVENT_CATEGORIES,
  type Event,
  type EventCategory,
  type EventPageData,
} from "./events";

const eventSchema = z.object({
  slug: z.string(),
  title: z.string(),
  category: z.enum(EVENT_CATEGORIES),
  startsAt: z.string(),
  startTime: z.string(),
  venue: z.string(),
  neighborhood: z.string(),
  city: z.string(),
  price: z.number(),
  remainingTickets: z.number(),
  badge: z.string(),
  image: z.string(),
  description: z.string(),
  organizer: z.string(),
  featured: z.boolean(),
});

const eventPageSchema = z.object({
  events: z.array(eventSchema),
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().positive(),
});

const featuredEventsSchema = z.array(eventSchema);
const cachedEventSchema = eventSchema.nullable();

interface EventPageQuery {
  query?: string;
  category?: EventCategory;
  page?: number;
}

const PAGE_SIZE = 4;
const CACHE_TTL_SECONDS = 60;
const CACHE_REVISION_TTL_SECONDS = 86_400;
const CACHE_REVISION_KEY = "event:v1:revision";

type EventRecord = NonNullable<Awaited<ReturnType<typeof prisma.event.findUnique>>>;

function toEvent(record: EventRecord): Event {
  return {
    slug: record.slug,
    title: record.title,
    category: z.enum(EVENT_CATEGORIES).parse(record.category),
    startsAt: record.startsAt.toISOString().slice(0, 10),
    startTime: record.startTime,
    venue: record.venue,
    neighborhood: record.neighborhood,
    city: record.city,
    price: record.price,
    remainingTickets: record.remainingTickets,
    badge: record.badge,
    image: record.image,
    description: record.description,
    organizer: record.organizer,
    featured: record.featured,
  };
}

async function getCached<T>(
  key: string,
  schema: z.ZodType<T>,
  load: () => Promise<T>,
): Promise<T> {
  const redis = getRedisClient();
  let canWriteCache = true;
  let cacheKey = key;

  if (redis) {
    let cached: string | null = null;
    try {
      const revision = await redis.get(CACHE_REVISION_KEY);
      cacheKey = `${key}:${revision ?? "0"}`;
      cached = await redis.get(cacheKey);
    } catch (error) {
      reportRedisFailure(error);
      canWriteCache = false;
    }

    if (cached !== null) {
      let payload: unknown;
      try {
        payload = JSON.parse(cached);
      } catch (error) {
        console.warn(
          `Ignoring malformed event cache entry for ${key}.`,
          error instanceof Error ? error.message : "Invalid JSON",
        );
      }

      if (payload !== undefined) {
        const parsed = schema.safeParse(payload);
        if (parsed.success) {
          return parsed.data;
        }
        console.warn(`Ignoring invalid event cache entry for ${key}.`);
      }
    }
  }

  const result = await load();

  if (redis && canWriteCache) {
    try {
      await redis.set(cacheKey, JSON.stringify(result), "EX", CACHE_TTL_SECONDS);
    } catch (error) {
      reportRedisFailure(error);
    }
  }

  return result;
}

export async function getEventPage({
  query = "",
  category,
  page = 1,
}: EventPageQuery = {}): Promise<EventPageData> {
  const normalizedQuery = query.trim().slice(0, 120).toLowerCase();
  const requestedPage =
    Number.isSafeInteger(page) && page > 0 ? Math.min(page, 1_000_000) : 1;
  const queryHash = createHash("sha256").update(normalizedQuery).digest("hex");
  const key = [
    "event:v1:list",
    category ? encodeURIComponent(category) : "all",
    queryHash,
    requestedPage,
  ].join(":");

  return getCached(key, eventPageSchema, async () => {
    const where = {
      ...(category ? { category } : {}),
      ...(normalizedQuery
        ? {
            OR: [
              { title: { contains: normalizedQuery, mode: "insensitive" as const } },
              { venue: { contains: normalizedQuery, mode: "insensitive" as const } },
              {
                neighborhood: {
                  contains: normalizedQuery,
                  mode: "insensitive" as const,
                },
              },
              { city: { contains: normalizedQuery, mode: "insensitive" as const } },
            ],
          }
        : {}),
    };

    const total = await prisma.event.count({ where });
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const currentPage = Math.min(requestedPage, totalPages);
    const records = await prisma.event.findMany({
      where,
      orderBy: [{ startsAt: "asc" }, { slug: "asc" }],
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    });

    return {
      events: records.map(toEvent),
      page: currentPage,
      pageSize: PAGE_SIZE,
      total,
      totalPages,
    };
  });
}

export async function getFeaturedEvents(): Promise<Event[]> {
  return getCached("event:v1:featured", featuredEventsSchema, async () => {
    const records = await prisma.event.findMany({
      where: { featured: true },
      orderBy: [{ startsAt: "asc" }, { slug: "asc" }],
      take: 3,
    });
    return records.map(toEvent);
  });
}

export async function getEventBySlug(slug: string): Promise<Event | null> {
  const key = `event:v1:slug:${createHash("sha256").update(slug).digest("hex")}`;
  return getCached(key, cachedEventSchema, async () => {
    const record = await prisma.event.findUnique({ where: { slug } });
    return record ? toEvent(record) : null;
  });
}

export async function invalidateEventCache(): Promise<void> {
  const redis = getRedisClient();
  if (!redis) {
    return;
  }

  try {
    await redis.set(
      CACHE_REVISION_KEY,
      randomUUID(),
      "EX",
      CACHE_REVISION_TTL_SECONDS,
    );
  } catch (error) {
    reportRedisFailure(error);
  }
}
