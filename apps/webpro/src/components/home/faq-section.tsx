import { Faq } from "@/components/ui/faq";
import { ArrowLink } from "@/components/ui/button";
import { ColonTitle } from "@/components/ui/typo";
import { JsonLd } from "@/components/seo/json-ld";
import { faqJsonLd } from "@/lib/seo";
import type { QA } from "@/content/faq";

export function FaqSection({
  items,
  title = "Les questions que\u00a0l’on nous pose avant de se lancer.",
  structured = true,
}: {
  items: QA[];
  title?: string;
  /** Données FAQPage. À couper quand les mêmes questions sont déjà balisées sur leur page dédiée. */
  structured?: boolean;
}) {
  return (
    <section aria-labelledby="faq-title" className="border-t border-line py-20 md:py-28">
      <div className="shell grid-12 gap-y-10">
        <div className="col-span-4 md:col-span-12 lg:col-span-5">
          <div className="lg:sticky lg:top-[calc(var(--header-h)+2.5rem)]">
            <h2 id="faq-title" className="t-h2 measure-14 text-paper">
              <ColonTitle text={title} />
            </h2>
            <p className="mt-7">
              <ArrowLink href="/contact">Une autre question ? Écrivez-nous</ArrowLink>
            </p>
          </div>
        </div>
        <div className="col-span-4 md:col-span-12 lg:col-span-7 lg:col-start-6">
          <Faq items={items} />
        </div>
      </div>
      {structured && <JsonLd data={faqJsonLd(items)} />}
    </section>
  );
}
