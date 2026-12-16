# Graph Report - elkhorn  (2026-12-17)

## Corpus Check
- 138 files · ~74,949 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 13 file(s) not represented in the graph (top: (none) 5, .woff2 3, .xml 2)

## Summary
- 1081 nodes · 2378 edges · 62 communities (50 shown, 12 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 60 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `29b1f127`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Admin editor UI
- axis-drag.ts
- createStage
- Toast notification UI
- Formations math and tests
- terrain.ts
- aircraft-mesh.ts
- physics.ts
- Dev tooling and linting
- Astro layouts and pages
- TypeScript configuration
- Portfolio projects and profile
- Admin gate and crawler policy
- ssk-auto-ballooning.astro
- axis-math.ts
- Placeholder asset
- Render deployment
- components.json
- services.astro
- audio.ts
- createAxisDragController
- hero-scene.ts
- pull-up.test.ts
- vfx.ts
- audio.test.ts
- attachAxisDragControls
- landing/index.ts
- createFlightAudio
- Base.astro
- book/index.astro
- pages/index.astro
- sky-rings.ts
- initMobileNavDrawer
- audio-voices.ts
- palette.ts
- compilerOptions
- audio-graph.ts
- controls.ts
- attachDriveControls
- createWebGLFrameGuard
- eslint.config.js
- Aadesh Gurav (backend engineer)
- package.json
- What I build
- three
- initCalendlyDialog
- abortedHandle
- FlightAudio
- FlightAudioVoices
- SceneryRig
- AircraftState
- astro
- tailwindcss
- scripts
- Admin content editor at /admin
- LandingSculpture
- WorkSection.astro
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
- `onMessage()` --calls--> `isCalendlyScheduledEvent()`  [EXTRACTED]
  src/scripts/calendly/dialog.ts → src/scripts/calendly/embed.ts
- `LandingSculpture` --references--> `AxisDragHandle`  [EXTRACTED]
  src/scripts/landing/hero-scene.ts → src/scripts/landing/axis-drag.ts
- `createLandingSculpture()` --calls--> `attachAxisDragControls()`  [EXTRACTED]
  src/scripts/landing/hero-scene.ts → src/scripts/landing/axis-drag.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Portfolio projects listed in llms.txt** — public_llms_senderrr, public_llms_fastapi_foundation, public_llms_panchayat_tax_portal, public_llms_alphaforge, public_llms_polystore, public_llms_tiffin, public_llms_nebuladb [EXTRACTED 1.00]

## Communities (62 total, 12 thin omitted)

### Community 0 - "Admin editor UI"
Cohesion: 0.07
Nodes (55): class-variance-authority, lucide-react, react, Admin(), ADMIN_PASSWORD, esc(), generateProfileFile(), generateProjectsFile() (+47 more)

### Community 1 - "axis-drag.ts"
Cohesion: 0.12
Nodes (8): AttachAxisDragOptions, AxisDragController, AxisDragControllerOptions, AxisDragHandle, TrackedPointer, AxisMode, AxisRotatable, EulerTriple

### Community 2 - "createStage"
Cohesion: 0.25
Nodes (13): createStage(), clearHover(), fitDistance(), formationOf(), frame(), getDpr(), onLeave(), onMove() (+5 more)

### Community 3 - "Toast notification UI"
Cohesion: 0.07
Nodes (58): aiSystemLabels(), autoballooning(), rag(), builders, buildFormation(), clockapp(), distributedSystemLabels(), plmlite() (+50 more)

### Community 4 - "Formations math and tests"
Cohesion: 0.11
Nodes (33): contact, profile, projects, engagementModels, serviceAreas, serviceFaqs, services, skills (+25 more)

### Community 5 - "terrain.ts"
Cohesion: 0.06
Nodes (56): meshoptimizer, FALLBACK_DRIVE_PALETTE, AircraftPbrMaps, buildDataTexture(), createAircraftPbrMaps(), createOceanNormalMap(), createTerrainPbrMaps(), disposePbrTextureSet() (+48 more)

### Community 6 - "aircraft-mesh.ts"
Cohesion: 0.21
Nodes (10): AircraftPbrMaps, buildExtrudedWing(), buildGearStrut(), buildTurbineRotor(), createAircraftRig(), createRibbon(), createVolumetricVfx(), emitBurst() (+2 more)

### Community 7 - "physics.ts"
Cohesion: 0.05
Nodes (60): Props, createJoltFlightEngine(), setAircraftRotation(), syncAircraftBody(), BARREL_ROLL_DURATION, BOOST_MAX_SPEED, createInitialAircraft(), createInitialBuoys() (+52 more)

### Community 8 - "Dev tooling and linting"
Cohesion: 0.15
Nodes (15): ThreeDriveColors, buildBioluminescentMotes(), buildCoastalScenery(), buildNightClouds(), CloudNode, seededRand(), ARCHIPELAGO_MOTE_FRAG, ARCHIPELAGO_MOTE_VERT (+7 more)

### Community 9 - "Astro layouts and pages"
Cohesion: 0.23
Nodes (8): buildCalendlyEmbedUrl(), buildCalendlyThemedUrl(), CALENDLY_CONFIRMED_PATH, initInlineCalendlyEmbed(), onMessage(), isCalendlyOrigin(), isCalendlyScheduledEvent(), initPageChrome()

### Community 10 - "TypeScript configuration"
Cohesion: 0.16
Nodes (22): accumulateWeldedNormals(), add3(), buildBioluminescentMotes(), buildSignalManifold(), computeClosedFrames(), cross3(), DEFAULT_MANIFOLD_OPTIONS, DEFAULT_RING_SPECS (+14 more)

### Community 11 - "Portfolio projects and profile"
Cohesion: 0.14
Nodes (16): computeParallaxTilt(), clampUnit(), createLandingSculpture(), animate(), applyPose(), applyRestingPose(), checkDisposed(), dispose() (+8 more)

### Community 12 - "Admin gate and crawler policy"
Cohesion: 0.10
Nodes (20): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, jolt-physics@^1.1.2, lucide-react@^0.462.0, meshoptimizer@^1.3.0, @radix-ui/react-switch@^1.1.0, @radix-ui/react-tabs@^1.1.0 (+12 more)

### Community 13 - "ssk-auto-ballooning.astro"
Cohesion: 0.28
Nodes (5): CaseStudyMetric, CaseStudySection, sskMetrics, sskSections, linkedin

### Community 14 - "axis-math.ts"
Cohesion: 0.20
Nodes (13): isSettled(), AxisDragInput, clampAbs(), clampPitch(), computeAxisDragRotation(), DEFAULT_MAX_PITCH, DEFAULT_SENSITIVITY, finiteOrZero() (+5 more)

### Community 15 - "Placeholder asset"
Cohesion: 0.11
Nodes (19): devDependencies, @astrojs/check@^0.9.12, autoprefixer@^10.4.20, eslint@^9.9.0, postcss@^8.4.47, @types/node@^22.5.5, @types/react@^18.3.3, @types/react-dom@^18.3.0 (+11 more)

### Community 16 - "Render deployment"
Cohesion: 0.25
Nodes (9): JoltFlightEngine, BuoyState, FlightInput, FlightStepEvents, TerrainSampler, WorldState, DriveCallbacks, createTwilightEnvironment() (+1 more)

### Community 17 - "components.json"
Cohesion: 0.12
Nodes (16): aliases, components, hooks, lib, ui, utils, rsc, $schema (+8 more)

### Community 18 - "services.astro"
Cohesion: 0.12
Nodes (8): Props, Props, allProjects, github, linkedin, openNote, projectById, proofByEngagement

### Community 19 - "audio.ts"
Cohesion: 0.18
Nodes (14): AudioCtxCtor, ARP_PATTERN_INDICES, ARP_VELOCITIES, ArpStepEvent, BARS_PER_CHORD, CHORD_PROGRESSION, clampNumber(), computeAerodynamicParams() (+6 more)

### Community 20 - "createAxisDragController"
Cohesion: 0.20
Nodes (3): createAxisDragController(), notify(), snapCurrent()

### Community 21 - "hero-scene.ts"
Cohesion: 0.17
Nodes (16): ABOUT_BASE_ROTATION, ABOUT_MANIFOLD_OPTIONS, ABOUT_MOTE_COUNT, ABOUT_MOTE_SEED, ABOUT_RING_SPECS, buildTelemetryRings(), RingSpec, HERO_BASE_ROTATION (+8 more)

### Community 22 - "pull-up.test.ts"
Cohesion: 0.18
Nodes (9): initPullUpReveals(), cleanup(), reveal(), scheduleSweep(), sweep(), shouldRevealRect(), FakeEl, makeEl() (+1 more)

### Community 23 - "vfx.ts"
Cohesion: 0.33
Nodes (9): RibbonBuffer, PARTICLE_FRAG, PARTICLE_VERT, PLUME_FRAG, PLUME_VERT, RIBBON_FRAG, RIBBON_VERT, SHOCK_FRAG (+1 more)

### Community 25 - "attachAxisDragControls"
Cohesion: 0.35
Nodes (10): attachAxisDragControls(), finishPointer(), onPointerDown(), onPointerMove(), reanchorSingle(), syncDataset(), twoFingerAngle(), isPerimeterRollZone() (+2 more)

### Community 26 - "landing/index.ts"
Cohesion: 0.18
Nodes (15): LandingPalette, RGB, SculptureVariant, activeCleanups, FALLBACK_PALETTE, initLandingHero(), mountSculptureTarget(), cleanup() (+7 more)

### Community 27 - "createFlightAudio"
Cohesion: 0.24
Nodes (9): createFlightAudio(), runScheduler(), syncMasterGain(), unlockAndStart(), updateTelemetry(), resolveAudioContextCtor(), getArpEventForStep(), getChordForStep() (+1 more)

### Community 28 - "Base.astro"
Cohesion: 0.19
Nodes (5): Props, content, meLinks, Props, linkedin

### Community 29 - "book/index.astro"
Cohesion: 0.21
Nodes (9): dialogClosedBy, embedSrc, Props, Props, year, embedSrc, linkedin, CALENDLY_DEFAULT_URL (+1 more)

### Community 30 - "pages/index.astro"
Cohesion: 0.11
Nodes (17): Props, principles, ProjectTarget, Props, curlQuotes(), slugOf(), [bioIntro, bioProblems, bioPhones, bioCraft, bioYears, bioOpen], filterTechs (+9 more)

### Community 31 - "sky-rings.ts"
Cohesion: 0.32
Nodes (5): buildSkyRingsAndStreaks(), RingVisual, seeded(), SkyRingsRig, SkyRingState

### Community 32 - "initMobileNavDrawer"
Cohesion: 0.20
Nodes (8): initMobileNavDrawer(), closeDrawer(), onCloseClick(), onDrawerCancel(), onDrawerClick(), onOpenClick(), onSheetClick(), openDrawer()

### Community 33 - "audio-voices.ts"
Cohesion: 0.32
Nodes (7): getRingChimeFrequencies(), getStationChordFrequencies(), midiToHz(), AudioVoiceTargets, connectPanned(), createEchoSend(), createFlightAudioVoices()

### Community 34 - "palette.ts"
Cohesion: 0.33
Nodes (5): DrivePalette, readDrivePalette(), RGB, toLinear(), toThreeColors()

### Community 35 - "compilerOptions"
Cohesion: 0.17
Nodes (11): astro/tsconfigs/base, compilerOptions, baseUrl, jsx, jsxImportSource, paths, skipLibCheck, strict (+3 more)

### Community 36 - "audio-graph.ts"
Cohesion: 0.20
Nodes (5): buildFlightAudioGraph(), createPinkNoiseBuffer(), FlightAudioGraph, AerodynamicAudioParams, STEP_DURATION_SEC

### Community 37 - "controls.ts"
Cohesion: 0.12
Nodes (7): AxisMode, ControlsOptions, DriveControls, FLIGHT_KEY_CODES, ZERO_INPUT, DriveSnapshot, DriveWorld

### Community 38 - "attachDriveControls"
Cohesion: 0.14
Nodes (19): attachDriveControls(), bindHoldButton(), up(), emitInput(), onBlur(), onCanvasPointerEnd(), onStickEnd(), pairAngle() (+11 more)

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
Cohesion: 0.15
Nodes (12): @radix-ui/react-label@^2.1.0, @radix-ui/react-slot@^1.1.0, @recast-navigation/three@^0.44.0, tailwind-merge@^2.5.2, name, private, type, version (+4 more)

### Community 43 - "What I build"
Cohesion: 0.22
Nodes (8): 1. Applied AI & LLM Engineering, 2. Python Backend & Distributed Systems, 3. AI Reliability & Architecture Consulting, 4. End-to-End Product & Field MVP Delivery, Contact & Resume, Engagement Models & Availability, Services & Consulting — Aadesh Gurav (Adesh Gurav), What I build

### Community 44 - "three"
Cohesion: 0.23
Nodes (6): three, AxisAngles, clamp(), createCameraRig(), DEFAULT_DRAG, wrapRadians()

### Community 45 - "initCalendlyDialog"
Cohesion: 0.43
Nodes (6): initCalendlyDialog(), closeOpenNavDrawer(), loadFrameIfNeeded(), onDocumentClick(), onMessage(), openModal()

### Community 50 - "AircraftState"
Cohesion: 0.15
Nodes (4): AircraftRig, CameraRig, AircraftState, VolumetricVfxRig

### Community 51 - "astro"
Cohesion: 0.40
Nodes (4): astro@^7.5.0, @astrojs/react@^7.1.10, astro, @astrojs/react

### Community 52 - "tailwindcss"
Cohesion: 0.40
Nodes (4): tailwindcss-animate@^1.0.7, tailwindcss@^3.4.11, tailwindcss, tailwindcss-animate

### Community 53 - "scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, lint, preview

### Community 56 - "WorkSection.astro"
Cohesion: 0.19
Nodes (9): CATEGORIES, groupedProjects, Props, StageConfig, splitLead(), initMobileStageSwitcher(), getVisibleProjects(), stepFormation() (+1 more)

## Knowledge Gaps
- **15 isolated node(s):** `astro/tsconfigs/base`, `humans.txt team and stack credits`, `AlphaForge trading research (private)`, `FastAPI foundation template`, `NebulaDB Rust database` (+10 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 345 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **12 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `three` connect `three` to `palette.ts`, `Toast notification UI`, `terrain.ts`, `aircraft-mesh.ts`, `physics.ts`, `Dev tooling and linting`, `package.json`, `Admin gate and crawler policy`, `Render deployment`, `hero-scene.ts`, `vfx.ts`, `sky-rings.ts`?**
  _High betweenness centrality (0.299) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `createDriveWorld()` (e.g. with `sampleTerrainHeight()` and `frame()`) actually correct?**
  _`createDriveWorld()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **What connects `astro/tsconfigs/base`, `humans.txt team and stack credits`, `AlphaForge trading research (private)` to the rest of the system?**
  _15 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Admin editor UI` be split into smaller, more focused modules?**
  _Cohesion score 0.07341772151898734 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Admin editor UI` to `package.json`, `Admin gate and crawler policy`?**
  _High betweenness centrality (0.083) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `createStage()` (e.g. with `resize()` and `wake()`) actually correct?**
  _`createStage()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `axis-drag.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11666666666666667 - nodes in this community are weakly interconnected._