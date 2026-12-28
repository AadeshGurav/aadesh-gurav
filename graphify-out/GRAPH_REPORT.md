# Graph Report - integration  (2026-12-28)

## Corpus Check
- 235 files · ~183,638 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 14 file(s) not represented in the graph (top: (none) 3, .bin 3, .woff2 3)

## Summary
- 2002 nodes · 4229 edges · 115 communities (94 shown, 21 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 68 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `b17fdb15`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Admin.tsx
- axis-drag.ts
- init
- primitives.ts
- structured-data.ts
- terrain.ts
- content/index.ts
- drive/physics.ts
- scenery.ts
- embed.ts
- hero-math.ts
- createLandingSculpture
- dependencies
- auto-ballooning-case-study.ts
- createChart
- devDependencies
- Page.astro
- components.json
- startRaid
- audio.ts
- recast-patrol.ts
- hero-scene.ts
- flight/physics.ts
- open-source.ts
- audio.test.ts
- createJoltFlightEngine
- landing/index.ts
- createFlightAudio
- story.astro
- use-toast.ts
- createGame
- ref_node_assert
- roads.ts
- audio-voices.ts
- client-work.ts
- compilerOptions
- audio-graph.ts
- controls.ts
- attachDriveControls
- ref_node_assert
- eslint.config.js
- Aadesh Gurav (backend engineer)
- package.json
- Services and consulting with Aadesh Gurav
- camera-rig.ts
- WorkSection.astro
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
- advanced.ts
- Apple touch icon AG monogram
- postcss.config.js
- Placeholder image
- security.txt vulnerability contact
- Static deployment on Render
- proof.ts
- share-images.py
- createRoar
- FlightAudioVoices
- town.ts
- grove.ts
- startFlightPage
- WorldState
- createDriveWorld
- landmarks.ts
- town-data.ts
- bake.py
- Game
- jet.ts
- flight.ts
- land.ts
- createStage
- createRoads
- photos.py
- numpy
- flight/controls.ts
- map-data.ts
- FlightState
- chart.ts
- fetch.py
- ground.py
- game.ts
- metadata.test.ts
- attachControls
- createDebris
- trees.cjs
- MockAudioContext
- weather.ts
- createHud
- toast
- roadside.ts
- initMobileNavDrawer
- flight/index.ts
- CalendlyDialog.astro
- pages.ts
- pull-up.test.ts
- sky.ts
- initInlineCalendlyEmbed
- Base.astro
- initCalendlyDialog
- createFlightCamera
- setupDom
- createShade
- MobileNavDrawer.astro
- StackSection.astro
- land
- Rain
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
9. `cn()` - 22 edges
10. `createFlightAudio()` - 22 edges

## Surprising Connections (you probably didn't know these)
- `Open Graph share card: exactly-once messaging hero, 4+ years` --references--> `Aadesh Gurav (backend engineer)`  [INFERRED]
  public/og-image.png → public/llms.txt
- `robots.txt disallows /admin` --rationale_for--> `Admin content editor at /admin`  [INFERRED]
  public/robots.txt → README.md
- `createDriveWorld()` --indirect_call--> `sampleTerrainHeight()`  [INFERRED]
  src/scripts/drive/world.ts → src/scripts/drive/terrain.ts
- `frame()` --indirect_call--> `sampleTerrainHeight()`  [INFERRED]
  src/scripts/drive/world.ts → src/scripts/drive/terrain.ts
- `rich()` --calls--> `curlQuotes()`  [EXTRACTED]
  src/components/ArticlePage.astro → src/lib/typography.ts

## Import Cycles
- 2-file cycle: `src/scripts/flight/roads.ts -> src/scripts/flight/roadside.ts -> src/scripts/flight/roads.ts`

## Hyperedges (group relationships)
- **Portfolio projects listed in llms.txt** — public_llms_senderrr, public_llms_fastapi_foundation, public_llms_panchayat_tax_portal, public_llms_alphaforge, public_llms_polystore, public_llms_tiffin, public_llms_nebuladb [EXTRACTED 1.00]

## Communities (115 total, 21 thin omitted)

### Community 0 - "Admin.tsx"
Cohesion: 0.15
Nodes (22): class-variance-authority, lucide-react, react, Admin(), ADMIN_PASSWORD, SkillsEditor(), Button, ButtonProps (+14 more)

### Community 1 - "axis-drag.ts"
Cohesion: 0.06
Nodes (33): attachAxisDragControls(), finishPointer(), onPointerDown(), onPointerMove(), reanchorSingle(), syncDataset(), twoFingerAngle(), AttachAxisDragOptions (+25 more)

### Community 2 - "init"
Cohesion: 0.14
Nodes (15): init(), activate(), filter(), follow(), load(), openTarget(), q(), settle() (+7 more)

### Community 3 - "primitives.ts"
Cohesion: 0.13
Nodes (14): clamp(), createBalloons(), GROUPS, add(), arc(), FLOOR, Formation, mix() (+6 more)

### Community 4 - "structured-data.ts"
Cohesion: 0.18
Nodes (18): roleName(), homeProjects, ARCHITECTURE_TOPICS, BACKGROUND, buildStructuredData(), CRUMB, DEFAULT_ALTERNATE_NAMES, LANGUAGES (+10 more)

### Community 5 - "terrain.ts"
Cohesion: 0.10
Nodes (46): meshoptimizer@^1.3.0, meshoptimizer, AircraftPbrMaps, buildDataTexture(), createAircraftPbrMaps(), createOceanNormalMap(), createTerrainPbrMaps(), disposePbrTextureSet() (+38 more)

### Community 6 - "content/index.ts"
Cohesion: 0.15
Nodes (22): contact, profile, projects, engagementModels, serviceAreas, serviceFaqs, services, skills (+14 more)

### Community 7 - "drive/physics.ts"
Cohesion: 0.08
Nodes (51): jolt-physics, BARREL_ROLL_DURATION, BOOST_MAX_SPEED, createInitialAircraft(), createInitialBuoys(), createInitialPatrolBoats(), createInitialRings(), createWorldState() (+43 more)

### Community 8 - "scenery.ts"
Cohesion: 0.11
Nodes (21): ThreeDriveColors, buildBioluminescentMotes(), buildCoastalScenery(), buildNightClouds(), CloudNode, seededRand(), ARCHIPELAGO_MOTE_FRAG, ARCHIPELAGO_MOTE_VERT (+13 more)

### Community 9 - "embed.ts"
Cohesion: 0.24
Nodes (10): onMessage(), buildCalendlyEmbedUrl(), buildPaperThemedUrl(), CALENDLY_CONFIRMED_PATH, calendlyHeight(), currentEmbedUrl(), onMessage(), isCalendlyOrigin() (+2 more)

### Community 10 - "hero-math.ts"
Cohesion: 0.16
Nodes (22): accumulateWeldedNormals(), add3(), buildBioluminescentMotes(), buildSignalManifold(), computeClosedFrames(), cross3(), DEFAULT_MANIFOLD_OPTIONS, DEFAULT_RING_SPECS (+14 more)

### Community 11 - "createLandingSculpture"
Cohesion: 0.11
Nodes (17): computeParallaxTilt(), clampUnit(), createLandingSculpture(), abortedHandle(), animate(), applyPose(), applyRestingPose(), checkDisposed() (+9 more)

### Community 12 - "dependencies"
Cohesion: 0.10
Nodes (20): dependencies, class-variance-authority@^0.7.1, jolt-physics@^1.1.2, lucide-react@^0.462.0, @radix-ui/react-label@^2.1.0, @radix-ui/react-slot@^1.1.0, @radix-ui/react-switch@^1.1.0, @radix-ui/react-tabs@^1.1.0 (+12 more)

### Community 13 - "auto-ballooning-case-study.ts"
Cohesion: 0.16
Nodes (12): Props, study, caseMetrics, caseSections, CaseStudyMetric, CaseStudySection, polystoreMetrics, polystoreSections (+4 more)

### Community 14 - "createChart"
Cohesion: 0.18
Nodes (19): bearing(), createChart(), arrow(), dot(), drawMini(), drawSheet(), find(), ground() (+11 more)

### Community 15 - "devDependencies"
Cohesion: 0.11
Nodes (19): devDependencies, @astrojs/check@^0.9.12, autoprefixer@^10.4.20, eslint@^9.9.0, postcss@^8.4.47, @types/node@^22.5.5, @types/react@^18.3.3, @types/react-dom@^18.3.0 (+11 more)

### Community 16 - "Page.astro"
Cohesion: 0.11
Nodes (8): profiles, ways, content, read(), elsewhere, here, links, Props

### Community 17 - "components.json"
Cohesion: 0.12
Nodes (16): aliases, components, hooks, lib, ui, utils, rsc, $schema (+8 more)

### Community 18 - "startRaid"
Cohesion: 0.08
Nodes (46): Character, CREW, draw(), KID, LOOKOUT, begin(), findParts(), findText() (+38 more)

### Community 19 - "audio.ts"
Cohesion: 0.21
Nodes (11): AudioCtxCtor, ARP_PATTERN_INDICES, ARP_VELOCITIES, ArpStepEvent, BARS_PER_CHORD, FlightAudioTelemetry, RING_PENTATONIC_MIDI, RingChimeFrequencies (+3 more)

### Community 20 - "recast-patrol.ts"
Cohesion: 0.17
Nodes (8): buildSeaChannelMesh(), CoastalPatrolController, computeLoopPath(), createCoastalPatrolController(), QUERY_HALF_EXTENTS, WORLD_HALF, WORLD_SIZE, PatrolBoatState

### Community 21 - "hero-scene.ts"
Cohesion: 0.17
Nodes (16): ABOUT_BASE_ROTATION, ABOUT_MANIFOLD_OPTIONS, ABOUT_MOTE_COUNT, ABOUT_MOTE_SEED, ABOUT_RING_SPECS, buildTelemetryRings(), RingSpec, HERO_BASE_ROTATION (+8 more)

### Community 22 - "flight/physics.ts"
Cohesion: 0.09
Nodes (21): arm, back, Body, corner, ease(), gustAt(), impulse, point (+13 more)

### Community 23 - "open-source.ts"
Cohesion: 0.09
Nodes (19): alphaForge, autoBallooning, ragAssistant, gposr, senderrr, tiffin, BLOCK, CRYSTAL (+11 more)

### Community 25 - "createJoltFlightEngine"
Cohesion: 0.47
Nodes (3): createJoltFlightEngine(), setAircraftRotation(), syncAircraftBody()

### Community 26 - "landing/index.ts"
Cohesion: 0.18
Nodes (15): LandingPalette, RGB, SculptureVariant, activeCleanups, FALLBACK_PALETTE, initLandingHero(), mountSculptureTarget(), cleanup() (+7 more)

### Community 27 - "createFlightAudio"
Cohesion: 0.20
Nodes (11): createFlightAudio(), runScheduler(), syncMasterGain(), unlockAndStart(), updateTelemetry(), resolveAudioContextCtor(), clampNumber(), computeAerodynamicParams() (+3 more)

### Community 28 - "story.astro"
Cohesion: 0.10
Nodes (10): years, dots, smears, groups, phone(), press(), rows, show() (+2 more)

### Community 29 - "use-toast.ts"
Cohesion: 0.12
Nodes (23): Toast, ToastActionElement, ToastClose, ToastDescription, ToastProps, ToastTitle, toastVariants, ToastViewport (+15 more)

### Community 30 - "createGame"
Cohesion: 0.20
Nodes (17): createGame(), breakGlass(), collide(), draw(), floor(), ground(), resize(), restart() (+9 more)

### Community 31 - "ref_node_assert"
Cohesion: 0.18
Nodes (13): close(), grow(), inView(), load(), open(), reset(), settled(), Box (+5 more)

### Community 32 - "roads.ts"
Cohesion: 0.11
Nodes (19): AIR_GLSL, CLOUD_GLSL, LIGHT_GLSL, GAP, RoadQuality, Bit, createRubble(), rise() (+11 more)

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
Cohesion: 0.08
Nodes (16): Props, Props, AxisMode, ControlsOptions, DriveControls, FLIGHT_KEY_CODES, ZERO_INPUT, DrivePalette (+8 more)

### Community 38 - "attachDriveControls"
Cohesion: 0.14
Nodes (19): attachDriveControls(), bindHoldButton(), up(), emitInput(), onBlur(), onCanvasPointerEnd(), onStickEnd(), pairAngle() (+11 more)

### Community 39 - "ref_node_assert"
Cohesion: 0.12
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

### Community 43 - "Services and consulting with Aadesh Gurav"
Cohesion: 0.50
Nodes (3): Services and consulting with Aadesh Gurav, What I do, Working together

### Community 44 - "camera-rig.ts"
Cohesion: 0.15
Nodes (6): AxisAngles, CameraRig, clamp(), createCameraRig(), DEFAULT_DRAG, wrapRadians()

### Community 45 - "WorkSection.astro"
Cohesion: 0.12
Nodes (8): rich(), Props, GROUPS, listed, Props, sentences(), curlQuotes(), drawings

### Community 46 - "ai-systems.ts"
Cohesion: 0.13
Nodes (14): balloon(), deck, DIMENSIONS, GATES, LAYERS, report, ring(), screen (+6 more)

### Community 48 - "backend.ts"
Cohesion: 0.15
Nodes (14): page(), clockApp, face(), gear(), GROUPS_X, on(), PARTS, plmLite (+6 more)

### Community 49 - "Builder"
Cohesion: 0.24
Nodes (6): disc(), buildFormation(), qr(), Builder, lit(), seeded()

### Community 50 - "vfx.ts"
Cohesion: 0.10
Nodes (22): AircraftPbrMaps, AircraftRig, buildExtrudedWing(), buildGearStrut(), buildTurbineRotor(), createAircraftRig(), AircraftState, createRibbon() (+14 more)

### Community 51 - "astro"
Cohesion: 0.40
Nodes (4): astro@^7.5.0, @astrojs/react@^7.1.10, astro, @astrojs/react

### Community 52 - "tailwindcss"
Cohesion: 0.40
Nodes (4): tailwindcss-animate@^1.0.7, tailwindcss@^3.4.11, tailwindcss, tailwindcss-animate

### Community 53 - "scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, lint, preview

### Community 56 - "advanced.ts"
Cohesion: 0.11
Nodes (34): axes(), body, crash(), fly(), forward, GRAB, lift, normal (+26 more)

### Community 62 - "proof.ts"
Cohesion: 0.28
Nodes (5): Props, DemoVideo, Testimonial, testimonials, videos

### Community 64 - "createRoar"
Cohesion: 0.07
Nodes (7): blast(), air(), fade(), tone(), createRoar(), build(), Roar

### Community 66 - "town.ts"
Cohesion: 0.12
Nodes (16): PHOTO_GLSL, Casters, DEPTH_FRAG, SHADE_GLSL, ShadeQuality, createTown(), paint(), panes() (+8 more)

### Community 67 - "grove.ts"
Cohesion: 0.11
Nodes (20): broadTree(), createGrove(), cast(), leafKind(), leafy(), look(), skin(), Crown (+12 more)

### Community 68 - "startFlightPage"
Cohesion: 0.20
Nodes (16): save(), savedLevel(), startFlightPage(), applySound(), applyWeather(), fill(), find(), flying() (+8 more)

### Community 69 - "WorldState"
Cohesion: 0.23
Nodes (6): JoltFlightEngine, SceneryRig, FlightInput, FlightStepEvents, TerrainSampler, WorldState

### Community 70 - "createDriveWorld"
Cohesion: 0.16
Nodes (10): createDriveWorld(), buildSnapshot(), frame(), getDpr(), onContextRestored(), resetCurrentAircraft(), resize(), syncScene() (+2 more)

### Community 71 - "landmarks.ts"
Cohesion: 0.13
Nodes (20): circle(), createKit(), createLandmarks(), flag(), fort(), ganpati(), Ground, jetty() (+12 more)

### Community 72 - "town-data.ts"
Cohesion: 0.12
Nodes (13): MapData, village(), CELLS, FLAT, LANDMARK, ROAD_HALF, SHEET, file (+5 more)

### Community 73 - "bake.py"
Cohesion: 0.13
Nodes (13): beaches(), components(), erode(), flatten_runway(), local(), main(), photo(), resize() (+5 more)

### Community 74 - "Game"
Cohesion: 0.15
Nodes (3): Pictures, Game, TimeOfDay

### Community 75 - "jet.ts"
Cohesion: 0.12
Nodes (13): createFlame(), halo(), createJet(), add(), rod(), wheel(), finish(), Jet (+5 more)

### Community 76 - "flight.ts"
Cohesion: 0.11
Nodes (18): basis, createFlight(), facing(), FlightPhase, forward, LIMITS, normal, probe (+10 more)

### Community 77 - "land.ts"
Cohesion: 0.13
Nodes (15): buildClipmap(), createLand(), heightTexture(), Land, LandQuality, photoTexture(), GROUND_GLSL, LAND_FRAG (+7 more)

### Community 78 - "createStage"
Cohesion: 0.22
Nodes (13): createStage(), aim(), currentPart(), formationOf(), frame(), render(), resize(), stepMorph() (+5 more)

### Community 79 - "createRoads"
Cohesion: 0.21
Nodes (8): bridgeGeometry(), createRoads(), deckAt(), measureWays(), placeOn(), bend, cutWays(), beside()

### Community 80 - "photos.py"
Cohesion: 0.20
Nodes (10): bark(), cement(), even(), laterite(), litter(), mean_to(), photo(), quilt() (+2 more)

### Community 81 - "numpy"
Cohesion: 0.26
Nodes (7): pack_heights(), boxes(), landmarks(), local(), main(), off_the_road(), rectangle()

### Community 82 - "flight/controls.ts"
Cohesion: 0.12
Nodes (8): Cockpit, createCockpit(), FLAP_NAMES, levers(), FlightControls, FLY_KEYS, FlightInput, NO_INPUT

### Community 83 - "map-data.ts"
Cohesion: 0.24
Nodes (14): sea(), fetchBitmap(), fetchHeights(), fetchOk(), fetchPacked(), levelRunway(), loadMap(), MapInfo (+6 more)

### Community 85 - "chart.ts"
Cohesion: 0.17
Nodes (9): ChartHooks, COMPASS, copyPhotos(), ROAD, Spot, AIRPORT, createFinder(), Place (+1 more)

### Community 86 - "fetch.py"
Cohesion: 0.22
Nodes (3): grid(), main(), mosaic()

### Community 87 - "ground.py"
Cohesion: 0.19
Nodes (5): forest(), layer(), level(), scan(), spread()

### Community 88 - "game.ts"
Cohesion: 0.11
Nodes (10): three, FlightCamera, UP, View, createFilm(), FlightState, createHills(), createRain() (+2 more)

### Community 89 - "metadata.test.ts"
Cohesion: 0.32
Nodes (7): CERTIFICATE_ISSUER, CERTIFICATES, EDUCATION, LANGUAGES_SPOKEN, Role, ROLES, GET()

### Community 90 - "attachControls"
Cohesion: 0.24
Nodes (6): attachControls(), advanced(), key(), moveStick(), ControlHooks, dead()

### Community 91 - "createDebris"
Cohesion: 0.49
Nodes (4): between(), createDebris(), many(), throwOne()

### Community 92 - "trees.cjs"
Cohesion: 0.25
Nodes (5): { chromium }, fs, path, root, types

### Community 94 - "weather.ts"
Cohesion: 0.21
Nodes (11): BANDS, CLEAR_MORNING, describeSky(), fetchWeather(), INDEX, indiaAqi(), num(), PM10 (+3 more)

### Community 95 - "createHud"
Cohesion: 0.60
Nodes (3): createHud(), place(), toward()

### Community 96 - "toast"
Cohesion: 0.24
Nodes (11): esc(), generateProfileFile(), generateProjectsFile(), generateSkillsFile(), ProfileEditor(), copyGenerated(), ProjectsEditor(), copyGenerated() (+3 more)

### Community 97 - "roadside.ts"
Cohesion: 0.11
Nodes (18): Way, createRoadside(), layer(), electricPole(), fold(), furnish(), clear(), gapToWay() (+10 more)

### Community 98 - "initMobileNavDrawer"
Cohesion: 0.22
Nodes (8): initMobileNavDrawer(), closeDrawer(), onCloseClick(), onDrawerCancel(), onDrawerClick(), onOpenClick(), onSheetClick(), openDrawer()

### Community 99 - "flight/index.ts"
Cohesion: 0.20
Nodes (7): StartFrom, COMPASS, compass(), describe(), root, saved(), aqiBand()

### Community 100 - "CalendlyDialog.astro"
Cohesion: 0.21
Nodes (9): dialogClosedBy, embedSrc, Props, Props, year, embedSrc, buildCalendlyThemedUrl(), CALENDLY_DEFAULT_URL (+1 more)

### Community 101 - "pages.ts"
Cohesion: 0.31
Nodes (8): projectPages, caseStudies, CaseStudy, caseStudyAt(), modifiedAt(), pageModified, groups, GET()

### Community 102 - "pull-up.test.ts"
Cohesion: 0.33
Nodes (8): initPullUpReveals(), cleanup(), reveal(), scheduleSweep(), sweep(), shouldRevealRect(), FakeEl, makeEl()

### Community 103 - "sky.ts"
Cohesion: 0.22
Nodes (5): OVERCAST_GLSL, createSky(), FlightSky, MOODS, Weather

### Community 104 - "initInlineCalendlyEmbed"
Cohesion: 0.36
Nodes (5): initInlineCalendlyEmbed(), load(), stopWaiting(), wake(), initPageChrome()

### Community 105 - "Base.astro"
Cohesion: 0.29
Nodes (5): meLinks, Props, speculationRules, study, StructuredDataPage

### Community 106 - "initCalendlyDialog"
Cohesion: 0.53
Nodes (5): initCalendlyDialog(), closeOpenNavDrawer(), loadFrameIfNeeded(), onDocumentClick(), openModal()

## Knowledge Gaps
- **15 isolated node(s):** `astro/tsconfigs/base`, `humans.txt team and stack credits`, `AlphaForge trading research (private)`, `FastAPI foundation template`, `NebulaDB Rust database` (+10 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 682 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **21 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `three` connect `game.ts` to `primitives.ts`, `terrain.ts`, `drive/physics.ts`, `scenery.ts`, `dependencies`, `recast-patrol.ts`, `hero-scene.ts`, `flight/physics.ts`, `roads.ts`, `controls.ts`, `package.json`, `camera-rig.ts`, `vfx.ts`, `advanced.ts`, `town.ts`, `grove.ts`, `landmarks.ts`, `jet.ts`, `flight.ts`, `land.ts`, `roadside.ts`, `sky.ts`?**
  _High betweenness centrality (0.313) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `createDriveWorld()` (e.g. with `sampleTerrainHeight()` and `frame()`) actually correct?**
  _`createDriveWorld()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **What connects `astro/tsconfigs/base`, `humans.txt team and stack credits`, `AlphaForge trading research (private)` to the rest of the system?**
  _15 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `axis-drag.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.0636523266022827 - nodes in this community are weakly interconnected._
- **Why does `astro` connect `astro` to `Page.astro`, `metadata.test.ts`, `package.json`, `pages.ts`?**
  _High betweenness centrality (0.045) - this node is a cross-community bridge._
- **Should `init` be split into smaller, more focused modules?**
  _Cohesion score 0.1383399209486166 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Admin.tsx` to `package.json`, `dependencies`, `use-toast.ts`?**
  _High betweenness centrality (0.031) - this node is a cross-community bridge._