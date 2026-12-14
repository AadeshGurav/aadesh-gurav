# Graph Report - subagent-GraphKeeper-Graphify-Updater-self-24be6992  (2026-12-15)

## Corpus Check
- 89 files · ~68,151 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 22 file(s) not represented in the graph (top: .css 11, (none) 5, .woff2 3)

## Summary
- 777 nodes · 1686 edges · 37 communities (27 shown, 10 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 26 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `e6007472`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Admin.tsx
- formations.ts
- package.json
- physics.ts
- axis-drag.test.ts
- audio.ts
- content/index.ts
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
- controls.ts
- scenery.ts
- track.ts
- terrain.ts
- pull-up.test.ts
- CameraRig
- index.astro
- jolt-sim.ts
- structured-data.ts
- recast-patrol.ts
- WorkSection.astro
- PatrolBoatState
- eslint.config.js
- CoastalDrive.astro
- scripts
- astro.config.mjs
- tailwindcss

## God Nodes (most connected - your core abstractions)
1. `createDriveWorld()` - 23 edges
2. `cn()` - 22 edges
3. `three` - 17 edges
4. `AxisDragController` - 17 edges
5. `attachAxisDragControls()` - 17 edges
6. `sampleTerrainHeight()` - 14 edges
7. `DriveWorld` - 14 edges
8. `createStage()` - 14 edges
9. `react` - 13 edges
10. `createFlightAudio()` - 13 edges

## Surprising Connections (you probably didn't know these)
- `Open Graph share card: exactly-once messaging hero, 4+ years` --references--> `Aadesh Gurav (backend engineer)`  [INFERRED]
  public/og-image.png → public/llms.txt
- `robots.txt disallows /admin` --rationale_for--> `Admin content editor at /admin`  [INFERRED]
  public/robots.txt → README.md
- `stepMany()` --calls--> `stepFlight()`  [EXTRACTED]
  src/scripts/drive/physics.test.ts → src/scripts/drive/physics.ts
- `copyGenerated()` --calls--> `generateProfileFile()`  [EXTRACTED]
  src/admin/ProfileEditor.tsx → src/admin/generators.ts
- `copyGenerated()` --calls--> `generateProjectsFile()`  [EXTRACTED]
  src/admin/ProjectsEditor.tsx → src/admin/generators.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Portfolio projects listed in llms.txt** — public_llms_senderrr, public_llms_fastapi_foundation, public_llms_panchayat_tax_portal, public_llms_alphaforge, public_llms_polystore, public_llms_tiffin, public_llms_nebuladb [EXTRACTED 1.00]

## Communities (37 total, 10 thin omitted)

### Community 0 - "Admin.tsx"
Cohesion: 0.07
Nodes (53): class-variance-authority, lucide-react, @radix-ui/react-toast, react, Admin(), ADMIN_PASSWORD, esc(), generateProfileFile() (+45 more)

### Community 1 - "formations.ts"
Cohesion: 0.08
Nodes (49): AxisDragHandle, addVec(), alphaforge(), Builder, builders, buildFormation(), fastapi(), fibonacciSphere() (+41 more)

### Community 2 - "package.json"
Cohesion: 0.09
Nodes (21): name, private, type, version, @astrojs/check, autoprefixer, clsx, eslint (+13 more)

### Community 3 - "physics.ts"
Cohesion: 0.14
Nodes (20): BARREL_ROLL_DURATION, BOOST_MAX_SPEED, createInitialAircraft(), createInitialBuoys(), createInitialPatrolBoats(), createInitialRings(), createWorldState(), CRUISE_SPEED (+12 more)

### Community 4 - "axis-drag.test.ts"
Cohesion: 0.08
Nodes (24): attachAxisDragControls(), AttachAxisDragOptions, AxisDragController, AxisDragControllerOptions, createAxisDragController(), TrackedPointer, AxisDragInput, AxisMode (+16 more)

### Community 5 - "audio.ts"
Cohesion: 0.06
Nodes (38): AudioCtxCtor, createFlightAudio(), runScheduler(), syncMasterGain(), unlockAndStart(), updateTelemetry(), FlightAudio, buildFlightAudioGraph() (+30 more)

### Community 6 - "content/index.ts"
Cohesion: 0.22
Nodes (13): contact, profile, projects, skills, timeline, ContactInfo, Profile, Project (+5 more)

### Community 7 - "components.json"
Cohesion: 0.12
Nodes (16): aliases, components, hooks, lib, ui, utils, rsc, $schema (+8 more)

### Community 8 - "dependencies"
Cohesion: 0.10
Nodes (20): dependencies, astro, @astrojs/react, class-variance-authority, clsx, jolt-physics, lucide-react, meshoptimizer (+12 more)

### Community 9 - "devDependencies"
Cohesion: 0.12
Nodes (16): devDependencies, @astrojs/check, autoprefixer, eslint, @eslint/js, eslint-plugin-react-hooks, eslint-plugin-react-refresh, globals (+8 more)

### Community 10 - "hero-scene.ts"
Cohesion: 0.08
Nodes (43): accumulateWeldedNormals(), add3(), buildBioluminescentMotes(), buildSignalManifold(), buildTelemetryRings(), computeClosedFrames(), computeParallaxTilt(), cross3() (+35 more)

### Community 11 - "compilerOptions"
Cohesion: 0.17
Nodes (11): astro/tsconfigs/base, compilerOptions, baseUrl, jsx, jsxImportSource, paths, skipLibCheck, strict (+3 more)

### Community 12 - "Aadesh Gurav (backend engineer)"
Cohesion: 0.18
Nodes (10): humans.txt team and stack credits, Aadesh Gurav (backend engineer), AlphaForge trading research (private), FastAPI foundation template, NebulaDB Rust database, Panchayat tax portal (private), polystore multi-database record, Senderrr WhatsApp broadcasting (+2 more)

### Community 19 - "world.ts"
Cohesion: 0.15
Nodes (11): AxisAngles, createCameraRig(), DEFAULT_DRAG, JoltFlightEngine, AircraftState, FlightInput, FlightStepEvents, SkyRingState (+3 more)

### Community 20 - "controls.ts"
Cohesion: 0.10
Nodes (14): AxisMode, attachDriveControls(), emitInput(), updateStick(), clampAxis(), ControlsOptions, DriveControls, FLIGHT_KEY_CODES (+6 more)

### Community 21 - "scenery.ts"
Cohesion: 0.06
Nodes (45): three, AircraftPbrMaps, AircraftRig, buildExtrudedWing(), buildGearStrut(), buildTurbineRotor(), createAircraftRig(), DrivePalette (+37 more)

### Community 22 - "track.ts"
Cohesion: 0.13
Nodes (13): Props, BALLOON_COORDS, BalloonTargetSeed, LandformKind, LandformSpec, PatrolRouteSeed, RING_SEEDS, SEA_SKIM_HEIGHT (+5 more)

### Community 23 - "terrain.ts"
Cohesion: 0.09
Nodes (50): meshoptimizer, FALLBACK_DRIVE_PALETTE, AircraftPbrMaps, buildDataTexture(), createAircraftPbrMaps(), createOceanNormalMap(), createTerrainPbrMaps(), disposePbrTextureSet() (+42 more)

### Community 24 - "pull-up.test.ts"
Cohesion: 0.26
Nodes (7): initPullUpReveals(), cleanup(), reveal(), scheduleSweep(), sweep(), shouldRevealRect(), FakeEl

### Community 26 - "index.astro"
Cohesion: 0.10
Nodes (18): Props, [bioIntro, bioProblems, bioPhones, bioCraft, bioYears, bioOpen], copy, filterTechs, focusgroupToolbar, github, heroSummary, instagram (+10 more)

### Community 27 - "jolt-sim.ts"
Cohesion: 0.25
Nodes (15): createJoltFlightEngine(), stepAircraftAerodynamics(), stepFlight(), applyWorldBounds(), BUOY_RESPAWN_TIME, clamp(), COMBO_WINDOW, RING_COOLDOWN (+7 more)

### Community 28 - "structured-data.ts"
Cohesion: 0.19
Nodes (10): allProjects, content, meLinks, Props, ARCHITECTURE_TOPICS, buildFaqEntries(), buildStructuredData(), DEFAULT_ALTERNATE_NAMES (+2 more)

### Community 29 - "recast-patrol.ts"
Cohesion: 0.22
Nodes (10): @recast-navigation/core, @recast-navigation/three, buildSeaChannelMesh(), computeLoopPath(), createCoastalPatrolController(), QUERY_HALF_EXTENTS, sampleFallbackTerrainHeight(), PATROL_ROUTES (+2 more)

### Community 30 - "WorkSection.astro"
Cohesion: 0.31
Nodes (6): Props, StageConfig, curlQuotes(), slugOf(), splitLead(), initMobileStageSwitcher()

### Community 31 - "PatrolBoatState"
Cohesion: 0.33
Nodes (3): CoastalPatrolController, BuoyState, PatrolBoatState

### Community 32 - "eslint.config.js"
Cohesion: 0.33
Nodes (5): @eslint/js, eslint-plugin-react-hooks, eslint-plugin-react-refresh, globals, typescript-eslint

### Community 34 - "scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, lint, preview

## Knowledge Gaps
- **193 isolated node(s):** `$schema`, `style`, `rsc`, `tsx`, `config` (+188 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 285 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **10 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `three` connect `scenery.ts` to `formations.ts`, `package.json`, `hero-scene.ts`, `world.ts`, `terrain.ts`, `jolt-sim.ts`, `recast-patrol.ts`?**
  _High betweenness centrality (0.341) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `createDriveWorld()` (e.g. with `sampleTerrainHeight()` and `frame()`) actually correct?**
  _`createDriveWorld()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **What connects `$schema`, `style`, `rsc` to the rest of the system?**
  _193 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Admin.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07416267942583732 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Admin.tsx` to `package.json`?**
  _High betweenness centrality (0.090) - this node is a cross-community bridge._
- **Should `formations.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07879428873611846 - nodes in this community are weakly interconnected._
- **Why does `dependencies` connect `dependencies` to `package.json`?**
  _High betweenness centrality (0.045) - this node is a cross-community bridge._