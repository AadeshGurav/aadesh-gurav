# Graph Report - subagent-Graphify-Maintainer-implementation-engineer-f6a55aad  (2026-12-17)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 1065 nodes · 2341 edges · 62 communities (49 shown, 13 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 60 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a1a45d73`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Admin.tsx
- axis-drag.ts
- scene.ts
- formations.ts
- content/index.ts
- terrain.ts
- vfx.ts
- physics.ts
- scenery.ts
- page-chrome.ts
- hero-math.ts
- createLandingSculpture
- dependencies
- ssk-auto-ballooning.astro
- createDriveWorld
- devDependencies
- drive/types.ts
- components.json
- services.astro
- audio.ts
- recast-patrol.ts
- hero-scene.ts
- pull-up.test.ts
- track.ts
- audio.test.ts
- pbr-textures.ts
- landing/index.ts
- createFlightAudio
- Base.astro
- embed.ts
- pages/index.astro
- jolt-sim.ts
- initMobileNavDrawer
- audio-voices.ts
- world.ts
- compilerOptions
- audio-graph.ts
- controls.ts
- attachDriveControls
- createWebGLFrameGuard
- eslint.config.js
- Aadesh Gurav (backend engineer)
- package.json
- Services & Consulting — Aadesh Gurav (Adesh Gurav)
- camera-rig.ts
- initCoastalDrive
- DriveWorld
- FlightAudio
- FlightAudioVoices
- jolt-sim.test.ts
- CameraRig
- astro
- tailwindcss
- scripts
- Admin content editor at /admin
- LandingSculpture
- initMobileStageSwitcher
- Apple touch icon AG monogram
- Placeholder image
- security.txt vulnerability contact
- Static deployment on Render

## God Nodes (most connected - your core abstractions)
1. `createDriveWorld()` - 29 edges
2. `createLandingSculpture()` - 27 edges
3. `createAxisDragController()` - 23 edges
4. `cn()` - 22 edges
5. `createStage()` - 21 edges
6. `createFlightAudio()` - 19 edges
7. `three` - 19 edges
8. `AxisDragController` - 17 edges
9. `Builder` - 16 edges
10. `addVec()` - 16 edges

## Surprising Connections (you probably didn't know these)
- `Open Graph share card: exactly-once messaging hero, 4+ years` --references--> `Aadesh Gurav (backend engineer)`  [INFERRED]
  public/og-image.png → public/llms.txt
- `robots.txt disallows /admin` --rationale_for--> `Admin content editor at /admin`  [INFERRED]
  public/robots.txt → README.md
- `ControlsOptions` --references--> `DriveWorld`  [EXTRACTED]
  src/scripts/drive/controls.ts → src/scripts/drive/world.ts
- `createDriveWorld()` --indirect_call--> `sampleTerrainHeight()`  [INFERRED]
  src/scripts/drive/world.ts → src/scripts/drive/terrain.ts
- `frame()` --indirect_call--> `sampleTerrainHeight()`  [INFERRED]
  src/scripts/drive/world.ts → src/scripts/drive/terrain.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Portfolio projects listed in llms.txt** — public_llms_senderrr, public_llms_fastapi_foundation, public_llms_panchayat_tax_portal, public_llms_alphaforge, public_llms_polystore, public_llms_tiffin, public_llms_nebuladb [EXTRACTED 1.00]

## Communities (62 total, 13 thin omitted)

### Community 0 - "Admin.tsx"
Cohesion: 0.07
Nodes (55): class-variance-authority, lucide-react, react, Admin(), ADMIN_PASSWORD, esc(), generateProfileFile(), generateProjectsFile() (+47 more)

### Community 1 - "axis-drag.ts"
Cohesion: 0.06
Nodes (34): attachAxisDragControls(), finishPointer(), onPointerDown(), onPointerMove(), reanchorSingle(), syncDataset(), twoFingerAngle(), AttachAxisDragOptions (+26 more)

### Community 2 - "scene.ts"
Cohesion: 0.06
Nodes (36): AxisDragHandle, FormationId, init(), ensureLoaded(), load(), onReducedChange(), q(), syncAmbient() (+28 more)

### Community 3 - "formations.ts"
Cohesion: 0.21
Nodes (36): aiSystemLabels(), autoballooning(), rag(), builders, buildFormation(), clockapp(), distributedSystemLabels(), plmlite() (+28 more)

