"use client";
import { useEffect, useState } from "react";
import { SEED_LOCATIONS } from "@/data/locations";
import type { CampusLocation, Correction } from "./types";

/**
 * Data layer. Runs in Local Mode (localStorage) by default.
 * To go live with Firebase: set NEXT_PUBLIC_FIREBASE_* env vars and
 * swap loadLocations/saveLocations for Firestore calls (see README).
 */
const KEY = "uew-locations-v1";
const CKEY = "uew-corrections-v1";

export function loadLocations(): CampusLocation[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return SEED_LOCATIONS;
}
export function saveLocations(l: CampusLocation[]) {
  localStorage.setItem(KEY, JSON.stringify(l));
}
export function loadCorrections(): Correction[] {
  try { return JSON.parse(localStorage.getItem(CKEY) || "[]"); } catch { return []; }
}
export function saveCorrections(c: Correction[]) { localStorage.setItem(CKEY, JSON.stringify(c)); }

export function useLocations() {
  const [locations, setLocations] = useState<CampusLocation[]>(SEED_LOCATIONS);
  // Hydrate localStorage after mount so the initial server and client renders match.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setLocations(loadLocations()); }, []);
  const update = (next: CampusLocation[]) => { setLocations(next); saveLocations(next); };
  return { locations, setLocations: update };
}

export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371, dLat = ((b.lat - a.lat) * Math.PI) / 180, dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

export interface RouteResult { distanceKm: number; durationMin?: number; coords: [number, number][]; source: "osrm" | "straight-line"; }
export interface RoutePoint { id: string; name: string; lat: number; lng: number; verified?: boolean; }

/** Walking route via OSRM (foot profile); falls back to straight line if unavailable. */
export async function getWalkingRoute(from: { lat: number; lng: number }, to: { lat: number; lng: number }): Promise<RouteResult> {
  const base = process.env.NEXT_PUBLIC_OSRM_URL || "https://router.project-osrm.org";
  try {
    const url = `${base}/route/v1/foot/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`;
    const r = await fetch(url);
    const j = await r.json();
    if (j.routes?.[0]) {
      const rt = j.routes[0];
      return { distanceKm: rt.distance / 1000, durationMin: rt.duration / 60, coords: rt.geometry.coordinates.map((c: number[]) => [c[1], c[0]] as [number, number]), source: "osrm" };
    }
    throw new Error("no route");
  } catch {
    const d = haversineKm(from, to);
    return { distanceKm: d, coords: [[from.lat, from.lng], [to.lat, to.lng]], source: "straight-line" };
  }
}

export function searchLocations(all: CampusLocation[], q: string): CampusLocation[] {
  const s = q.trim().toLowerCase();
  if (!s) return [];
  return all.filter((l) => l.published && (l.name.toLowerCase().includes(s) || l.description.toLowerCase().includes(s) || l.category.includes(s))).slice(0, 8);
}
