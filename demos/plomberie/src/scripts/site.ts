/** Comportements communs : photographies découvertes par l’eau, menu mobile. */
const voir = new IntersectionObserver(
  (entrees) => {
    for (const e of entrees) {
      if (!e.isIntersecting) continue;
      e.target.classList.add("vu");
      voir.unobserve(e.target);
    }
  },
  { threshold: 0.16 },
);
document.querySelectorAll("[data-eau], [data-trace]").forEach((el) => voir.observe(el));

const menu = document.querySelector<HTMLDialogElement>("#menu");
document.querySelector("[data-menu-ouvrir]")?.addEventListener("click", () => menu?.showModal());
menu?.addEventListener("click", (e) => {
  const cible = e.target as HTMLElement;
  if (cible === menu || cible.closest("[data-menu-fermer]") || cible.closest("a")) menu.close();
});
matchMedia("(min-width: 960px)").addEventListener("change", (e) => e.matches && menu?.open && menu.close());
