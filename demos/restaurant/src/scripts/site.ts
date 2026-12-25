/** Comportements communs : apparitions au défilement, en-tête, menu mobile. */
const voir = new IntersectionObserver(
  (entrees) => {
    for (const e of entrees) {
      if (!e.isIntersecting) continue;
      e.target.classList.add("vu");
      voir.unobserve(e.target);
    }
  },
  { threshold: 0.12, rootMargin: "0px 0px -7% 0px" },
);
document.querySelectorAll("[data-lever], [data-ouvrir]").forEach((el) => voir.observe(el));

// L’en-tête se retire quand on descend et revient dès que l’on remonte.
const entete = document.querySelector<HTMLElement>("[data-entete]");
if (entete) {
  let avant = scrollY;
  const suivre = () => {
    const y = Math.max(0, scrollY);
    entete.toggleAttribute("data-plein", y > 40);
    if (Math.abs(y - avant) > 6) {
      entete.toggleAttribute("data-retire", y > avant && y > 320 && !entete.contains(document.activeElement));
      avant = y;
    }
  };
  suivre();
  addEventListener("scroll", suivre, { passive: true });
  entete.addEventListener("focusin", () => entete.removeAttribute("data-retire"));
}

const menu = document.querySelector<HTMLDialogElement>("#menu");
document.querySelector("[data-menu-ouvrir]")?.addEventListener("click", () => menu?.showModal());
menu?.addEventListener("click", (e) => {
  const cible = e.target as HTMLElement;
  if (cible.closest("[data-menu-fermer]") || cible.closest("a")) menu.close();
});
matchMedia("(min-width: 960px)").addEventListener("change", (e) => e.matches && menu?.open && menu.close());
