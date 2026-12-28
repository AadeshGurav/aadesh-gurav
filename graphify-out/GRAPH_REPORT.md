# Graph Report - elkhorn  (2026-12-28)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 1959 nodes · 4147 edges · 114 communities (90 shown, 24 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 66 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `649d4e6c`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- coast.ts
- axis-drag.ts
- init
- Toast notification UI
- Formations math and tests
- terrain.ts
- Admin.tsx
- drive/physics.ts
- Dev tooling and linting
- Astro layouts and pages
- TypeScript configuration
- Portfolio projects and profile
- dependencies
- ArticlePage.astro
- createChart
- Placeholder asset
- content/index.ts
- components.json
- startRaid
- audio.ts
- track.ts
- hero-scene.ts
- flight/physics.ts
- primitives.ts
- audio.test.ts
- jolt-sim.ts
- landing/index.ts
- createFlightAudio
- Page.astro
- world.ts
- createGame
- drive/types.ts
- three
- audio-voices.ts
- client-work.ts
- compilerOptions
- audio-graph.ts
- drive/controls.ts
- attachDriveControls
- ref_node_assert
- eslint.config.js
- Aadesh Gurav (backend engineer)
- package.json
- Services and consulting with Aadesh Gurav
- camera-rig.ts
- WorkSection.astro
- createBalloons
- FlightAudio
- createFlightCamera
- Builder
- vfx.ts
- town-data.ts
- tailwindcss
- scripts
- Admin content editor at /admin
- LandingSculpture
- advanced.ts
- Apple touch icon AG monogram
- postcss.config.js
- Placeholder image
- security.txt vulnerability contact
- Static deployment on Render
- terrain-noise.ts
- pathlib
- createRoar
- pbr-textures.ts
- land-shader.ts
- grove.ts
- startFlightPage
- WorldState
- createDriveWorld
- landmarks.ts
- @astrojs/react
- bake.py
- FlightState
- jet.ts
- flight.ts
- game.ts
- createStage
- createHud
- photos.py
- numpy
- flight.test.ts
- map-data.ts
- GameOptions
- chart.ts
- fetch.py
- ground.py
- rain.ts
- metadata.test.ts
- attachControls
- createDebris
- trees.cjs
- MockAudioContext
- weather.ts
- initCoastalDrive
- DriveWorld
- layer
- initMobileNavDrawer
- flight/index.ts
- CalendlyDialog.astro
- pages.ts
- pull-up.test.ts
- Newsroom.astro
- initInlineCalendlyEmbed
- FlightAudioVoices
- initCalendlyDialog
- drive/index.ts
- setupDom
- CameraRig
- MobileNavDrawer.astro
- WebGLFrameGuard
- createRubble
- PracticeSection.astro

## God Nodes (most connected - your core abstractions)
1. `three` - 46 edges
2. `createGame()` - 44 edges
3. `startRaid()` - 29 edges
4. `createDriveWorld()` - 29 edges
5. `createLandingSculpture()` - 28 edges
6. `createChart()` - 25 edges
7. `startFlightPage()` - 24 edges
8. `createAxisDragController()` - 23 edges
9. `createFlightAudio()` - 22 edges
10. `cn()` - 22 edges

## Surprising Connections (you probably didn't know these)
- `Open Graph share card: exactly-once messaging hero, 4+ years` --references--> `Aadesh Gurav (backend engineer)`  [INFERRED]
  public/og-image.png → public/llms.txt
- `robots.txt disallows /admin` --rationale_for--> `Admin content editor at /admin`  [INFERRED]
  public/robots.txt → README.md
- `ControlsOptions` --references--> `DriveWorld`  [EXTRACTED]
  src/scripts/drive/controls.ts → src/scripts/drive/world.ts
- `beside()` --calls--> `placeOn()`  [EXTRACTED]
  src/scripts/flight/roadside.ts → src/scripts/flight/roads.ts
- `createDriveWorld()` --indirect_call--> `sampleTerrainHeight()`  [INFERRED]
  src/scripts/drive/world.ts → src/scripts/drive/terrain.ts

## Import Cycles
- 2-file cycle: `src/scripts/flight/roads.ts -> src/scripts/flight/roadside.ts -> src/scripts/flight/roads.ts`

## Hyperedges (group relationships)
- **Portfolio projects listed in llms.txt** — public_llms_senderrr, public_llms_fastapi_foundation, public_llms_panchayat_tax_portal, public_llms_alphaforge, public_llms_tiffin, public_llms_nebuladb [EXTRACTED 1.00]

