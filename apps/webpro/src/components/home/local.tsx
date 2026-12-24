import { DoubsMap } from "@/components/visuals/doubs-map";
import { ArrowLink } from "@/components/ui/button";
import { FounderBlock } from "@/components/ui/founder";

/** Ancrage local : la carte des communes du Doubs, puis qui nous accompagnons et comment. */
export function Local() {
  return (
    <section aria-labelledby="local-title" className="overflow-clip border-t border-line py-20 md:py-32">
      <div className="shell grid-12 items-center gap-y-12">
        <div className="col-span-4 md:col-span-12 lg:order-last lg:col-span-6 lg:col-start-7 xl:col-span-5 xl:col-start-8">
          <h2 id="local-title" className="t-h2 measure-18 text-paper">
            Une agence locale, ouverte à tous les&nbsp;projets du Doubs.
          </h2>
          <p className="t-lead mt-7 measure-50 text-mist">
            Installée à Pierrefontaine-les-Varans, WEBPRO&nbsp;AGENCY accompagne les artisans, commerçants, indépendants et entreprises
            dans leurs projets digitaux. Notre ancrage local nous permet de privilégier des échanges directs et un accompagnement
            adapté aux professionnels du territoire.
          </p>
          <p className="t-lead mt-5 measure-50 text-paper">
            Nous intervenons dans tout le Doubs, dans les communes environnantes et, à distance, partout en France.
          </p>
          <FounderBlock className="mt-12" />
          <p className="mt-9">
            <ArrowLink href="/a-propos">En savoir plus sur l’agence</ArrowLink>
          </p>
        </div>
        <div className="col-span-4 md:col-span-10 md:col-start-2 lg:col-span-6 lg:col-start-1 lg:row-start-1">
          <DoubsMap />
        </div>
      </div>
    </section>
  );
}
