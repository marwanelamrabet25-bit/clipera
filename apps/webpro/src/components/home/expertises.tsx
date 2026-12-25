import type { CSSProperties } from "react";
import { ArrowLink } from "@/components/ui/button";
import { KeepWords, ServiceTitle } from "@/components/ui/typo";
import { DemoStrip, DemoTitle } from "@/components/demos/demo-strip";
import { PostTrio } from "@/components/metiers/post-trio";
import { formatPrice, offerById } from "@/config/offers";
import { serviceBySlug } from "@/config/services";
import { demosMention } from "@/content/demos";

const web = serviceBySlug("creation-site-web");
const social = serviceBySlug("gestion-reseaux-sociaux");

const chapterTitle = "text-[clamp(1.7rem,1.25rem+1.7vw,2.75rem)] leading-[1.05] font-bold tracking-[-0.04em] text-paper";

/** L'approche de l'agence, puis les deux prestations, chacune avec sa propre composition. */
export function Expertises() {
  return (
    <section id="expertises" aria-labelledby="expertises-title" className="border-t border-line py-20 md:py-32">
      <div className="shell">
        <div className="grid-12 gap-y-7">
          <h2 id="expertises-title" className="t-h2 col-span-4 text-paper md:col-span-12 lg:col-span-6">
            Le digital, au service de votre activité.
          </h2>
          <p data-reveal className="t-lead col-span-4 measure-54 text-mist md:col-span-12 lg:col-span-6 lg:pt-2 xl:pl-6">
            Votre présence en ligne joue un rôle essentiel dans la manière dont vos clients découvrent votre entreprise, comprennent
            vos services et prennent contact avec vous.{" "}
            <span className="text-paper">
              WEBPRO&nbsp;AGENCY vous accompagne dans la création d’une communication digitale cohérente, professionnelle et adaptée
              à vos objectifs.
            </span>
          </p>
        </div>

        <article aria-labelledby="exp-web" className="grid-12 mt-16 gap-y-10 border-t border-line-strong pt-8 md:mt-24 md:pt-10">
          <div className="col-span-4 md:col-span-12 lg:col-span-5">
            <h3 id="exp-web" className={chapterTitle}>
              <ServiceTitle text={web.title} />
            </h3>
            <p className="mt-5 measure-42 text-mist">{web.pitch}</p>
            <p className="mt-5 text-paper">
              {formatPrice(offerById("site").billing[0].amount)} <span className="text-mist">en paiement unique</span>
            </p>
            <p className="mt-7">
              <ArrowLink href={web.href}>Découvrir la création de sites</ArrowLink>
            </p>
          </div>
          <ul
            data-reveal
            className="col-span-4 grid gap-x-8 self-start text-balance md:col-span-12 md:grid-cols-2 lg:col-span-6 lg:col-start-7 xl:pl-6"
            style={{ "--d": 80 } as CSSProperties}
          >
            {web.items.map((it) => (
              <li
                key={it}
                className="border-b border-line py-2.5 text-[1.05rem] leading-snug font-medium text-paper first:pt-0 md:py-3.5 md:text-[1.08rem] md:nth-2:pt-0"
              >
                {it}
              </li>
            ))}
          </ul>

          <div id="demonstrations" className="col-span-4 pt-4 md:col-span-12 md:pt-8">
            <div className="grid gap-x-6 gap-y-3 lg:grid-cols-2 lg:items-end">
              <h4 className="t-h3 text-paper">
                <DemoTitle />
              </h4>
              <p className="text-sm text-mist">
                <KeepWords text={demosMention} />
              </p>
            </div>
            <DemoStrip className="mt-7" />
          </div>
        </article>

        <article aria-labelledby="exp-social" className="grid-12 mt-16 gap-y-12 border-t border-line-strong pt-8 md:mt-24 md:pt-10">
          <div className="col-span-4 flex flex-col md:col-span-12 lg:col-span-4">
            <h3 id="exp-social" className={chapterTitle}>
              <ServiceTitle text={social.title} />
            </h3>
            <p className="mt-5 measure-42 text-mist">{social.pitch}</p>
            <p className="mt-5 text-paper">
              {formatPrice(offerById("social").billing[0].amount)} <span className="text-mist">par mois</span>
            </p>
            <p className="mt-7">
              <ArrowLink href={social.href}>Voir la gestion des réseaux sociaux</ArrowLink>
            </p>
            <p className="mt-10 measure-46 text-[0.95rem] text-mist lg:mt-auto lg:pt-10">
              Publications, visuels, montage vidéo, Reels, vidéos promotionnelles, contenus courts et accompagnement éditorial.
            </p>
          </div>
          <PostTrio className="col-span-4 md:col-span-12 lg:col-span-7 lg:col-start-6" />
        </article>
      </div>
    </section>
  );
}
