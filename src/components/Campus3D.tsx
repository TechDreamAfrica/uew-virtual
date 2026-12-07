"use client";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { CampusLocation, Campus } from "@/lib/types";
import { CATEGORY_META, CAMPUS_META } from "@/lib/types";
import type { RouteResult } from "@/lib/store";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Move, MousePointer2, Footprints } from "lucide-react";

interface Props {
  locations: CampusLocation[];
  campus: Campus;
  selected: CampusLocation | null;
  onSelect: (l: CampusLocation) => void;
  route: RouteResult | null;
  initialMode?: "orbit" | "walk";
  walkTarget?: CampusLocation | null;
  onArrive?: (location: CampusLocation) => void;
  paused?: boolean;
  campusRunControls?: boolean;
}

function toLocal(lat: number, lng: number, anchor: { lat: number; lng: number }) {
  return {
    x: (lng - anchor.lng) * 111320 * Math.cos((anchor.lat * Math.PI) / 180),
    z: -(lat - anchor.lat) * 110540,
  };
}

/** Procedural low-poly 3D campus. Buildings are schematic placeholders —
 *  NOT architectural representations of real UEW facilities. */
export default function Campus3D({
  locations,
  campus,
  selected,
  onSelect,
  route,
  initialMode = "orbit",
  walkTarget = null,
  onArrive,
  paused = false,
  campusRunControls = false,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const navigationRef = useRef<THREE.Group | null>(null);
  const modeRef = useRef<"orbit" | "walk">(initialMode);
  const walkRef = useRef<{ keys: Set<string>; yaw: number; pitch: number }>({ keys: new Set(), yaw: 0, pitch: 0 });
  const walkTargetRef = useRef<CampusLocation | null>(walkTarget);
  const targetIdRef = useRef<string | null>(walkTarget?.id ?? null);
  const onArriveRef = useRef(onArrive);
  const arrivedRef = useRef(false);
  const pausedRef = useRef(paused);
  const jumpRef = useRef({ queued: false, velocity: 0 });
  const [mode, setMode] = useState<"orbit" | "walk">(initialMode);
  const [webglOk, setWebglOk] = useState(true);
  const buildingsRef = useRef<THREE.Mesh[]>([]);

  useEffect(() => {
    walkTargetRef.current = walkTarget;
    onArriveRef.current = onArrive;
    if (targetIdRef.current !== (walkTarget?.id ?? null)) {
      targetIdRef.current = walkTarget?.id ?? null;
      arrivedRef.current = false;
    }
  }, [walkTarget, onArrive]);

  useEffect(() => {
    pausedRef.current = paused;
    if (paused) walkRef.current.keys.clear();
  }, [paused]);

  useEffect(() => {
    const host = ref.current;
    if (!host) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch {
      // External WebGL initialization can fail on unsupported devices; show the 2D fallback.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setWebglOk(false);
      return;
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(host.clientWidth, host.clientHeight);
    host.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xbfd9e8);
    scene.fog = new THREE.Fog(0xbfd9e8, 400, 1200);
    sceneRef.current = scene;
    const camera = new THREE.PerspectiveCamera(55, host.clientWidth / host.clientHeight, 0.1, 3000);
    camera.position.set(0, 180, 260);
    cameraRef.current = camera;
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true; controls.maxPolarAngle = Math.PI / 2.2; controls.minDistance = 30; controls.maxDistance = 800;
    controlsRef.current = controls;

    scene.add(new THREE.HemisphereLight(0xffffff, 0x4a7c59, 1.1));
    const sun = new THREE.DirectionalLight(0xfff2d5, 1.6); sun.position.set(200, 300, 100); scene.add(sun);

    // Ground + roads
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200), new THREE.MeshLambertMaterial({ color: 0x7fae6b }));
    ground.rotation.x = -Math.PI / 2; scene.add(ground);
    const roadMat = new THREE.MeshLambertMaterial({ color: 0x4b5563 });
    const road1 = new THREE.Mesh(new THREE.PlaneGeometry(1200, 14), roadMat); road1.rotation.x = -Math.PI / 2; road1.position.y = 0.1; scene.add(road1);
    const road2 = new THREE.Mesh(new THREE.PlaneGeometry(14, 1200), roadMat); road2.rotation.x = -Math.PI / 2; road2.position.y = 0.1; scene.add(road2);

    // Trees
    const trunk = new THREE.MeshLambertMaterial({ color: 0x6b4a2b });
    const leaf = new THREE.MeshLambertMaterial({ color: 0x2e7d4f });
    for (let i = 0; i < 120; i++) {
      const x = (Math.random() - 0.5) * 1000, z = (Math.random() - 0.5) * 1000;
      if (Math.abs(x) < 14 || Math.abs(z) < 14) continue;
      const t = new THREE.Group();
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.8, 5), trunk); tr.position.y = 2.5; t.add(tr);
      const cr = new THREE.Mesh(new THREE.SphereGeometry(4 + Math.random() * 3, 8, 6), leaf); cr.position.y = 8; t.add(cr);
      t.position.set(x, 0, z); scene.add(t);
    }

    // Buildings (schematic boxes, scaled from lat/lng offsets around campus anchor)
    const anchor = CAMPUS_META[campus === "central" ? "south" : campus];
    const meshes: THREE.Mesh[] = [];
    locations.filter((l) => l.published && (campus === "central" || l.campus === campus)).forEach((l, i) => {
      const p = toLocal(l.lat, l.lng, anchor);
      const h = 10 + ((i * 7) % 18);
      const geo = new THREE.BoxGeometry(18, h, 14);
      const mat = new THREE.MeshLambertMaterial({ color: new THREE.Color(CATEGORY_META[l.category].color) });
      const b = new THREE.Mesh(geo, mat);
      b.position.set(p.x, h / 2, p.z);
      b.userData.locationId = l.id;
      scene.add(b); meshes.push(b);
    });
    buildingsRef.current = meshes;

    // Raycast selection
    const ray = new THREE.Raycaster(); const ptr = new THREE.Vector2();
    let lookPointerId: number | null = null;
    let lastPointerX = 0;
    let lastPointerY = 0;
    const pointerDown = (e: PointerEvent) => {
      if (modeRef.current === "walk") {
        lookPointerId = e.pointerId;
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;
        renderer.domElement.setPointerCapture(e.pointerId);
        return;
      }
      const r = renderer.domElement.getBoundingClientRect();
      ptr.x = ((e.clientX - r.left) / r.width) * 2 - 1; ptr.y = -((e.clientY - r.top) / r.height) * 2 + 1;
      ray.setFromCamera(ptr, camera);
      const hit = ray.intersectObjects(meshes)[0];
      if (hit) { const loc = locations.find((x) => x.id === hit.object.userData.locationId); if (loc) onSelect(loc); }
    };
    const pointerMove = (e: PointerEvent) => {
      if (lookPointerId !== e.pointerId || modeRef.current !== "walk") return;
      walkRef.current.yaw -= (e.clientX - lastPointerX) * 0.005;
      walkRef.current.pitch = THREE.MathUtils.clamp(walkRef.current.pitch - (e.clientY - lastPointerY) * 0.005, -0.65, 0.65);
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
    };
    const pointerUp = (e: PointerEvent) => {
      if (lookPointerId !== e.pointerId) return;
      lookPointerId = null;
      if (renderer.domElement.hasPointerCapture(e.pointerId)) renderer.domElement.releasePointerCapture(e.pointerId);
    };
    renderer.domElement.addEventListener("pointerdown", pointerDown);
    renderer.domElement.addEventListener("pointermove", pointerMove);
    renderer.domElement.addEventListener("pointerup", pointerUp);
    renderer.domElement.addEventListener("pointercancel", pointerUp);

    // Walk controls
    const down = (e: KeyboardEvent) => {
      const key = e.key === " " ? "space" : e.key.toLowerCase();
      if (key === "space" && !walkRef.current.keys.has(key)) jumpRef.current.queued = true;
      walkRef.current.keys.add(key);
    };
    const up = (e: KeyboardEvent) => walkRef.current.keys.delete(e.key === " " ? "space" : e.key.toLowerCase());
    window.addEventListener("keydown", down); window.addEventListener("keyup", up);

    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (modeRef.current === "walk" && cameraRef.current) {
        if (pausedRef.current) {
          renderer.render(scene, camera);
          return;
        }
        const k = walkRef.current.keys; const speed = k.has("shift") || k.has("run") ? 1.5 : 0.9;
        const fwd = new THREE.Vector3(-Math.sin(walkRef.current.yaw), 0, -Math.cos(walkRef.current.yaw));
        const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
        if (k.has("w") || k.has("arrowup")) camera.position.addScaledVector(fwd, speed);
        if (k.has("s") || k.has("arrowdown")) camera.position.addScaledVector(fwd, -speed);
        if (k.has("a") || k.has("arrowleft")) camera.position.addScaledVector(right, -speed);
        if (k.has("d") || k.has("arrowright")) camera.position.addScaledVector(right, speed);
        if (k.has("q")) walkRef.current.yaw += 0.03; if (k.has("e")) walkRef.current.yaw -= 0.03;
        if (jumpRef.current.queued && camera.position.y <= 3.01) jumpRef.current.velocity = 0.22;
        jumpRef.current.queued = false;
        if (jumpRef.current.velocity !== 0) {
          camera.position.y += jumpRef.current.velocity;
          jumpRef.current.velocity -= 0.014;
          if (camera.position.y <= 3) {
            camera.position.y = 3;
            jumpRef.current.velocity = 0;
          }
        } else {
          camera.position.y = 3;
        }
        const look = new THREE.Vector3(
          -Math.sin(walkRef.current.yaw) * Math.cos(walkRef.current.pitch),
          Math.sin(walkRef.current.pitch),
          -Math.cos(walkRef.current.yaw) * Math.cos(walkRef.current.pitch),
        );
        camera.lookAt(camera.position.clone().add(look));

        const target = walkTargetRef.current;
        if (target && !arrivedRef.current) {
          const anchor = CAMPUS_META[campus === "central" ? "south" : campus];
          const destination = toLocal(target.lat, target.lng, anchor);
          const dx = camera.position.x - destination.x;
          const dz = camera.position.z - destination.z;
          if (dx * dx + dz * dz <= 18 * 18) {
            arrivedRef.current = true;
            onArriveRef.current?.(target);
          }
        }
      } else controls.update();
      renderer.render(scene, camera);
    };
    tick();

    const onResize = () => { camera.aspect = host.clientWidth / host.clientHeight; camera.updateProjectionMatrix(); renderer.setSize(host.clientWidth, host.clientHeight); };
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      renderer.domElement.removeEventListener("pointerdown", pointerDown);
      renderer.domElement.removeEventListener("pointermove", pointerMove);
      renderer.domElement.removeEventListener("pointerup", pointerUp);
      renderer.domElement.removeEventListener("pointercancel", pointerUp);
      renderer.dispose();
      if (host.contains(renderer.domElement)) host.removeChild(renderer.domElement);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campus]);

  useEffect(() => {
    modeRef.current = mode;
    if (!controlsRef.current || !cameraRef.current) return;
    const camera = cameraRef.current;
    if (mode === "walk") {
      controlsRef.current.enabled = false;
      const anchor = CAMPUS_META[campus === "central" ? "south" : campus];
      const start = route?.coords[0];
      const startPosition = start ? toLocal(start[0], start[1], anchor) : { x: 0, z: 120 };
      camera.position.set(startPosition.x, 3, startPosition.z);
      const next = route?.coords[1];
      if (start && next) {
        const nextPosition = toLocal(next[0], next[1], anchor);
        walkRef.current.yaw = Math.atan2(-(nextPosition.x - startPosition.x), -(nextPosition.z - startPosition.z));
      } else {
        walkRef.current.yaw = 0;
      }
      walkRef.current.keys.clear();
    } else {
      controlsRef.current.enabled = true;
      camera.position.set(0, 180, 260);
    }
  }, [mode, route, campus]);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene || !route?.coords.length) return;
    const anchor = CAMPUS_META[campus === "central" ? "south" : campus];
    const points = route.coords.map(([lat, lng]) => {
      const point = toLocal(lat, lng, anchor);
      return new THREE.Vector3(point.x, 1.5, point.z);
    });
    const group = new THREE.Group();
    if (points.length > 1) {
      const curve = new THREE.CatmullRomCurve3(points);
      const segments = Math.min(800, Math.max(24, points.length * 2));
      const path = new THREE.Mesh(
        new THREE.TubeGeometry(curve, segments, 1.2, 6, false),
        new THREE.MeshBasicMaterial({ color: 0x00d7ff }),
      );
      group.add(path);
    }
    const startMarker = new THREE.Mesh(
      new THREE.SphereGeometry(3, 12, 8),
      new THREE.MeshBasicMaterial({ color: 0x22c55e }),
    );
    startMarker.position.copy(points[0]);
    startMarker.position.y = 4;
    group.add(startMarker);
    const endMarker = new THREE.Mesh(
      new THREE.SphereGeometry(3, 12, 8),
      new THREE.MeshBasicMaterial({ color: 0xef4444 }),
    );
    endMarker.position.copy(points[points.length - 1]);
    endMarker.position.y = 4;
    group.add(endMarker);
    scene.add(group);
    navigationRef.current = group;
    return () => {
      scene.remove(group);
      group.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      if (navigationRef.current === group) navigationRef.current = null;
    };
  }, [route, campus]);

  useEffect(() => {
    buildingsRef.current.forEach((b) => {
      const m = b.material as THREE.MeshLambertMaterial;
      m.emissive = new THREE.Color(selected && b.userData.locationId === selected.id ? 0x555555 : 0x000000);
    });
  }, [selected]);

  if (!webglOk) return <div className="flex h-full items-center justify-center bg-uew-mist p-6 text-center text-sm">3D is not supported on this device. Please use the 2D Interactive Map instead.</div>;

  return (
    <div className="relative h-full w-full">
      <div ref={ref} className="h-full w-full" />
      <div className="absolute left-3 top-3 z-10 flex rounded-md border bg-white shadow-sm">
        <button onClick={() => setMode("orbit")} className={`flex items-center gap-1 px-3 py-1.5 text-xs font-medium ${mode === "orbit" ? "bg-uew-blue text-white" : ""}`}><MousePointer2 size={13} /> 3D Orbit</button>
        <button onClick={() => setMode("walk")} className={`flex items-center gap-1 px-3 py-1.5 text-xs font-medium ${mode === "walk" ? "bg-uew-blue text-white" : ""}`}><Footprints size={13} /> Walk Mode</button>
      </div>
      {mode === "walk" && (
        <div className="absolute bottom-3 left-3 z-10 flex items-center gap-2 rounded-md border bg-white px-3 py-2 text-xs shadow-md">
          <Move size={14} /> {route ? "Follow the highlighted route · " : ""}WASD / arrows move · drag to look · Shift run · Space jump · Q/E turn
        </div>
      )}
      {campusRunControls && mode === "walk" && (
        <div className="absolute bottom-14 right-3 z-20 grid grid-cols-3 gap-1 sm:hidden" aria-label="Touch movement controls">
          <span />
          <button type="button" aria-label="Move forward" className="h-10 w-10 touch-none rounded bg-white/90 shadow" onPointerDown={() => walkRef.current.keys.add("w")} onPointerUp={() => walkRef.current.keys.delete("w")} onPointerCancel={() => walkRef.current.keys.delete("w")} onPointerLeave={() => walkRef.current.keys.delete("w")}><ArrowUp size={18} className="mx-auto" /></button>
          <button type="button" aria-label="Run" className="h-10 rounded bg-uew-blue px-2 text-xs font-semibold text-white shadow" onPointerDown={() => walkRef.current.keys.add("run")} onPointerUp={() => walkRef.current.keys.delete("run")} onPointerCancel={() => walkRef.current.keys.delete("run")} onPointerLeave={() => walkRef.current.keys.delete("run")}>Run</button>
          <button type="button" aria-label="Move left" className="h-10 w-10 touch-none rounded bg-white/90 shadow" onPointerDown={() => walkRef.current.keys.add("a")} onPointerUp={() => walkRef.current.keys.delete("a")} onPointerCancel={() => walkRef.current.keys.delete("a")} onPointerLeave={() => walkRef.current.keys.delete("a")}><ArrowLeft size={18} className="mx-auto" /></button>
          <button type="button" aria-label="Move backward" className="h-10 w-10 touch-none rounded bg-white/90 shadow" onPointerDown={() => walkRef.current.keys.add("s")} onPointerUp={() => walkRef.current.keys.delete("s")} onPointerCancel={() => walkRef.current.keys.delete("s")} onPointerLeave={() => walkRef.current.keys.delete("s")}><ArrowDown size={18} className="mx-auto" /></button>
          <button type="button" aria-label="Move right" className="h-10 w-10 touch-none rounded bg-white/90 shadow" onPointerDown={() => walkRef.current.keys.add("d")} onPointerUp={() => walkRef.current.keys.delete("d")} onPointerCancel={() => walkRef.current.keys.delete("d")} onPointerLeave={() => walkRef.current.keys.delete("d")}><ArrowRight size={18} className="mx-auto" /></button>
          <span />
          <button type="button" aria-label="Jump" className="h-10 rounded bg-uew-green px-2 text-xs font-semibold text-white shadow" onPointerDown={() => { jumpRef.current.queued = true; }}>Jump</button>
        </div>
      )}
      <div className="absolute bottom-3 right-3 z-10 max-w-[240px] rounded-md border bg-white/95 px-3 py-2 text-[11px] text-slate-600 shadow-sm">
        Schematic 3D model for orientation only. Buildings are placeholders, not architectural representations of real UEW facilities.
      </div>
    </div>
  );
}
