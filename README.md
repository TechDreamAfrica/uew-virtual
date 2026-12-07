# UEW Virtual Campus — Explore the University of Education, Winneba

Interactive virtual campus platform: homepage, Leaflet map (streets + satellite), Three.js 3D campus with Walk Mode, smart search, OSRM walking directions, location panels, correction submissions, and an administrator dashboard.

## Run locally
```bash
npm install
npm run dev        # http://localhost:3000
```

## Demo admin accounts (development only)
- `admin@uew.edu.gh` / `admin123` — Super Administrator
- `editor@uew.edu.gh` / `editor123` — Content Editor

## Data accuracy (important)
- **Verified anchors** (from the supplied Google Maps route): South Campus `5.3403128, -0.6275667`; North Campus `5.363087, -0.6321501`.
- The two supplied points are **campus-area anchor coordinates**, not verified building locations, entrances or gates.
- Every other seed entry in `src/data/locations.ts` is an **unverified placeholder**. Its facility name, existence, function, campus assignment, services and coordinates may be inaccurate. The UI marks placeholders in search, map tooltips and detail panels; do not rely on them for real-world navigation.
- Replace placeholder records with officially confirmed UEW information, maps, licensed photographs and verified GPS before public launch. Suggested homepage categories are not claims that a particular facility exists.
- The 3D campus is a **schematic procedural model** for orientation — buildings are not architectural representations of real UEW facilities. The hero image is illustrative.

## Admin and Firebase readiness
The app currently runs in **Local Mode** (browser localStorage). The `/admin` login is only a client-side development demo, with hard-coded credentials listed above; it is **not secure**, does not authenticate against a server, and does not enforce real role-based access control. Do not deploy it with real administrative content or credentials.

To make it production-ready:
1. Create a Firebase project; enable Authentication (Email/Password), Firestore, Storage and App Check.
2. Copy `.env.example` to `.env.local` and fill the Firebase public config values.
3. Replace the demo login in `src/app/admin/page.tsx` with Firebase Authentication and server-verified custom claims. Enforce role checks in server actions/API routes and Firestore/Storage security rules; hiding controls in the browser is not authorization.
4. Replace localStorage in `src/lib/store.ts` with Firestore reads/writes for a `locations` collection. Add audited image/model upload workflows to Firebase Storage and review correction submissions before publishing.
5. Test rules with Firebase Emulator Suite, then deploy (`npm run build`).

## Routing
On the Explore page, visitors can choose a starting facility or use their browser's current location, select a destination, and view the route on either the interactive map or the 3D campus. Device location requires permission and a secure context (HTTPS or localhost). Walk Mode starts at the route origin and displays the route trace; use WASD / arrow keys to move and Q/E to turn.

Walking routes request the OSRM `foot` profile (`NEXT_PUBLIC_OSRM_URL`, default `https://router.project-osrm.org`). The public demo may not provide a foot-profile dataset; when routing is unavailable the UI shows only a straight-line distance, explicitly not a walking route, and omits travel time. Facility coordinates marked approximate are placeholders and can make directions inaccurate. Configure verified facility coordinates and a verified pedestrian-routing service (or self-host OSRM built with foot data) before presenting walking routes or times as reliable.

## Campus Run
`/campus-run` is a single-player virtual discovery prototype using the existing published location directory and 3D campus scene. Players can customize a simple avatar, complete location discovery and timed missions, earn local XP/badges, and save progress in browser localStorage. The mission guide is a simplified virtual line, not a real walking route; most destination coordinates are approximate placeholders. Shared leaderboards, accounts, and multiplayer are not enabled because this project currently has no secure account or game backend. Desktop controls are WASD/arrows, drag-to-look, Shift to run, and Space to jump; touch movement controls are available on small screens.

## Map tiles
Streets: OpenStreetMap. Satellite: Esri World Imagery. Check each provider's current attribution, licensing and usage terms before production; use Google Maps Platform / Mapbox only with the appropriate UEW license.

## Structure
- `src/data/locations.ts` — seed locations (edit freely; admins can also edit in-app)
- `src/lib/types.ts`, `src/lib/store.ts` — types, data layer, search, routing
- `src/components/MapView.tsx` — Leaflet map · `Campus3D.tsx` — Three.js 3D + Walk Mode
- `src/app/` — homepage (`/`), explorer (`/explore`), admin (`/admin`)
