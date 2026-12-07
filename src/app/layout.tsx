import type { Metadata } from "next";
import Link from "next/link";
import { GraduationCap } from "lucide-react";
import "./globals.css";

export const metadata: Metadata = {
  title: "UEW Virtual Campus — Explore the University of Education, Winneba",
  description: "Interactive virtual campus experience for the University of Education, Winneba: map, 3D exploration, search and directions for South and North Campuses.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col bg-white text-slate-800">
        <header className="border-b bg-white">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
            <Link href="/" className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded bg-uew-blue text-white"><GraduationCap size={20} /></span>
              <span className="leading-tight">
                <span className="block text-sm font-bold text-uew-blue">UEW Virtual Campus</span>
                <span className="block text-[11px] text-slate-500">University of Education, Winneba</span>
              </span>
            </Link>
            <nav className="flex items-center gap-1 text-sm">
              <Link className="rounded px-3 py-1.5 hover:bg-uew-mist" href="/explore">Explore Campus</Link>
              <Link className="rounded px-3 py-1.5 hover:bg-uew-mist" href="/campus-run">Campus Run</Link>
              <Link className="rounded px-3 py-1.5 hover:bg-uew-mist" href="/#about">About UEW</Link>
              <Link className="rounded px-3 py-1.5 hover:bg-uew-mist" href="/#visitor">Visitor Info</Link>
              <Link className="ml-1 rounded bg-uew-blue px-3 py-1.5 font-medium text-white" href="/explore">Explore Virtual Campus</Link>
            </nav>
          </div>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="bg-uew-deep text-slate-300">
          <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 md:grid-cols-3">
            <div>
              <p className="font-bold text-white">UEW Virtual Campus</p>
              <p className="mt-2 text-sm">University of Education, Winneba<br />P.O. Box 25, Winneba, Ghana<br />Tel: +233 3320 21351 (verify on uew.edu.gh)</p>
            </div>
            <div>
              <p className="font-bold text-white">Explore</p>
              <ul className="mt-2 space-y-1 text-sm">
                <li><Link href="/explore?campus=south" className="hover:text-white">South Campus</Link></li>
                <li><Link href="/explore?campus=north" className="hover:text-white">North Campus</Link></li>
                <li><Link href="/explore?view=3d" className="hover:text-white">3D Campus View</Link></li>
                <li><Link href="/campus-run" className="hover:text-white">Campus Run</Link></li>
                <li><Link href="/admin" className="hover:text-white">Administrator Login</Link></li>
              </ul>
            </div>
            <div>
              <p className="font-bold text-white">Data Notice</p>
              <p className="mt-2 text-sm">Campus anchor coordinates are verified from the official Google Maps route. Other building coordinates are approximate placeholders pending official UEW verification. See README for details.</p>
            </div>
          </div>
          <div className="border-t border-white/10 py-3 text-center text-xs">© {new Date().getFullYear()} UEW Virtual Campus · Built for the University of Education, Winneba</div>
        </footer>
      </body>
    </html>
  );
}
