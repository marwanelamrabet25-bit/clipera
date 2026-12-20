/** Outils géométriques simples (sphère terrestre, précision suffisante à l'échelle d'une région). */

export type LatLon = { lat: number; lon: number };

const EARTH_RADIUS_KM = 6371.0088;
const toRad = (d: number) => (d * Math.PI) / 180;
const toDeg = (r: number) => (r * 180) / Math.PI;

export function distanceKm(a: LatLon, b: LatLon): number {
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Point situé à `km` dans la direction `bearingDeg` depuis `origin`. */
export function destination(origin: LatLon, km: number, bearingDeg: number): LatLon {
  const δ = km / EARTH_RADIUS_KM;
  const θ = toRad(bearingDeg);
  const φ1 = toRad(origin.lat);
  const λ1 = toRad(origin.lon);
  const φ2 = Math.asin(Math.sin(φ1) * Math.cos(δ) + Math.cos(φ1) * Math.sin(δ) * Math.cos(θ));
  const λ2 = λ1 + Math.atan2(Math.sin(θ) * Math.sin(δ) * Math.cos(φ1), Math.cos(δ) - Math.sin(φ1) * Math.sin(φ2));
  return { lat: toDeg(φ2), lon: ((toDeg(λ2) + 540) % 360) - 180 };
}

/** Polygone donné en [lat, lon]. Algorithme du rayon (ray casting). */
export function pointInPolygon(p: LatLon, polygon: ReadonlyArray<readonly [number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [yi, xi] = polygon[i]!;
    const [yj, xj] = polygon[j]!;
    const intersect = yi > p.lat !== yj > p.lat && p.lon < ((xj - xi) * (p.lat - yi)) / (yj - yi + 1e-15) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/** Cercle englobant (centre = barycentre des sommets, rayon = sommet le plus éloigné). */
export function boundingCircle(polygon: ReadonlyArray<readonly [number, number]>): { center: LatLon; radiusKm: number } {
  const n = polygon.length;
  const center = {
    lat: polygon.reduce((s, [la]) => s + la, 0) / n,
    lon: polygon.reduce((s, [, lo]) => s + lo, 0) / n,
  };
  const radiusKm = Math.max(...polygon.map(([lat, lon]) => distanceKm(center, { lat, lon })));
  return { center, radiusKm };
}

/**
 * Couvre un disque de rayon `radiusKm` par des disques de rayon `cellKm` (grille hexagonale).
 * Sert à découper une recherche dont le rayon dépasse la limite d'un fournisseur (50 km pour SIRENE).
 */
export function coverCircle(center: LatLon, radiusKm: number, cellKm: number): LatLon[] {
  if (radiusKm <= cellKm) return [center];
  // Espacement garantissant le recouvrement complet avec des cellules hexagonales.
  const step = cellKm * Math.sqrt(3);
  const rings = Math.ceil(radiusKm / step) + 1;
  const points: LatLon[] = [];
  for (let row = -rings; row <= rings; row++) {
    const y = row * step * (Math.sqrt(3) / 2);
    const offset = row % 2 === 0 ? 0 : step / 2;
    for (let col = -rings; col <= rings; col++) {
      const x = col * step + offset;
      const d = Math.hypot(x, y);
      if (d - cellKm > radiusKm) continue; // cellule entièrement hors du disque
      const bearing = (toDeg(Math.atan2(x, y)) + 360) % 360;
      points.push(d === 0 ? center : destination(center, d, bearing));
    }
  }
  return points;
}

export function bboxAround(center: LatLon, km: number) {
  const dLat = km / 111.32;
  const dLon = km / (111.32 * Math.cos(toRad(center.lat)) || 1);
  return { minLat: center.lat - dLat, maxLat: center.lat + dLat, minLon: center.lon - dLon, maxLon: center.lon + dLon };
}
