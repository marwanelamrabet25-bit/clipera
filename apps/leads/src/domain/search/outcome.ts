/**
 * Statut final d'une recherche à partir de l'état de ses tâches.
 * - toutes les tâches de collecte en erreur → « error » (aucun résultat inventé) ;
 * - au moins une en erreur, plafond atteint, pagination tronquée ou source demandée non interrogée → « partial »
 *   (résultats obtenus conservés) ;
 * - sinon « completed ». Les analyses de sites n'influencent pas le statut : leurs échecs sont signalés à part.
 */
export type TaskOutcome = { provider: string; status: string; last_error: string | null };
export type JobOutcome = { status: "completed" | "partial" | "error"; notes: string[]; errorMessage: string | null };

/**
 * Limites qui signifient une couverture incomplète : pagination tronquée, ou source demandée non interrogée
 * (sur tout ou partie de la zone). Messages produits par plan.ts et server/search/engine.ts — un test unitaire
 * relie les messages réels du planificateur à cette règle.
 */
const COVERAGE_GAP = /tronqués|premières ont été parcourues|au-delà de la page|n'a pas été interrogé|n'est pas interrogé/;

export function jobOutcome(tasks: TaskOutcome[], job: { capped: boolean; limits: string[] }, providerLabel: Record<string, string> = {}): JobOutcome {
  const main = tasks.filter((t) => t.provider !== "website");
  const failed = main.filter((t) => t.status === "error");
  const notes: string[] = [];
  const byProvider = new Map<string, { n: number; err: string | null }>();
  for (const t of failed) byProvider.set(t.provider, { n: (byProvider.get(t.provider)?.n ?? 0) + 1, err: t.last_error });
  const allFailed = main.length > 0 && failed.length === main.length;
  for (const [p, { n, err }] of byProvider) {
    notes.push(`${providerLabel[p] ?? p} : ${n} zone(s) n'ont pas pu être interrogées${err ? ` (${err})` : ""}.${allFailed ? "" : " Les résultats des autres sources sont conservés."}`);
  }
  const websiteErrors = tasks.filter((t) => t.provider === "website" && t.status === "error").length;
  if (websiteErrors) notes.push(`Analyse des sites : ${websiteErrors} analyse(s) n'ont pas abouti.`);

  const incomplete = job.limits.some((l) => COVERAGE_GAP.test(l));
  const status = allFailed ? "error" : failed.length > 0 || job.capped || incomplete ? "partial" : "completed";
  return { status, notes, errorMessage: status === "error" ? "Toutes les sources ont échoué. Réessayez plus tard ou vérifiez l'état des intégrations." : null };
}