### Community 4 - "content/index.ts"
Cohesion: 0.11
Nodes (33): contact, profile, projects, engagementModels, serviceAreas, serviceFaqs, services, skills (+25 more)

### Community 5 - "terrain.ts"
Cohesion: 0.12
Nodes (31): meshoptimizer, disposePbrTextureSet(), TerrainPbrMaps, buildTerrainHeightfield(), buildTerrainMeshBundle(), C_BASALT, C_LATERITE_DARK, C_LATERITE_WARM (+23 more)

### Community 6 - "vfx.ts"
Cohesion: 0.11
Nodes (21): AircraftPbrMaps, AircraftRig, buildExtrudedWing(), buildGearStrut(), buildTurbineRotor(), createAircraftRig(), createRibbon(), createVolumetricVfx() (+13 more)

### Community 7 - "physics.ts"
Cohesion: 0.12
Nodes (27): BARREL_ROLL_DURATION, BOOST_MAX_SPEED, createInitialAircraft(), createInitialBuoys(), createInitialPatrolBoats(), createInitialRings(), createWorldState(), CRUISE_SPEED (+19 more)

### Community 8 - "scenery.ts"
Cohesion: 0.11
Nodes (19): three, ThreeDriveColors, buildBioluminescentMotes(), buildCoastalScenery(), buildNightClouds(), CloudNode, SceneryRig, seededRand() (+11 more)

### Community 9 - "page-chrome.ts"
Cohesion: 0.15
Nodes (13): initCalendlyDialog(), closeOpenNavDrawer(), loadFrameIfNeeded(), onDocumentClick(), onMessage(), openModal(), buildCalendlyEmbedUrl(), CALENDLY_CONFIRMED_PATH (+5 more)

### Community 10 - "hero-math.ts"
Cohesion: 0.18
Nodes (19): accumulateWeldedNormals(), add3(), buildSignalManifold(), computeClosedFrames(), cross3(), DEFAULT_RING_SPECS, dot3(), length3() (+11 more)

### Community 11 - "createLandingSculpture"
Cohesion: 0.14
Nodes (16): computeParallaxTilt(), clampUnit(), createLandingSculpture(), animate(), applyPose(), applyRestingPose(), checkDisposed(), dispose() (+8 more)

### Community 12 - "dependencies"
Cohesion: 0.10
Nodes (21): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, jolt-physics@^1.1.2, lucide-react@^0.462.0, meshoptimizer@^1.3.0, @radix-ui/react-slot@^1.1.0, @radix-ui/react-switch@^1.1.0 (+13 more)

### Community 13 - "ssk-auto-ballooning.astro"
Cohesion: 0.13
Nodes (12): Props, CATEGORIES, groupedProjects, Props, StageConfig, CaseStudyMetric, CaseStudySection, sskMetrics (+4 more)

### Community 14 - "createDriveWorld"
Cohesion: 0.16
Nodes (10): createDriveWorld(), buildSnapshot(), frame(), getDpr(), onContextRestored(), resetCurrentAircraft(), resize(), syncScene() (+2 more)

### Community 15 - "devDependencies"
Cohesion: 0.11
Nodes (19): devDependencies, @astrojs/check@^0.9.12, autoprefixer@^10.4.20, eslint@^9.9.0, postcss@^8.4.47, @types/node@^22.5.5, @types/react@^18.3.3, @types/react-dom@^18.3.0 (+11 more)

### Community 16 - "drive/types.ts"
Cohesion: 0.16
Nodes (10): JoltFlightEngine, RingVisual, SkyRingsRig, AircraftState, BuoyState, FlightInput, FlightStepEvents, SkyRingState (+2 more)

### Community 17 - "components.json"
Cohesion: 0.12
Nodes (16): aliases, components, hooks, lib, ui, utils, rsc, $schema (+8 more)

### Community 18 - "services.astro"
Cohesion: 0.12
Nodes (8): Props, Props, allProjects, github, linkedin, openNote, projectById, proofByEngagement

### Community 19 - "audio.ts"
Cohesion: 0.18
Nodes (14): AudioCtxCtor, ARP_PATTERN_INDICES, ARP_VELOCITIES, ArpStepEvent, BARS_PER_CHORD, CHORD_PROGRESSION, clampNumber(), computeAerodynamicParams() (+6 more)

