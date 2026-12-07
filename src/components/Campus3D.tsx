"use client";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { CampusLocation, Campus } from "@/lib/types";
import { CATEGORY_META, CAMPUS_META } from "@/lib/types";
import { Move, MousePointer2, Footprints } from "lucide-react";

interface Props {
  locations: CampusLocation[];
  campus: Campus;
  selected: CampusLocation | null;
  onSelect: (l: CampusLocation) => void;
}

/** Procedural low-poly 3D campus. Buildings are schematic placeholders —
 *  NOT architectural representations of real UEW facilities. */
export default function Campus3D({ locations, campus, selected, onSelect }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const walkRef = useRef<{ keys: Set<string>; yaw: number; pitch: number }>({ keys: new Set(), yaw: 0, pitch: 0 });
  const [mode, setMode] = useState<"orbit" | "walk">("orbit");
  const [webglOk, setWebglOk] = useState(true);
  const buildingsRef = useRef<THREE.Mesh[]>([]);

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
    const toLocal = (l: CampusLocation) => ({
      x: (l.lng - anchor.lng) * 111320 * Math.cos((anchor.lat * Math.PI) / 180),
      z: -(l.lat - anchor.lat) * 110540,
    });
    const meshes: THREE.Mesh[] = [];
    locations.filter((l) => l.published && (campus === "central" || l.campus === campus)).forEach((l, i) => {
      const p = toLocal(l);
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
    renderer.domElement.addEventListener("pointerdown", (e) => {
      if (mode === "walk") return;
      const r = renderer.domElement.getBoundingClientRect();
      ptr.x = ((e.clientX - r.left) / r.width) * 2 - 1; ptr.y = -((e.clientY - r.top) / r.height) * 2 + 1;
      ray.setFromCamera(ptr, camera);
      const hit = ray.intersectObjects(meshes)[0];
      if (hit) { const loc = locations.find((x) => x.id === hit.object.userData.locationId); if (loc) onSelect(loc); }
    });

    // Walk controls
    const down = (e: KeyboardEvent) => walkRef.current.keys.add(e.key.toLowerCase());
    const up = (e: KeyboardEvent) => walkRef.current.keys.delete(e.key.toLowerCase());
    window.addEventListener("keydown", down); window.addEventListener("keyup", up);

    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (mode === "walk" && cameraRef.current) {
        const k = walkRef.current.keys; const speed = 0.9;
        const fwd = new THREE.Vector3(-Math.sin(walkRef.current.yaw), 0, -Math.cos(walkRef.current.yaw));
        const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
        if (k.has("w") || k.has("arrowup")) camera.position.addScaledVector(fwd, speed);
        if (k.has("s") || k.has("arrowdown")) camera.position.addScaledVector(fwd, -speed);
        if (k.has("a") || k.has("arrowleft")) camera.position.addScaledVector(right, -speed);
        if (k.has("d") || k.has("arrowright")) camera.position.addScaledVector(right, speed);
        if (k.has("q")) walkRef.current.yaw += 0.03; if (k.has("e")) walkRef.current.yaw -= 0.03;
        camera.position.y = 3;
        camera.lookAt(camera.position.clone().add(fwd));
      } else controls.update();
      renderer.render(scene, camera);
    };
    tick();

    const onResize = () => { camera.aspect = host.clientWidth / host.clientHeight; camera.updateProjectionMatrix(); renderer.setSize(host.clientWidth, host.clientHeight); };
    window.addEventListener("resize", onResize);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", onResize); window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); renderer.dispose(); if (host.contains(renderer.domElement)) host.removeChild(renderer.domElement); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campus]);

  useEffect(() => {
    if (!controlsRef.current || !cameraRef.current) return;
    if (mode === "walk") {
      controlsRef.current.enabled = false;
      cameraRef.current.position.set(0, 3, 120);
      walkRef.current.yaw = Math.PI;
    } else {
      controlsRef.current.enabled = true;
      cameraRef.current.position.set(0, 180, 260);
    }
  }, [mode]);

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
          <Move size={14} /> WASD / Arrow keys to move · Q/E to turn · Schematic model — not to scale
        </div>
      )}
      <div className="absolute bottom-3 right-3 z-10 max-w-[240px] rounded-md border bg-white/95 px-3 py-2 text-[11px] text-slate-600 shadow-sm">
        Schematic 3D model for orientation only. Buildings are placeholders, not architectural representations of real UEW facilities.
      </div>
    </div>
  );
}
