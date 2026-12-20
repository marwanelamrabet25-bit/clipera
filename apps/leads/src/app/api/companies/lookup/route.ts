import { route } from "@/server/api";
import { normalizeName } from "@/domain/normalize/text";

/** Recherche rapide dans le catalogue enregistré (palette ⌘K). */
export const GET = route(async (req, { supabase }) => {
  const raw = new URL(req.url).searchParams.get("q")?.trim().slice(0, 80) ?? "";
  if (raw.length < 2) return { items: [] };
  const digits = raw.replace(/\s/g, "");
  let query = supabase.from("company_overview").select("id, name, city, category_label, prospect_id").limit(12);
  if (/^\d{9}$/.test(digits)) query = query.eq("siren", digits);
  else if (/^\d{14}$/.test(digits)) query = query.eq("siret", digits);
  else {
    const n = normalizeName(raw).replace(/[%_,()]/g, " ").trim();
    if (!n) return { items: [] };
    query = query.ilike("name_normalized", `%${n}%`).order("prospect_id", { ascending: true, nullsFirst: false });
  }
  const { data } = await query;
  return { items: (data ?? []).map((c) => ({ id: c.id, name: c.name, city: c.city, category: c.category_label, prospect: Boolean(c.prospect_id) })) };
});