### Community 20 - "recast-patrol.ts"
Cohesion: 0.15
Nodes (10): buildSeaChannelMesh(), CoastalPatrolController, computeLoopPath(), createCoastalPatrolController(), QUERY_HALF_EXTENTS, stepPatrolBoatsFallback(), PATROL_ROUTES, WORLD_HALF (+2 more)

### Community 21 - "hero-scene.ts"
Cohesion: 0.18
Nodes (13): buildBioluminescentMotes(), buildTelemetryRings(), DEFAULT_MANIFOLD_OPTIONS, MAX_PARALLAX_RAD, seededPrng(), BASE_ROTATION, RING_SPEEDS, MANIFOLD_FRAG (+5 more)

### Community 22 - "pull-up.test.ts"
Cohesion: 0.18
Nodes (9): initPullUpReveals(), cleanup(), reveal(), scheduleSweep(), sweep(), shouldRevealRect(), FakeEl, makeEl() (+1 more)

### Community 23 - "track.ts"
Cohesion: 0.13
Nodes (13): Props, BALLOON_COORDS, BALLOON_TARGETS, BalloonTargetSeed, LandformKind, LandformSpec, PatrolRouteSeed, RING_SEEDS (+5 more)

### Community 25 - "pbr-textures.ts"
Cohesion: 0.33
Nodes (15): AircraftPbrMaps, buildDataTexture(), createAircraftPbrMaps(), createOceanNormalMap(), createTerrainPbrMaps(), heightFieldToNormalRgba(), at(), PbrTextureSet (+7 more)

### Community 26 - "landing/index.ts"
Cohesion: 0.19
Nodes (12): LandingPalette, RGB, activeCleanups, FALLBACK_PALETTE, initLandingHero(), cleanup(), mountSculpture(), onPageHide() (+4 more)

### Community 27 - "createFlightAudio"
Cohesion: 0.24
Nodes (9): createFlightAudio(), runScheduler(), syncMasterGain(), unlockAndStart(), updateTelemetry(), resolveAudioContextCtor(), getArpEventForStep(), getChordForStep() (+1 more)

### Community 28 - "Base.astro"
Cohesion: 0.19
Nodes (5): Props, content, meLinks, Props, linkedin

### Community 29 - "embed.ts"
Cohesion: 0.24
Nodes (10): dialogClosedBy, embedSrc, Props, Props, year, embedSrc, linkedin, buildCalendlyThemedUrl() (+2 more)

### Community 30 - "pages/index.astro"
Cohesion: 0.14
Nodes (13): slugOf(), [bioIntro, bioProblems, bioPhones, bioCraft, bioYears, bioOpen], filterTechs, focusgroupToolbar, github, heroSummary, instagram, linkedin (+5 more)

### Community 31 - "jolt-sim.ts"
Cohesion: 0.30
Nodes (9): createJoltFlightEngine(), setAircraftRotation(), syncAircraftBody(), stepAircraftAerodynamics(), stepFlight(), applyWorldBounds(), clamp(), stepSkyRings() (+1 more)

### Community 32 - "initMobileNavDrawer"
Cohesion: 0.20
Nodes (8): initMobileNavDrawer(), closeDrawer(), onCloseClick(), onDrawerCancel(), onDrawerClick(), onOpenClick(), onSheetClick(), openDrawer()

### Community 33 - "audio-voices.ts"
Cohesion: 0.32
Nodes (7): getRingChimeFrequencies(), getStationChordFrequencies(), midiToHz(), AudioVoiceTargets, connectPanned(), createEchoSend(), createFlightAudioVoices()

### Community 34 - "world.ts"
Cohesion: 0.22
Nodes (9): DrivePalette, FALLBACK_DRIVE_PALETTE, readDrivePalette(), RGB, toLinear(), toThreeColors(), TERRAIN_WORLD_SIZE, DriveCallbacks (+1 more)

### Community 35 - "compilerOptions"
Cohesion: 0.17
Nodes (11): astro/tsconfigs/base, compilerOptions, baseUrl, jsx, jsxImportSource, paths, skipLibCheck, strict (+3 more)

### Community 36 - "audio-graph.ts"
Cohesion: 0.20
Nodes (5): buildFlightAudioGraph(), createPinkNoiseBuffer(), FlightAudioGraph, AerodynamicAudioParams, STEP_DURATION_SEC

### Community 37 - "controls.ts"
Cohesion: 0.18
Nodes (7): AxisMode, clampAxis(), ControlsOptions, DriveControls, FLIGHT_KEY_CODES, isEditableTarget(), ZERO_INPUT

