# Graph Report - subagent-GraphKeeper-Graphify-Updater-self-51da063c  (2026-12-14)

## Corpus Check
- 80 files · ~60,556 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 21 file(s) not represented in the graph (top: .css 10, (none) 5, .woff2 3)

## Summary
- 682 nodes · 1408 edges · 26 communities (19 shown, 7 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 21 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `3bab42fe`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Admin.tsx
- formations.ts
- package.json
- physics.ts
- axis-drag.test.ts
- audio.ts
- index.astro
- components.json
- dependencies
- devDependencies
- hero-scene.ts
- compilerOptions
- Aadesh Gurav (backend engineer)
- Admin content editor at /admin
- Apple touch icon AG monogram
- Placeholder image
- security.txt vulnerability contact
- Static deployment on Render
- world.ts
- drive/index.ts
- palette.ts
- track.ts
- scenery.ts
- pull-up.test.ts
- CameraRig

## God Nodes (most connected - your core abstractions)
1. `cn()` - 22 edges
2. `createDriveWorld()` - 21 edges
3. `AxisDragController` - 17 edges
4. `attachAxisDragControls()` - 17 edges
5. `DriveWorld` - 15 edges
6. `createStage()` - 14 edges
7. `react` - 13 edges
8. `createFlightAudio()` - 13 edges
9. `three` - 12 edges
10. `Admin()` - 12 edges

## Surprising Connections (you probably didn't know these)
- `Open Graph share card: exactly-once messaging hero, 4+ years` --references--> `Aadesh Gurav (backend engineer)`  [INFERRED]
  public/og-image.png → public/llms.txt
- `robots.txt disallows /admin` --rationale_for--> `Admin content editor at /admin`  [INFERRED]
  public/robots.txt → README.md
- `copyGenerated()` --calls--> `generateProfileFile()`  [EXTRACTED]
  src/admin/ProfileEditor.tsx → src/admin/generators.ts
- `copyGenerated()` --calls--> `generateProjectsFile()`  [EXTRACTED]
  src/admin/ProjectsEditor.tsx → src/admin/generators.ts
- `copyGenerated()` --calls--> `generateSkillsFile()`  [EXTRACTED]
  src/admin/SkillsEditor.tsx → src/admin/generators.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Portfolio projects listed in llms.txt** — public_llms_senderrr, public_llms_fastapi_foundation, public_llms_panchayat_tax_portal, public_llms_alphaforge, public_llms_polystore, public_llms_tiffin, public_llms_nebuladb [EXTRACTED 1.00]

## Communities (26 total, 7 thin omitted)

### Community 0 - "Admin.tsx"
Cohesion: 0.08
Nodes (52): class-variance-authority, lucide-react, react, Admin(), ADMIN_PASSWORD, esc(), generateProfileFile(), generateProjectsFile() (+44 more)

### Community 1 - "formations.ts"
Cohesion: 0.08
Nodes (48): addVec(), alphaforge(), Builder, builders, buildFormation(), fastapi(), fibonacciSphere(), Formation (+40 more)

### Community 2 - "package.json"
Cohesion: 0.06
Nodes (35): name, private, scripts, build, dev, lint, preview, type (+27 more)

### Community 3 - "physics.ts"
Cohesion: 0.12
Nodes (28): BARREL_ROLL_DURATION, BOOST_MAX_SPEED, COMBO_WINDOW, createInitialAircraft(), createInitialRings(), createWorldState(), CRUISE_SPEED, MAX_BANK_ANGLE (+20 more)

### Community 4 - "axis-drag.test.ts"
Cohesion: 0.08
Nodes (24): attachAxisDragControls(), AttachAxisDragOptions, AxisDragController, AxisDragControllerOptions, createAxisDragController(), TrackedPointer, AxisDragInput, AxisMode (+16 more)

### Community 5 - "audio.ts"
Cohesion: 0.06
Nodes (38): AudioCtxCtor, createFlightAudio(), runScheduler(), syncMasterGain(), unlockAndStart(), updateTelemetry(), FlightAudio, buildFlightAudioGraph() (+30 more)

### Community 6 - "index.astro"
Cohesion: 0.05
Nodes (46): Props, Props, StageConfig, contact, allProjects, content, profile, projects (+38 more)

### Community 7 - "components.json"
Cohesion: 0.12
Nodes (16): aliases, components, hooks, lib, ui, utils, rsc, $schema (+8 more)

### Community 8 - "dependencies"
Cohesion: 0.12
Nodes (16): dependencies, astro, @astrojs/react, class-variance-authority, clsx, lucide-react, @radix-ui/react-label, @radix-ui/react-slot (+8 more)

### Community 9 - "devDependencies"
Cohesion: 0.12
Nodes (16): devDependencies, @astrojs/check, autoprefixer, eslint, @eslint/js, eslint-plugin-react-hooks, eslint-plugin-react-refresh, globals (+8 more)

### Community 10 - "hero-scene.ts"
Cohesion: 0.07
Nodes (44): AxisDragHandle, accumulateWeldedNormals(), add3(), buildBioluminescentMotes(), buildSignalManifold(), buildTelemetryRings(), computeClosedFrames(), computeParallaxTilt() (+36 more)

### Community 11 - "compilerOptions"
Cohesion: 0.17
Nodes (11): astro/tsconfigs/base, compilerOptions, baseUrl, jsx, jsxImportSource, paths, skipLibCheck, strict (+3 more)

### Community 12 - "Aadesh Gurav (backend engineer)"
Cohesion: 0.18
Nodes (10): humans.txt team and stack credits, Aadesh Gurav (backend engineer), AlphaForge trading research (private), FastAPI foundation template, NebulaDB Rust database, Panchayat tax portal (private), polystore multi-database record, Senderrr WhatsApp broadcasting (+2 more)

### Community 19 - "world.ts"
Cohesion: 0.14
Nodes (21): AxisAngles, createCameraRig(), DEFAULT_DRAG, buildMonumentSculpture(), buildStationVisuals(), StationVisual, warpToStation(), TrackStation (+13 more)

### Community 20 - "drive/index.ts"
Cohesion: 0.09
Nodes (15): AxisMode, attachDriveControls(), emitInput(), updateStick(), clampAxis(), ControlsOptions, DriveControls, FLIGHT_KEY_CODES (+7 more)

### Community 21 - "palette.ts"
Cohesion: 0.13
Nodes (19): three, AircraftRig, buildDeltaWingGeo(), buildTailFinGeo(), createAircraftRig(), AircraftTrailRig, createAircraftTrail(), DrivePalette (+11 more)

### Community 22 - "track.ts"
Cohesion: 0.14
Nodes (16): Props, IslandKind, ISLANDS, IslandSpec, MAX_ALTITUDE, MIN_ALTITUDE, RING_WAYPOINTS, SEA_SKIM_HEIGHT (+8 more)

### Community 23 - "scenery.ts"
Cohesion: 0.21
Nodes (14): buildBioluminescentMotes(), buildCoastalScenery(), buildIslandMesh(), buildNightClouds(), CloudNode, jitterCylinder(), SceneryRig, seededRand() (+6 more)

### Community 24 - "pull-up.test.ts"
Cohesion: 0.26
Nodes (7): initPullUpReveals(), cleanup(), reveal(), scheduleSweep(), sweep(), shouldRevealRect(), FakeEl

## Knowledge Gaps
- **170 isolated node(s):** `$schema`, `style`, `rsc`, `tsx`, `config` (+165 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 258 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `three` connect `palette.ts` to `formations.ts`, `package.json`, `hero-scene.ts`, `world.ts`, `scenery.ts`?**
  _High betweenness centrality (0.337) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `createDriveWorld()` (e.g. with `frame()` and `resize()`) actually correct?**
  _`createDriveWorld()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `$schema`, `style`, `rsc` to the rest of the system?**
  _170 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Admin.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07578947368421053 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Admin.tsx` to `package.json`?**
  _High betweenness centrality (0.090) - this node is a cross-community bridge._
- **Should `formations.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08032786885245902 - nodes in this community are weakly interconnected._
- **Why does `dependencies` connect `dependencies` to `package.json`?**
  _High betweenness centrality (0.040) - this node is a cross-community bridge._