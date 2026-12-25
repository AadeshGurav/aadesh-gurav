# Graph Report - agent-a765946e8d6e08418  (2026-12-26)

## Corpus Check
- 152 files · ~87,027 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: (none) 3, .woff2 3, .mdc 1)

## Summary
- 1200 nodes · 2558 edges · 69 communities (54 shown, 15 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 36 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `47fb5e9d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Admin.tsx
- axis-drag.ts
- init
- primitives.ts
- content/index.ts
- world.ts
- vfx.ts
- physics.ts
- scenery.ts
- page-chrome.ts
- buildSignalManifold
- createLandingSculpture
- dependencies
- ArticlePage.astro
- track.ts
- devDependencies
- jolt-sim.ts
- components.json
- services.astro
- audio.ts
- recast-patrol.ts
- hero-scene.ts
- pull-up.test.ts
- open-source.ts
- audio.test.ts
- stepFlight
- landing/index.ts
- createFlightAudio
- Base.astro
- hero-math.ts
- pages/index.astro
- sky-rings.ts
- initMobileNavDrawer
- audio-voices.ts
- client-work.ts
- compilerOptions
- audio-graph.ts
- controls.ts
- attachDriveControls
- webgl-guard.ts
- eslint.config.js
- Aadesh Gurav (backend engineer)
- package.json
- What I build
- camera-rig.ts
- createStage
- ai-systems.ts
- FlightAudio
- backend.ts
- Builder
- initCoastalDrive
- astro
- tailwindcss
- scripts
- Admin content editor at /admin
- LandingSculpture
- DriveWorld
- Apple touch icon AG monogram
- postcss.config.js
- Placeholder image
- security.txt vulnerability contact
- Static deployment on Render
- ProjectVideo.astro
- initCalendlyDialog
- FlightAudioVoices
- CameraRig
- SiteHeader.astro
- abortedHandle

## God Nodes (most connected - your core abstractions)
1. `createDriveWorld()` - 29 edges
2. `createLandingSculpture()` - 28 edges
3. `createAxisDragController()` - 23 edges
4. `cn()` - 22 edges
5. `createStage()` - 20 edges
6. `createFlightAudio()` - 19 edges
7. `three` - 19 edges
8. `AxisDragController` - 17 edges
9. `toast()` - 15 edges
10. `initMobileNavDrawer()` - 15 edges

## Surprising Connections (you probably didn't know these)
- `Open Graph share card: exactly-once messaging hero, 4+ years` --references--> `Aadesh Gurav (backend engineer)`  [INFERRED]
  public/og-image.png → public/llms.txt
- `robots.txt disallows /admin` --rationale_for--> `Admin content editor at /admin`  [INFERRED]
  public/robots.txt → README.md
- `ControlsOptions` --references--> `DriveWorld`  [EXTRACTED]
  src/scripts/drive/controls.ts → src/scripts/drive/world.ts
- `onMessage()` --calls--> `isCalendlyScheduledEvent()`  [EXTRACTED]
  src/scripts/calendly/dialog.ts → src/scripts/calendly/embed.ts
- `sentences()` --calls--> `curlQuotes()`  [EXTRACTED]
  src/components/WorkSection.astro → src/lib/typography.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Portfolio projects listed in llms.txt** — public_llms_senderrr, public_llms_fastapi_foundation, public_llms_panchayat_tax_portal, public_llms_alphaforge, public_llms_polystore, public_llms_tiffin, public_llms_nebuladb [EXTRACTED 1.00]

## Communities (69 total, 15 thin omitted)

### Community 0 - "Admin.tsx"
Cohesion: 0.07
Nodes (55): class-variance-authority, lucide-react, react, Admin(), ADMIN_PASSWORD, esc(), generateProfileFile(), generateProjectsFile() (+47 more)

### Community 1 - "axis-drag.ts"
Cohesion: 0.06
Nodes (33): attachAxisDragControls(), finishPointer(), onPointerDown(), onPointerMove(), reanchorSingle(), syncDataset(), twoFingerAngle(), AttachAxisDragOptions (+25 more)

### Community 2 - "init"
Cohesion: 0.14
Nodes (15): init(), activate(), filter(), follow(), load(), openTarget(), q(), settle() (+7 more)

### Community 3 - "primitives.ts"
Cohesion: 0.13
Nodes (12): clamp(), createBalloons(), GROUPS, drawings, FLOOR, Formation, Part, Plane (+4 more)

### Community 4 - "content/index.ts"
Cohesion: 0.06
Nodes (52): Props, CERTIFICATE_ISSUER, CERTIFICATES, EDUCATION, LANGUAGES_SPOKEN, Role, roleName(), ROLES (+44 more)

### Community 5 - "world.ts"
Cohesion: 0.06
Nodes (65): meshoptimizer, three, DrivePalette, FALLBACK_DRIVE_PALETTE, readDrivePalette(), RGB, toLinear(), toThreeColors() (+57 more)

### Community 6 - "vfx.ts"
Cohesion: 0.11
Nodes (21): AircraftPbrMaps, AircraftRig, buildExtrudedWing(), buildGearStrut(), buildTurbineRotor(), createAircraftRig(), createRibbon(), createVolumetricVfx() (+13 more)

### Community 7 - "physics.ts"
Cohesion: 0.12
Nodes (25): BARREL_ROLL_DURATION, BOOST_MAX_SPEED, createInitialAircraft(), createInitialBuoys(), createInitialPatrolBoats(), createInitialRings(), createWorldState(), CRUISE_SPEED (+17 more)

### Community 8 - "scenery.ts"
Cohesion: 0.14
Nodes (15): ThreeDriveColors, buildBioluminescentMotes(), buildCoastalScenery(), buildNightClouds(), CloudNode, SceneryRig, seededRand(), ARCHIPELAGO_MOTE_FRAG (+7 more)

### Community 9 - "page-chrome.ts"
Cohesion: 0.13
Nodes (18): dialogClosedBy, embedSrc, Props, Props, year, linkedin, embedSrc, linkedin (+10 more)

### Community 10 - "buildSignalManifold"
Cohesion: 0.28
Nodes (11): accumulateWeldedNormals(), add3(), buildSignalManifold(), computeClosedFrames(), cross3(), dot3(), length3(), normalize3() (+3 more)

### Community 11 - "createLandingSculpture"
Cohesion: 0.15
Nodes (15): clampUnit(), createLandingSculpture(), animate(), applyPose(), applyRestingPose(), checkDisposed(), dispose(), getDpr() (+7 more)

### Community 12 - "dependencies"
Cohesion: 0.10
Nodes (20): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, jolt-physics@^1.1.2, lucide-react@^0.462.0, meshoptimizer@^1.3.0, @radix-ui/react-switch@^1.1.0, @radix-ui/react-tabs@^1.1.0 (+12 more)

### Community 13 - "ArticlePage.astro"
Cohesion: 0.17
Nodes (12): linkedin, Props, publishedLabel, caseMetrics, caseSections, CaseStudyMetric, CaseStudySection, polystoreMetrics (+4 more)

### Community 14 - "track.ts"
Cohesion: 0.13
Nodes (13): Props, BALLOON_COORDS, BalloonTargetSeed, LandformKind, LandformSpec, PatrolRouteSeed, RING_SEEDS, SEA_SKIM_HEIGHT (+5 more)

### Community 15 - "devDependencies"
Cohesion: 0.11
Nodes (19): devDependencies, @astrojs/check@^0.9.12, autoprefixer@^10.4.20, eslint@^9.9.0, postcss@^8.4.47, @types/node@^22.5.5, @types/react@^18.3.3, @types/react-dom@^18.3.0 (+11 more)

### Community 16 - "jolt-sim.ts"
Cohesion: 0.27
Nodes (7): JoltFlightEngine, AircraftState, BuoyState, FlightInput, FlightStepEvents, TerrainSampler, WorldState

### Community 17 - "components.json"
Cohesion: 0.12
Nodes (16): aliases, components, hooks, lib, ui, utils, rsc, $schema (+8 more)

### Community 18 - "services.astro"
Cohesion: 0.14
Nodes (7): allProjects, caseStudyByProject, github, linkedin, openNote, projectById, proofByEngagement

### Community 19 - "audio.ts"
Cohesion: 0.18
Nodes (14): AudioCtxCtor, ARP_PATTERN_INDICES, ARP_VELOCITIES, ArpStepEvent, BARS_PER_CHORD, CHORD_PROGRESSION, clampNumber(), computeAerodynamicParams() (+6 more)

### Community 20 - "recast-patrol.ts"
Cohesion: 0.13
Nodes (12): buildSeaChannelMesh(), CoastalPatrolController, computeLoopPath(), createCoastalPatrolController(), QUERY_HALF_EXTENTS, sampleFallbackTerrainHeight(), stepPatrolBoatsFallback(), PATROL_ROUTES (+4 more)

### Community 21 - "hero-scene.ts"
Cohesion: 0.26
Nodes (10): ABOUT_BASE_ROTATION, HERO_BASE_ROTATION, LandingSculptureOptions, RING_SPEEDS, MANIFOLD_FRAG, MANIFOLD_VERT, MOTE_FRAG, MOTE_VERT (+2 more)

### Community 22 - "pull-up.test.ts"
Cohesion: 0.18
Nodes (9): initPullUpReveals(), cleanup(), reveal(), scheduleSweep(), sweep(), shouldRevealRect(), FakeEl, makeEl() (+1 more)

### Community 23 - "open-source.ts"
Cohesion: 0.09
Nodes (22): alphaForge, autoBallooning, ragAssistant, gposr, senderrr, tiffin, BLOCK, CRYSTAL (+14 more)

### Community 25 - "stepFlight"
Cohesion: 0.23
Nodes (11): createJoltFlightEngine(), setAircraftRotation(), syncAircraftBody(), stepAircraftAerodynamics(), stepFlight(), stepMany(), applyWorldBounds(), clamp() (+3 more)

### Community 26 - "landing/index.ts"
Cohesion: 0.18
Nodes (15): LandingPalette, RGB, SculptureVariant, activeCleanups, FALLBACK_PALETTE, initLandingHero(), mountSculptureTarget(), cleanup() (+7 more)

### Community 27 - "createFlightAudio"
Cohesion: 0.24
Nodes (9): createFlightAudio(), runScheduler(), syncMasterGain(), unlockAndStart(), updateTelemetry(), resolveAudioContextCtor(), getArpEventForStep(), getChordForStep() (+1 more)

### Community 28 - "Base.astro"
Cohesion: 0.13
Nodes (9): Props, content, meLinks, Props, speculationRules, study, StructuredDataPage, linkedin (+1 more)

### Community 29 - "hero-math.ts"
Cohesion: 0.15
Nodes (18): ABOUT_MANIFOLD_OPTIONS, ABOUT_MOTE_COUNT, ABOUT_MOTE_SEED, ABOUT_RING_SPECS, buildBioluminescentMotes(), buildTelemetryRings(), computeParallaxTilt(), DEFAULT_MANIFOLD_OPTIONS (+10 more)

### Community 30 - "pages/index.astro"
Cohesion: 0.11
Nodes (14): Props, principles, GROUPS, listed, Props, sentences(), curlQuotes(), [bioIntro, bioProblems, bioPhones, bioCraft, bioYears, bioOpen] (+6 more)

### Community 31 - "sky-rings.ts"
Cohesion: 0.32
Nodes (5): buildSkyRingsAndStreaks(), RingVisual, seeded(), SkyRingsRig, SkyRingState

### Community 32 - "initMobileNavDrawer"
Cohesion: 0.20
Nodes (8): initMobileNavDrawer(), closeDrawer(), onCloseClick(), onDrawerCancel(), onDrawerClick(), onOpenClick(), onSheetClick(), openDrawer()

### Community 33 - "audio-voices.ts"
Cohesion: 0.32
Nodes (7): getRingChimeFrequencies(), getStationChordFrequencies(), midiToHz(), AudioVoiceTargets, connectPanned(), createEchoSend(), createFlightAudioVoices()

### Community 34 - "client-work.ts"
Cohesion: 0.13
Nodes (17): coupon, hill(), home(), HOMES, ledger, palm(), phone(), receipt (+9 more)

### Community 35 - "compilerOptions"
Cohesion: 0.17
Nodes (11): astro/tsconfigs/base, compilerOptions, baseUrl, jsx, jsxImportSource, paths, skipLibCheck, strict (+3 more)

### Community 36 - "audio-graph.ts"
Cohesion: 0.20
Nodes (5): buildFlightAudioGraph(), createPinkNoiseBuffer(), FlightAudioGraph, AerodynamicAudioParams, STEP_DURATION_SEC

### Community 37 - "controls.ts"
Cohesion: 0.16
Nodes (8): AxisMode, clampAxis(), ControlsOptions, DriveControls, FLIGHT_KEY_CODES, isEditableTarget(), ZERO_INPUT, DriveSnapshot

### Community 38 - "attachDriveControls"
Cohesion: 0.27
Nodes (9): attachDriveControls(), bindHoldButton(), up(), emitInput(), onBlur(), onCanvasPointerEnd(), onStickEnd(), pairAngle() (+1 more)

### Community 39 - "webgl-guard.ts"
Cohesion: 0.14
Nodes (7): createWebGLFrameGuard(), gpuFinished(), isSoftwareWebGL(), SchedulerWithYield, [UNSIGNALED, SIGNALED], WebGLFrameGuard, yieldToMain()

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

### Community 44 - "camera-rig.ts"
Cohesion: 0.25
Nodes (5): AxisAngles, clamp(), createCameraRig(), DEFAULT_DRAG, wrapRadians()

### Community 45 - "createStage"
Cohesion: 0.20
Nodes (14): standAt(), createStage(), aim(), currentPart(), formationOf(), frame(), render(), resize() (+6 more)

### Community 46 - "ai-systems.ts"
Cohesion: 0.14
Nodes (13): balloon(), deck, DIMENSIONS, GATES, LAYERS, report, ring(), screen (+5 more)

### Community 48 - "backend.ts"
Cohesion: 0.15
Nodes (14): page(), clockApp, face(), gear(), GROUPS_X, on(), PARTS, plmLite (+6 more)

### Community 49 - "Builder"
Cohesion: 0.24
Nodes (6): disc(), buildFormation(), qr(), Builder, lit(), seeded()

### Community 50 - "initCoastalDrive"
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

### Community 62 - "ProjectVideo.astro"
Cohesion: 0.28
Nodes (5): Props, DemoVideo, Testimonial, testimonials, videos

### Community 64 - "initCalendlyDialog"
Cohesion: 0.43
Nodes (6): initCalendlyDialog(), closeOpenNavDrawer(), loadFrameIfNeeded(), onDocumentClick(), onMessage(), openModal()

## Knowledge Gaps
- **15 isolated node(s):** `astro/tsconfigs/base`, `humans.txt team and stack credits`, `AlphaForge trading research (private)`, `FastAPI foundation template`, `NebulaDB Rust database` (+10 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 409 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `three` connect `world.ts` to `primitives.ts`, `vfx.ts`, `scenery.ts`, `package.json`, `dependencies`, `camera-rig.ts`, `jolt-sim.ts`, `recast-patrol.ts`, `hero-scene.ts`, `sky-rings.ts`?**
  _High betweenness centrality (0.277) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `createDriveWorld()` (e.g. with `sampleTerrainHeight()` and `frame()`) actually correct?**
  _`createDriveWorld()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **What connects `astro/tsconfigs/base`, `humans.txt team and stack credits`, `AlphaForge trading research (private)` to the rest of the system?**
  _15 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Admin.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07341772151898734 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Admin.tsx` to `package.json`, `dependencies`?**
  _High betweenness centrality (0.050) - this node is a cross-community bridge._
- **Should `axis-drag.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.0636523266022827 - nodes in this community are weakly interconnected._
- **Why does `createLandingSculpture()` connect `createLandingSculpture` to `axis-drag.ts`, `abortedHandle`, `webgl-guard.ts`, `buildSignalManifold`, `hero-scene.ts`, `hero-math.ts`?**
  _High betweenness centrality (0.037) - this node is a cross-community bridge._