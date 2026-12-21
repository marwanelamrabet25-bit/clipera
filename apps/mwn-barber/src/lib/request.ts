import "server-only";
import { headers } from "next/headers";

/** Adresse IP du visiteur (derrière Vercel ou un proxy). */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return (
    h.get("x-real-ip") ||
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "0.0.0.0"
  );
}