### Community 38 - "attachDriveControls"
Cohesion: 0.27
Nodes (9): attachDriveControls(), bindHoldButton(), up(), emitInput(), onBlur(), onCanvasPointerEnd(), onStickEnd(), pairAngle() (+1 more)

### Community 39 - "createWebGLFrameGuard"
Cohesion: 0.18
Nodes (5): createWebGLFrameGuard(), isSoftwareWebGL(), SchedulerWithYield, WebGLFrameGuard, yieldToMain()

### Community 40 - "eslint.config.js"
Cohesion: 0.18
Nodes (10): @eslint/js@^9.9.0, eslint-plugin-react-hooks@^5.1.0-rc.0, eslint-plugin-react-refresh@^0.4.9, globals@^15.9.0, typescript-eslint@^8.0.1, @eslint/js, eslint-plugin-react-hooks, eslint-plugin-react-refresh (+2 more)

### Community 41 - "Aadesh Gurav (backend engineer)"
Cohesion: 0.18
Nodes (10): humans.txt team and stack credits, Aadesh Gurav (backend engineer), AlphaForge trading research (private), FastAPI foundation template, NebulaDB Rust database, Panchayat tax portal (private), polystore multi-database record, Senderrr WhatsApp broadcasting (+2 more)

### Community 42 - "package.json"
Cohesion: 0.18
Nodes (10): @radix-ui/react-label@^2.1.0, @radix-ui/react-tabs@^1.1.0, @recast-navigation/three@^0.44.0, name, private, type, version, @radix-ui/react-label (+2 more)

### Community 43 - "Services & Consulting — Aadesh Gurav (Adesh Gurav)"
Cohesion: 0.18
Nodes (10): 1. Backend & Software Engineering, 2. AI Engineering & Applied LLM Systems, 3. Freelance Software & MVP Delivery, 4. Software & Architecture Consulting, Contact & Resume, Frequently Asked Questions, How I work, Services & Consulting — Aadesh Gurav (Adesh Gurav) (+2 more)

### Community 44 - "camera-rig.ts"
Cohesion: 0.25
Nodes (5): AxisAngles, clamp(), createCameraRig(), DEFAULT_DRAG, wrapRadians()

### Community 45 - "initCoastalDrive"
Cohesion: 0.38
Nodes (8): initCoastalDrive(), applySnapshot(), isFlightRunning(), loadWorld(), onVisibility(), pushAudioTelemetry(), setActive(), syncState()

### Community 51 - "astro"
Cohesion: 0.40
Nodes (4): astro@^7.5.0, @astrojs/react@^7.1.10, astro, @astrojs/react

### Community 52 - "tailwindcss"
Cohesion: 0.40
Nodes (4): tailwindcss-animate@^1.0.7, tailwindcss@^3.4.11, tailwindcss, tailwindcss-animate

### Community 53 - "scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, lint, preview

### Community 56 - "initMobileStageSwitcher"
Cohesion: 0.70
Nodes (4): initMobileStageSwitcher(), getVisibleProjects(), stepFormation(), syncDisplay()

## Knowledge Gaps
- **15 isolated node(s):** `astro/tsconfigs/base`, `humans.txt team and stack credits`, `AlphaForge trading research (private)`, `FastAPI foundation template`, `NebulaDB Rust database` (+10 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 343 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **13 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `three` connect `scenery.ts` to `world.ts`, `scene.ts`, `terrain.ts`, `vfx.ts`, `package.json`, `dependencies`, `camera-rig.ts`, `drive/types.ts`, `recast-patrol.ts`, `hero-scene.ts`, `pbr-textures.ts`, `jolt-sim.ts`?**
  _High betweenness centrality (0.305) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `createDriveWorld()` (e.g. with `sampleTerrainHeight()` and `frame()`) actually correct?**
  _`createDriveWorld()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **What connects `astro/tsconfigs/base`, `humans.txt team and stack credits`, `AlphaForge trading research (private)` to the rest of the system?**
  _15 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Admin.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07341772151898734 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Admin.tsx` to `package.json`, `dependencies`?**
  _High betweenness centrality (0.079) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `createStage()` (e.g. with `resize()` and `wake()`) actually correct?**
  _`createStage()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `axis-drag.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05829420970266041 - nodes in this community are weakly interconnected._