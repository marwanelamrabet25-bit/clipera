/**
 * Carte du Doubs (générée) : contour du département et centre de chaque commune.
 * Source : france-geojson (G. David), d'après les données IGN / INSEE — Licence Ouverte (Etalab).
 * Projection équirectangulaire corrigée de la latitude, coordonnées en unités du viewBox.
 */
export const doubsMap = {
  viewBox: "0 0 584 643",
  /** Un point par commune (tracé en « M x y h0 » avec extrémités rondes). */
  /** Contour + un point par commune : fichier statique, chargé en différé (hors du HTML). */
  image: { src: "/doubs-map.svg", width: 584, height: 643 },
  communeCount: 575,
  places: {
    "Pierrefontaine-les-Varans": [361.8, 229.3],
    Valdahon: [272.2, 263.2],
    Pontarlier: [295.6, 414.7],
    Morteau: [375.2, 323.6],
    Besançon: [143.7, 207.8],
    Ornans: [198.0, 300.6],
    Maîche: [463.7, 217.0],
    Montbéliard: [460.9, 50.7],
    "Baume-les-Dames": [276.6, 148.1],
  } as Record<string, [number, number]>,
};
