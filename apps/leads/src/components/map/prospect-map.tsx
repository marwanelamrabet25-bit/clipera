"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { Crosshair, ExternalLink, Loader2, MousePointerSquareDashed } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import Supercluster from "supercluster";
import { ScoreBadge } from "@/components/data/badges";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/overlays";
import { cn } from "@/lib/utils";
import { addBaseLayer, FRANCE_CENTER } from "./tiles";

export type MapPoint = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  score: number | null;
  website_status: string | null;
  status_label: string | null;
  category_label: string | null;
  city: string | null;
};

export type MapZone = { kind: "circle"; lat: number; lon: number; radiusKm: number } | { kind: "polygon"; points: [number, number][] } | null;

const BAND_COLOR = (s: number | null) => (s == null ? "#7c869a" : s >= 65 ? "#4ade80" : s >= 40 ? "#fbbf24" : "#9aa3b5");
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Carte des entreprises : regroupement des points, fiche au clic, sélection de la zone visible, liste synchronisée. */
export function ProspectMap({
  points,
  loading,
  zone,
  selected,
  onSelect,
  truncated,
  className,
}: {
  points: MapPoint[];
  loading?: boolean;
  zone?: MapZone;
  selected: Set<string>;
  onSelect: (next: Set<string>) => void;
  truncated?: boolean;
  className?: string;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const zoneLayer = useRef<L.Layer | null>(null);
  const [visible, setVisible] = useState<MapPoint[]>([]);
  const [tick, setTick] = useState(0);

  const index = useMemo(() => {
    const sc = new Supercluster<{ id: string }>({ radius: 56, maxZoom: 16 });
    sc.load(points.map((p) => ({ type: "Feature", properties: { id: p.id }, geometry: { type: "Point", coordinates: [p.longitude, p.latitude] } })));
    return sc;
  }, [points]);
  const byId = useMemo(() => new Map(points.map((p) => [p.id, p])), [points]);

  useEffect(() => {
    if (!el.current || map.current) return;
    const m = L.map(el.current, { zoomControl: true, preferCanvas: true }).setView(FRANCE_CENTER, 6);
    addBaseLayer(m);
    layer.current = L.layerGroup().addTo(m);
    m.on("moveend", () => setTick((t) => t + 1));
    map.current = m;
    const ro = new ResizeObserver(() => m.invalidateSize());
    ro.observe(el.current);
    return () => {
      ro.disconnect();
      m.remove();
      map.current = null;
    };
  }, []);

  // Ajuste la vue aux points (ou à la zone) quand les données changent.
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    if (points.length) {
      const b = L.latLngBounds(points.map((p) => [p.latitude, p.longitude] as L.LatLngTuple));
      m.fitBounds(b.pad(0.08), { maxZoom: 15 });
    } else if (zone?.kind === "circle") {
      m.setView([zone.lat, zone.lon], 11);
    }
  }, [points, zone]);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    zoneLayer.current?.remove();
    zoneLayer.current = null;
    if (zone?.kind === "circle") zoneLayer.current = L.circle([zone.lat, zone.lon], { radius: zone.radiusKm * 1000, color: "#7cb0ff", weight: 1.5, dashArray: "6 4", fillOpacity: 0.04 }).addTo(m);
    if (zone?.kind === "polygon") zoneLayer.current = L.polygon(zone.points, { color: "#7cb0ff", weight: 1.5, dashArray: "6 4", fillOpacity: 0.04 }).addTo(m);
  }, [zone]);

  useEffect(() => {
    const m = map.current;
    const lg = layer.current;
    if (!m || !lg) return;
    lg.clearLayers();
    const b = m.getBounds();
    const zoom = Math.round(m.getZoom());
    const clusters = index.getClusters([b.getWest(), b.getSouth(), b.getEast(), b.getNorth()], zoom);
    const inView: MapPoint[] = [];
    for (const c of clusters) {
      const [lon, lat] = c.geometry.coordinates as [number, number];
      if ("cluster" in c.properties && c.properties.cluster) {
        const count = (c.properties as { point_count: number }).point_count;
        const size = count < 10 ? 28 : count < 100 ? 34 : count < 1000 ? 40 : 46;
        const marker = L.marker([lat, lon], { icon: L.divIcon({ html: `<div class="wl-cluster" style="width:${size}px;height:${size}px">${count}</div>`, className: "", iconSize: [size, size] }) });
        marker.on("click", () => m.setView([lat, lon], Math.min(index.getClusterExpansionZoom(c.id as number), 17)));
        marker.addTo(lg);
        for (const leaf of index.getLeaves(c.id as number, 400)) {
          const p = byId.get((leaf.properties as { id: string }).id);
          if (p) inView.push(p);
        }
      } else {
        const p = byId.get((c.properties as { id: string }).id);
        if (!p) continue;
        inView.push(p);
        const isSel = selected.has(p.id);
        const marker = L.circleMarker([lat, lon], { radius: 6, color: isSel ? "#7cb0ff" : "#0d111a", weight: 2, fillColor: BAND_COLOR(p.score), fillOpacity: 1 });
        marker.bindPopup(
          `<div style="min-width:180px"><strong>${esc(p.name)}</strong><br/><span style="color:#9aa3b5">${esc([p.category_label, p.city].filter(Boolean).join(" · "))}</span><br/>Score : ${p.score ?? "—"}<br/><a class="wl-popup-link" href="/prospects/${p.id}">Ouvrir la fiche →</a></div>`,
        );
        marker.addTo(lg);
      }
    }
    inView.sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
    setVisible(inView);
  }, [index, byId, tick, selected]);

  const selectVisible = () => {
    const n = new Set(selected);
    visible.forEach((p) => n.add(p.id));
    onSelect(n);
  };

  return (
    <div className={cn("grid overflow-hidden rounded-xl border border-line bg-surface lg:grid-cols-[1fr_320px]", className)}>
      <div className="relative min-h-[420px]">
        <div ref={el} className="map-dark absolute inset-0" aria-label="Carte des entreprises" />
        {loading && (
          <div className="absolute left-3 top-3 z-[500] flex items-center gap-2 rounded-md border border-line bg-elevated/90 px-2.5 py-1.5 text-xs">
            <Loader2 className="size-3.5 animate-spin" /> Chargement des points…
          </div>
        )}
        <div className="absolute bottom-6 left-3 z-[500] flex items-center gap-3 rounded-md border border-line bg-elevated/90 px-2.5 py-1.5 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1"><span className="size-2.5 rounded-full bg-[#4ade80]" /> Score ≥ 65</span>
          <span className="inline-flex items-center gap-1"><span className="size-2.5 rounded-full bg-[#fbbf24]" /> 40–64</span>
          <span className="inline-flex items-center gap-1"><span className="size-2.5 rounded-full bg-[#9aa3b5]" /> &lt; 40</span>
        </div>
      </div>
      <aside className="flex max-h-[560px] min-h-0 flex-col border-t border-line lg:border-l lg:border-t-0">
        <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-2">
          <div className="text-xs text-muted">
            <span className="tabular text-fg">{visible.length.toLocaleString("fr-FR")}</span> dans la zone visible
            <p className="text-[11px] text-subtle">{points.length.toLocaleString("fr-FR")} avec coordonnées{truncated ? " (affichage limité)" : ""}</p>
          </div>
          <Button size="sm" variant="secondary" onClick={selectVisible} disabled={!visible.length}>
            <MousePointerSquareDashed className="size-3.5" />
            Sélectionner
          </Button>
        </div>
        <ul className="min-h-0 flex-1 divide-y divide-line overflow-y-auto">
          {visible.slice(0, 150).map((p) => (
            <li key={p.id} className="flex items-center gap-2 px-3 py-2 hover:bg-hover/60">
              <Checkbox
                checked={selected.has(p.id)}
                onCheckedChange={() => {
                  const n = new Set(selected);
                  if (n.has(p.id)) n.delete(p.id);
                  else n.add(p.id);
                  onSelect(n);
                }}
                aria-label={`Sélectionner ${p.name}`}
              />
              <button className="min-w-0 flex-1 text-left" onClick={() => map.current?.setView([p.latitude, p.longitude], 17)} title="Centrer sur la carte">
                <p className="truncate text-[13px]">{p.name}</p>
                <p className="truncate text-[11px] text-subtle">{[p.category_label, p.city].filter(Boolean).join(" · ")}</p>
              </button>
              <ScoreBadge score={p.score} />
              <Link href={`/prospects/${p.id}`} className="text-subtle hover:text-fg" aria-label={`Ouvrir ${p.name}`}>
                <ExternalLink className="size-3.5" />
              </Link>
            </li>
          ))}
          {visible.length > 150 && <li className="px-3 py-2 text-center text-[11px] text-subtle">+ {visible.length - 150} autres : zoomez pour affiner</li>}
          {!visible.length && !loading && (
            <li className="flex flex-col items-center gap-2 px-4 py-10 text-center text-xs text-subtle">
              <Crosshair className="size-5" />
              Aucune entreprise géolocalisée dans cette zone.
            </li>
          )}
        </ul>
        <p className="border-t border-line px-3 py-1.5 text-[10px] text-subtle">
          Les entreprises sans coordonnées n&apos;apparaissent pas sur la carte.
        </p>
      </aside>
    </div>
  );
}
