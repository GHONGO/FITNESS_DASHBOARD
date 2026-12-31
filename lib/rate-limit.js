import 'server-only';

import { Redis } from '@upstash/redis';
import { captureServerError } from './observability';

// Backup counter. Each server instance keeps its own, so it is weaker than Redis.
const memory = new Map();
let warned = false;

function consumeFromMemory(key, limit, windowSeconds) {
  const now = Date.now();

  // Drop expired entries so the map does not keep growing.
  if (memory.size > 5000) {
    for (const [storedKey, entry] of memory) {
      if (entry.resetAt <= now) memory.delete(storedKey);
    }
  }

  let entry = memory.get(key);
  if (!entry || entry.resetAt <= now) {
    entry = { count: 0, resetAt: now + windowSeconds * 1000 };
    memory.set(key, entry);
  }
  entry.count += 1;

  return {
    allowed: entry.count <= limit,
    remaining: Math.max(0, limit - entry.count),
  };
}

export async function consumeRateLimit(key, limit = 20, windowSeconds = 60) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!url || !token) {
    if (!warned) {
      console.warn('Upstash is not configured. Using the in-memory rate limit.');
      warned = true;
    }
    return consumeFromMemory(key, limit, windowSeconds);
  }

  try {
    const redis = new Redis({ url, token });

    // Run both together so a counter can never be left without an expiry.
    const [, count] = await redis
      .multi()
      .set(key, 0, { ex: windowSeconds, nx: true })
      .incr(key)
      .exec();

    return {
      allowed: count <= limit,
      remaining: Math.max(0, limit - count),
    };
  } catch (error) {
    captureServerError(error, { area: 'rate-limit' });
    return consumeFromMemory(key, limit, windowSeconds);
  }
}
