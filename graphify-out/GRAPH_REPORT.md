# Graph Report - wt-graph-keeper  (2026-12-16)

## Corpus Check
- 113 files · ~63,406 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 3, .woff2 3, .mdc 1)

## Summary
- 996 nodes · 2106 edges · 59 communities (44 shown, 15 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 48 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7dc30679`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Admin.tsx
- physics.ts
- world.ts
- formations.ts
- initMobileNavDrawer
- content/index.ts
- hero-math.ts
- axis-drag.ts
- attachDriveControls
- scenery.ts
- dependencies
- controls.ts
- createStage
- createLandingSculpture
- devDependencies
- index.astro
- components.json
- audio.ts
- services.astro
- audio.test.ts
- FlightInput
- jolt-sim.ts
- landing/index.ts
- vfx.ts
- createFlightAudio
- track.ts
- CameraRig
- recast-patrol.ts
- audio-voices.ts
- compilerOptions
- camera-rig.ts
- WorkSection.astro
- audio-graph.ts
- hero-scene.ts
- eslint.config.js
- Aadesh Gurav (backend engineer)
- package.json
- CoastalDrive.astro
- pull-up.test.ts
- Services & Consulting — Aadesh Gurav (Adesh Gurav)
- initCoastalDrive
- createWebGLFrameGuard
- FlightAudio
- drive/types.ts
- FlightAudioVoices
- PatrolBoatState
- LandingSculpture
- astro
- tailwindcss
- scripts
- Admin content editor at /admin
- DriveWorld
- Apple touch icon AG monogram
- Placeholder image
- security.txt vulnerability contact
- Static deployment on Render
- setupDom
- SiteHeader.astro

## God Nodes (most connected - your core abstractions)
1. `createDriveWorld()` - 29 edges
2. `createLandingSculpture()` - 27 edges
3. `createStage()` - 23 edges
4. `createAxisDragController()` - 23 edges
5. `cn()` - 22 edges
6. `createFlightAudio()` - 19 edges
7. `three` - 18 edges
8. `AxisDragController` - 17 edges
9. `toast()` - 15 edges
10. `sampleTerrainHeight()` - 15 edges

## Surprising Connections (you probably didn't know these)
- `Open Graph share card: exactly-once messaging hero, 4+ years` --references--> `Aadesh Gurav (backend engineer)`  [INFERRED]
  public/og-image.png → public/llms.txt
- `robots.txt disallows /admin` --rationale_for--> `Admin content editor at /admin`  [INFERRED]
  public/robots.txt → README.md
- `ControlsOptions` --references--> `DriveWorld`  [EXTRACTED]
  src/scripts/drive/controls.ts → src/scripts/drive/world.ts
- `stepMany()` --calls--> `stepFlight()`  [EXTRACTED]
  src/scripts/drive/physics.test.ts → src/scripts/drive/physics.ts
- `LandingSculpture` --references--> `AxisDragHandle`  [EXTRACTED]
  src/scripts/landing/hero-scene.ts → src/scripts/landing/axis-drag.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Portfolio projects listed in llms.txt** — public_llms_senderrr, public_llms_fastapi_foundation, public_llms_panchayat_tax_portal, public_llms_alphaforge, public_llms_polystore, public_llms_tiffin, public_llms_nebuladb [EXTRACTED 1.00]

## Communities (59 total, 15 thin omitted)

### Community 0 - "Admin.tsx"
Cohesion: 0.07
Nodes (55): class-variance-authority, lucide-react, react, Admin(), ADMIN_PASSWORD, esc(), generateProfileFile(), generateProjectsFile() (+47 more)

### Community 1 - "physics.ts"
Cohesion: 0.14
Nodes (20): BARREL_ROLL_DURATION, BOOST_MAX_SPEED, createInitialAircraft(), createInitialBuoys(), createInitialPatrolBoats(), createInitialRings(), createWorldState(), CRUISE_SPEED (+12 more)

### Community 2 - "world.ts"
Cohesion: 0.05
Nodes (66): meshoptimizer, three, DrivePalette, FALLBACK_DRIVE_PALETTE, readDrivePalette(), RGB, toLinear(), toThreeColors() (+58 more)

### Community 3 - "formations.ts"
Cohesion: 0.07
Nodes (46): AxisDragHandle, addVec(), alphaforge(), gate(), Builder, builders, buildFormation(), fastapi() (+38 more)

### Community 4 - "initMobileNavDrawer"
Cohesion: 0.18
Nodes (9): initMobileNavDrawer(), closeDrawer(), onCloseClick(), onDrawerCancel(), onDrawerClick(), onOpenClick(), onSheetClick(), openDrawer() (+1 more)

### Community 5 - "content/index.ts"
Cohesion: 0.10
Nodes (34): contact, content, profile, projects, engagementModels, serviceAreas, serviceFaqs, services (+26 more)

### Community 6 - "hero-math.ts"
Cohesion: 0.15
Nodes (23): accumulateWeldedNormals(), add3(), buildBioluminescentMotes(), buildSignalManifold(), computeClosedFrames(), cross3(), DEFAULT_MANIFOLD_OPTIONS, DEFAULT_RING_SPECS (+15 more)

### Community 7 - "axis-drag.ts"
Cohesion: 0.06
Nodes (33): attachAxisDragControls(), finishPointer(), onPointerDown(), onPointerMove(), reanchorSingle(), syncDataset(), twoFingerAngle(), AttachAxisDragOptions (+25 more)

### Community 8 - "attachDriveControls"
Cohesion: 0.27
Nodes (9): attachDriveControls(), bindHoldButton(), up(), emitInput(), onBlur(), onCanvasPointerEnd(), onStickEnd(), pairAngle() (+1 more)

### Community 9 - "scenery.ts"
Cohesion: 0.16
Nodes (15): ThreeDriveColors, buildBioluminescentMotes(), buildCoastalScenery(), buildNightClouds(), CloudNode, seededRand(), ARCHIPELAGO_MOTE_FRAG, ARCHIPELAGO_MOTE_VERT (+7 more)

### Community 10 - "dependencies"
Cohesion: 0.10
Nodes (20): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, jolt-physics@^1.1.2, lucide-react@^0.462.0, meshoptimizer@^1.3.0, @radix-ui/react-switch@^1.1.0, @radix-ui/react-tabs@^1.1.0 (+12 more)

### Community 11 - "controls.ts"
Cohesion: 0.18
Nodes (7): AxisMode, clampAxis(), ControlsOptions, DriveControls, FLIGHT_KEY_CODES, isEditableTarget(), ZERO_INPUT

### Community 12 - "createStage"
Cohesion: 0.21
Nodes (16): createStage(), clearHover(), fitDistance(), formationOf(), frame(), getDpr(), onLeave(), onMove() (+8 more)

### Community 13 - "createLandingSculpture"
Cohesion: 0.11
Nodes (17): computeParallaxTilt(), clampUnit(), createLandingSculpture(), abortedHandle(), animate(), applyPose(), applyRestingPose(), checkDisposed() (+9 more)

### Community 14 - "devDependencies"
Cohesion: 0.11
Nodes (19): devDependencies, @astrojs/check@^0.9.12, autoprefixer@^10.4.20, eslint@^9.9.0, postcss@^8.4.47, @types/node@^22.5.5, @types/react@^18.3.3, @types/react-dom@^18.3.0 (+11 more)

### Community 15 - "index.astro"
Cohesion: 0.14
Nodes (13): [bioIntro, bioProblems, bioPhones, bioCraft, bioYears, bioOpen], filterTechs, focusgroupToolbar, github, heroSummary, instagram, linkedin, listFormat (+5 more)

### Community 16 - "components.json"
Cohesion: 0.12
Nodes (16): aliases, components, hooks, lib, ui, utils, rsc, $schema (+8 more)

### Community 17 - "audio.ts"
Cohesion: 0.18
Nodes (14): AudioCtxCtor, ARP_PATTERN_INDICES, ARP_VELOCITIES, ArpStepEvent, BARS_PER_CHORD, CHORD_PROGRESSION, clampNumber(), computeAerodynamicParams() (+6 more)

### Community 18 - "services.astro"
Cohesion: 0.12
Nodes (8): Props, year, allProjects, github, linkedin, openNote, projectById, proofByEngagement

### Community 20 - "FlightInput"
Cohesion: 0.22
Nodes (4): JoltFlightEngine, SceneryRig, FlightInput, WorldState

### Community 21 - "jolt-sim.ts"
Cohesion: 0.17
Nodes (17): createJoltFlightEngine(), setAircraftRotation(), syncAircraftBody(), stepAircraftAerodynamics(), stepFlight(), applyWorldBounds(), BUOY_RESPAWN_TIME, clamp() (+9 more)

### Community 22 - "landing/index.ts"
Cohesion: 0.21
Nodes (12): LandingPalette, RGB, activeCleanups, FALLBACK_PALETTE, initLandingHero(), cleanup(), mountSculpture(), onPageHide() (+4 more)

### Community 23 - "vfx.ts"
Cohesion: 0.10
Nodes (22): AircraftPbrMaps, AircraftRig, buildExtrudedWing(), buildGearStrut(), buildTurbineRotor(), createAircraftRig(), FlightStepEvents, createRibbon() (+14 more)

### Community 24 - "createFlightAudio"
Cohesion: 0.24
Nodes (9): createFlightAudio(), runScheduler(), syncMasterGain(), unlockAndStart(), updateTelemetry(), resolveAudioContextCtor(), getArpEventForStep(), getChordForStep() (+1 more)

### Community 25 - "track.ts"
Cohesion: 0.13
Nodes (13): Props, BALLOON_COORDS, BALLOON_TARGETS, BalloonTargetSeed, LandformKind, LandformSpec, PatrolRouteSeed, RING_SEEDS (+5 more)

### Community 27 - "recast-patrol.ts"
Cohesion: 0.20
Nodes (8): buildSeaChannelMesh(), computeLoopPath(), createCoastalPatrolController(), QUERY_HALF_EXTENTS, sampleFallbackTerrainHeight(), PATROL_ROUTES, WORLD_HALF, WORLD_SIZE

### Community 28 - "audio-voices.ts"
Cohesion: 0.32
Nodes (7): getRingChimeFrequencies(), getStationChordFrequencies(), midiToHz(), AudioVoiceTargets, connectPanned(), createEchoSend(), createFlightAudioVoices()

### Community 29 - "compilerOptions"
Cohesion: 0.17
Nodes (11): astro/tsconfigs/base, compilerOptions, baseUrl, jsx, jsxImportSource, paths, skipLibCheck, strict (+3 more)

### Community 30 - "camera-rig.ts"
Cohesion: 0.25
Nodes (5): AxisAngles, clamp(), createCameraRig(), DEFAULT_DRAG, wrapRadians()

### Community 31 - "WorkSection.astro"
Cohesion: 0.26
Nodes (9): Props, StageConfig, curlQuotes(), slugOf(), splitLead(), initMobileStageSwitcher(), getVisibleProjects(), stepFormation() (+1 more)

### Community 32 - "audio-graph.ts"
Cohesion: 0.20
Nodes (5): buildFlightAudioGraph(), createPinkNoiseBuffer(), FlightAudioGraph, AerodynamicAudioParams, STEP_DURATION_SEC

### Community 33 - "hero-scene.ts"
Cohesion: 0.26
Nodes (9): buildTelemetryRings(), BASE_ROTATION, RING_SPEEDS, MANIFOLD_FRAG, MANIFOLD_VERT, MOTE_FRAG, MOTE_VERT, RING_FRAG (+1 more)

### Community 34 - "eslint.config.js"
Cohesion: 0.18
Nodes (10): @eslint/js@^9.9.0, eslint-plugin-react-hooks@^5.1.0-rc.0, eslint-plugin-react-refresh@^0.4.9, globals@^15.9.0, typescript-eslint@^8.0.1, @eslint/js, eslint-plugin-react-hooks, eslint-plugin-react-refresh (+2 more)

### Community 35 - "Aadesh Gurav (backend engineer)"
Cohesion: 0.18
Nodes (10): humans.txt team and stack credits, Aadesh Gurav (backend engineer), AlphaForge trading research (private), FastAPI foundation template, NebulaDB Rust database, Panchayat tax portal (private), polystore multi-database record, Senderrr WhatsApp broadcasting (+2 more)

### Community 36 - "package.json"
Cohesion: 0.15
Nodes (12): @radix-ui/react-label@^2.1.0, @radix-ui/react-slot@^1.1.0, @recast-navigation/three@^0.44.0, tailwind-merge@^2.5.2, name, private, type, version (+4 more)

### Community 38 - "pull-up.test.ts"
Cohesion: 0.33
Nodes (8): initPullUpReveals(), cleanup(), reveal(), scheduleSweep(), sweep(), shouldRevealRect(), FakeEl, makeEl()

### Community 39 - "Services & Consulting — Aadesh Gurav (Adesh Gurav)"
Cohesion: 0.18
Nodes (10): 1. Backend & Software Engineering, 2. AI Engineering & Applied LLM Systems, 3. Freelance Software & MVP Delivery, 4. Software & Architecture Consulting, Contact & Resume, Frequently Asked Questions, How I work, Services & Consulting — Aadesh Gurav (Adesh Gurav) (+2 more)

### Community 40 - "initCoastalDrive"
Cohesion: 0.38
Nodes (8): initCoastalDrive(), applySnapshot(), isFlightRunning(), loadWorld(), onVisibility(), pushAudioTelemetry(), setActive(), syncState()

### Community 41 - "createWebGLFrameGuard"
Cohesion: 0.18
Nodes (5): createWebGLFrameGuard(), isSoftwareWebGL(), SchedulerWithYield, WebGLFrameGuard, yieldToMain()

### Community 43 - "drive/types.ts"
Cohesion: 0.31
Nodes (6): buildSkyRingsAndStreaks(), RingVisual, seeded(), SkyRingsRig, AircraftState, SkyRingState

### Community 45 - "PatrolBoatState"
Cohesion: 0.29
Nodes (4): CoastalPatrolController, BuoyState, PatrolBoatState, CoastalPropsRig

### Community 47 - "astro"
Cohesion: 0.40
Nodes (4): astro@^7.5.0, @astrojs/react@^7.1.10, astro, @astrojs/react

### Community 48 - "tailwindcss"
Cohesion: 0.40
Nodes (4): tailwindcss-animate@^1.0.7, tailwindcss@^3.4.11, tailwindcss, tailwindcss-animate

### Community 49 - "scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, lint, preview

## Knowledge Gaps
- **15 isolated node(s):** `astro/tsconfigs/base`, `humans.txt team and stack credits`, `AlphaForge trading research (private)`, `FastAPI foundation template`, `NebulaDB Rust database` (+10 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 321 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `three` connect `world.ts` to `hero-scene.ts`, `formations.ts`, `package.json`, `scenery.ts`, `dependencies`, `drive/types.ts`, `jolt-sim.ts`, `vfx.ts`, `recast-patrol.ts`, `camera-rig.ts`?**
  _High betweenness centrality (0.319) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `createDriveWorld()` (e.g. with `sampleTerrainHeight()` and `frame()`) actually correct?**
  _`createDriveWorld()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **What connects `astro/tsconfigs/base`, `humans.txt team and stack credits`, `AlphaForge trading research (private)` to the rest of the system?**
  _15 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Admin.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07341772151898734 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Admin.tsx` to `dependencies`, `package.json`?**
  _High betweenness centrality (0.077) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `createStage()` (e.g. with `resize()` and `wake()`) actually correct?**
  _`createStage()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `physics.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.1422924901185771 - nodes in this community are weakly interconnected._