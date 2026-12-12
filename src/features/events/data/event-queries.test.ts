import { beforeEach, describe, expect, it, vi } from "vitest";

const { redisClientMock } = vi.hoisted(() => ({
  redisClientMock: {
    get: vi.fn<(key: string) => Promise<string | null>>(),
    set: vi.fn<
      (
        key: string,
        value: string,
        expiration: "EX",
        ttlSeconds: number,
      ) => Promise<string | null>
    >(),
  },
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    event: {
      count: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
    },
  },
}));
vi.mock("@/lib/redis", () => ({
  getRedisClient: vi.fn(() => null),
  reportRedisFailure: vi.fn(),
}));

import { prisma } from "@/lib/prisma";
import { getRedisClient, reportRedisFailure } from "@/lib/redis";
import { getEventPage, invalidateEventCache } from "./event-queries";

describe("getEventPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getRedisClient).mockReturnValue(null);
    vi.mocked(prisma.event.count).mockResolvedValue(6);
    vi.mocked(prisma.event.findMany).mockResolvedValue([]);
    redisClientMock.get.mockReset().mockResolvedValue(null);
    redisClientMock.set.mockReset().mockResolvedValue("OK");
  });

  it("applies category and text filters and returns the requested page", async () => {
    const result = await getEventPage({
      category: "Food & drink",
      query: " Juniper ",
      page: 2,
    });

    expect(prisma.event.count).toHaveBeenCalledWith({
      where: expect.objectContaining({
        category: "Food & drink",
        OR: [
          {
            title: {
              contains: "juniper",
              mode: "insensitive",
            },
          },
          {
            venue: {
              contains: "juniper",
              mode: "insensitive",
            },
          },
          {
            neighborhood: {
              contains: "juniper",
              mode: "insensitive",
            },
          },
          {
            city: {
              contains: "juniper",
              mode: "insensitive",
            },
          },
        ],
      }),
    });
    expect(prisma.event.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 4,
        take: 4,
        orderBy: [{ startsAt: "asc" }, { slug: "asc" }],
      }),
    );
    expect(result).toMatchObject({
      page: 2,
      pageSize: 4,
      total: 6,
      totalPages: 2,
      events: [],
    });
  });

  it("clamps requests beyond the last page to the last available page", async () => {
    await getEventPage({ page: 50 });

    expect(prisma.event.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 4,
        take: 4,
      }),
    );
  });

  it("uses a valid cached result without querying PostgreSQL", async () => {
    vi.mocked(getRedisClient).mockReturnValue(redisClientMock);
    redisClientMock.get
      .mockResolvedValueOnce("revision-1")
      .mockResolvedValueOnce(
        JSON.stringify({
          events: [],
          page: 1,
          pageSize: 4,
          total: 0,
          totalPages: 1,
        }),
      );

    await expect(getEventPage()).resolves.toMatchObject({
      page: 1,
      total: 0,
      events: [],
    });
    expect(redisClientMock.get).toHaveBeenNthCalledWith(1, "event:v1:revision");
    expect(redisClientMock.get).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining(":revision-1"),
    );
    expect(prisma.event.count).not.toHaveBeenCalled();
  });

  it("writes query results to Redis with a bounded expiration", async () => {
    vi.mocked(getRedisClient).mockReturnValue(redisClientMock);

    await getEventPage({ category: "Outdoors" });

    expect(redisClientMock.set).toHaveBeenCalledWith(
      expect.stringContaining("event:v1:list"),
      expect.any(String),
      "EX",
      60,
    );
  });

  it("falls back to PostgreSQL when the Redis read fails", async () => {
    const redisError = new Error("Redis unavailable");
    vi.mocked(getRedisClient).mockReturnValue(redisClientMock);
    redisClientMock.get.mockRejectedValue(redisError);

    await getEventPage();

    expect(reportRedisFailure).toHaveBeenCalledWith(redisError);
    expect(prisma.event.count).toHaveBeenCalled();
    expect(redisClientMock.set).not.toHaveBeenCalled();
  });

  it("advances the event cache revision after event mutations", async () => {
    vi.mocked(getRedisClient).mockReturnValue(redisClientMock);

    await invalidateEventCache();

    expect(redisClientMock.set).toHaveBeenCalledWith(
      "event:v1:revision",
      expect.any(String),
      "EX",
      86_400,
    );
  });
});