## Communities (114 total, 24 thin omitted)

### Community 0 - "coast.ts"
Cohesion: 0.24
Nodes (12): close(), grow(), inView(), load(), open(), reset(), settled(), Box (+4 more)

### Community 1 - "axis-drag.ts"
Cohesion: 0.06
Nodes (33): attachAxisDragControls(), finishPointer(), onPointerDown(), onPointerMove(), reanchorSingle(), syncDataset(), twoFingerAngle(), AttachAxisDragOptions (+25 more)

### Community 2 - "init"
Cohesion: 0.31
Nodes (11): init(), activate(), filter(), follow(), load(), openTarget(), q(), settle() (+3 more)

### Community 3 - "Toast notification UI"
Cohesion: 0.15
Nodes (8): FLOOR, stageEl, margin(), RGB, Stage, StagePalette, pointFragment, pointVertex

### Community 4 - "Formations math and tests"
Cohesion: 0.13
Nodes (22): roleName(), meLinks, Props, speculationRules, study, ARCHITECTURE_TOPICS, BACKGROUND, buildStructuredData() (+14 more)

### Community 5 - "terrain.ts"
Cohesion: 0.12
Nodes (22): meshoptimizer, FALLBACK_DRIVE_PALETTE, TerrainPbrMaps, buildTerrainHeightfield(), buildTerrainMeshBundle(), C_BASALT, C_LATERITE_DARK, C_LATERITE_WARM (+14 more)

### Community 6 - "Admin.tsx"
Cohesion: 0.07
Nodes (55): class-variance-authority, lucide-react, react, Admin(), ADMIN_PASSWORD, esc(), generateProfileFile(), generateProjectsFile() (+47 more)

### Community 7 - "drive/physics.ts"
Cohesion: 0.12
Nodes (27): BARREL_ROLL_DURATION, BOOST_MAX_SPEED, createInitialAircraft(), createInitialBuoys(), createInitialPatrolBoats(), createInitialRings(), createWorldState(), CRUISE_SPEED (+19 more)

### Community 8 - "Dev tooling and linting"
Cohesion: 0.16
Nodes (16): ThreeDriveColors, buildBioluminescentMotes(), buildNightClouds(), CloudNode, seededRand(), ARCHIPELAGO_MOTE_FRAG, ARCHIPELAGO_MOTE_VERT, SEA_FRAG (+8 more)

### Community 9 - "Astro layouts and pages"
Cohesion: 0.24
Nodes (10): onMessage(), buildCalendlyEmbedUrl(), buildPaperThemedUrl(), CALENDLY_CONFIRMED_PATH, calendlyHeight(), currentEmbedUrl(), onMessage(), isCalendlyOrigin() (+2 more)

### Community 10 - "TypeScript configuration"
Cohesion: 0.16
Nodes (22): accumulateWeldedNormals(), add3(), buildBioluminescentMotes(), buildSignalManifold(), computeClosedFrames(), computeParallaxTilt(), cross3(), DEFAULT_MANIFOLD_OPTIONS (+14 more)

### Community 11 - "Portfolio projects and profile"
Cohesion: 0.12
Nodes (16): clampUnit(), createLandingSculpture(), abortedHandle(), animate(), applyPose(), applyRestingPose(), checkDisposed(), dispose() (+8 more)

### Community 12 - "dependencies"
Cohesion: 0.10
Nodes (20): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, jolt-physics@^1.1.2, lucide-react@^0.462.0, meshoptimizer@^1.3.0, @radix-ui/react-slot@^1.1.0, @radix-ui/react-switch@^1.1.0 (+12 more)

### Community 13 - "ArticlePage.astro"
Cohesion: 0.12
Nodes (13): Props, study, Props, DemoVideo, Testimonial, testimonials, videos, senderrrMetrics (+5 more)

### Community 14 - "createChart"
Cohesion: 0.18
Nodes (19): bearing(), createChart(), arrow(), dot(), drawMini(), drawSheet(), find(), ground() (+11 more)

### Community 15 - "Placeholder asset"
Cohesion: 0.11
Nodes (19): devDependencies, @astrojs/check@^0.9.12, autoprefixer@^10.4.20, eslint@^9.9.0, postcss@^8.4.47, @types/node@^22.5.5, @types/react@^18.3.3, @types/react-dom@^18.3.0 (+11 more)

