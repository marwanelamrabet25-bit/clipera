"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef } from "react";
import { addBaseLayer } from "@/components/map/tiles";

/** Carte de situation d'un établissement (un seul point, sans interaction lourde). */
export function MiniMap({ lat, lon, label }: { lat: number; lon: number; label: string }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!el.current) return;
    const map = L.map(el.current, { zoomControl: true, scrollWheelZoom: false, attributionControl: true }).setView([lat, lon], 16);
    addBaseLayer(map);
    L.circleMarker([lat, lon], { radius: 8, color: "#0d111a", weight: 2, fillColor: "#3b82f6", fillOpacity: 1 }).addTo(map).bindTooltip(label.replace(/[<>&]/g, ""));
    return () => {
      map.remove();
    };
  }, [lat, lon, label]);
  return <div ref={el} className="h-56 w-full overflow-hidden rounded-lg border border-line" role="img" aria-label={`Localisation de ${label}`} />;
}
