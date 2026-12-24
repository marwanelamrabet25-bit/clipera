import type { Metadata } from "next";
import { PageHero } from "@/components/ui/page-hero";
import { Steps } from "@/components/ui/steps";
import { KeepWords } from "@/components/ui/typo";
import { ContactForm } from "@/components/contact/contact-form";
import { contact, location, serviceArea } from "@/config/site";
import { JsonLd } from "@/components/seo/json-ld";
import { pageMetadata, webPageJsonLd } from "@/lib/seo";

const TITLE = "Contact et devis, agence web du Doubs";
const DESCRIPTION =
  "Un projet de site internet ou de réseaux sociaux dans le Doubs ? Écrivez à WEBPRO AGENCY ou appelez le 07 68 35 50 56.";

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, path: "/contact" });

const next = [
  {
    t: "Nous lisons votre message",
    d: "Pour comprendre votre activité et votre besoin.",
  },
  {
    t: "Nous échangeons",
    d: "Par téléphone ou par email, pour préciser le projet.",
  },
  {
    t: "Vous recevez une proposition",
    d: "Un devis détaillé, adapté à ce dont vous avez réellement besoin.",
  },
];

export default function Page() {
  return (
    <>
      <PageHero
        crumbs={[{ name: "Contact", path: "/contact" }]}
        eyebrow="Contact et devis, dans tout le Doubs"
        title={[{ text: "Parlons", br: "sm:max-lg:hidden" }, "de votre projet."]}
        lead={
          <p className="lg:measure-40">
            Décrivez votre activité et ce que vous souhaitez créer ou améliorer : nous revenons vers vous pour en discuter. Vous
            préférez le téléphone ? Appelez directement.
          </p>
        }
        actions={
          <address className="w-full border-t-2 border-electric pt-5 not-italic">
            <a
              href={`tel:${contact.phoneE164}`}
              aria-label={`Appeler le ${contact.phoneDisplay}`}
              className="block w-fit text-[clamp(2.2rem,1.4rem+3vw,3.4rem)] leading-[1.1] font-bold tracking-[-0.055em] text-paper tabular-nums transition-colors hover:text-glow"
            >
              {contact.phoneDisplay}
            </a>
            <a href={`mailto:${contact.email}`} className="link-inline mt-2 inline-block py-1 text-[1.1rem] font-semibold">
              {contact.email}
            </a>
          </address>
        }
        mainClassName="lg:col-span-5"
        asideClassName="lg:col-span-6 lg:col-start-7"
        aside={
          <section aria-labelledby="ct-form-title" className="border-t border-line-strong pt-8 lg:border-t-0 lg:pt-1">
            <h2 id="ct-form-title" className="mb-7 text-[clamp(1.5rem,1.3rem+0.8vw,2rem)] leading-[1.1] font-bold tracking-[-0.04em] text-paper">
              Écrivez-nous.
            </h2>
            <ContactForm />
          </section>
        }
        below={
          <div className="lg:mt-6">
            <h2 className="text-[1.35rem] leading-tight font-bold tracking-[-0.03em] text-paper">Et ensuite ?</h2>
            <Steps items={next} className="mt-5" />
            <h2 className="mt-12 text-[1.35rem] leading-tight font-bold tracking-[-0.03em] text-paper">Où nous intervenons</h2>
            <p className="mt-3 text-paper">
              {location.locality}, {location.department} ({location.departmentCode})
            </p>
            <p className="mt-1 measure-48 text-mist">
              <KeepWords text={serviceArea.sentence} />
            </p>
          </div>
        }
        className="!pb-24 md:!pb-32"
      />
      <JsonLd data={webPageJsonLd({ type: "ContactPage", name: TITLE, description: DESCRIPTION, path: "/contact" })} />
    </>
  );
}
