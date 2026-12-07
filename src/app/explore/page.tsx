"use client";
import { Suspense, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { getWalkingRoute, useLocations, loadCorrections, saveCorrections } from "@/lib/store";
import type { CampusLocation, Campus, Category } from "@/lib/types";
import { CATEGORY_META } from "@/lib/types";
import SearchBar from "@/components/SearchBar";
import LocationPanel from "@/components/LocationPanel";
import type { RoutePoint, RouteResult } from "@/lib/store";
import { Map as MapIcon, Box, MessageSquarePlus, Eye, EyeOff, LocateFixed, Navigation } from "lucide-react";

const MapView = dynamic(() => import("@/components/MapView"), { ssr: false, loading: () => <div className="flex h-full items-center justify-center text-sm text-slate-500">Loading map…</div> });
const Campus3D = dynamic(() => import("@/components/Campus3D"), { ssr: false, loading: () => <div className="flex h-full items-center justify-center text-sm text-slate-500">Loading 3D campus…</div> });

function ExploreInner() {
  const params = useSearchParams();
  const { locations } = useLocations();
  const [view, setView] = useState<"map" | "3d">(params.get("view") === "3d" ? "3d" : "map");
  const [campus, setCampus] = useState<Campus>((params.get("campus") as Campus) || "central");
  const [selected, setSelected] = useState<CampusLocation | null>(null);
  const [route, setRoute] = useState<RouteResult | null>(null);
  const [startPoint, setStartPoint] = useState<RoutePoint | null>(null);
  const [destination, setDestination] = useState<CampusLocation | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState("");
  const [hiddenCats, setHiddenCats] = useState<Set<string>>(new Set());
  const [showFeedback, setShowFeedback] = useState(false);
  const [fb, setFb] = useState({ name: "", email: "", message: "" });
  const [fbDone, setFbDone] = useState(false);

  const cats = useMemo(() => Array.from(new Set(locations.map((l) => l.category))) as Category[], [locations]);
  const toggleCat = (c: string) => setHiddenCats((prev) => {
    const next = new Set(prev);
    if (next.has(c)) next.delete(c);
    else next.add(c);
    return next;
  });
  const defaultStartPoint = locations.find((location) => location.id === (campus === "north" ? "north-anchor" : "south-anchor")) ?? null;
  const activeStartPoint = startPoint ?? defaultStartPoint;

  function chooseDestination(location: CampusLocation) {
    setSelected(location);
    setDestination(location);
    setCampus(location.campus);
    setRoute(null);
    setRouteError("");
  }

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      setRouteError("This browser does not support device location. Choose a starting location instead.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setStartPoint({ id: "current-location", name: "My current location", lat: coords.latitude, lng: coords.longitude });
        setRoute(null);
        setRouteError("");
      },
      (error) => {
        const reason = error.code === error.PERMISSION_DENIED
          ? "Location permission was denied."
          : error.code === error.POSITION_UNAVAILABLE
            ? "Your location is unavailable."
            : "Getting your location timed out.";
        setRouteError(`${reason} Choose a starting location instead.`);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
    );
  }

  async function showRoute(target: CampusLocation | null = destination) {
    if (!activeStartPoint || !target) {
      setRouteError("Choose a starting point and destination to get directions.");
      return;
    }
    setRouteLoading(true);
    setRouteError("");
    setRoute(null);
    try {
      setRoute(await getWalkingRoute(activeStartPoint, target));
    } catch (error) {
      setRouteError(error instanceof Error ? error.message : "Could not calculate directions.");
    } finally {
      setRouteLoading(false);
    }
  }

  function submitFeedback(e: React.FormEvent) {
    e.preventDefault();
    const all = loadCorrections();
    all.unshift({ id: `c-${Date.now()}`, locationId: selected?.id, ...fb, status: "open", createdAt: new Date().toISOString() });
    saveCorrections(all);
    setFbDone(true); setFb({ name: "", email: "", message: "" });
  }

  return (
    <div className="flex h-[calc(100vh-57px)] flex-col">
      <div className="flex flex-wrap items-center gap-3 border-b bg-white px-4 py-2">
        <div className="flex rounded-md border">
          <button onClick={() => setView("map")} className={`flex items-center gap-1 px-3 py-1.5 text-xs font-medium ${view === "map" ? "bg-uew-blue text-white" : ""}`}><MapIcon size={13} /> Interactive Map</button>
          <button onClick={() => setView("3d")} className={`flex items-center gap-1 px-3 py-1.5 text-xs font-medium ${view === "3d" ? "bg-uew-blue text-white" : ""}`}><Box size={13} /> 3D Campus View</button>
        </div>
        <SearchBar locations={locations} onPick={chooseDestination} />
        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          {cats.map((c) => (
            <button key={c} onClick={() => toggleCat(c)} className={`flex items-center gap-1 rounded-full border px-2 py-1 text-[11px] ${hiddenCats.has(c) ? "opacity-40" : ""}`}>
              <span className="h-2 w-2 rounded-full" style={{ background: CATEGORY_META[c].color }} />
              {CATEGORY_META[c].label} {hiddenCats.has(c) ? <EyeOff size={11} /> : <Eye size={11} />}
            </button>
          ))}
        </div>
      </div>
      <form
        onSubmit={(event) => { event.preventDefault(); void showRoute(); }}
        className="flex flex-wrap items-end gap-2 border-b bg-slate-50 px-3 py-2"
      >
        <label className="min-w-[180px] flex-1 text-[11px] font-medium text-slate-600">
          From
          <select
            value={startPoint?.id ?? activeStartPoint?.id ?? ""}
            onChange={(event) => {
              const next = locations.find((location) => location.id === event.target.value) ?? null;
              setStartPoint(event.target.value === "current-location" ? startPoint : next);
              setRoute(null);
            }}
            className="mt-1 block w-full rounded border bg-white px-2 py-1.5 text-xs text-slate-900"
          >
            <option value="">Choose a starting point</option>
            {startPoint?.id === "current-location" && <option value="current-location">My current location</option>}
            {locations.filter((location) => location.published).map((location) => (
              <option key={location.id} value={location.id}>{location.name}{location.verified ? "" : " (approximate)"}</option>
            ))}
          </select>
        </label>
        <button type="button" onClick={useCurrentLocation} className="flex items-center gap-1.5 rounded border bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100">
          <LocateFixed size={14} /> Use my location
        </button>
        <label className="min-w-[180px] flex-1 text-[11px] font-medium text-slate-600">
          To
          <select
            value={destination?.id ?? ""}
            onChange={(event) => {
              const next = locations.find((location) => location.id === event.target.value);
              if (next) chooseDestination(next);
            }}
            className="mt-1 block w-full rounded border bg-white px-2 py-1.5 text-xs text-slate-900"
            required
          >
            <option value="" disabled>Choose a campus facility</option>
            {locations.filter((location) => location.published).map((location) => (
              <option key={location.id} value={location.id}>{location.name}{location.verified ? "" : " (approximate)"}</option>
            ))}
          </select>
        </label>
        <button type="submit" disabled={routeLoading || !activeStartPoint || !destination} className="flex items-center gap-1.5 rounded bg-uew-blue px-3 py-2 text-xs font-medium text-white disabled:opacity-50">
          <Navigation size={14} /> {routeLoading ? "Finding route…" : "Show route"}
        </button>
        {route && view === "3d" && (
          <span className="text-xs text-slate-700">
            {route.source === "osrm"
              ? `${route.distanceKm.toFixed(2)} km${route.durationMin === undefined ? "" : ` · about ${Math.round(route.durationMin)} min on foot`}`
              : `${route.distanceKm.toFixed(2)} km straight-line only — walking route unavailable`}
          </span>
        )}
        {routeError && <p role="alert" className="w-full text-xs text-red-700">{routeError}</p>}
        <p className="w-full text-[10px] text-slate-500">Locations marked approximate are placeholders pending UEW verification. Device location requires permission.</p>
      </form>
      <div className="flex min-h-0 flex-1">
        <div className="min-w-0 flex-1">
          {view === "map" ? (
            <MapView locations={locations} selected={selected} onSelect={chooseDestination} campus={campus} onCampus={setCampus} route={route} setRoute={setRoute} setStartPoint={setStartPoint} onGetDirections={() => { void showRoute(selected); }} routeLoading={routeLoading} hiddenCats={hiddenCats} />
          ) : (
            <Campus3D locations={locations} campus={campus} selected={selected} onSelect={chooseDestination} route={route} />
          )}
        </div>
        {selected && (
          <div className="relative w-full max-w-sm shrink-0 border-l">
            <LocationPanel loc={selected} onClose={() => setSelected(null)} onExplore3D={() => { setView("3d"); setCampus(selected.campus); }} />
          </div>
        )}
      </div>
      <button onClick={() => setShowFeedback(true)} className="fixed bottom-4 right-4 z-[600] flex items-center gap-2 rounded-full bg-uew-green px-4 py-2.5 text-sm font-medium text-white shadow-lg"><MessageSquarePlus size={16} /> Report a Correction</button>
      {showFeedback && (
        <div className="fixed inset-0 z-[700] flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={submitFeedback} className="w-full max-w-md rounded-lg bg-white p-5">
            <h3 className="font-bold text-uew-blue">Location Correction / Feedback</h3>
            <p className="mt-1 text-xs text-slate-500">Submissions are reviewed by campus administrators. {selected ? `About: ${selected.name}` : ""}</p>
            {fbDone ? <p className="mt-4 rounded bg-green-50 p-3 text-sm text-green-700">Thank you — your submission was recorded.</p> : (
              <div className="mt-3 space-y-2">
                <input required value={fb.name} onChange={(e) => setFb({ ...fb, name: e.target.value })} placeholder="Your name" className="w-full rounded border px-3 py-2 text-sm" />
                <input required type="email" value={fb.email} onChange={(e) => setFb({ ...fb, email: e.target.value })} placeholder="Email" className="w-full rounded border px-3 py-2 text-sm" />
                <textarea required value={fb.message} onChange={(e) => setFb({ ...fb, message: e.target.value })} placeholder="What should be corrected?" rows={4} className="w-full rounded border px-3 py-2 text-sm" />
              </div>
            )}
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => { setShowFeedback(false); setFbDone(false); }} className="rounded border px-3 py-2 text-sm">Close</button>
              {!fbDone && <button className="rounded bg-uew-blue px-3 py-2 text-sm font-medium text-white">Submit</button>}
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default function ExplorePage() {
  return <Suspense fallback={<div className="p-6 text-sm">Loading…</div>}><ExploreInner /></Suspense>;
}
