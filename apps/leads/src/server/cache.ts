import "server-only";
import { createHash } from "node:crypto";
import type { Json } from "./supabase/database.types";
import type { Db } from "./supabase/server";

/** Version du format mis en cache : à incrémenter si la transformation des données change. */
export const CACHE_FORMAT = 1;

export function cacheKey(...parts: string[]): string {
  return createHash("sha256").update([CACHE_FORMAT, ...parts].join("\u0000")).digest("hex").slice(0, 40);
}

export async function cacheGet<T>(db: Db, key: string): Promise<{ payload: T; fetchedAt: string } | null> {
  const { data, error } = await db.from("api_cache").select("payload, fetched_at, expires_at").eq("key", key).maybeSingle();
  if (error || !data) return null;
  if (new Date(data.expires_at).getTime() < Date.now()) return null;
  return { payload: data.payload as T, fetchedAt: data.fetched_at };
}

export async function cacheSet(db: Db, key: string, provider: string, payload: unknown, ttlMs: number, fetchedAt = new Date()): Promise<void> {
  await db.from("api_cache").upsert({
    key,
    provider,
    payload: (payload ?? {}) as NonNullable<Json>,
    fetched_at: fetchedAt.toISOString(),
    expires_at: new Date(fetchedAt.getTime() + ttlMs).toISOString(),
  });
}

export const DAY = 24 * 3600 * 1000;
