import { NextResponse, type NextRequest } from "next/server";
import { availability } from "@/lib/availability";
import { allow } from "@/lib/rate-limit";
import { ipFingerprint } from "@/lib/tokens";

/** Créneaux libres (aucune information sur les rendez-vous existants n'est renvoyée). */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const serviceId = p.get("service") ?? "";
  const location = p.get("lieu") === "home" ? "home" : "salon";
  const from = /^\d{4}-\d{2}-\d{2}$/.test(p.get("du") ?? "") ? p.get("du")! : undefined;
  const days = Math.min(Math.max(Number(p.get("jours")) || 21, 1), 42);
  if (!/^[0-9a-f-]{36}$/i.test(serviceId)) return NextResponse.json({ error: "service" }, { status: 400 });

  const ip = req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "0.0.0.0";
  if (!(await allow(`slots:${ipFingerprint(ip)}`, 120, 60))) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }
  try {
    const days_ = await availability({ serviceId, location, fromYmd: from, days });
    return NextResponse.json({ days: days_ }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[slots]", (e as Error).message);
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}
