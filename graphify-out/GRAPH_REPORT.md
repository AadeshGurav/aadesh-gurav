# Graph Report - subagent-GraphKeeper-Graphify-Updater-self-6088cc42  (2026-12-15)

## Corpus Check
- 90 files · ~68,565 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 22 file(s) not represented in the graph (top: .css 11, (none) 5, .woff2 3)

## Summary
- 779 nodes · 1700 edges · 31 communities (22 shown, 9 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 27 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `3f8bfd44`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Admin.tsx
- formations.ts
- package.json
- physics.ts
- attachAxisDragControls
- audio.ts
- scene.ts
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
- axis-drag.ts
- controls.ts
- scenery.ts
- world.ts
- pull-up.test.ts
- createStage
- index.astro
- eslint.config.js
- scripts
- astro.config.mjs
- tailwindcss

## God Nodes (most connected - your core abstractions)
1. `createDriveWorld()` - 23 edges
2. `cn()` - 22 edges
3. `three` - 17 edges
4. `AxisDragController` - 17 edges
5. `attachAxisDragControls()` - 17 edges
6. `sampleTerrainHeight()` - 15 edges
7. `DriveWorld` - 14 edges
8. `createStage()` - 14 edges
9. `react` - 13 edges
10. `createFlightAudio()` - 13 edges

## Surprising Connections (you probably didn't know these)
- `Open Graph share card: exactly-once messaging hero, 4+ years` --references--> `Aadesh Gurav (backend engineer)`  [INFERRED]
  public/og-image.png → public/llms.txt
- `robots.txt disallows /admin` --rationale_for--> `Admin content editor at /admin`  [INFERRED]
  public/robots.txt → README.md
- `setLabels()` --calls--> `partLabels()`  [EXTRACTED]
  src/scripts/stage/scene.ts → src/scripts/stage/formations.ts
- `copyGenerated()` --calls--> `generateProfileFile()`  [EXTRACTED]
  src/admin/ProfileEditor.tsx → src/admin/generators.ts
- `copyGenerated()` --calls--> `generateProjectsFile()`  [EXTRACTED]
  src/admin/ProjectsEditor.tsx → src/admin/generators.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Portfolio projects listed in llms.txt** — public_llms_senderrr, public_llms_fastapi_foundation, public_llms_panchayat_tax_portal, public_llms_alphaforge, public_llms_polystore, public_llms_tiffin, public_llms_nebuladb [EXTRACTED 1.00]

## Communities (31 total, 9 thin omitted)

### Community 0 - "Admin.tsx"
Cohesion: 0.06
Nodes (67): class-variance-authority, lucide-react, @radix-ui/react-toast, react, Admin(), ADMIN_PASSWORD, esc(), generateProfileFile() (+59 more)

### Community 1 - "formations.ts"
Cohesion: 0.21
Nodes (25): addVec(), alphaforge(), Builder, builders, buildFormation(), fastapi(), fibonacciSphere(), Formation (+17 more)

### Community 2 - "package.json"
Cohesion: 0.10
Nodes (20): name, private, type, version, @astrojs/check, autoprefixer, clsx, eslint (+12 more)

### Community 3 - "physics.ts"
Cohesion: 0.06
Nodes (60): jolt-physics, @recast-navigation/core, @recast-navigation/three, Props, createJoltFlightEngine(), BARREL_ROLL_DURATION, BOOST_MAX_SPEED, createInitialAircraft() (+52 more)

### Community 4 - "attachAxisDragControls"
Cohesion: 0.14
Nodes (6): attachAxisDragControls(), AxisDragController, AxisMode, AxisRotatable, EulerTriple, isPerimeterRollZone()

### Community 5 - "audio.ts"
Cohesion: 0.06
Nodes (38): AudioCtxCtor, createFlightAudio(), runScheduler(), syncMasterGain(), unlockAndStart(), updateTelemetry(), FlightAudio, buildFlightAudioGraph() (+30 more)

### Community 6 - "scene.ts"
Cohesion: 0.14
Nodes (14): AxisDragHandle, FormationId, init(), activate(), initFocusGroupFallbacks(), initWorkFilterAndStackLinks(), readPalette(), stageEl (+6 more)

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

### Community 19 - "axis-drag.ts"
Cohesion: 0.21
Nodes (17): AttachAxisDragOptions, AxisDragControllerOptions, createAxisDragController(), TrackedPointer, AxisDragInput, clampAbs(), clampPitch(), computeAxisDragRotation() (+9 more)

### Community 20 - "controls.ts"
Cohesion: 0.07
Nodes (17): AxisAngles, AxisMode, CameraRig, DEFAULT_DRAG, attachDriveControls(), emitInput(), updateStick(), clampAxis() (+9 more)

### Community 21 - "scenery.ts"
Cohesion: 0.06
Nodes (47): AircraftPbrMaps, AircraftRig, buildExtrudedWing(), buildGearStrut(), buildTurbineRotor(), createAircraftRig(), JoltFlightEngine, ThreeDriveColors (+39 more)

### Community 23 - "world.ts"
Cohesion: 0.08
Nodes (59): meshoptimizer, three, createCameraRig(), DrivePalette, FALLBACK_DRIVE_PALETTE, RGB, toLinear(), toThreeColors() (+51 more)

### Community 24 - "pull-up.test.ts"
Cohesion: 0.29
Nodes (7): initPullUpReveals(), cleanup(), reveal(), scheduleSweep(), sweep(), shouldRevealRect(), FakeEl

### Community 25 - "createStage"
Cohesion: 0.33
Nodes (11): lockOriginPosition(), createStage(), fitDistance(), frame(), placeLabels(), renderOnce(), resize(), setLabels() (+3 more)

### Community 26 - "index.astro"
Cohesion: 0.05
Nodes (34): Props, Props, Props, StageConfig, content, meLinks, Props, ARCHITECTURE_TOPICS (+26 more)

### Community 32 - "eslint.config.js"
Cohesion: 0.33
Nodes (5): @eslint/js, eslint-plugin-react-hooks, eslint-plugin-react-refresh, globals, typescript-eslint

### Community 34 - "scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, lint, preview

## Knowledge Gaps
- **193 isolated node(s):** `$schema`, `style`, `rsc`, `tsx`, `config` (+188 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 286 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `three` connect `world.ts` to `package.json`, `physics.ts`, `scene.ts`, `hero-scene.ts`, `controls.ts`, `scenery.ts`?**
  _High betweenness centrality (0.330) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `createDriveWorld()` (e.g. with `sampleTerrainHeight()` and `frame()`) actually correct?**
  _`createDriveWorld()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **What connects `$schema`, `style`, `rsc` to the rest of the system?**
  _193 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Admin.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.05806858826004629 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Admin.tsx` to `package.json`?**
  _High betweenness centrality (0.090) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.09523809523809523 - nodes in this community are weakly interconnected._
- **Why does `dependencies` connect `dependencies` to `package.json`?**
  _High betweenness centrality (0.045) - this node is a cross-community bridge._