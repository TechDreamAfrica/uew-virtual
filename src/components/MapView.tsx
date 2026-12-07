"use client";
import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { CampusLocation, Campus } from "@/lib/types";
import { CATEGORY_META, CAMPUS_META } from "@/lib/types";
import type { RoutePoint, RouteResult } from "@/lib/store";
import { Navigation, X, MapPin } from "lucide-react";

interface Props {
  locations: CampusLocation[];
  selected: CampusLocation | null;
  onSelect: (l: CampusLocation) => void;
  campus: Campus;
  onCampus: (c: Campus) => void;
  route: RouteResult | null;
  setRoute: (r: RouteResult | null) => void;
  setStartPoint: (l: RoutePoint | null) => void;
  onGetDirections: () => void;
  routeLoading: boolean;
  hiddenCats: Set<string>;
}

function pin(color: string, selected: boolean) {
  return L.divIcon({
    className: "",
    html: `<div style="width:${selected ? 34 : 24}px;height:${selected ? 34 : 24}px;border-radius:50% 50% 50% 4px;transform:rotate(-45deg);background:${color};border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.4)"></div>`,
    iconSize: [selected ? 34 : 24, selected ? 34 : 24],
    iconAnchor: [selected ? 17 : 12, selected ? 34 : 24],
  });
}

export default function MapView({ locations, selected, onSelect, campus, onCampus, route, setRoute, setStartPoint, onGetDirections, routeLoading, hiddenCats }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);
  const routeRef = useRef<L.LayerGroup | null>(null);
  const tileRef = useRef<L.TileLayer | null>(null);
  const [base, setBase] = useState<"streets" | "satellite">("streets");

  useEffect(() => {
    if (!ref.current || mapRef.current) return;
    const m = L.map(ref.current, { zoomControl: true }).setView([CAMPUS_META.central.lat, CAMPUS_META.central.lng], 13);
    mapRef.current = m;
    markersRef.current = L.layerGroup().addTo(m);
    routeRef.current = L.layerGroup().addTo(m);
    setTimeout(() => m.invalidateSize(), 200);
  }, []);

  useEffect(() => {
    const m = mapRef.current; if (!m) return;
    if (tileRef.current) m.removeLayer(tileRef.current);
    if (base === "satellite") {
      tileRef.current = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", { attribution: "Esri World Imagery" }).addTo(m);
    } else {
      tileRef.current = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "© OpenStreetMap contributors" }).addTo(m);
    }
  }, [base]);

  useEffect(() => {
    const m = mapRef.current, g = markersRef.current; if (!m || !g) return;
    g.clearLayers();
    locations.filter((l) => l.published && !hiddenCats.has(l.category)).forEach((l) => {
      const mk = L.marker([l.lat, l.lng], { icon: pin(CATEGORY_META[l.category].color, selected?.id === l.id) });
      mk.on("click", () => onSelect(l));
      mk.bindTooltip(`${l.verified ? "" : "Approximate · "}${l.name}`, { direction: "top" });
      mk.addTo(g);
    });
  }, [locations, selected, hiddenCats, onSelect]);

  useEffect(() => {
    const m = mapRef.current; if (!m) return;
    const c = CAMPUS_META[campus];
    m.flyTo([c.lat, c.lng], c.zoom, { duration: 1.2 });
  }, [campus]);

  useEffect(() => {
    const m = mapRef.current; if (!m) return;
    if (selected) m.flyTo([selected.lat, selected.lng], Math.max(m.getZoom(), 16), { duration: 1 });
  }, [selected]);

  useEffect(() => {
    const m = mapRef.current, g = routeRef.current; if (!m || !g) return;
    g.clearLayers();
    if (route) {
      L.polyline(route.coords, { color: "#0B2C5F", weight: 5, opacity: 0.9 }).addTo(g);
      if (route.coords.length) {
        L.circleMarker(route.coords[0], { radius: 6, color: "#fff", weight: 2, fillColor: "#2e7d4f", fillOpacity: 1 }).addTo(g);
        L.circleMarker(route.coords[route.coords.length - 1], { radius: 6, color: "#fff", weight: 2, fillColor: "#b91c1c", fillOpacity: 1 }).addTo(g);
        m.fitBounds(L.latLngBounds(route.coords), { padding: [40, 40] });
      }
    }
  }, [route]);

  return (
    <div className="relative h-full w-full">
      <div ref={ref} className="h-full w-full" />
      <div className="absolute right-3 top-3 z-[500] flex flex-col gap-2">
        <div className="flex rounded-md border bg-white shadow-sm">
          {(["streets", "satellite"] as const).map((b) => (
            <button key={b} onClick={() => setBase(b)} className={`px-3 py-1.5 text-xs font-medium capitalize ${base === b ? "bg-uew-blue text-white" : "text-slate-600"}`}>{b}</button>
          ))}
        </div>
        <div className="flex rounded-md border bg-white shadow-sm">
          {(Object.keys(CAMPUS_META) as Campus[]).map((c) => (
            <button key={c} onClick={() => onCampus(c)} className={`px-2.5 py-1.5 text-xs font-medium ${campus === c ? "bg-uew-green text-white" : "text-slate-600"}`}>{CAMPUS_META[c].label.replace(" Campus", "")}</button>
          ))}
        </div>
      </div>
      {selected && (
        <div className="absolute bottom-3 left-3 z-[500] flex flex-wrap items-center gap-2 rounded-md border bg-white px-3 py-2 shadow-md">
          <MapPin size={16} className="text-uew-blue" />
          <span className="text-sm font-semibold">{selected.name}</span>
          <button onClick={onGetDirections} disabled={routeLoading} className="flex items-center gap-1 rounded bg-uew-blue px-2.5 py-1 text-xs font-medium text-white disabled:opacity-50">
            <Navigation size={13} /> {routeLoading ? "Routing…" : "Get Directions"}
          </button>
          <button onClick={() => { setStartPoint(selected); setRoute(null); }} className="rounded border px-2.5 py-1 text-xs">Set as Start</button>
          <button onClick={() => { setRoute(null); setStartPoint(null); }} className="rounded border px-2 py-1 text-xs"><X size={13} /></button>
        </div>
      )}
      {route && (
        <div className="absolute bottom-3 right-3 z-[500] rounded-md border bg-white px-3 py-2 text-xs shadow-md">
          {route.source === "osrm" ? <><b>{route.distanceKm.toFixed(2)} km</b> · {route.durationMin !== undefined ? `~${Math.round(route.durationMin)} min walk` : "walking time unavailable"}<span className="ml-2 text-slate-500">(routed walking path)</span></> : <><b>~{route.distanceKm.toFixed(2)} km straight-line</b><span className="ml-2 text-slate-500">(not a walking route; travel time unavailable)</span></>}
        </div>
      )}
    </div>
  );
}
