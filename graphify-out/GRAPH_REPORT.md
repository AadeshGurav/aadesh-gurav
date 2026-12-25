# Graph Report - agent-ad855ed366aebc6b1  (2026-12-26)

## Corpus Check
- 158 files · ~89,570 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: (none) 3, .woff2 3, .mdc 1)

## Summary
- 1212 nodes · 2588 edges · 70 communities (56 shown, 14 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 36 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `5698a5bd`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Admin.tsx
- axis-drag.ts
- scene.ts
- primitives.ts
- content/index.ts
- terrain.ts
- aircraft-mesh.ts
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
- WorkSection.astro
- sky-rings.ts
- initMobileNavDrawer
- audio-voices.ts
- client-work.ts
- compilerOptions
- audio-graph.ts
- world.ts
- attachDriveControls
- webgl-guard.ts
- eslint.config.js
- Aadesh Gurav (backend engineer)
- package.json
- What I build
- three
- pages/index.astro
- ai-systems.ts
- FlightAudio
- backend.ts
- Builder
- vfx.ts
- astro
- tailwindcss
- scripts
- Admin content editor at /admin
- LandingSculpture
- palette.ts
- Apple touch icon AG monogram
- postcss.config.js
- Placeholder image
- security.txt vulnerability contact
- Static deployment on Render
- ProjectVideo.astro
- initCalendlyDialog
- FlightAudioVoices
- createVolumetricVfx
- SiteHeader.astro
- abortedHandle
- SceneryRig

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
- `GET()` --calls--> `modifiedAt()`  [EXTRACTED]
  src/pages/sitemap.xml.ts → src/content/pages.ts
- `ControlsOptions` --references--> `DriveWorld`  [EXTRACTED]
  src/scripts/drive/controls.ts → src/scripts/drive/world.ts
- `FlightAudioGraph` --inherits--> `FlightAudioVoices`  [EXTRACTED]
  src/scripts/drive/audio-graph.ts → src/scripts/drive/audio-voices.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Portfolio projects listed in llms.txt** — public_llms_senderrr, public_llms_fastapi_foundation, public_llms_panchayat_tax_portal, public_llms_alphaforge, public_llms_polystore, public_llms_tiffin, public_llms_nebuladb [EXTRACTED 1.00]

## Communities (70 total, 14 thin omitted)

### Community 0 - "Admin.tsx"
Cohesion: 0.07
Nodes (55): class-variance-authority, lucide-react, react, Admin(), ADMIN_PASSWORD, esc(), generateProfileFile(), generateProjectsFile() (+47 more)

### Community 1 - "axis-drag.ts"
Cohesion: 0.06
Nodes (33): attachAxisDragControls(), finishPointer(), onPointerDown(), onPointerMove(), reanchorSingle(), syncDataset(), twoFingerAngle(), AttachAxisDragOptions (+25 more)

### Community 2 - "scene.ts"
Cohesion: 0.06
Nodes (35): clamp(), createBalloons(), FLOOR, Part, standAt(), init(), activate(), filter() (+27 more)

### Community 3 - "primitives.ts"
Cohesion: 0.21
Nodes (8): GROUPS, add(), arc(), mix(), Plane, POINTS, seeded(), ids

### Community 4 - "content/index.ts"
Cohesion: 0.05
Nodes (57): Props, CERTIFICATE_ISSUER, CERTIFICATES, EDUCATION, LANGUAGES_SPOKEN, Role, roleName(), ROLES (+49 more)

### Community 5 - "terrain.ts"
Cohesion: 0.07
Nodes (57): meshoptimizer@^1.3.0, meshoptimizer, FALLBACK_DRIVE_PALETTE, AircraftPbrMaps, buildDataTexture(), createAircraftPbrMaps(), createOceanNormalMap(), createTerrainPbrMaps() (+49 more)

### Community 6 - "aircraft-mesh.ts"
Cohesion: 0.17
Nodes (8): AircraftPbrMaps, AircraftRig, buildExtrudedWing(), buildGearStrut(), buildTurbineRotor(), createAircraftRig(), FlightStepEvents, VolumetricVfxRig

### Community 7 - "physics.ts"
Cohesion: 0.12
Nodes (22): jolt-physics, BARREL_ROLL_DURATION, BOOST_MAX_SPEED, createInitialAircraft(), createInitialBuoys(), createInitialPatrolBoats(), createInitialRings(), createWorldState() (+14 more)

### Community 8 - "scenery.ts"
Cohesion: 0.16
Nodes (15): ThreeDriveColors, buildBioluminescentMotes(), buildCoastalScenery(), buildNightClouds(), CloudNode, seededRand(), ARCHIPELAGO_MOTE_FRAG, ARCHIPELAGO_MOTE_VERT (+7 more)

### Community 9 - "page-chrome.ts"
Cohesion: 0.12
Nodes (19): dialogClosedBy, embedSrc, Props, Props, year, linkedin, embedSrc, linkedin (+11 more)

### Community 10 - "buildSignalManifold"
Cohesion: 0.28
Nodes (11): accumulateWeldedNormals(), add3(), buildSignalManifold(), computeClosedFrames(), cross3(), dot3(), length3(), normalize3() (+3 more)

### Community 11 - "createLandingSculpture"
Cohesion: 0.15
Nodes (15): clampUnit(), createLandingSculpture(), animate(), applyPose(), applyRestingPose(), checkDisposed(), dispose(), getDpr() (+7 more)

### Community 12 - "dependencies"
Cohesion: 0.10
Nodes (20): dependencies, class-variance-authority@^0.7.1, jolt-physics@^1.1.2, lucide-react@^0.462.0, @radix-ui/react-label@^2.1.0, @radix-ui/react-slot@^1.1.0, @radix-ui/react-switch@^1.1.0, @radix-ui/react-tabs@^1.1.0 (+12 more)

### Community 13 - "ArticlePage.astro"
Cohesion: 0.17
Nodes (12): linkedin, Props, study, caseMetrics, caseSections, CaseStudyMetric, CaseStudySection, polystoreMetrics (+4 more)

### Community 14 - "track.ts"
Cohesion: 0.13
Nodes (15): Props, BALLOON_COORDS, BalloonTargetSeed, LandformKind, LandformSpec, LANDMARKS, MAX_ALTITUDE, MIN_ALTITUDE (+7 more)

### Community 15 - "devDependencies"
Cohesion: 0.11
Nodes (19): devDependencies, @astrojs/check@^0.9.12, autoprefixer@^10.4.20, eslint@^9.9.0, postcss@^8.4.47, @types/node@^22.5.5, @types/react@^18.3.3, @types/react-dom@^18.3.0 (+11 more)

### Community 16 - "jolt-sim.ts"
Cohesion: 0.23
Nodes (8): JoltFlightEngine, BUOY_RESPAWN_TIME, COMBO_WINDOW, SEA_SKIM_HEIGHT, BuoyState, FlightInput, TerrainSampler, WorldState

### Community 17 - "components.json"
Cohesion: 0.12
Nodes (16): aliases, components, hooks, lib, ui, utils, rsc, $schema (+8 more)

### Community 18 - "services.astro"
Cohesion: 0.13
Nodes (8): allProjects, caseStudyByProject, github, linkedin, openNote, pageByProject, projectById, proofByEngagement

### Community 19 - "audio.ts"
Cohesion: 0.18
Nodes (14): AudioCtxCtor, ARP_PATTERN_INDICES, ARP_VELOCITIES, ArpStepEvent, BARS_PER_CHORD, CHORD_PROGRESSION, clampNumber(), computeAerodynamicParams() (+6 more)

### Community 20 - "recast-patrol.ts"
Cohesion: 0.15
Nodes (10): buildSeaChannelMesh(), CoastalPatrolController, computeLoopPath(), createCoastalPatrolController(), QUERY_HALF_EXTENTS, sampleFallbackTerrainHeight(), stepPatrolBoatsFallback(), PATROL_ROUTES (+2 more)

### Community 21 - "hero-scene.ts"
Cohesion: 0.26
Nodes (10): ABOUT_BASE_ROTATION, HERO_BASE_ROTATION, LandingSculptureOptions, RING_SPEEDS, MANIFOLD_FRAG, MANIFOLD_VERT, MOTE_FRAG, MOTE_VERT (+2 more)

### Community 22 - "pull-up.test.ts"
Cohesion: 0.18
Nodes (9): initPullUpReveals(), cleanup(), reveal(), scheduleSweep(), sweep(), shouldRevealRect(), FakeEl, makeEl() (+1 more)

### Community 23 - "open-source.ts"
Cohesion: 0.09
Nodes (20): alphaForge, autoBallooning, ragAssistant, gposr, senderrr, tiffin, BLOCK, CRYSTAL (+12 more)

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
Nodes (7): content, meLinks, Props, speculationRules, study, linkedin, linkedin

### Community 29 - "hero-math.ts"
Cohesion: 0.15
Nodes (18): ABOUT_MANIFOLD_OPTIONS, ABOUT_MOTE_COUNT, ABOUT_MOTE_SEED, ABOUT_RING_SPECS, buildBioluminescentMotes(), buildTelemetryRings(), computeParallaxTilt(), DEFAULT_MANIFOLD_OPTIONS (+10 more)

### Community 30 - "WorkSection.astro"
Cohesion: 0.16
Nodes (8): Props, GROUPS, listed, Props, sentences(), curlQuotes(), rich(), drawings

### Community 31 - "sky-rings.ts"
Cohesion: 0.16
Nodes (7): CameraRig, buildSkyRingsAndStreaks(), RingVisual, seeded(), SkyRingsRig, AircraftState, SkyRingState

### Community 32 - "initMobileNavDrawer"
Cohesion: 0.20
Nodes (8): initMobileNavDrawer(), closeDrawer(), onCloseClick(), onDrawerCancel(), onDrawerClick(), onOpenClick(), onSheetClick(), openDrawer()

### Community 33 - "audio-voices.ts"
Cohesion: 0.32
Nodes (7): getRingChimeFrequencies(), getStationChordFrequencies(), midiToHz(), AudioVoiceTargets, connectPanned(), createEchoSend(), createFlightAudioVoices()

### Community 34 - "client-work.ts"
Cohesion: 0.14
Nodes (14): coupon, HOMES, ledger, phone(), receipt, scanner, sender, [TIN_R, TIN_H] (+6 more)

### Community 35 - "compilerOptions"
Cohesion: 0.17
Nodes (11): astro/tsconfigs/base, compilerOptions, baseUrl, jsx, jsxImportSource, paths, skipLibCheck, strict (+3 more)

### Community 36 - "audio-graph.ts"
Cohesion: 0.20
Nodes (5): buildFlightAudioGraph(), createPinkNoiseBuffer(), FlightAudioGraph, AerodynamicAudioParams, STEP_DURATION_SEC

### Community 37 - "world.ts"
Cohesion: 0.10
Nodes (10): AxisMode, ControlsOptions, DriveControls, FLIGHT_KEY_CODES, ZERO_INPUT, DriveCallbacks, DriveSnapshot, DriveWorld (+2 more)

### Community 38 - "attachDriveControls"
Cohesion: 0.14
Nodes (19): attachDriveControls(), bindHoldButton(), up(), emitInput(), onBlur(), onCanvasPointerEnd(), onStickEnd(), pairAngle() (+11 more)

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
Cohesion: 0.18
Nodes (10): clsx@^2.1.1, @recast-navigation/three@^0.44.0, tailwind-merge@^2.5.2, name, private, type, version, clsx (+2 more)

### Community 43 - "What I build"
Cohesion: 0.22
Nodes (8): 1. Applied AI & LLM Engineering, 2. Python Backend & Distributed Systems, 3. AI Reliability & Architecture Consulting, 4. End-to-End Product & Field MVP Delivery, Contact & Resume, Engagement Models & Availability, Services & Consulting — Aadesh Gurav (Adesh Gurav), What I build

### Community 44 - "three"
Cohesion: 0.23
Nodes (6): three, AxisAngles, clamp(), createCameraRig(), DEFAULT_DRAG, wrapRadians()

### Community 45 - "pages/index.astro"
Cohesion: 0.15
Nodes (8): Props, principles, [bioIntro, bioProblems, bioPhones, bioCraft, bioYears, bioOpen], github, heroSummary, instagram, linkedin, usedTechs

### Community 46 - "ai-systems.ts"
Cohesion: 0.14
Nodes (13): balloon(), deck, DIMENSIONS, GATES, LAYERS, report, ring(), screen (+5 more)

### Community 48 - "backend.ts"
Cohesion: 0.15
Nodes (14): page(), clockApp, face(), gear(), GROUPS_X, on(), PARTS, plmLite (+6 more)

### Community 49 - "Builder"
Cohesion: 0.24
Nodes (8): disc(), buildFormation(), hill(), home(), palm(), qr(), Builder, lit()

### Community 50 - "vfx.ts"
Cohesion: 0.33
Nodes (9): RibbonBuffer, PARTICLE_FRAG, PARTICLE_VERT, PLUME_FRAG, PLUME_VERT, RIBBON_FRAG, RIBBON_VERT, SHOCK_FRAG (+1 more)

### Community 51 - "astro"
Cohesion: 0.40
Nodes (4): astro@^7.5.0, @astrojs/react@^7.1.10, astro, @astrojs/react

### Community 52 - "tailwindcss"
Cohesion: 0.40
Nodes (4): tailwindcss-animate@^1.0.7, tailwindcss@^3.4.11, tailwindcss, tailwindcss-animate

### Community 53 - "scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, lint, preview

### Community 56 - "palette.ts"
Cohesion: 0.33
Nodes (5): DrivePalette, readDrivePalette(), RGB, toLinear(), toThreeColors()

### Community 62 - "ProjectVideo.astro"
Cohesion: 0.28
Nodes (5): Props, DemoVideo, Testimonial, testimonials, videos

### Community 64 - "initCalendlyDialog"
Cohesion: 0.53
Nodes (5): initCalendlyDialog(), closeOpenNavDrawer(), loadFrameIfNeeded(), onDocumentClick(), openModal()

### Community 66 - "createVolumetricVfx"
Cohesion: 0.48
Nodes (5): createRibbon(), createVolumetricVfx(), emitBurst(), spawnParticle(), updateRibbon()

## Knowledge Gaps
- **15 isolated node(s):** `astro/tsconfigs/base`, `humans.txt team and stack credits`, `AlphaForge trading research (private)`, `FastAPI foundation template`, `NebulaDB Rust database` (+10 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 414 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **14 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `three` connect `three` to `scene.ts`, `terrain.ts`, `aircraft-mesh.ts`, `world.ts`, `scenery.ts`, `package.json`, `dependencies`, `jolt-sim.ts`, `vfx.ts`, `recast-patrol.ts`, `hero-scene.ts`, `palette.ts`, `sky-rings.ts`?**
  _High betweenness centrality (0.275) - this node is a cross-community bridge._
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
- **Why does `initMobileNavDrawer()` connect `initMobileNavDrawer` to `page-chrome.ts`?**
  _High betweenness centrality (0.047) - this node is a cross-community bridge._