import { COOKIE_MAX_AGE } from "@/config/tracking";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

/** Identifiant de la balise en service, `null` tant que le visiteur n'a pas accepté. */
let active: string | null = null;
let loaded = false;

const setDisabled = (id: string, off: boolean) => {
  (window as unknown as Record<string, boolean>)[`ga-disable-${id}`] = off;
};

/** Mesure acceptée, publicité personnalisée toujours refusée : la balise sert à compter, pas à recibler les visiteurs. */
const consent = (value: "granted" | "denied") => ({
  analytics_storage: value,
  ad_storage: value,
  ad_user_data: value,
  ad_personalization: "denied",
});

/** Charge la balise Google. À n'appeler qu'après l'accord du visiteur. */
export function startGoogleTag(id: string) {
  if (active === id) return;
  active = id;
  setDisabled(id, false);
  window.dataLayer = window.dataLayer ?? [];
  window.gtag =
    window.gtag ??
    function gtag() {
      // La balise attend l'objet `arguments` lui-même, pas un tableau.
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer!.push(arguments);
    };
  if (loaded) {
    window.gtag("consent", "update", consent("granted"));
    return;
  }
  loaded = true;
  window.gtag("consent", "default", consent("denied"));
  window.gtag("consent", "update", consent("granted"));
  // « set » avant « js » : placée ailleurs, la durée des cookies est ignorée en partie (vérifié avec le vrai script de Google).
  window.gtag("set", { cookie_expires: COOKIE_MAX_AGE, allow_google_signals: false, allow_ad_personalization_signals: false });
  window.gtag("js", new Date());
  window.gtag("config", id);
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
  document.head.appendChild(script);
}

/** Accord retiré ou refusé : les actions suivantes ne sont plus mesurées et les cookies déjà déposés par Google sont effacés.
 *  Une action faite dans les secondes qui précèdent peut encore partir : Google envoie ses mesures par petits groupes. */
export function stopGoogleTag(id: string) {
  setDisabled(id, true);
  if (loaded) window.gtag?.("consent", "update", consent("denied"));
  active = null;
  const parts = window.location.hostname.split(".");
  const domains = ["", ...parts.slice(0, -1).map((_, i) => `; domain=.${parts.slice(i).join(".")}`)];
  for (const name of document.cookie.split("; ").map((c) => c.split("=")[0])) {
    if (!/^_(ga|gcl|gac)/.test(name)) continue;
    for (const domain of domains) document.cookie = `${name}=; path=/; max-age=0${domain}`;
  }
}

/** Signale une action utile (demande envoyée, clic sur le téléphone). Sans accord, ne fait rien. Aucune donnée saisie n'est transmise. */
export function trackEvent(name: "generate_lead" | "clic_telephone", params: Record<string, string> = {}) {
  if (active) window.gtag?.("event", name, params);
}
