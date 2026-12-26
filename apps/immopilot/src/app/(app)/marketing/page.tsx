import type { Metadata } from "next";
import { getSession } from "@/lib/session";
import { MarketingView } from "@/components/marketing/view";
export const metadata: Metadata = { title: "Marketing" };
const uuid = (v?: string) => (v && /^[0-9a-f-]{36}$/i.test(v) ? v : null);
export default async function Page({ searchParams }: { searchParams: Promise<{ bien?: string; texte?: string; vue?: string }> }) {
  const s = await getSession(); const q = await searchParams; const { db, org } = s;
  const [texts, tpl, one, organization] = await Promise.all([
    db.from("marketing_contents").select("id, kind, title, body, origin, status, updated_at, validated_at, validated_by, created_by, property_id, properties(id, title, type, city)").eq("organization_id", org).order("updated_at", { ascending: false }).limit(100),
    db.from("message_templates").select("*").eq("organization_id", org).order("name"), uuid(q.texte) ? db.from("marketing_contents").select("property_id").eq("id", uuid(q.texte)!).eq("organization_id", org).maybeSingle() : null, db.from("organizations").select("name, phone").eq("id", org).single(),
  ]);
  const pid = uuid(q.bien) ?? one?.data?.property_id ?? null; const [p, m] = pid ? await Promise.all([db.from("properties").select("*").eq("id", pid).eq("organization_id", org).maybeSingle(), db.from("mandates").select("fee_payer, fee_percent, fee_amount").eq("property_id", pid).eq("organization_id", org).in("status", ["actif", "brouillon"]).order("status").limit(1).maybeSingle()]) : [null, null];
  return <MarketingView texts={texts.data ?? []} templates={tpl.data ?? []} property={p?.data ?? null} fees={m?.data ?? null} phone={s.profile.phone ?? organization.data?.phone ?? null} />;
}
