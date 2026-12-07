import Link from "next/link";
import { Map, Box, Search, Building2, BookOpen, BedDouble, Dumbbell, ArrowRight, Gamepad2, ShieldCheck } from "lucide-react";

export default function Home() {
  return (
    <div>
      {/* Hero */}
      <section className="relative">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/hero-campus.jpg" alt="Aerial view of a Ghanaian university campus" className="h-[520px] w-full object-cover" />
        <div className="absolute inset-0 bg-uew-deep/60" />
        <div className="absolute inset-0 flex items-center">
          <div className="mx-auto w-full max-w-7xl px-4">
            <p className="text-sm font-semibold uppercase tracking-widest text-uew-gold">University of Education, Winneba · Ghana</p>
            <h1 className="mt-3 max-w-2xl text-4xl font-bold text-white md:text-5xl">Explore UEW. Experience the Campus. Anywhere.</h1>
            <p className="mt-4 max-w-xl text-white/90">Discover the University of Education, Winneba through an interactive virtual campus experience. Explore buildings, find facilities, navigate between campuses, and experience university life from wherever you are.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/explore" className="flex items-center gap-2 rounded bg-uew-blue px-5 py-3 font-medium text-white hover:bg-uew-sky">Explore Virtual Campus <ArrowRight size={16} /></Link>
              <Link href="/explore?view=map" className="rounded border border-white px-5 py-3 font-medium text-white hover:bg-white/10">View Campus Map</Link>
              <Link href="/campus-run" className="flex items-center gap-2 rounded border border-uew-gold px-5 py-3 font-medium text-white hover:bg-white/10"><Gamepad2 size={16} /> Play Campus Run</Link>
            </div>
            <p className="mt-4 text-xs text-white/70">Hero image is illustrative. Building data is labelled verified / approximate throughout.</p>
          </div>
        </div>
      </section>

      {/* Map preview */}
      <section className="mx-auto max-w-7xl px-4 py-14">
        <h2 className="text-2xl font-bold text-uew-blue">Interactive Campus Map</h2>
        <p className="mt-2 max-w-2xl text-slate-600">One map covering both campuses — South Campus (5.3403128, −0.6275667) and North Campus (5.363087, −0.6321501) — with streets, satellite imagery, search and walking directions.</p>
        <Link href="/explore" className="mt-5 inline-flex items-center gap-2 rounded bg-uew-green px-4 py-2.5 font-medium text-white"><Map size={16} /> Open the Map</Link>
      </section>

      {/* Campuses */}
      <section className="bg-uew-mist">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-14 md:grid-cols-2">
          <div className="rounded-lg border bg-white p-6">
            <h3 className="text-xl font-bold text-uew-blue">Explore South Campus</h3>
            <p className="mt-2 text-sm text-slate-600">Start from the South Campus anchor coordinate and explore map layers. Facility listings are provisional unless specifically marked verified.</p>
            <Link href="/explore?campus=south" className="mt-4 inline-block rounded bg-uew-blue px-4 py-2 text-sm font-medium text-white">Explore South Campus</Link>
          </div>
          <div className="rounded-lg border bg-white p-6">
            <h3 className="text-xl font-bold text-uew-blue">Explore North Campus</h3>
            <p className="mt-2 text-sm text-slate-600">Explore from the supplied North Campus anchor coordinate. Unverified facility listings are clearly marked placeholders and need official campus data.</p>
            <Link href="/explore?campus=north" className="mt-4 inline-block rounded bg-uew-blue px-4 py-2 text-sm font-medium text-white">Explore North Campus</Link>
          </div>
        </div>
      </section>

      {/* Facilities */}
      <section className="mx-auto max-w-7xl px-4 py-14">
        <h2 className="text-2xl font-bold text-uew-blue">Discover Campus Facilities</h2>
        <p className="mt-2 max-w-3xl text-sm text-slate-600">Browse by category. The categories below are suggestions, not confirmation that a facility exists at a specific campus location; unverified map entries are placeholders.</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Building2, t: "Academic & Administrative", d: "Faculties, departments, registry, finance and admissions offices." },
            { icon: BookOpen, t: "Libraries & Study Spaces", d: "Central library, reading rooms and ICT centres." },
            { icon: BedDouble, t: "Residential", d: "Halls of residence and student accommodation." },
            { icon: Dumbbell, t: "Sports & Recreation", d: "Sports complex, fields and outdoor recreation areas." },
          ].map((f) => (
            <div key={f.t} className="rounded-lg border p-5">
              <f.icon className="text-uew-blue" size={24} />
              <h3 className="mt-3 font-semibold">{f.t}</h3>
              <p className="mt-1 text-sm text-slate-600">{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3D preview */}
      <section className="bg-uew-mist">
        <div className="mx-auto flex max-w-7xl flex-col items-start gap-4 px-4 py-14 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-uew-blue">Virtual 3D Exploration</h2>
            <p className="mt-2 max-w-xl text-slate-600">Orbit the campus in 3D or step into Walk Mode with keyboard controls. The 3D model is schematic — a spatial orientation aid, not an architectural replica.</p>
          </div>
          <Link href="/explore?view=3d" className="flex items-center gap-2 rounded bg-uew-blue px-4 py-2.5 font-medium text-white"><Box size={16} /> Launch 3D View</Link>
        </div>
      </section>

      {/* Search */}
      <section className="mx-auto max-w-7xl px-4 py-14">
        <h2 className="text-2xl font-bold text-uew-blue">Search for a Campus Location</h2>
        <p className="mt-2 max-w-2xl text-slate-600">Find a department, faculty, lecture hall, hostel, library or office — then highlight it on the map and get walking directions.</p>
        <Link href="/explore" className="mt-5 inline-flex items-center gap-2 rounded border border-uew-blue px-4 py-2.5 font-medium text-uew-blue"><Search size={16} /> Search the Campus</Link>
      </section>

      {/* About + Visitor */}
      <section id="about" className="bg-uew-mist">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-14 md:grid-cols-2">
          <div>
            <h2 className="text-2xl font-bold text-uew-blue">About UEW</h2>
            <p className="mt-3 text-slate-700">The University of Education, Winneba (UEW) is a university in Winneba, Ghana. This virtual campus prototype provides an orientation interface; consult official UEW channels for current campus services and facility information.</p>
          </div>
          <div id="visitor">
            <h2 className="text-2xl font-bold text-uew-blue">Visitor Information</h2>
            <ul className="mt-3 space-y-2 text-slate-700">
              <li className="flex gap-2"><ShieldCheck size={18} className="shrink-0 text-uew-green" /> Check official UEW visitor guidance before travelling to campus.</li>
              <li className="flex gap-2"><ShieldCheck size={18} className="shrink-0 text-uew-green" /> Walking directions may fall back to straight-line estimates when route data is unavailable; verify routes on site.</li>
              <li className="flex gap-2"><ShieldCheck size={18} className="shrink-0 text-uew-green" /> Confirm facility details, opening hours and contacts through official UEW channels.</li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
