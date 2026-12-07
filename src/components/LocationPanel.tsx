"use client";
import type { CampusLocation } from "@/lib/types";
import { CATEGORY_META, CAMPUS_META } from "@/lib/types";
import { X, MapPin, Clock, Phone, AlertTriangle, CheckCircle2, Navigation, Box } from "lucide-react";

export default function LocationPanel({ loc, onClose, onExplore3D }: { loc: CampusLocation; onClose: () => void; onExplore3D: () => void }) {
  const meta = CATEGORY_META[loc.category];
  return (
    <aside className="flex h-full w-full flex-col overflow-y-auto bg-white">
      {loc.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={loc.image} alt={loc.name} className="h-44 w-full object-cover" />
      ) : (
        <div className="flex h-28 items-end p-4" style={{ background: meta.color }}>
          <h3 className="text-xl font-bold text-white">{loc.name}</h3>
        </div>
      )}
      <div className="flex-1 p-4">
        <div className="mb-2 flex flex-wrap gap-2">
          <span className="rounded-full px-2.5 py-0.5 text-xs font-medium text-white" style={{ background: meta.color }}>{meta.label}</span>
          <span className="rounded-full bg-uew-mist px-2.5 py-0.5 text-xs">{CAMPUS_META[loc.campus].label}</span>
          {loc.verified ? (
            <span className="flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-0.5 text-xs text-green-700"><CheckCircle2 size={12} /> Coordinates verified</span>
          ) : (
            <span className="flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs text-amber-700"><AlertTriangle size={12} /> Approximate placeholder</span>
          )}
        </div>
        <p className="text-sm text-slate-700">{loc.description}</p>
        {!loc.verified && <p className="mt-2 rounded border border-amber-200 bg-amber-50 p-2 text-xs text-amber-900">Placeholder only: the facility name, existence, function, campus assignment and coordinates have not been verified. Do not rely on this listing for navigation.</p>}
        {loc.services?.length ? <div className="mt-3"><h4 className="text-xs font-bold uppercase text-slate-500">Services</h4><ul className="mt-1 list-disc pl-5 text-sm">{loc.services.map((s) => <li key={s}>{s}</li>)}</ul></div> : null}
        {loc.openingHours && <p className="mt-3 flex items-center gap-2 text-sm"><Clock size={14} /> {loc.openingHours}</p>}
        {loc.contact && <p className="mt-1 flex items-center gap-2 text-sm"><Phone size={14} /> {loc.contact}</p>}
        <p className="mt-3 flex items-center gap-2 text-xs text-slate-500"><MapPin size={13} /> {loc.lat.toFixed(6)}, {loc.lng.toFixed(6)}</p>
        {loc.nearby?.length ? <p className="mt-1 text-xs text-slate-500">Nearby: {loc.nearby.join(", ")}</p> : null}
        <div className="mt-4 flex flex-wrap gap-2">
          <a className="flex items-center gap-1 rounded bg-uew-blue px-3 py-2 text-xs font-medium text-white" href={`https://www.google.com/maps/dir/?api=1&destination=${loc.lat},${loc.lng}`} target="_blank" rel="noreferrer"><Navigation size={13} /> Google Maps</a>
          <button onClick={onExplore3D} className="flex items-center gap-1 rounded border px-3 py-2 text-xs font-medium"><Box size={13} /> View in 3D</button>
        </div>
      </div>
      <button onClick={onClose} className="absolute right-3 top-3 rounded-full bg-white p-1.5 shadow"><X size={16} /></button>
    </aside>
  );
}
