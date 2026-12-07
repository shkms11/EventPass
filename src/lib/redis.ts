import "server-only";
import Redis from "ioredis";

export interface RedisEventCache {
  get(key: string): Promise<string | null>;
  set(
    key: string,
    value: string,
    expiration: "EX",
    ttlSeconds: number,
  ): Promise<string | null>;
}

let client: Redis | undefined;
let warnedMissingUrl = false;
let retryAfter = 0;

export function getRedisClient(): RedisEventCache | null {
  const url = process.env.REDIS_URL?.trim();

  if (!url) {
    if (!warnedMissingUrl) {
      console.warn("REDIS_URL is unset; event queries will bypass the Redis cache.");
      warnedMissingUrl = true;
    }
    return null;
  }

  if (Date.now() < retryAfter) {
    return null;
  }

  if (client?.status === "end") {
    client = undefined;
  }

  try {
    client ??= new Redis(url, {
      lazyConnect: true,
      connectTimeout: 500,
      commandTimeout: 500,
      maxRetriesPerRequest: 1,
      retryStrategy: (attempt) => (attempt === 1 ? 100 : null),
    });
  } catch (error) {
    reportRedisFailure(error);
    return null;
  }

  return client;
}

export function reportRedisFailure(error: unknown): void {
  retryAfter = Date.now() + 10_000;
  client?.disconnect();
  client = undefined;
  console.warn(
    "Redis event cache is unavailable; bypassing it temporarily.",
    error instanceof Error ? error.message : "Unexpected Redis error",
  );
}