### Community 16 - "content/index.ts"
Cohesion: 0.13
Nodes (24): Props, contact, allProjects, profile, projects, engagementModels, serviceAreas, serviceFaqs (+16 more)

### Community 17 - "components.json"
Cohesion: 0.12
Nodes (16): aliases, components, hooks, lib, ui, utils, rsc, $schema (+8 more)

### Community 18 - "startRaid"
Cohesion: 0.08
Nodes (46): Character, CREW, draw(), KID, LOOKOUT, begin(), findParts(), findText() (+38 more)

### Community 19 - "audio.ts"
Cohesion: 0.21
Nodes (11): AudioCtxCtor, ARP_PATTERN_INDICES, ARP_VELOCITIES, ArpStepEvent, BARS_PER_CHORD, FlightAudioTelemetry, RING_PENTATONIC_MIDI, RingChimeFrequencies (+3 more)

### Community 20 - "track.ts"
Cohesion: 0.08
Nodes (23): Props, buildSeaChannelMesh(), CoastalPatrolController, computeLoopPath(), createCoastalPatrolController(), QUERY_HALF_EXTENTS, COMBO_WINDOW, stepPatrolBoatsFallback() (+15 more)

### Community 21 - "hero-scene.ts"
Cohesion: 0.16
Nodes (17): ABOUT_BASE_ROTATION, ABOUT_MANIFOLD_OPTIONS, ABOUT_MOTE_COUNT, ABOUT_MOTE_SEED, ABOUT_RING_SPECS, buildTelemetryRings(), ManifoldOptions, RingSpec (+9 more)

### Community 22 - "flight/physics.ts"
Cohesion: 0.09
Nodes (20): arm, back, Body, corner, ease(), gustAt(), impulse, point (+12 more)

### Community 23 - "primitives.ts"
Cohesion: 0.10
Nodes (24): deck, GATES, LAYERS, page(), ring(), screen, BLOCK, CRYSTAL (+16 more)

### Community 25 - "jolt-sim.ts"
Cohesion: 0.24
Nodes (11): createJoltFlightEngine(), setAircraftRotation(), syncAircraftBody(), stepAircraftAerodynamics(), stepFlight(), stepMany(), applyWorldBounds(), clamp() (+3 more)

### Community 26 - "landing/index.ts"
Cohesion: 0.18
Nodes (15): LandingPalette, RGB, SculptureVariant, activeCleanups, FALLBACK_PALETTE, initLandingHero(), mountSculptureTarget(), cleanup() (+7 more)

### Community 27 - "createFlightAudio"
Cohesion: 0.20
Nodes (11): createFlightAudio(), runScheduler(), syncMasterGain(), unlockAndStart(), updateTelemetry(), resolveAudioContextCtor(), clampNumber(), computeAerodynamicParams() (+3 more)

### Community 28 - "Page.astro"
Cohesion: 0.07
Nodes (12): years, profiles, ways, smears, banner, steps, content, read() (+4 more)

### Community 29 - "world.ts"
Cohesion: 0.18
Nodes (9): DrivePalette, readDrivePalette(), RGB, toLinear(), toThreeColors(), disposePbrTextureSet(), DriveCallbacks, createTwilightEnvironment() (+1 more)

### Community 30 - "createGame"
Cohesion: 0.13
Nodes (19): copyPhotos(), createGame(), breakGlass(), collide(), draw(), floor(), ground(), resize() (+11 more)

### Community 31 - "drive/types.ts"
Cohesion: 0.12
Nodes (14): AircraftPbrMaps, AircraftRig, buildExtrudedWing(), buildGearStrut(), buildTurbineRotor(), createAircraftRig(), buildSkyRingsAndStreaks(), RingVisual (+6 more)

### Community 32 - "three"
Cohesion: 0.07
Nodes (38): three, AIR_GLSL, CLOUD_GLSL, LIGHT_GLSL, bridgeGeometry(), createRoads(), deckAt(), GAP (+30 more)

### Community 33 - "audio-voices.ts"
Cohesion: 0.32
Nodes (7): getRingChimeFrequencies(), getStationChordFrequencies(), midiToHz(), AudioVoiceTargets, connectPanned(), createEchoSend(), createFlightAudioVoices()

### Community 34 - "client-work.ts"
Cohesion: 0.09
Nodes (20): alphaForge, ragAssistant, coupon, gposr, GROUPS, HOMES, ledger, receipt (+12 more)

