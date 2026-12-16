# Graph Report - wt-graph-keeper  (2026-12-16)

## Corpus Check
- 121 files · ~66,813 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 3, .woff2 3, .mdc 1)

## Summary
- 1033 nodes · 2190 edges · 55 communities (43 shown, 12 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 48 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `3e67c688`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Admin.tsx
- track.ts
- terrain.ts
- formations.ts
- initMobileNavDrawer
- content/index.ts
- hero-math.ts
- axis-drag.ts
- controls.ts
- scenery.ts
- dependencies
- createDriveWorld
- physics.ts
- createLandingSculpture
- devDependencies
- pages/index.astro
- components.json
- audio.ts
- services.astro
- audio.test.ts
- WorldState
- vfx.ts
- landing/index.ts
- world.ts
- createFlightAudio
- initCalendlyDialog
- jolt-sim.ts
- book/index.astro
- audio-voices.ts
- compilerOptions
- CameraRig
- structured-data.ts
- audio-graph.ts
- hero-scene.ts
- eslint.config.js
- Aadesh Gurav (backend engineer)
- package.json
- Base.astro
- ref_node_assert
- Services & Consulting — Aadesh Gurav (Adesh Gurav)
- embed.ts
- createWebGLFrameGuard
- FlightAudio
- SiteHeader.astro
- FlightAudioVoices
- LandingSculpture
- astro
- tailwindcss
- scripts
- Admin content editor at /admin
- Apple touch icon AG monogram
- Placeholder image
- security.txt vulnerability contact
- Static deployment on Render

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
- `onMessage()` --calls--> `isCalendlyScheduledEvent()`  [EXTRACTED]
  src/scripts/calendly/dialog.ts → src/scripts/calendly/embed.ts
- `createDriveWorld()` --indirect_call--> `sampleTerrainHeight()`  [INFERRED]
  src/scripts/drive/world.ts → src/scripts/drive/terrain.ts
- `frame()` --indirect_call--> `sampleTerrainHeight()`  [INFERRED]
  src/scripts/drive/world.ts → src/scripts/drive/terrain.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Portfolio projects listed in llms.txt** — public_llms_senderrr, public_llms_fastapi_foundation, public_llms_panchayat_tax_portal, public_llms_alphaforge, public_llms_polystore, public_llms_tiffin, public_llms_nebuladb [EXTRACTED 1.00]

## Communities (55 total, 12 thin omitted)

### Community 0 - "Admin.tsx"
Cohesion: 0.07
Nodes (55): class-variance-authority, lucide-react, react, Admin(), ADMIN_PASSWORD, esc(), generateProfileFile(), generateProjectsFile() (+47 more)

### Community 1 - "track.ts"
Cohesion: 0.08
Nodes (23): Props, buildSeaChannelMesh(), CoastalPatrolController, computeLoopPath(), createCoastalPatrolController(), QUERY_HALF_EXTENTS, COMBO_WINDOW, stepPatrolBoatsFallback() (+15 more)

### Community 2 - "terrain.ts"
Cohesion: 0.10
Nodes (46): meshoptimizer@^1.3.0, meshoptimizer, AircraftPbrMaps, buildDataTexture(), createAircraftPbrMaps(), createOceanNormalMap(), createTerrainPbrMaps(), disposePbrTextureSet() (+38 more)

### Community 3 - "formations.ts"
Cohesion: 0.05
Nodes (62): AxisDragHandle, addVec(), alphaforge(), gate(), Builder, builders, buildFormation(), fastapi() (+54 more)

### Community 4 - "initMobileNavDrawer"
Cohesion: 0.20
Nodes (8): initMobileNavDrawer(), closeDrawer(), onCloseClick(), onDrawerCancel(), onDrawerClick(), onOpenClick(), onSheetClick(), openDrawer()

### Community 5 - "content/index.ts"
Cohesion: 0.12
Nodes (27): Props, StageConfig, contact, profile, projects, engagementModels, serviceAreas, serviceFaqs (+19 more)

### Community 6 - "hero-math.ts"
Cohesion: 0.14
Nodes (23): accumulateWeldedNormals(), add3(), buildBioluminescentMotes(), buildSignalManifold(), computeClosedFrames(), cross3(), DEFAULT_MANIFOLD_OPTIONS, DEFAULT_RING_SPECS (+15 more)

### Community 7 - "axis-drag.ts"
Cohesion: 0.06
Nodes (33): attachAxisDragControls(), finishPointer(), onPointerDown(), onPointerMove(), reanchorSingle(), syncDataset(), twoFingerAngle(), AttachAxisDragOptions (+25 more)

### Community 8 - "controls.ts"
Cohesion: 0.07
Nodes (26): AxisMode, attachDriveControls(), bindHoldButton(), up(), emitInput(), onBlur(), onCanvasPointerEnd(), onStickEnd() (+18 more)

### Community 9 - "scenery.ts"
Cohesion: 0.13
Nodes (18): buildBioluminescentMotes(), buildCoastalScenery(), buildNightClouds(), CloudNode, seededRand(), ARCHIPELAGO_MOTE_FRAG, ARCHIPELAGO_MOTE_VERT, SEA_FRAG (+10 more)

### Community 10 - "dependencies"
Cohesion: 0.10
Nodes (20): dependencies, class-variance-authority@^0.7.1, jolt-physics@^1.1.2, lucide-react@^0.462.0, @radix-ui/react-label@^2.1.0, @radix-ui/react-slot@^1.1.0, @radix-ui/react-switch@^1.1.0, @radix-ui/react-tabs@^1.1.0 (+12 more)

### Community 11 - "createDriveWorld"
Cohesion: 0.11
Nodes (13): clamp(), createCameraRig(), wrapRadians(), createDriveWorld(), buildSnapshot(), frame(), getDpr(), onContextRestored() (+5 more)

### Community 12 - "physics.ts"
Cohesion: 0.12
Nodes (27): BARREL_ROLL_DURATION, BOOST_MAX_SPEED, createInitialAircraft(), createInitialBuoys(), createInitialPatrolBoats(), createInitialRings(), createWorldState(), CRUISE_SPEED (+19 more)

### Community 13 - "createLandingSculpture"
Cohesion: 0.11
Nodes (17): computeParallaxTilt(), clampUnit(), createLandingSculpture(), abortedHandle(), animate(), applyPose(), applyRestingPose(), checkDisposed() (+9 more)

### Community 14 - "devDependencies"
Cohesion: 0.11
Nodes (19): devDependencies, @astrojs/check@^0.9.12, autoprefixer@^10.4.20, eslint@^9.9.0, postcss@^8.4.47, @types/node@^22.5.5, @types/react@^18.3.3, @types/react-dom@^18.3.0 (+11 more)

### Community 15 - "pages/index.astro"
Cohesion: 0.12
Nodes (16): curlQuotes(), slugOf(), splitLead(), [bioIntro, bioProblems, bioPhones, bioCraft, bioYears, bioOpen], filterTechs, focusgroupToolbar, github, heroSummary (+8 more)

### Community 16 - "components.json"
Cohesion: 0.12
Nodes (16): aliases, components, hooks, lib, ui, utils, rsc, $schema (+8 more)

### Community 17 - "audio.ts"
Cohesion: 0.18
Nodes (14): AudioCtxCtor, ARP_PATTERN_INDICES, ARP_VELOCITIES, ArpStepEvent, BARS_PER_CHORD, CHORD_PROGRESSION, clampNumber(), computeAerodynamicParams() (+6 more)

### Community 18 - "services.astro"
Cohesion: 0.15
Nodes (6): allProjects, github, linkedin, openNote, projectById, proofByEngagement

### Community 20 - "WorldState"
Cohesion: 0.29
Nodes (3): JoltFlightEngine, SceneryRig, WorldState

### Community 21 - "vfx.ts"
Cohesion: 0.20
Nodes (14): createRibbon(), createVolumetricVfx(), emitBurst(), spawnParticle(), updateRibbon(), RibbonBuffer, PARTICLE_FRAG, PARTICLE_VERT (+6 more)

### Community 22 - "landing/index.ts"
Cohesion: 0.21
Nodes (12): LandingPalette, RGB, activeCleanups, FALLBACK_PALETTE, initLandingHero(), cleanup(), mountSculpture(), onPageHide() (+4 more)

### Community 23 - "world.ts"
Cohesion: 0.10
Nodes (23): three, AircraftPbrMaps, AircraftRig, buildExtrudedWing(), buildGearStrut(), buildTurbineRotor(), createAircraftRig(), AxisAngles (+15 more)

### Community 24 - "createFlightAudio"
Cohesion: 0.24
Nodes (9): createFlightAudio(), runScheduler(), syncMasterGain(), unlockAndStart(), updateTelemetry(), resolveAudioContextCtor(), getArpEventForStep(), getChordForStep() (+1 more)

### Community 25 - "initCalendlyDialog"
Cohesion: 0.43
Nodes (6): initCalendlyDialog(), closeOpenNavDrawer(), loadFrameIfNeeded(), onDocumentClick(), onMessage(), openModal()

### Community 26 - "jolt-sim.ts"
Cohesion: 0.17
Nodes (14): jolt-physics, createJoltFlightEngine(), setAircraftRotation(), syncAircraftBody(), stepAircraftAerodynamics(), stepFlight(), stepMany(), applyWorldBounds() (+6 more)

### Community 27 - "book/index.astro"
Cohesion: 0.21
Nodes (10): dialogClosedBy, embedSrc, Props, Props, year, embedSrc, linkedin, buildCalendlyThemedUrl() (+2 more)

### Community 28 - "audio-voices.ts"
Cohesion: 0.32
Nodes (7): getRingChimeFrequencies(), getStationChordFrequencies(), midiToHz(), AudioVoiceTargets, connectPanned(), createEchoSend(), createFlightAudioVoices()

### Community 29 - "compilerOptions"
Cohesion: 0.17
Nodes (11): astro/tsconfigs/base, compilerOptions, baseUrl, jsx, jsxImportSource, paths, skipLibCheck, strict (+3 more)

### Community 31 - "structured-data.ts"
Cohesion: 0.23
Nodes (11): ARCHITECTURE_TOPICS, buildStructuredData(), DEFAULT_ALTERNATE_NAMES, buildAreaServedNodes(), buildFaqEntities(), buildProfessionalServiceNode(), buildServiceOffer(), normalizeBaseUrl() (+3 more)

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
Cohesion: 0.18
Nodes (10): clsx@^2.1.1, @recast-navigation/three@^0.44.0, tailwind-merge@^2.5.2, name, private, type, version, clsx (+2 more)

### Community 37 - "Base.astro"
Cohesion: 0.19
Nodes (5): Props, content, meLinks, Props, linkedin

### Community 38 - "ref_node_assert"
Cohesion: 0.16
Nodes (9): initPullUpReveals(), cleanup(), reveal(), scheduleSweep(), sweep(), shouldRevealRect(), FakeEl, makeEl() (+1 more)

### Community 39 - "Services & Consulting — Aadesh Gurav (Adesh Gurav)"
Cohesion: 0.18
Nodes (10): 1. Backend & Software Engineering, 2. AI Engineering & Applied LLM Systems, 3. Freelance Software & MVP Delivery, 4. Software & Architecture Consulting, Contact & Resume, Frequently Asked Questions, How I work, Services & Consulting — Aadesh Gurav (Adesh Gurav) (+2 more)

### Community 40 - "embed.ts"
Cohesion: 0.24
Nodes (7): buildCalendlyEmbedUrl(), CALENDLY_CONFIRMED_PATH, initInlineCalendlyEmbed(), onMessage(), isCalendlyOrigin(), isCalendlyScheduledEvent(), initPageChrome()

### Community 41 - "createWebGLFrameGuard"
Cohesion: 0.18
Nodes (5): createWebGLFrameGuard(), isSoftwareWebGL(), SchedulerWithYield, WebGLFrameGuard, yieldToMain()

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
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 337 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **12 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `three` connect `world.ts` to `track.ts`, `terrain.ts`, `hero-scene.ts`, `package.json`, `formations.ts`, `scenery.ts`, `dependencies`, `vfx.ts`, `jolt-sim.ts`?**
  _High betweenness centrality (0.294) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `createDriveWorld()` (e.g. with `sampleTerrainHeight()` and `frame()`) actually correct?**
  _`createDriveWorld()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **What connects `astro/tsconfigs/base`, `humans.txt team and stack credits`, `AlphaForge trading research (private)` to the rest of the system?**
  _15 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Admin.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07341772151898734 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Admin.tsx` to `dependencies`, `package.json`?**
  _High betweenness centrality (0.068) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `createStage()` (e.g. with `resize()` and `wake()`) actually correct?**
  _`createStage()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `track.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08377896613190731 - nodes in this community are weakly interconnected._