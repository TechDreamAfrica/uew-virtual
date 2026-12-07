"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useLocations, haversineKm, type RouteResult } from "@/lib/store";
import type { CampusLocation } from "@/lib/types";
import { CAMPUS_META, CATEGORY_META } from "@/lib/types";
import {
  ArrowLeft, Award, BookOpen, CheckCircle2, Compass, Gamepad2, GraduationCap,
  HelpCircle, MapPin, Pause, Play, ShieldAlert, Sparkles, Timer, Trophy,
} from "lucide-react";

const Campus3D = dynamic(() => import("@/components/Campus3D"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center bg-slate-100 text-sm text-slate-600">Preparing the virtual campus…</div>,
});

type HairStyle = "short" | "braids" | "natural";
type OutfitStyle = "blue" | "print" | "green";
type MissionKind = "discovery" | "timed";
type Tab = "overview" | "missions" | "achievements" | "leaderboard" | "instructions";

interface CampusRunProfile {
  displayName: string;
  hair: HairStyle;
  outfit: OutfitStyle;
  xp: number;
  discoveredIds: string[];
  leaderboardVisible: boolean;
}

interface ActiveMission {
  location: CampusLocation;
  kind: MissionKind;
}

interface MissionResult {
  success: boolean;
  location: CampusLocation;
  xpEarned: number;
}

const PROFILE_KEY = "uew-campus-run-v1";
const TIMED_RUN_SECONDS = 180;
const DEFAULT_PROFILE: CampusRunProfile = {
  displayName: "Explorer",
  hair: "natural",
  outfit: "blue",
  xp: 0,
  discoveredIds: [],
  leaderboardVisible: false,
};

function isHairStyle(value: unknown): value is HairStyle {
  return value === "short" || value === "braids" || value === "natural";
}

function isOutfitStyle(value: unknown): value is OutfitStyle {
  return value === "blue" || value === "print" || value === "green";
}

function isCampusRunProfile(value: unknown): value is CampusRunProfile {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return typeof record.displayName === "string"
    && isHairStyle(record.hair)
    && isOutfitStyle(record.outfit)
    && typeof record.xp === "number"
    && Number.isFinite(record.xp)
    && Array.isArray(record.discoveredIds)
    && record.discoveredIds.every((id) => typeof id === "string")
    && typeof record.leaderboardVisible === "boolean";
}

function AvatarPortrait({ profile, size = "large" }: { profile: CampusRunProfile; size?: "small" | "large" }) {
  const outfit = profile.outfit === "blue" ? "#0B2C5F" : profile.outfit === "green" ? "#2E7D4F" : "#B45309";
  const skin = profile.hair === "short" ? "#75452A" : profile.hair === "braids" ? "#8A5133" : "#623B29";
  const dimensions = size === "large" ? "h-28 w-28" : "h-12 w-12";
  return (
    <svg viewBox="0 0 100 100" role="img" aria-label={`${profile.displayName || "Explorer"} avatar`} className={`${dimensions} rounded-full bg-amber-50`}>
      <path d="M15 100c2-24 15-35 35-35s33 11 35 35" fill={outfit} />
      {profile.outfit === "print" && <path d="m25 79 15 7-10 14h-9zm35 7 15-7 4 21H68z" fill="#F2C14E" />}
      <ellipse cx="50" cy="43" rx="23" ry="27" fill={skin} />
      {profile.hair === "short" && <path d="M27 43c-4-25 8-34 24-34 19 0 27 14 22 32l-7-11c-8 3-20 1-30-4z" fill="#251B17" />}
      {profile.hair === "braids" && <g fill="#251B17"><path d="M27 43c-4-21 7-34 24-34 18 0 27 12 23 34l-8-12c-10 4-21 3-31-3z" /><path d="M27 39h5v31h-5zm9-5h4v42h-4zm33 3h5v34h-5z" /></g>}
      {profile.hair === "natural" && <path d="M25 45c-8-19 1-38 15-40 5-7 16-6 21 0 14 0 22 18 14 40l-8-13c-11 5-23 4-34-2z" fill="#251B17" />}
      <circle cx="42" cy="46" r="2" fill="#1f2937" />
      <circle cx="58" cy="46" r="2" fill="#1f2937" />
      <path d="M44 57c4 3 8 3 12 0" fill="none" stroke="#542f27" strokeWidth="2" strokeLinecap="round" />
      <path d="M39 69h22l-11 11z" fill="#F2C14E" />
    </svg>
  );
}

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
}