### Community 35 - "compilerOptions"
Cohesion: 0.17
Nodes (11): astro/tsconfigs/base, compilerOptions, baseUrl, jsx, jsxImportSource, paths, skipLibCheck, strict (+3 more)

### Community 36 - "audio-graph.ts"
Cohesion: 0.20
Nodes (5): buildFlightAudioGraph(), createPinkNoiseBuffer(), FlightAudioGraph, AerodynamicAudioParams, STEP_DURATION_SEC

### Community 37 - "drive/controls.ts"
Cohesion: 0.18
Nodes (7): AxisMode, clampAxis(), ControlsOptions, DriveControls, FLIGHT_KEY_CODES, isEditableTarget(), ZERO_INPUT

### Community 38 - "attachDriveControls"
Cohesion: 0.27
Nodes (9): attachDriveControls(), bindHoldButton(), up(), emitInput(), onBlur(), onCanvasPointerEnd(), onStickEnd(), pairAngle() (+1 more)

### Community 39 - "ref_node_assert"
Cohesion: 0.14
Nodes (7): box, createWebGLFrameGuard(), gpuFinished(), isSoftwareWebGL(), SchedulerWithYield, [UNSIGNALED, SIGNALED], yieldToMain()

### Community 40 - "eslint.config.js"
Cohesion: 0.18
Nodes (10): @eslint/js@^9.9.0, eslint-plugin-react-hooks@^5.1.0-rc.0, eslint-plugin-react-refresh@^0.4.9, globals@^15.9.0, typescript-eslint@^8.0.1, @eslint/js, eslint-plugin-react-hooks, eslint-plugin-react-refresh (+2 more)

### Community 41 - "Aadesh Gurav (backend engineer)"
Cohesion: 0.20
Nodes (9): humans.txt team and stack credits, Aadesh Gurav (backend engineer), AlphaForge trading research (private), FastAPI foundation template, NebulaDB Rust database, Panchayat tax portal (private), Senderrr WhatsApp broadcasting, tiffin offline QR coupons (+1 more)

### Community 42 - "package.json"
Cohesion: 0.15
Nodes (12): @radix-ui/react-label@^2.1.0, @radix-ui/react-tabs@^1.1.0, @recast-navigation/core@^0.44.0, tailwind-merge@^2.5.2, name, private, type, version (+4 more)

### Community 43 - "Services and consulting with Aadesh Gurav"
Cohesion: 0.50
Nodes (3): Services and consulting with Aadesh Gurav, What I do, Working together

### Community 44 - "camera-rig.ts"
Cohesion: 0.25
Nodes (5): AxisAngles, clamp(), createCameraRig(), DEFAULT_DRAG, wrapRadians()

### Community 45 - "WorkSection.astro"
Cohesion: 0.15
Nodes (8): rich(), Props, GROUPS, listed, Props, sentences(), curlQuotes(), drawings

### Community 46 - "createBalloons"
Cohesion: 0.29
Nodes (3): clamp(), createBalloons(), Part

### Community 49 - "Builder"
Cohesion: 0.19
Nodes (11): buildFormation(), hill(), home(), palm(), phone(), qr(), box(), Builder (+3 more)

### Community 50 - "vfx.ts"
Cohesion: 0.20
Nodes (14): createRibbon(), createVolumetricVfx(), emitBurst(), spawnParticle(), updateRibbon(), RibbonBuffer, PARTICLE_FRAG, PARTICLE_VERT (+6 more)

### Community 51 - "town-data.ts"
Cohesion: 0.10
Nodes (17): fold(), furnish(), beside(), clear(), gapToWay(), village(), CELLS, FLAT (+9 more)

### Community 52 - "tailwindcss"
Cohesion: 0.40
Nodes (4): tailwindcss-animate@^1.0.7, tailwindcss@^3.4.11, tailwindcss, tailwindcss-animate

### Community 53 - "scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, lint, preview

### Community 56 - "advanced.ts"
Cohesion: 0.12
Nodes (31): axes(), body, crash(), fly(), forward, GRAB, lift, normal (+23 more)

### Community 62 - "terrain-noise.ts"
Cohesion: 0.29
Nodes (14): at(), clamp(), fade(), fbm2(), hash2i(), lerp(), ridgedMultifractal(), smoothstep() (+6 more)

