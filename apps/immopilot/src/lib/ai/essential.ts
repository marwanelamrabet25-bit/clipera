import "server-only";
import type { Session } from "../session";
import { addDays, dateLong, norm, parisDate, relDay } from "../format";
import { TOOLS } from "./tools";
import type { Card } from "./types";
type Sched = { rendez_vous: { de: string; a: string; titre: string; type: string; client: { display_name: string } | null; bien: string | null }[]; taches_du_jour: { title: string }[]; taches_en_retard: { title: string; due_date: string }[]; visites_sans_compte_rendu: { visit_id: string; le: string; client?: string; bien: string }[] };
type Recap = { enregistre: { quoi: string }[]; reste_a_faire: { title: string }[]; visites: { client?: string; bien: string; compte_rendu_fait: boolean }[] };
const run = async <T>(n: string, i: unknown, s: Session) => { const t = TOOLS[n]; if (t.kind !== "read") throw new Error(n); return (await t.run(i as never, s)) as { data: T; cards?: Card[] }; };
const list = (l: string[]) => l.map((x) => `- ${x}`).join("\n");
/** Sans service d'IA : des réponses exactes, calculées à partir des données, et rien qui imite une conversation. */
export async function essential(message: string, s: Session): Promise<{ text: string; cards: Card[] }> {
  const m = norm(message); const today = parisDate();
  if (/bilan|resume de (ma|la) journee|recap|fin de journee/.test(m)) { const { data: d } = await run<Recap>("get_day_recap", { date: today }, s); const miss = d.visites.filter((v) => !v.compte_rendu_fait); return { cards: [], text: [d.enregistre.length ? `Enregistré aujourd’hui :\n${list(d.enregistre.map((x) => x.quoi))}` : "Rien n’a été enregistré aujourd’hui.", miss.length && `Visites sans compte rendu :\n${list(miss.map((v) => [v.client, v.bien].filter(Boolean).join(", ")))}`, d.reste_a_faire.length && `Encore à faire :\n${list(d.reste_a_faire.map((t) => t.title))}`].filter(Boolean).join("\n\n") }; }
  if (/journee|programme|agenda|planning|demain|aujourd|rendez/.test(m)) {
    const date = /demain/.test(m) ? addDays(today, 1) : today; const { data: d } = await run<Sched>("get_daily_schedule", { date }, s); const day = dateLong(date);
    return { cards: d.visites_sans_compte_rendu.slice(0, 2).map((v) => ({ t: "alerte", href: `/visites/${v.visit_id}`, title: "Compte rendu à faire", sub: [v.client, v.bien, v.le].filter(Boolean).join(", ") })), text: [d.rendez_vous.length ? `${day[0].toUpperCase()}${day.slice(1)} :\n${list(d.rendez_vous.map((r) => `${r.de.replace(":", " h ")} à ${r.a.replace(":", " h ")}, ${[r.type, r.client?.display_name, r.bien].filter(Boolean).join(", ")}`))}` : `Aucun rendez-vous ${day}.`, d.taches_du_jour.length && `Tâches prévues :\n${list(d.taches_du_jour.map((t) => t.title))}`, d.taches_en_retard.length && `En retard :\n${list(d.taches_en_retard.map((t) => `${t.title} (${relDay(t.due_date, today)})`))}`].filter(Boolean).join("\n\n") };
  }
  if (/priorit|alerte|urgent|relanc|attend|bloqu|retard/.test(m)) { const r = await run<{ titre: string; raison: string }[]>("get_priorities", {}, s); return { cards: r.cards ?? [], text: r.data.length ? list(r.data.slice(0, 6).map((x) => `${x.titre}. ${x.raison}`)) : "Aucune alerte en cours : rien n’est en attente selon vos règles." }; }
  const words = m.split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !STOP.has(w)); let hits: Card[] = [];
  for (const q of [words.join(" "), ...words]) { if (hits.length || q.length < 2) continue; const { data } = await s.db.rpc("global_search", { p_org: s.org, p_query: q, p_limit: 4 }); hits = (data ?? []).slice(0, 6).map((x) => ({ t: ({ transaction: "dossier" } as Record<string, string>)[x.category] ?? x.category, href: x.link, title: x.title, sub: x.subtitle })); }
  return { cards: hits, text: hits.length ? "Voici ce que contient votre espace à ce sujet." : "Je n’ai rien trouvé dans votre espace. Sans service d’IA activé, je peux afficher votre journée, vos priorités, le bilan du jour, ou chercher une fiche par son nom." };
}
const STOP = new Set("les des une pour avec dans sur qui que quoi est sont fait faire moi mon mes ses son ajoute cree creer note noter passe mets mettre peux peut dois cherche trouve montre ouvre fiche client bien maison appartement visite prix".split(" "));
