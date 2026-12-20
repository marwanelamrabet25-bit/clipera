import { z } from "zod";
import { resolveColumns, safeCell, toCsv, type ExportRow } from "@/domain/export/columns";
import { ApiError, dbError, readJson, route } from "@/server/api";
import { logAudit } from "@/server/crm/prospects";
import type { Db } from "@/server/supabase/server";

export const maxDuration = 60;

const MAX_ROWS = 10000;

const Body = z.object({
  scope: z.enum(["selection", "list", "search", "tracked", "sector", "status"]),
  ids: z.array(z.uuid()).max(MAX_ROWS).optional(),
  listId: z.uuid().optional(),
  jobId: z.uuid().optional(),
  statusKey: z.string().regex(/^[a-z0-9_]{2,40}$/).optional(),
  sector: z.string().regex(/^[a-z0-9_]{2,60}$/).optional(),
  format: z.enum(["csv", "xlsx"]).default("csv"),
  columns: z.array(z.string().max(40)).max(60).optional(),
});

async function companyIdsFor(db: Db, b: z.infer<typeof Body>): Promise<string[] | null> {
  switch (b.scope) {
    case "selection":
      if (!b.ids?.length) throw new ApiError(400, "empty", "Aucune entreprise sélectionnée.");
      return b.ids;
    case "list": {
      if (!b.listId) throw new ApiError(400, "invalid_input", "Liste manquante.");
      const { data, error } = await db.from("prospect_list_items").select("prospects(company_id)").eq("list_id", b.listId).limit(MAX_ROWS);
      if (error) dbError(error);
      return (data ?? []).map((r) => (r.prospects as { company_id: string } | null)?.company_id).filter((x): x is string => !!x);
    }
    case "search": {
      if (!b.jobId) throw new ApiError(400, "invalid_input", "Recherche manquante.");
      const { data, error } = await db.from("search_results").select("company_id").eq("job_id", b.jobId).limit(MAX_ROWS);
      if (error) dbError(error);
      return (data ?? []).map((r) => r.company_id);
    }
    default:
      return null;
  }
}

/** Export CSV ou XLSX (sélection, liste, recherche, prospects suivis, secteur, statut), sources et dates incluses. */
export const POST = route(async (req, { supabase }) => {
  const b = await readJson(req, Body);
  const cols = resolveColumns(b.columns);
  const ids = await companyIdsFor(supabase, b);

  const rows: ExportRow[] = [];
  const select = "*";
  if (ids) {
    const unique = [...new Set(ids)].slice(0, MAX_ROWS);
    for (let i = 0; i < unique.length; i += 300) {
      const { data, error } = await supabase.from("company_overview").select(select).in("id", unique.slice(i, i + 300));
      if (error) dbError(error);
      rows.push(...((data ?? []) as unknown as ExportRow[]));
    }
  } else {
    let q = supabase.from("company_overview").select(select).not("prospect_id", "is", null);
    if (b.scope === "status") {
      if (!b.statusKey) throw new ApiError(400, "invalid_input", "Statut manquant.");
      q = q.eq("status_key", b.statusKey);
    }
    if (b.scope === "sector") {
      if (!b.sector) throw new ApiError(400, "invalid_input", "Secteur manquant.");
      q = q.eq("category_slug", b.sector);
    }
    const { data, error } = await q.order("name").limit(MAX_ROWS);
    if (error) dbError(error);
    rows.push(...((data ?? []) as unknown as ExportRow[]));
  }
  if (!rows.length) throw new ApiError(404, "empty", "Aucune donnée à exporter pour cette sélection.");

  if (cols.some((c) => c.group === "Traçabilité")) {
    const byCompany = new Map<string, ExportRow["sources"]>();
    const all = rows.map((r) => r.id);
    for (let i = 0; i < all.length; i += 300) {
      const { data, error } = await supabase.from("company_sources").select("company_id, provider, last_verified_at, source_url").in("company_id", all.slice(i, i + 300));
      if (error) dbError(error);
      for (const s of data ?? []) byCompany.set(s.company_id, [...(byCompany.get(s.company_id) ?? []), s]);
    }
    for (const r of rows) r.sources = byCompany.get(r.id) ?? [];
  }

  await logAudit(supabase, "export.created", "export", null, { scope: b.scope, format: b.format, rows: rows.length });
  const stamp = new Date().toISOString().slice(0, 10);
  const filename = `web-leads-${b.scope}-${stamp}.${b.format}`;

  if (b.format === "csv") {
    return new Response(toCsv(rows, cols), {
      headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${filename}"`, "Cache-Control": "no-store" },
    });
  }

  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = "Web Leads Intelligence";
  wb.created = new Date();
  const ws = wb.addWorksheet("Prospects", { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = cols.map((c) => ({ header: c.label, key: c.key, width: Math.min(48, Math.max(12, c.label.length + 4)) }));
  for (const r of rows) ws.addRow(Object.fromEntries(cols.map((c) => [c.key, safeCell(c.get(r))])));
  ws.getRow(1).font = { bold: true };
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: cols.length } };
  const info = wb.addWorksheet("Sources");
  info.addRows([
    ["Export Web Leads Intelligence", new Date().toISOString()],
    ["Lignes", rows.length],
    [],
    ["SIRENE", "Données de l'INSEE via l'API Recherche d'entreprises — Licence Ouverte"],
    ["OpenStreetMap", "© contributeurs OpenStreetMap — licence ODbL (attribution obligatoire, partage à l'identique des bases dérivées)"],
    ["Site officiel", "Informations publiées par l'entreprise sur son site, collectées dans le respect de robots.txt"],
    [],
    ["Rappel", "Prospection B2B : informez les personnes contactées et respectez leur droit d'opposition (RGPD, recommandations CNIL)."],
  ]);
  const buf = await wb.xlsx.writeBuffer();
  return new Response(buf as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
});
