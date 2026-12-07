"use client";
import { Suspense, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { useLocations, loadCorrections, saveCorrections } from "@/lib/store";
import type { CampusLocation, Campus, Category } from "@/lib/types";
import { CATEGORY_META } from "@/lib/types";
import SearchBar from "@/components/SearchBar";
import LocationPanel from "@/components/LocationPanel";
import type { RouteResult } from "@/lib/store";
import { Map as MapIcon, Box, MessageSquarePlus, Eye, EyeOff } from "lucide-react";

const MapView = dynamic(() => import("@/components/MapView"), { ssr: false, loading: () => <div className="flex h-full items-center justify-center text-sm text-slate-500">Loading map…</div> });
const Campus3D = dynamic(() => import("@/components/Campus3D"), { ssr: false, loading: () => <div className="flex h-full items-center justify-center text-sm text-slate-500">Loading 3D campus…</div> });

function ExploreInner() {
  const params = useSearchParams();
  const { locations } = useLocations();
  const [view, setView] = useState<"map" | "3d">(params.get("view") === "3d" ? "3d" : "map");
  const [campus, setCampus] = useState<Campus>((params.get("campus") as Campus) || "central");
  const [selected, setSelected] = useState<CampusLocation | null>(null);
  const [route, setRoute] = useState<RouteResult | null>(null);
  const [startPoint, setStartPoint] = useState<CampusLocation | null>(null);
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
        <SearchBar locations={locations} onPick={(l) => { setSelected(l); setCampus(l.campus); }} />
        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          {cats.map((c) => (
            <button key={c} onClick={() => toggleCat(c)} className={`flex items-center gap-1 rounded-full border px-2 py-1 text-[11px] ${hiddenCats.has(c) ? "opacity-40" : ""}`}>
              <span className="h-2 w-2 rounded-full" style={{ background: CATEGORY_META[c].color }} />
              {CATEGORY_META[c].label} {hiddenCats.has(c) ? <EyeOff size={11} /> : <Eye size={11} />}
            </button>
          ))}
        </div>
      </div>
      <div className="flex min-h-0 flex-1">
        <div className="min-w-0 flex-1">
          {view === "map" ? (
            <MapView locations={locations} selected={selected} onSelect={setSelected} campus={campus} onCampus={setCampus} route={route} setRoute={setRoute} startPoint={startPoint} setStartPoint={setStartPoint} hiddenCats={hiddenCats} />
          ) : (
            <Campus3D locations={locations} campus={campus} selected={selected} onSelect={setSelected} />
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
