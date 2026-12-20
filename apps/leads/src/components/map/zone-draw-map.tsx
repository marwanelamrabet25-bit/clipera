"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { Eraser, Undo2 } from "lucide-react";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { addBaseLayer, FRANCE_CENTER } from "./tiles";

/** Tracé d'une zone de recherche : chaque clic ajoute un sommet (3 minimum, 200 maximum). */
export function ZoneDrawMap({ value, onChange, circle }: { value: [number, number][]; onChange: (pts: [number, number][]) => void; circle?: { lat: number; lon: number; radiusKm: number } | null }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const shape = useRef<L.Layer | null>(null);
  // Valeurs courantes lues par le gestionnaire de clic Leaflet (installé une seule fois).
  const valueRef = useRef(value);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    valueRef.current = value;
    onChangeRef.current = onChange;
  });

  useEffect(() => {
    if (!el.current || map.current) return;
    const m = L.map(el.current, { doubleClickZoom: false }).setView(FRANCE_CENTER, 6);
    addBaseLayer(m);
    m.on("click", (e: L.LeafletMouseEvent) => {
      if (valueRef.current.length >= 200) return;
      onChangeRef.current([...valueRef.current, [Math.round(e.latlng.lat * 1e5) / 1e5, Math.round(e.latlng.lng * 1e5) / 1e5]]);
    });
    map.current = m;
    return () => {
      m.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    shape.current?.remove();
    if (circle) {
      shape.current = L.circle([circle.lat, circle.lon], { radius: circle.radiusKm * 1000, color: "#7cb0ff", weight: 1.5, fillOpacity: 0.06 }).addTo(m);
      m.fitBounds((shape.current as L.Circle).getBounds().pad(0.1));
      return;
    }
    if (value.length === 0) return;
    shape.current = value.length >= 3 ? L.polygon(value, { color: "#7cb0ff", weight: 1.5, fillOpacity: 0.08 }).addTo(m) : L.polyline(value, { color: "#7cb0ff", weight: 1.5, dashArray: "4 4" }).addTo(m);
  }, [value, circle]);

  return (
    <div className="overflow-hidden rounded-lg border border-line">
      <div ref={el} className="map-dark h-72 w-full" />
      {!circle && (
        <div className="flex items-center justify-between gap-2 border-t border-line bg-elevated px-2 py-1.5 text-xs text-muted">
          <span>{value.length < 3 ? `Cliquez sur la carte pour tracer la zone (${value.length}/3 points minimum)` : `${value.length} sommets`}</span>
          <div className="flex gap-1">
            <Button size="sm" variant="ghost" onClick={() => onChange(value.slice(0, -1))} disabled={!value.length}>
              <Undo2 className="size-3.5" /> Annuler
            </Button>
            <Button size="sm" variant="ghost" onClick={() => onChange([])} disabled={!value.length}>
              <Eraser className="size-3.5" /> Effacer
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
