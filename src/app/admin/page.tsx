"use client";
import { useEffect, useState } from "react";
import { useLocations, loadCorrections, saveCorrections } from "@/lib/store";
import type { CampusLocation, Campus, Category, Correction } from "@/lib/types";
import { CATEGORY_META, CAMPUS_META } from "@/lib/types";
import { Lock, Plus, Trash2, Download, Upload, CheckCircle2 } from "lucide-react";

type Role = "Super Administrator" | "Campus Administrator" | "Content Editor" | "General Visitor";
const DEMO_USERS: Record<string, { password: string; role: Role }> = {
  "admin@uew.edu.gh": { password: "admin123", role: "Super Administrator" },
  "editor@uew.edu.gh": { password: "editor123", role: "Content Editor" },
};
type LocationForm = Omit<CampusLocation, "id" | "updatedAt">;
const EMPTY: LocationForm = { name: "", campus: "south", category: "academic", lat: 5.3403128, lng: -0.6275667, description: "", verified: false, published: true };

export default function AdminPage() {
  const { locations, setLocations } = useLocations();
  const [user, setUser] = useState<{ email: string; role: Role } | null>(null);
  const [email, setEmail] = useState(""); const [pw, setPw] = useState(""); const [err, setErr] = useState("");
  const [form, setForm] = useState<LocationForm>(EMPTY);
  const [editing, setEditing] = useState<string | null>(null);
  const [corrections, setCorrections] = useState<Correction[]>([]);
  // Hydrate browser-local submissions after mount to avoid a server/client hydration mismatch.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setCorrections(loadCorrections()); }, []);

  const canEdit = user && user.role !== "General Visitor";

  function login(e: React.FormEvent) {
    e.preventDefault();
    const u = DEMO_USERS[email.trim().toLowerCase()];
    if (u && u.password === pw) { setUser({ email, role: u.role }); setErr(""); }
    else setErr("Invalid credentials. Demo accounts: admin@uew.edu.gh / admin123 · editor@uew.edu.gh / editor123");
  }

  function save(e: React.FormEvent) {
    e.preventDefault(); if (!canEdit) return;
    const now = new Date().toISOString().slice(0, 10);
    if (editing) setLocations(locations.map((l) => (l.id === editing ? { ...l, ...form, updatedAt: now } : l)));
    else setLocations([...locations, { ...form, id: `loc-${Date.now()}`, updatedAt: now }]);
    setForm(EMPTY); setEditing(null);
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify(locations, null, 2)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "uew-locations.json"; a.click();
  }
  function importJson(file: File) {
    file.text().then((t) => { try { const j = JSON.parse(t); if (Array.isArray(j)) setLocations(j); } catch { alert("Invalid JSON file"); } });
  }

  if (!user) return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-lg border p-6">
        <h1 className="flex items-center gap-2 text-xl font-bold text-uew-blue"><Lock size={20} /> Administrator Login</h1>
        <p className="mt-1 text-xs text-slate-500">Demo authentication for development. In production, connect Firebase Authentication with role-based claims (see README).</p>
        <form onSubmit={login} className="mt-4 space-y-3">
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="w-full rounded border px-3 py-2 text-sm" />
          <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Password" className="w-full rounded border px-3 py-2 text-sm" />
          {err && <p className="text-xs text-red-600">{err}</p>}
          <button className="w-full rounded bg-uew-blue py-2.5 text-sm font-medium text-white">Sign In</button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-uew-blue">Administrator Dashboard</h1>
          <p className="text-sm text-slate-500">Signed in as {user.email} · Role: <b>{user.role}</b> · Mode: Local (localStorage). Set Firebase env vars for cloud mode.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={exportJson} className="flex items-center gap-1 rounded border px-3 py-2 text-xs"><Download size={13} /> Export JSON</button>
          <label className="flex cursor-pointer items-center gap-1 rounded border px-3 py-2 text-xs"><Upload size={13} /> Import<input type="file" accept=".json" className="hidden" onChange={(e) => e.target.files?.[0] && importJson(e.target.files[0])} /></label>
          <button onClick={() => setUser(null)} className="rounded border px-3 py-2 text-xs">Sign Out</button>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <form onSubmit={save} className="rounded-lg border p-5">
          <h2 className="flex items-center gap-2 font-bold"><Plus size={16} /> {editing ? "Edit Location" : "Add Location"}</h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Name" className="rounded border px-3 py-2 text-sm sm:col-span-2" />
            <select value={form.campus} onChange={(e) => setForm({ ...form, campus: e.target.value as Campus })} className="rounded border px-3 py-2 text-sm">{(Object.keys(CAMPUS_META) as Campus[]).map((c) => <option key={c} value={c}>{CAMPUS_META[c].label}</option>)}</select>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as Category })} className="rounded border px-3 py-2 text-sm">{(Object.keys(CATEGORY_META) as Category[]).map((c) => <option key={c} value={c}>{CATEGORY_META[c].label}</option>)}</select>
            <input required type="number" step="any" value={form.lat} onChange={(e) => setForm({ ...form, lat: Number(e.target.value) })} placeholder="Latitude" className="rounded border px-3 py-2 text-sm" />
            <input required type="number" step="any" value={form.lng} onChange={(e) => setForm({ ...form, lng: Number(e.target.value) })} placeholder="Longitude" className="rounded border px-3 py-2 text-sm" />
            <input value={form.image || ""} onChange={(e) => setForm({ ...form, image: e.target.value })} placeholder="Photo URL (optional)" className="rounded border px-3 py-2 text-sm sm:col-span-2" />
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Description" rows={3} className="rounded border px-3 py-2 text-sm sm:col-span-2" />
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.verified} onChange={(e) => setForm({ ...form, verified: e.target.checked })} /> Verified coordinates</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} /> Published</label>
          </div>
          <div className="mt-3 flex gap-2">
            <button className="rounded bg-uew-blue px-4 py-2 text-sm font-medium text-white">{editing ? "Save Changes" : "Add Location"}</button>
            {editing && <button type="button" onClick={() => { setEditing(null); setForm(EMPTY); }} className="rounded border px-4 py-2 text-sm">Cancel</button>}
          </div>
        </form>

        <div className="rounded-lg border p-5">
          <h2 className="font-bold">Locations ({locations.length})</h2>
          <div className="mt-3 max-h-96 space-y-2 overflow-y-auto">
            {locations.map((l) => (
              <div key={l.id} className="flex items-center gap-2 rounded border px-3 py-2 text-sm">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: CATEGORY_META[l.category].color }} />
                <span className="flex-1 truncate">{l.name} {!l.published && <span className="text-xs text-slate-400">(unpublished)</span>} {!l.verified && <span className="text-xs text-amber-600">(approx.)</span>}</span>
                <button onClick={() => { setEditing(l.id); setForm({ name: l.name, campus: l.campus, category: l.category, lat: l.lat, lng: l.lng, description: l.description, verified: l.verified, published: l.published, image: l.image }); }} className="text-xs text-uew-blue underline">Edit</button>
                <button onClick={() => setLocations(locations.filter((x) => x.id !== l.id))} className="text-red-600"><Trash2 size={14} /></button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 rounded-lg border p-5">
        <h2 className="font-bold">User-Submitted Corrections ({corrections.filter((c) => c.status === "open").length} open)</h2>
        <div className="mt-3 space-y-2">
          {corrections.length === 0 && <p className="text-sm text-slate-500">No submissions yet.</p>}
          {corrections.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center gap-2 rounded border px-3 py-2 text-sm">
              <span className="flex-1"><b>{c.name}</b> ({c.email}) — {c.message}</span>
              {c.status === "open" ? <button onClick={() => { const n = corrections.map((x) => x.id === c.id ? { ...x, status: "resolved" as const } : x); setCorrections(n); saveCorrections(n); }} className="flex items-center gap-1 rounded bg-green-600 px-2 py-1 text-xs text-white"><CheckCircle2 size={12} /> Resolve</button> : <span className="text-xs text-green-700">Resolved</span>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
