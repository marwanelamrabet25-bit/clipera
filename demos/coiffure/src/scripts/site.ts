/** Comportements communs : découpes au défilement et menu mobile. */
const voir = new IntersectionObserver(
  (entrees) => entrees.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add("vu");
    voir.unobserve(e.target);
  }),
  { threshold: 0, rootMargin: "0px 0px -14% 0px" },
);
// Une image entièrement découpée n’a pas de surface visible : on surveille son parent. Pour la même
// raison le navigateur ne la chargerait pas d’avance, on le lui demande donc avant qu’elle arrive.
const cibles = new Map<Element, Element[]>();
const proche = new IntersectionObserver(
  (entrees) => entrees.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.querySelectorAll("img").forEach((i) => (i.loading = "eager"));
    proche.unobserve(e.target);
  }),
  { rootMargin: "1200px 0px" },
);
const surveille = new IntersectionObserver(
  (entrees) => entrees.forEach((e) => {
    if (!e.isIntersecting) return;
    surveille.unobserve(e.target);
    cibles.get(e.target)?.forEach((c) => {
      const image = c.querySelector("img");
      const decouper = () => c.classList.add("vu");
      if (!image || image.complete) return decouper();
      image.addEventListener("load", decouper, { once: true });
      setTimeout(decouper, 1500);
    });
  }),
  { rootMargin: "0px 0px -14% 0px" },
);
document.querySelectorAll("[data-coupe]").forEach((el) => {
  const p = el.parentElement!;
  if (!cibles.has(p)) { cibles.set(p, []); proche.observe(p); surveille.observe(p); }
  cibles.get(p)!.push(el);
});
document.querySelectorAll("[data-cran]").forEach((el) => voir.observe(el));

const menu = document.querySelector<HTMLDialogElement>("#menu");
document.querySelector("[data-menu-ouvrir]")?.addEventListener("click", () => menu?.showModal());
menu?.addEventListener("click", (e) => {
  const cible = e.target as HTMLElement;
  if (cible.closest("[data-menu-fermer]") || cible.closest("a")) menu.close();
});
matchMedia("(min-width: 900px)").addEventListener("change", (e) => e.matches && menu?.open && menu.close());