### Community 64 - "createRoar"
Cohesion: 0.07
Nodes (7): blast(), air(), fade(), tone(), createRoar(), build(), Roar

### Community 65 - "pbr-textures.ts"
Cohesion: 0.41
Nodes (11): AircraftPbrMaps, buildDataTexture(), createAircraftPbrMaps(), createOceanNormalMap(), createTerrainPbrMaps(), heightFieldToNormalRgba(), PbrTextureSet, writeGrayRgba() (+3 more)

### Community 66 - "land-shader.ts"
Cohesion: 0.11
Nodes (18): LAND_FRAG, LAND_VERT, PHOTO_GLSL, Casters, DEPTH_FRAG, SHADE_GLSL, ShadeQuality, createTown() (+10 more)

### Community 67 - "grove.ts"
Cohesion: 0.10
Nodes (20): broadTree(), createGrove(), cast(), leafKind(), leafy(), look(), skin(), Crown (+12 more)

### Community 68 - "startFlightPage"
Cohesion: 0.18
Nodes (17): save(), saved(), savedLevel(), startFlightPage(), applySound(), applyWeather(), fill(), find() (+9 more)

### Community 69 - "WorldState"
Cohesion: 0.29
Nodes (3): JoltFlightEngine, SceneryRig, WorldState

### Community 70 - "createDriveWorld"
Cohesion: 0.18
Nodes (9): buildCoastalScenery(), createDriveWorld(), buildSnapshot(), frame(), getDpr(), onContextRestored(), resetCurrentAircraft(), resize() (+1 more)

### Community 71 - "landmarks.ts"
Cohesion: 0.13
Nodes (20): circle(), createKit(), createLandmarks(), flag(), fort(), ganpati(), Ground, jetty() (+12 more)

### Community 73 - "bake.py"
Cohesion: 0.13
Nodes (13): beaches(), components(), erode(), flatten_runway(), local(), main(), photo(), resize() (+5 more)

### Community 74 - "FlightState"
Cohesion: 0.14
Nodes (5): FlightCamera, UP, View, Cockpit, FlightState

### Community 75 - "jet.ts"
Cohesion: 0.12
Nodes (13): createFlame(), halo(), createJet(), add(), rod(), wheel(), finish(), Jet (+5 more)

### Community 76 - "flight.ts"
Cohesion: 0.10
Nodes (19): land(), run(), basis, createFlight(), facing(), FlightPhase, forward, LIMITS (+11 more)

### Community 77 - "game.ts"
Cohesion: 0.05
Nodes (26): Pictures, createFilm(), Game, createHills(), buildClipmap(), createLand(), heightTexture(), Land (+18 more)

### Community 78 - "createStage"
Cohesion: 0.22
Nodes (13): standAt(), createStage(), aim(), currentPart(), formationOf(), frame(), render(), resize() (+5 more)

### Community 79 - "createHud"
Cohesion: 0.47
Nodes (3): createHud(), place(), toward()

### Community 80 - "photos.py"
Cohesion: 0.20
Nodes (10): bark(), cement(), even(), laterite(), litter(), mean_to(), photo(), quilt() (+2 more)

### Community 81 - "numpy"
Cohesion: 0.26
Nodes (7): pack_heights(), boxes(), landmarks(), local(), main(), off_the_road(), rectangle()

### Community 82 - "flight.test.ts"
Cohesion: 0.18
Nodes (9): FLAP_NAMES, levers(), FlightControls, FLY_KEYS, run(), world, FlightInput, NO_INPUT (+1 more)

### Community 83 - "map-data.ts"
Cohesion: 0.27
Nodes (13): fetchBitmap(), fetchHeights(), fetchOk(), fetchPacked(), levelRunway(), loadMap(), MapInfo, onSand() (+5 more)

### Community 85 - "chart.ts"
Cohesion: 0.20
Nodes (8): ChartHooks, COMPASS, ROAD, Spot, AIRPORT, createFinder(), Place, PLACES

### Community 86 - "fetch.py"
Cohesion: 0.22
Nodes (3): grid(), main(), mosaic()

### Community 87 - "ground.py"
Cohesion: 0.19
Nodes (5): forest(), layer(), level(), scan(), spread()

### Community 88 - "rain.ts"
Cohesion: 0.24
Nodes (4): createRain(), createRushingAir(), Rain, streaks()

### Community 89 - "metadata.test.ts"
Cohesion: 0.28
Nodes (8): CERTIFICATE_ISSUER, CERTIFICATES, EDUCATION, LANGUAGES_SPOKEN, Role, ROLES, GET(), work

