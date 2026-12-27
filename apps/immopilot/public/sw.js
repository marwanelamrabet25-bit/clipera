/* PILOT IMMO. Ne met en cache que l'interface (fichiers statiques) et la page hors ligne.
   Aucune donnée de l'agence n'est stockée : une fiche affichée vient toujours du serveur. */
const V = "immopilot-v1", OFFLINE = "/hors-ligne";
const page = async () => { const c = await caches.open(V); const r = await fetch(OFFLINE, { cache: "reload", credentials: "omit" }); if (!r.ok) return; const html = await r.clone().text(); await c.put(OFFLINE, r); await Promise.allSettled([...new Set(html.match(/\/_next\/static\/[^"'\\\s)]+/g) ?? [])].map((u) => c.add(u))); };
self.addEventListener("install", (e) => e.waitUntil(page().then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith("immopilot-") && x !== V).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== self.location.origin) return;
  if (u.pathname.startsWith("/_next/static/") || u.pathname.startsWith("/icons/")) { e.respondWith(caches.match(e.request).then((hit) => hit ?? fetch(e.request).then((r) => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(V).then((c) => c.put(e.request, copy))); } return r; }))); return; }
  if (e.request.mode === "navigate") e.respondWith(fetch(e.request).catch(async () => (await caches.match(OFFLINE)) ?? Response.error()));
});
