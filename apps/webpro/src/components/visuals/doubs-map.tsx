import { doubsMap } from "@/content/doubs-map";

const base = "Pierrefontaine-les-Varans";

/** Repères du département : côté où se place le nom, pour ne jamais recouvrir un point. */
const places: { name: string; side: "left" | "right" }[] = [
  { name: "Besançon", side: "left" },
  { name: "Baume-les-Dames", side: "left" },
  { name: "Montbéliard", side: "left" },
  { name: "Ornans", side: "left" },
  { name: "Valdahon", side: "left" },
  { name: "Maîche", side: "right" },
  { name: "Morteau", side: "right" },
  { name: "Pontarlier", side: "right" },
];

/**
 * Le Doubs, commune par commune : un point par commune, la base de l'agence en bleu.
 * Aucun rayon ni zone tracée : l'intervention couvre le département entier, et au-delà.
 */
export function DoubsMap({ className, priority }: { className?: string; /** En haut de page : l'image ne doit pas attendre. */ priority?: boolean }) {
  const [bx, by] = doubsMap.places[base];
  return (
    <figure className={className}>
      <div className="relative">
        {/* eslint-disable-next-line @next/next/no-img-element -- SVG statique, aucune optimisation utile */}
        <img
          src={doubsMap.image.src}
          width={doubsMap.image.width}
          height={doubsMap.image.height}
          alt=""
          aria-hidden
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          className="absolute inset-0 h-full w-full"
        />
        <svg viewBox={doubsMap.viewBox} className="relative h-auto w-full overflow-visible" role="img" aria-labelledby="map-title map-desc">
          <title id="map-title">Carte du Doubs</title>
          <desc id="map-desc">
            Chaque point représente une commune du Doubs. WEBPRO AGENCY est basée à Pierrefontaine-les-Varans et intervient dans
            tout le département, notamment à Besançon, Baume-les-Dames, Montbéliard, Ornans, Valdahon, Maîche, Morteau et
            Pontarlier.
          </desc>
          {places.map((p) => {
            const [x, y] = doubsMap.places[p.name];
            const left = p.side === "left";
            return (
              <g key={p.name}>
                <circle cx={x} cy={y} r="4" className="fill-paper" />
                <text
                  x={x + (left ? -11 : 11)}
                  y={y + 5.5}
                  textAnchor={left ? "end" : "start"}
                  paintOrder="stroke"
                  strokeLinejoin="round"
                  className="fill-paper stroke-ink stroke-[7px] text-[17px] font-medium max-sm:text-[21px]"
                >
                  {p.name}
                </text>
              </g>
            );
          })}
          <path d={`M${bx} ${by}V${by - 29}`} className="stroke-electric" strokeWidth="2" />
          <rect x={bx - 8} y={by - 8} width="16" height="16" className="fill-electric" />
          <text
            x={bx}
            y={by - 37}
            textAnchor="middle"
            paintOrder="stroke"
            strokeLinejoin="round"
            className="fill-paper stroke-ink stroke-[9px] text-[23px] font-bold tracking-[-0.02em] max-sm:text-[26px]"
          >
            {base}
          </text>
        </svg>
      </div>
      <figcaption className="mt-6 text-sm text-mist">
        Un point par commune du Doubs. Données IGN / INSEE, Licence Ouverte, via <span className="whitespace-nowrap">france-geojson</span>.
      </figcaption>
    </figure>
  );
}