### Community 90 - "attachControls"
Cohesion: 0.14
Nodes (7): createCockpit(), attachControls(), advanced(), key(), moveStick(), ControlHooks, dead()

### Community 91 - "createDebris"
Cohesion: 0.49
Nodes (4): between(), createDebris(), many(), throwOne()

### Community 92 - "trees.cjs"
Cohesion: 0.25
Nodes (5): { chromium }, fs, path, root, types

### Community 94 - "weather.ts"
Cohesion: 0.21
Nodes (11): BANDS, CLEAR_MORNING, describeSky(), fetchWeather(), INDEX, indiaAqi(), num(), PM10 (+3 more)

### Community 95 - "initCoastalDrive"
Cohesion: 0.38
Nodes (8): initCoastalDrive(), applySnapshot(), isFlightRunning(), loadWorld(), onVisibility(), pushAudioTelemetry(), setActive(), syncState()

### Community 98 - "initMobileNavDrawer"
Cohesion: 0.22
Nodes (8): initMobileNavDrawer(), closeDrawer(), onCloseClick(), onDrawerCancel(), onDrawerClick(), onOpenClick(), onSheetClick(), openDrawer()

### Community 99 - "flight/index.ts"
Cohesion: 0.22
Nodes (6): StartFrom, COMPASS, compass(), describe(), root, aqiBand()

### Community 100 - "CalendlyDialog.astro"
Cohesion: 0.21
Nodes (9): dialogClosedBy, embedSrc, Props, Props, year, embedSrc, buildCalendlyThemedUrl(), CALENDLY_DEFAULT_URL (+1 more)

### Community 101 - "pages.ts"
Cohesion: 0.27
Nodes (9): astro@^7.5.0, astro, projectPages, caseStudies, CaseStudy, caseStudyAt(), modifiedAt(), pageModified (+1 more)

### Community 102 - "pull-up.test.ts"
Cohesion: 0.33
Nodes (8): initPullUpReveals(), cleanup(), reveal(), scheduleSweep(), sweep(), shouldRevealRect(), FakeEl, makeEl()

### Community 103 - "Newsroom.astro"
Cohesion: 0.38
Nodes (5): groups, phone(), press(), rows, show()

### Community 104 - "initInlineCalendlyEmbed"
Cohesion: 0.36
Nodes (5): initInlineCalendlyEmbed(), load(), stopWaiting(), wake(), initPageChrome()

### Community 106 - "initCalendlyDialog"
Cohesion: 0.53
Nodes (5): initCalendlyDialog(), closeOpenNavDrawer(), loadFrameIfNeeded(), onDocumentClick(), openModal()

## Knowledge Gaps
- **14 isolated node(s):** `astro/tsconfigs/base`, `humans.txt team and stack credits`, `AlphaForge trading research (private)`, `FastAPI foundation template`, `NebulaDB Rust database` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 664 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **24 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `three` connect `three` to `Toast notification UI`, `terrain.ts`, `Dev tooling and linting`, `dependencies`, `track.ts`, `hero-scene.ts`, `flight/physics.ts`, `jolt-sim.ts`, `world.ts`, `drive/types.ts`, `package.json`, `camera-rig.ts`, `createBalloons`, `vfx.ts`, `advanced.ts`, `pbr-textures.ts`, `land-shader.ts`, `grove.ts`, `landmarks.ts`, `FlightState`, `jet.ts`, `flight.ts`, `game.ts`, `createHud`, `flight.test.ts`, `rain.ts`?**
  _High betweenness centrality (0.337) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `createDriveWorld()` (e.g. with `sampleTerrainHeight()` and `frame()`) actually correct?**
  _`createDriveWorld()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **What connects `astro/tsconfigs/base`, `humans.txt team and stack credits`, `AlphaForge trading research (private)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `axis-drag.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.0636523266022827 - nodes in this community are weakly interconnected._
- **Why does `astro` connect `pages.ts` to `@astrojs/react`, `metadata.test.ts`, `package.json`, `Page.astro`?**
  _High betweenness centrality (0.037) - this node is a cross-community bridge._
- **Should `Formations math and tests` be split into smaller, more focused modules?**
  _Cohesion score 0.12923076923076923 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Admin.tsx` to `package.json`, `dependencies`?**
  _High betweenness centrality (0.031) - this node is a cross-community bridge._