export default function CampusRunPage() {
  const { locations } = useLocations();
  const [profile, setProfile] = useState<CampusRunProfile>(DEFAULT_PROFILE);
  const [profileReady, setProfileReady] = useState(false);
  const [storageNotice, setStorageNotice] = useState("");
  const [tab, setTab] = useState<Tab>("overview");
  const [targetId, setTargetId] = useState("");
  const [missionKind, setMissionKind] = useState<MissionKind>("discovery");
  const [activeMission, setActiveMission] = useState<ActiveMission | null>(null);
  const [missionRoute, setMissionRoute] = useState<RouteResult | null>(null);
  const [missionResult, setMissionResult] = useState<MissionResult | null>(null);
  const [selected, setSelected] = useState<CampusLocation | null>(null);
  const [paused, setPaused] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(TIMED_RUN_SECONDS);
  const remainingSecondsRef = useRef(remainingSeconds);

  const targets = useMemo(
    () => locations.filter((location) => location.published && !location.id.endsWith("-anchor")),
    [locations],
  );
  const target = targets.find((location) => location.id === targetId) ?? targets[0] ?? null;
  const level = Math.floor(profile.xp / 300) + 1;
  const levelProgress = profile.xp % 300;
  const explorerProgress = Math.min(profile.discoveredIds.length, 3);
  const achievements = [
    { id: "first", title: "First Explorer", detail: "Discover your first campus location.", unlocked: profile.discoveredIds.length >= 1 },
    { id: "navigator", title: "Campus Navigator", detail: "Discover three different locations.", unlocked: profile.discoveredIds.length >= 3 },
    { id: "master", title: "Master Explorer", detail: "Discover ten different locations.", unlocked: profile.discoveredIds.length >= 10 },
  ];

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(PROFILE_KEY);
      if (raw) {
        const saved: unknown = JSON.parse(raw);
        if (isCampusRunProfile(saved)) {
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setProfile(saved);
        } else {
          setStorageNotice("Saved game progress could not be read. A new local profile is ready.");
        }
      }
    } catch {
      setStorageNotice("Local game progress is unavailable in this browser session.");
    }
    setProfileReady(true);
  }, []);

  useEffect(() => {
    remainingSecondsRef.current = remainingSeconds;
  }, [remainingSeconds]);

  useEffect(() => {
    if (!activeMission || activeMission.kind !== "timed") return;
    if (paused) return;
    const deadline = Date.now() + remainingSecondsRef.current * 1000;
    const timerId = window.setInterval(() => {
      const secondsLeft = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      remainingSecondsRef.current = secondsLeft;
      setRemainingSeconds(secondsLeft);
      if (secondsLeft === 0) {
        window.clearInterval(timerId);
        setMissionResult({ success: false, location: activeMission.location, xpEarned: 0 });
        setActiveMission(null);
      }
    }, 250);
    return () => window.clearInterval(timerId);
  }, [activeMission, paused]);

  function updateProfile(next: CampusRunProfile) {
    setProfile(next);
    if (!profileReady) return;
    try {
      window.localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
      setStorageNotice("");
    } catch {
      setStorageNotice("Progress could not be saved in this browser. You can keep playing for this session.");
    }
  }

  function startMission() {
    if (!target) return;
    const anchor = CAMPUS_META[target.campus];
    const origin = locations.find((location) => location.id === `${target.campus}-anchor`) ?? anchor;
    const route: RouteResult = {
      distanceKm: haversineKm(origin, target),
      coords: [[origin.lat, origin.lng], [target.lat, target.lng]],
      source: "straight-line",
    };
    setSelected(target);
    setMissionRoute(route);
    setRemainingSeconds(TIMED_RUN_SECONDS);
    setPaused(false);
    setMissionResult(null);
    setActiveMission({ location: target, kind: missionKind });
  }

  function finishMission(location: CampusLocation) {
    if (!activeMission) return;
    const alreadyDiscovered = profile.discoveredIds.includes(location.id);
    const xpEarned = alreadyDiscovered ? 0 : activeMission.kind === "timed" ? 150 : 100;
    const nextProfile = {
      ...profile,
      xp: profile.xp + xpEarned,
      discoveredIds: alreadyDiscovered ? profile.discoveredIds : [...profile.discoveredIds, location.id],
    };
    updateProfile(nextProfile);
    setMissionResult({ success: true, location, xpEarned });
    setActiveMission(null);
    setPaused(false);
  }

  function exitMission() {
    setActiveMission(null);
    setMissionRoute(null);
    setPaused(false);
  }

  if (activeMission) {
    const destination = activeMission.location;
    const isApproximate = !destination.verified;
    return (
      <section className="relative h-[calc(100vh-57px)] min-h-[540px] overflow-hidden bg-slate-900">
        <Campus3D
          locations={locations}
          campus={destination.campus}
          selected={selected}
          onSelect={setSelected}
          route={missionRoute}
          initialMode="walk"
          walkTarget={destination}
          onArrive={finishMission}
          paused={paused}
          campusRunControls
        />
        <div className="absolute right-3 top-3 z-30 flex max-w-[min(460px,calc(100%-24px))] items-center gap-3 rounded-lg bg-white/95 p-3 shadow-lg">
          <AvatarPortrait profile={profile} size="small" />
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-wide text-uew-green">
              {activeMission.kind === "timed" ? "Timed Campus Run" : "Find a location"}
            </p>
            <h1 className="truncate text-sm font-bold text-uew-blue">{destination.name}</h1>
            <p className="text-xs text-slate-600">
              {isApproximate ? "Approximate placeholder · virtual-only destination" : "Campus anchor · virtual-only mission"}
            </p>
          </div>
          {activeMission.kind === "timed" && (
            <div className="flex items-center gap-1 rounded bg-amber-50 px-2 py-1 text-sm font-bold text-amber-800" aria-live="polite">
              <Timer size={15} /> {formatTime(remainingSeconds)}
            </div>
          )}
          <button type="button" onClick={() => setPaused(true)} aria-label="Pause mission" className="rounded border p-2 text-slate-700 hover:bg-slate-100"><Pause size={16} /></button>
          <button type="button" onClick={exitMission} aria-label="Exit mission" className="rounded border p-2 text-slate-700 hover:bg-slate-100"><ArrowLeft size={16} /></button>
        </div>
        <div className="absolute right-3 top-[86px] z-20 rounded bg-white/90 px-3 py-2 text-[11px] text-slate-700 shadow">
          Follow the cyan guide line to the destination. This is a simplified virtual route, not real walking directions.
        </div>
        {paused && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/70 p-4">
            <div className="w-full max-w-sm rounded-xl bg-white p-6 text-center shadow-xl">
              <Pause className="mx-auto text-uew-blue" size={32} />
              <h2 className="mt-3 text-xl font-bold text-uew-blue">Mission paused</h2>
              <p className="mt-2 text-sm text-slate-600">Resume when you’re ready. Timed runs pause too.</p>
              <button type="button" onClick={() => setPaused(false)} className="mt-5 inline-flex items-center gap-2 rounded bg-uew-blue px-4 py-2 font-semibold text-white"><Play size={16} /> Resume mission</button>
            </div>
          </div>
        )}
      </section>
    );
  }

  if (missionResult) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="rounded-2xl border bg-white p-8 text-center shadow-sm">
          {missionResult.success ? <CheckCircle2 className="mx-auto text-uew-green" size={48} /> : <Timer className="mx-auto text-amber-600" size={48} />}
          <p className="mt-4 text-xs font-bold uppercase tracking-widest text-uew-green">Campus Run</p>
          <h1 className="mt-2 text-3xl font-bold text-uew-blue">{missionResult.success ? "Mission complete!" : "Time’s up"}</h1>
          <p className="mt-2 text-slate-600">
            {missionResult.success
              ? `You reached ${missionResult.location.name}.`
              : `You didn’t reach ${missionResult.location.name} before the timer ended.`}
          </p>
          {missionResult.success && <p className="mt-4 text-xl font-bold text-uew-gold">+{missionResult.xpEarned} XP</p>}
          <p className="mt-2 text-sm text-slate-500">{profile.discoveredIds.length} unique location{profile.discoveredIds.length === 1 ? "" : "s"} discovered · Level {level}</p>
          <button type="button" onClick={() => { setMissionResult(null); setTab("missions"); }} className="mt-6 rounded bg-uew-blue px-5 py-2.5 font-semibold text-white">Choose another mission</button>
          <button type="button" onClick={() => { setMissionResult(null); setTab("overview"); }} className="ml-2 mt-6 rounded border px-5 py-2.5 font-semibold text-slate-700">Back to dashboard</button>
        </div>
      </div>
    );
  }

  const tabs: { id: Tab; label: string; icon: typeof Gamepad2 }[] = [
    { id: "overview", label: "Overview", icon: Gamepad2 },
    { id: "missions", label: "Missions", icon: Compass },
    { id: "achievements", label: "Achievements", icon: Award },
    { id: "leaderboard", label: "Leaderboard", icon: Trophy },
    { id: "instructions", label: "Instructions", icon: HelpCircle },
  ];

  return (
    <div className="min-h-[70vh] bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-uew-green"><Sparkles size={14} /> Explore · Discover · Navigate</p>
            <h1 className="mt-1 text-3xl font-bold text-uew-blue">Campus Run</h1>
            <p className="mt-1 text-sm text-slate-600">A virtual-only discovery game built around the campus directory.</p>
          </div>
          <Link href="/explore" className="inline-flex items-center gap-2 rounded border bg-white px-4 py-2 text-sm font-semibold text-uew-blue hover:bg-uew-mist">
            <MapPin size={16} /> Explore the campus map
          </Link>
        </div>

        <nav className="mt-6 flex gap-1 overflow-x-auto rounded-lg border bg-white p-1" aria-label="Campus Run sections">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" onClick={() => setTab(id)} aria-current={tab === id ? "page" : undefined} className={`flex shrink-0 items-center gap-2 rounded px-3 py-2 text-sm font-medium ${tab === id ? "bg-uew-blue text-white" : "text-slate-600 hover:bg-slate-100"}`}>
              <Icon size={15} /> {label}
            </button>
          ))}
        </nav>

        {storageNotice && <p role="status" className="mt-4 rounded border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{storageNotice}</p>}

        {tab === "overview" && (
          <div className="mt-5 grid gap-5 lg:grid-cols-[1.3fr_0.7fr]">
            <section className="rounded-xl border bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center gap-5">
                <AvatarPortrait profile={profile} />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Your explorer</p>
                  <label className="mt-1 block text-xs font-medium text-slate-600" htmlFor="campus-run-name">Display name</label>
                  <input id="campus-run-name" maxLength={24} value={profile.displayName} onChange={(event) => updateProfile({ ...profile, displayName: event.target.value })} className="mt-1 w-full max-w-xs rounded border px-3 py-2 text-sm" />
                  <div className="mt-3 flex flex-wrap gap-2">
                    <label className="text-xs text-slate-600">
                      Hairstyle
                      <select value={profile.hair} onChange={(event) => { if (isHairStyle(event.target.value)) updateProfile({ ...profile, hair: event.target.value }); }} className="ml-2 rounded border bg-white px-2 py-1">
                        <option value="short">Short</option><option value="braids">Braids</option><option value="natural">Natural curls</option>
                      </select>
                    </label>
                    <label className="text-xs text-slate-600">
                      Outfit
                      <select value={profile.outfit} onChange={(event) => { if (isOutfitStyle(event.target.value)) updateProfile({ ...profile, outfit: event.target.value }); }} className="ml-2 rounded border bg-white px-2 py-1">
                        <option value="blue">Campus blue</option><option value="print">Print-inspired</option><option value="green">Campus green</option>
                      </select>
                    </label>
                  </div>
                </div>
                <div className="rounded-lg bg-uew-mist p-4 text-center">
                  <p className="text-xs font-semibold uppercase text-slate-500">Explorer level</p>
                  <p className="mt-1 text-3xl font-bold text-uew-blue">{level}</p>
                  <p className="text-sm font-semibold text-uew-green">{profile.xp} XP</p>
                </div>
              </div>
              <div className="mt-5">
                <div className="flex justify-between text-xs text-slate-600"><span>Level {level} progress</span><span>{levelProgress}/300 XP</span></div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-uew-green" style={{ width: `${(levelProgress / 300) * 100}%` }} /></div>
              </div>
              <div className="mt-5 flex flex-wrap gap-3">
                <button type="button" onClick={() => setTab("missions")} className="inline-flex items-center gap-2 rounded bg-uew-blue px-4 py-2.5 text-sm font-semibold text-white hover:bg-uew-sky"><Play size={16} /> Start Game</button>
                <Link href="/explore?view=3d" className="inline-flex items-center gap-2 rounded border px-4 py-2.5 text-sm font-semibold text-uew-blue hover:bg-slate-50">Explore Campus <GraduationCap size={16} /></Link>
              </div>
            </section>

            <section className="rounded-xl border bg-white p-5 shadow-sm">
              <h2 className="flex items-center gap-2 font-bold text-uew-blue"><Trophy size={18} /> My Progress</h2>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">Locations discovered</p><p className="mt-1 text-2xl font-bold">{profile.discoveredIds.length}</p></div>
                <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">Achievements</p><p className="mt-1 text-2xl font-bold">{achievements.filter((item) => item.unlocked).length}</p></div>
              </div>
              <p className="mt-4 text-xs text-slate-500">Explorer challenge: {explorerProgress}/3 unique locations</p>
              <div className="mt-1 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-uew-gold" style={{ width: `${(explorerProgress / 3) * 100}%` }} /></div>
              <p className="mt-4 flex items-start gap-2 rounded bg-amber-50 p-3 text-xs text-amber-900"><ShieldAlert size={16} className="shrink-0" /> Virtual play only. Most facility coordinates are approximate placeholders; do not use them for real-world navigation.</p>
            </section>

            <section className="rounded-xl border bg-white p-5 shadow-sm lg:col-span-2">
              <h2 className="font-bold text-uew-blue">Choose a mission</h2>
              <div className="mt-4 grid gap-4 md:grid-cols-[1fr_auto_auto] md:items-end">
                <label className="block text-xs font-semibold text-slate-600">
                  Destination
                  <select value={target?.id ?? ""} onChange={(event) => setTargetId(event.target.value)} className="mt-1 block w-full rounded border bg-white px-3 py-2.5 text-sm text-slate-900">
                    {targets.map((location) => <option key={location.id} value={location.id}>{location.name}{location.verified ? "" : " · approximate"}</option>)}
                  </select>
                </label>
                <div className="flex rounded border bg-slate-50 p-1">
                  <button type="button" onClick={() => setMissionKind("discovery")} className={`rounded px-3 py-2 text-xs font-semibold ${missionKind === "discovery" ? "bg-white text-uew-blue shadow-sm" : "text-slate-500"}`}>Discovery</button>
                  <button type="button" onClick={() => setMissionKind("timed")} className={`rounded px-3 py-2 text-xs font-semibold ${missionKind === "timed" ? "bg-white text-uew-blue shadow-sm" : "text-slate-500"}`}>Timed · 3 min</button>
                </div>
                <button type="button" disabled={!target} onClick={startMission} className="inline-flex items-center justify-center gap-2 rounded bg-uew-green px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"><Play size={16} /> Start mission</button>
              </div>
              {target && <p className="mt-2 text-xs text-slate-500">{CATEGORY_META[target.category].label} · {CAMPUS_META[target.campus].label} · {target.verified ? "verified campus anchor" : "approximate placeholder"}</p>}
            </section>
          </div>
        )}

        {tab === "missions" && (
          <section className="mt-5 rounded-xl border bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><h2 className="text-xl font-bold text-uew-blue">Missions & Challenges</h2><p className="mt-1 text-sm text-slate-600">Reach a directory location in the virtual campus to complete a mission.</p></div>
              <span className="rounded-full bg-uew-mist px-3 py-1 text-xs font-semibold text-uew-blue">{targets.length} available locations</span>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {targets.map((location) => {
                const discovered = profile.discoveredIds.includes(location.id);
                return (
                  <button key={location.id} type="button" onClick={() => { setTargetId(location.id); setTab("overview"); }} className="rounded-lg border p-4 text-left transition hover:border-uew-green hover:bg-green-50">
                    <div className="flex items-start justify-between gap-2">
                      <div><p className="text-xs font-semibold text-uew-green">{CATEGORY_META[location.category].label}</p><h3 className="mt-1 font-bold text-slate-800">{location.name}</h3></div>
                      {discovered ? <CheckCircle2 size={18} className="text-uew-green" /> : <MapPin size={18} className="text-slate-400" />}
                    </div>
                    <p className="mt-2 text-xs text-slate-500">{CAMPUS_META[location.campus].label} · {location.verified ? "Verified anchor" : "Approximate location"}</p>
                    {discovered && <p className="mt-2 text-xs font-semibold text-uew-green">Discovered</p>}
                  </button>
                );
              })}
            </div>
            {targets.length === 0 && <p className="mt-4 text-sm text-slate-600">No published campus locations are available for missions.</p>}
          </section>
        )}

        {tab === "achievements" && (
          <section className="mt-5 rounded-xl border bg-white p-5 shadow-sm">
            <h2 className="text-xl font-bold text-uew-blue">Achievements</h2>
            <p className="mt-1 text-sm text-slate-600">Badges are earned by discovering unique campus locations.</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {achievements.map((achievement) => (
                <div key={achievement.id} className={`rounded-lg border p-4 ${achievement.unlocked ? "border-uew-gold bg-amber-50" : "bg-slate-50 opacity-70"}`}>
                  <Award className={achievement.unlocked ? "text-uew-gold" : "text-slate-400"} size={24} />
                  <h3 className="mt-3 font-bold">{achievement.title}</h3>
                  <p className="mt-1 text-sm text-slate-600">{achievement.detail}</p>
                  <p className="mt-2 text-xs font-semibold">{achievement.unlocked ? "Unlocked" : "Locked"}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {tab === "leaderboard" && (
          <section className="mt-5 rounded-xl border bg-white p-5 shadow-sm">
            <h2 className="text-xl font-bold text-uew-blue">Leaderboard</h2>
            <p className="mt-1 text-sm text-slate-600">This prototype stores game progress in this browser only; there is no shared online leaderboard.</p>
            <label className="mt-4 flex items-center gap-2 text-sm">
              <input type="checkbox" checked={profile.leaderboardVisible} onChange={(event) => updateProfile({ ...profile, leaderboardVisible: event.target.checked })} />
              Show my display name on this device’s local leaderboard
            </label>
            <div className="mt-5 overflow-hidden rounded-lg border">
              <div className="grid grid-cols-[48px_1fr_100px] bg-slate-50 px-4 py-3 text-xs font-bold uppercase text-slate-500"><span>Rank</span><span>Explorer</span><span className="text-right">XP</span></div>
              {profile.leaderboardVisible ? (
                <div className="grid grid-cols-[48px_1fr_100px] items-center px-4 py-4 text-sm"><span className="font-bold text-uew-gold">1</span><span>{profile.displayName || "Explorer"} <span className="text-xs text-slate-500">(you · this device)</span></span><span className="text-right font-bold">{profile.xp}</span></div>
              ) : <p className="px-4 py-5 text-sm text-slate-500">Your profile is private. Turn on the setting above to show your local score.</p>}
            </div>
          </section>
        )}

        {tab === "instructions" && (
          <section className="mt-5 rounded-xl border bg-white p-5 shadow-sm">
            <h2 className="text-xl font-bold text-uew-blue">How to play</h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div className="rounded-lg bg-slate-50 p-4">
                <h3 className="font-semibold">Desktop controls</h3>
                <ul className="mt-2 space-y-1 text-sm text-slate-600"><li>W, A, S, D or arrow keys to move.</li><li>Drag the 3D view to look around.</li><li>Hold Shift to run; press Space to jump.</li><li>Use Pause to stop movement and pause a timed run.</li></ul>
              </div>
              <div className="rounded-lg bg-slate-50 p-4">
                <h3 className="font-semibold">Mobile controls</h3>
                <ul className="mt-2 space-y-1 text-sm text-slate-600"><li>Drag the 3D view to look around.</li><li>Use the on-screen arrows to move and the Run / Jump controls.</li><li>Use the pause button to stop a mission.</li></ul>
              </div>
            </div>
            <p className="mt-4 rounded bg-amber-50 p-3 text-sm text-amber-900">Campus Run is virtual-only; do not run physically. The 3D campus is schematic, and most facility coordinates are approximate placeholders. Multiplayer and shared leaderboards need a secure account service and are not enabled.</p>
            <Link href="/explore" className="mt-4 inline-flex items-center gap-2 rounded border px-4 py-2 text-sm font-semibold text-uew-blue"><BookOpen size={16} /> View the campus directory</Link>
          </section>
        )}
      </div>
    </div>
  );
}
