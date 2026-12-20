import L from "leaflet";

/**
 * Fond de carte. Par défaut : serveur de tuiles public d'OpenStreetMap (usage léger, attribution obligatoire,
 * pas de téléchargement massif). Pour un usage soutenu, configurez un fournisseur via NEXT_PUBLIC_MAP_TILE_URL
 * (et NEXT_PUBLIC_MAP_ATTRIBUTION).
 */
export function addBaseLayer(map: L.Map) {
  const url = process.env.NEXT_PUBLIC_MAP_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
  const attribution = process.env.NEXT_PUBLIC_MAP_ATTRIBUTION || '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">contributeurs OpenStreetMap</a>';
  L.tileLayer(url, { maxZoom: 19, attribution, crossOrigin: true }).addTo(map);
}

export const FRANCE_CENTER: L.LatLngExpression = [46.6, 2.4];
