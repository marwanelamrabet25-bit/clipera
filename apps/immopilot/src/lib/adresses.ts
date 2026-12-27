/* Toutes les adresses, rangées une fois pour toutes. src/proxy.ts s'en sert à chaque visite, et tests/unit/adresses.test.mts vérifie que chaque dossier de src/app y figure. */
/** Le site public : aucune session à lire, les pages sont servies telles quelles. */
export const SITE = ["/blog", "/mentions-legales", "/conditions", "/confidentialite", "/robots.txt", "/sitemap.xml", "/opengraph-image", "/api/mesure"];
/** Sans compte. Une personne déjà connectée va droit à son espace. */
export const PUBLIC = ["/connexion", "/inscription", "/mot-de-passe-oublie"];
/** Sans session : chaque route vérifie elle-même ce qu'elle reçoit (signature de Stripe, clé du passage quotidien). */
export const MACHINES = ["/api/sante", "/api/stripe/webhook", "/api/cron/abonnements"];
export const OPEN = ["/invitation", "/auth", "/hors-ligne", "/manifest.webmanifest", "/sw.js"];
/** Demandent une connexion. Une adresse qui n'est nulle part n'existe pas : elle donne la page « introuvable ». Chaque page vérifie aussi la session, voir src/lib/session.ts. */
export const PRIVEES = ["/abonnement", "/agenda", "/biens", "/clients", "/documents", "/equipe", "/espace", "/estimations", "/mandats", "/marketing", "/nouveau-mot-de-passe", "/parametres", "/pilotage", "/statistiques", "/tableau-de-bord", "/taches", "/transactions", "/visites"];
export const dans = (liste: string[], p: string) => liste.some((x) => p === x || p.startsWith(`${x}/`));
