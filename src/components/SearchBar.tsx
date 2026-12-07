"use client";
import { useState } from "react";
import { Search } from "lucide-react";
import type { CampusLocation } from "@/lib/types";
import { searchLocations } from "@/lib/store";
import { CATEGORY_META, CAMPUS_META } from "@/lib/types";

export default function SearchBar({ locations, onPick }: { locations: CampusLocation[]; onPick: (l: CampusLocation) => void }) {
  const [q, setQ] = useState("");
  const results = searchLocations(locations, q);
  return (
    <div className="relative w-full max-w-md">
      <div className="flex items-center gap-2 rounded-md border bg-white px-3 py-2 shadow-sm">
        <Search size={16} className="text-slate-400" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search departments, halls, offices…" className="w-full bg-transparent text-sm outline-none" />
      </div>
      {q && (
        <div className="absolute z-50 mt-1 w-full rounded-md border bg-white shadow-lg">
          {results.length === 0 ? <p className="p-3 text-sm text-slate-500">No matching locations.</p> :
            results.map((r) => (
              <button key={r.id} onClick={() => { onPick(r); setQ(""); }} className="flex w-full items-center gap-2 border-b px-3 py-2 text-left text-sm last:border-0 hover:bg-uew-mist">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: CATEGORY_META[r.category].color }} />
                <span className="flex-1">{r.name}</span>
                {!r.verified && <span className="text-[10px] text-amber-700">Approx.</span>}
                <span className="text-xs text-slate-400">{CAMPUS_META[r.campus].label}</span>
              </button>
            ))}
        </div>
      )}
    </div>
  );
}
