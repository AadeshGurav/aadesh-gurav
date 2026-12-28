# Graph Report - integration  (2026-12-28)

## Corpus Check
- 237 files · ~184,057 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 14 file(s) not represented in the graph (top: (none) 3, .bin 3, .woff2 3)

## Summary
- 2009 nodes · 4263 edges · 98 communities (83 shown, 15 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 69 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `8909bebc`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Admin.tsx
- axis-drag.ts
- scene.ts
- primitives.ts
- structured-data.ts
- terrain.ts
- content/index.ts
- physics.ts
- scenery.ts
- embed.ts
- hero-math.ts
- createLandingSculpture
- dependencies
- auto-ballooning-case-study.ts
- flight/index.ts
- devDependencies
- Page.astro
- components.json
- startRaid
- audio.ts
- jolt-sim.ts
- hero-scene.ts
- flight/physics.ts
- open-source.ts
- audio.test.ts
- stepFlight
- landing/index.ts
- createFlightAudio
- story.astro
- formations.ts
- game.ts
- aircraft-mesh.ts
- roadside.ts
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
- initCoastalDrive
- WorldState
- createDriveWorld
- landmarks.ts
- town-data.ts
- bake.py
- Game
- jet.ts
- flight.ts
- land.ts
- pbr-textures.ts
- createRoads
- photos.py
- numpy
- flight.test.ts
- map-data.ts
- FlightState
- world.ts
- fetch.py
- ground.py
- camera.ts
- metadata.test.ts
- attachControls
- createDebris
- trees.cjs
- MockAudioContext
- createCockpit
- createHud
- createRubble
- layer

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
- `run()` --calls--> `stepAdvanced()`  [EXTRACTED]
  src/scripts/flight/advanced.test.ts → src/scripts/flight/advanced.ts
- `run()` --calls--> `stepFlight()`  [EXTRACTED]
  src/scripts/flight/flight.test.ts → src/scripts/flight/flight.ts
- `createDriveWorld()` --indirect_call--> `sampleTerrainHeight()`  [INFERRED]
  src/scripts/drive/world.ts → src/scripts/drive/terrain.ts

## Import Cycles
- 2-file cycle: `src/scripts/flight/roads.ts -> src/scripts/flight/roadside.ts -> src/scripts/flight/roads.ts`

## Hyperedges (group relationships)
- **Portfolio projects listed in llms.txt** — public_llms_senderrr, public_llms_fastapi_foundation, public_llms_panchayat_tax_portal, public_llms_alphaforge, public_llms_polystore, public_llms_tiffin, public_llms_nebuladb [EXTRACTED 1.00]

## Communities (98 total, 15 thin omitted)

### Community 0 - "Admin.tsx"
Cohesion: 0.07
Nodes (55): class-variance-authority, lucide-react, react, Admin(), ADMIN_PASSWORD, esc(), generateProfileFile(), generateProjectsFile() (+47 more)

### Community 1 - "axis-drag.ts"
Cohesion: 0.06
Nodes (33): attachAxisDragControls(), finishPointer(), onPointerDown(), onPointerMove(), reanchorSingle(), syncDataset(), twoFingerAngle(), AttachAxisDragOptions (+25 more)

### Community 2 - "scene.ts"
Cohesion: 0.07
Nodes (34): clamp(), createBalloons(), Part, standAt(), init(), activate(), filter(), follow() (+26 more)

### Community 3 - "primitives.ts"
Cohesion: 0.18
Nodes (8): GROUPS, FLOOR, Formation, Ink, Plane, POINTS, seeded(), ids

### Community 4 - "structured-data.ts"
Cohesion: 0.09
Nodes (28): roleName(), caseStudies, CaseStudy, caseStudyAt(), modifiedAt(), pageModified, meLinks, Props (+20 more)

### Community 5 - "terrain.ts"
Cohesion: 0.13
Nodes (29): meshoptimizer, disposePbrTextureSet(), buildTerrainHeightfield(), buildTerrainMeshBundle(), C_BASALT, C_LATERITE_DARK, C_LATERITE_WARM, C_MIST_PEAK (+21 more)

### Community 6 - "content/index.ts"
Cohesion: 0.14
Nodes (23): contact, allProjects, profile, projects, engagementModels, serviceAreas, serviceFaqs, services (+15 more)

### Community 7 - "physics.ts"
Cohesion: 0.12
Nodes (27): BARREL_ROLL_DURATION, BOOST_MAX_SPEED, createInitialAircraft(), createInitialBuoys(), createInitialPatrolBoats(), createInitialRings(), createWorldState(), CRUISE_SPEED (+19 more)

### Community 8 - "scenery.ts"
Cohesion: 0.12
Nodes (21): ThreeDriveColors, buildBioluminescentMotes(), buildNightClouds(), CloudNode, seededRand(), ARCHIPELAGO_MOTE_FRAG, ARCHIPELAGO_MOTE_VERT, SEA_FRAG (+13 more)

### Community 9 - "embed.ts"
Cohesion: 0.05
Nodes (44): dialogClosedBy, embedSrc, Props, Props, year, embedSrc, initCalendlyDialog(), closeOpenNavDrawer() (+36 more)

### Community 10 - "hero-math.ts"
Cohesion: 0.17
Nodes (21): accumulateWeldedNormals(), add3(), buildBioluminescentMotes(), buildSignalManifold(), computeClosedFrames(), cross3(), DEFAULT_MANIFOLD_OPTIONS, DEFAULT_RING_SPECS (+13 more)

### Community 11 - "createLandingSculpture"
Cohesion: 0.11
Nodes (17): computeParallaxTilt(), clampUnit(), createLandingSculpture(), abortedHandle(), animate(), applyPose(), applyRestingPose(), checkDisposed() (+9 more)

### Community 12 - "dependencies"
Cohesion: 0.10
Nodes (21): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, jolt-physics@^1.1.2, lucide-react@^0.462.0, meshoptimizer@^1.3.0, @radix-ui/react-slot@^1.1.0, @radix-ui/react-switch@^1.1.0 (+13 more)

### Community 13 - "auto-ballooning-case-study.ts"
Cohesion: 0.15
Nodes (13): Props, study, caseMetrics, caseSections, CaseStudyMetric, CaseStudySection, projectPages, polystoreMetrics (+5 more)

### Community 14 - "flight/index.ts"
Cohesion: 0.05
Nodes (61): bearing(), ChartHooks, COMPASS, createChart(), arrow(), dot(), drawMini(), drawSheet() (+53 more)

### Community 15 - "devDependencies"
Cohesion: 0.11
Nodes (19): devDependencies, @astrojs/check@^0.9.12, autoprefixer@^10.4.20, eslint@^9.9.0, postcss@^8.4.47, @types/node@^22.5.5, @types/react@^18.3.3, @types/react-dom@^18.3.0 (+11 more)

### Community 16 - "Page.astro"
Cohesion: 0.11
Nodes (9): profiles, ways, content, elsewhere, here, links, Props, homeHref (+1 more)

### Community 17 - "components.json"
Cohesion: 0.12
Nodes (16): aliases, components, hooks, lib, ui, utils, rsc, $schema (+8 more)

### Community 18 - "startRaid"
Cohesion: 0.08
Nodes (46): Character, CREW, draw(), KID, LOOKOUT, begin(), findParts(), findText() (+38 more)

### Community 19 - "audio.ts"
Cohesion: 0.21
Nodes (11): AudioCtxCtor, ARP_PATTERN_INDICES, ARP_VELOCITIES, ArpStepEvent, BARS_PER_CHORD, FlightAudioTelemetry, RING_PENTATONIC_MIDI, RingChimeFrequencies (+3 more)

### Community 20 - "jolt-sim.ts"
Cohesion: 0.08
Nodes (23): Props, buildSeaChannelMesh(), CoastalPatrolController, computeLoopPath(), createCoastalPatrolController(), QUERY_HALF_EXTENTS, COMBO_WINDOW, stepPatrolBoatsFallback() (+15 more)

### Community 21 - "hero-scene.ts"
Cohesion: 0.16
Nodes (17): ABOUT_BASE_ROTATION, ABOUT_MANIFOLD_OPTIONS, ABOUT_MOTE_COUNT, ABOUT_MOTE_SEED, ABOUT_RING_SPECS, buildTelemetryRings(), ManifoldOptions, RingSpec (+9 more)

### Community 22 - "flight/physics.ts"
Cohesion: 0.06
Nodes (32): close(), grow(), inView(), load(), open(), reset(), settled(), Box (+24 more)

### Community 23 - "open-source.ts"
Cohesion: 0.14
Nodes (12): BLOCK, CRYSTAL, disc, documents, EDGES, links, NODES, rows (+4 more)

### Community 25 - "stepFlight"
Cohesion: 0.20
Nodes (12): jolt-physics, createJoltFlightEngine(), setAircraftRotation(), syncAircraftBody(), stepAircraftAerodynamics(), stepFlight(), stepMany(), applyWorldBounds() (+4 more)

### Community 26 - "landing/index.ts"
Cohesion: 0.18
Nodes (15): LandingPalette, RGB, SculptureVariant, activeCleanups, FALLBACK_PALETTE, initLandingHero(), mountSculptureTarget(), cleanup() (+7 more)

### Community 27 - "createFlightAudio"
Cohesion: 0.20
Nodes (11): createFlightAudio(), runScheduler(), syncMasterGain(), unlockAndStart(), updateTelemetry(), resolveAudioContextCtor(), clampNumber(), computeAerodynamicParams() (+3 more)

### Community 28 - "story.astro"
Cohesion: 0.09
Nodes (11): years, dots, smears, groups, phone(), press(), rows, show() (+3 more)

### Community 29 - "formations.ts"
Cohesion: 0.17
Nodes (10): alphaForge, autoBallooning, ragAssistant, gposr, senderrr, tiffin, fastapi, nebuladb (+2 more)

### Community 30 - "game.ts"
Cohesion: 0.08
Nodes (27): copyPhotos(), createFilm(), createGame(), breakGlass(), collide(), draw(), floor(), ground() (+19 more)

### Community 31 - "aircraft-mesh.ts"
Cohesion: 0.18
Nodes (9): AircraftPbrMaps, AircraftRig, buildExtrudedWing(), buildGearStrut(), buildTurbineRotor(), createAircraftRig(), AircraftState, FlightStepEvents (+1 more)

### Community 32 - "roadside.ts"
Cohesion: 0.10
Nodes (34): AIR_GLSL, CLOUD_GLSL, GROUND_GLSL, LIGHT_GLSL, PHOTO_GLSL, EDGE_BLEND, GAP, RoadQuality (+26 more)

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
Cohesion: 0.12
Nodes (7): AxisMode, ControlsOptions, DriveControls, FLIGHT_KEY_CODES, isEditableTarget(), ZERO_INPUT, DriveWorld

### Community 38 - "attachDriveControls"
Cohesion: 0.24
Nodes (10): attachDriveControls(), bindHoldButton(), up(), emitInput(), onBlur(), onCanvasPointerEnd(), onStickEnd(), pairAngle() (+2 more)

### Community 39 - "ref_node_assert"
Cohesion: 0.13
Nodes (6): createWebGLFrameGuard(), gpuFinished(), SchedulerWithYield, [UNSIGNALED, SIGNALED], WebGLFrameGuard, yieldToMain()

### Community 40 - "eslint.config.js"
Cohesion: 0.18
Nodes (10): @eslint/js@^9.9.0, eslint-plugin-react-hooks@^5.1.0-rc.0, eslint-plugin-react-refresh@^0.4.9, globals@^15.9.0, typescript-eslint@^8.0.1, @eslint/js, eslint-plugin-react-hooks, eslint-plugin-react-refresh (+2 more)

### Community 41 - "Aadesh Gurav (backend engineer)"
Cohesion: 0.18
Nodes (10): humans.txt team and stack credits, Aadesh Gurav (backend engineer), AlphaForge trading research (private), FastAPI foundation template, NebulaDB Rust database, Panchayat tax portal (private), polystore multi-database record, Senderrr WhatsApp broadcasting (+2 more)

### Community 42 - "package.json"
Cohesion: 0.18
Nodes (10): @radix-ui/react-label@^2.1.0, @radix-ui/react-tabs@^1.1.0, @recast-navigation/three@^0.44.0, name, private, type, version, @radix-ui/react-label (+2 more)

### Community 43 - "Services and consulting with Aadesh Gurav"
Cohesion: 0.50
Nodes (3): Services and consulting with Aadesh Gurav, What I do, Working together

### Community 44 - "camera-rig.ts"
Cohesion: 0.14
Nodes (7): three, AxisAngles, CameraRig, clamp(), createCameraRig(), DEFAULT_DRAG, wrapRadians()

### Community 45 - "pages/index.astro"
Cohesion: 0.07
Nodes (20): rich(), Props, Props, Props, principles, Props, Props, GROUPS (+12 more)

### Community 46 - "ai-systems.ts"
Cohesion: 0.14
Nodes (13): balloon(), deck, DIMENSIONS, GATES, LAYERS, report, ring(), screen (+5 more)

### Community 48 - "backend.ts"
Cohesion: 0.16
Nodes (13): page(), clockApp, face(), gear(), GROUPS_X, on(), PARTS, plmLite (+5 more)

### Community 49 - "Builder"
Cohesion: 0.30
Nodes (5): disc(), buildFormation(), qr(), Builder, lit()

### Community 50 - "vfx.ts"
Cohesion: 0.20
Nodes (14): createRibbon(), createVolumetricVfx(), emitBurst(), spawnParticle(), updateRibbon(), RibbonBuffer, PARTICLE_FRAG, PARTICLE_VERT (+6 more)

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
Cohesion: 0.12
Nodes (31): axes(), body, crash(), fly(), forward, GRAB, lift, normal (+23 more)

### Community 62 - "proof.ts"
Cohesion: 0.28
Nodes (5): Props, DemoVideo, Testimonial, testimonials, videos

### Community 64 - "createRoar"
Cohesion: 0.07
Nodes (7): blast(), air(), fade(), tone(), createRoar(), build(), Roar

### Community 66 - "town.ts"
Cohesion: 0.10
Nodes (15): Casters, createShade(), DEPTH_FRAG, ShadeQuality, createTown(), paint(), panes(), size() (+7 more)

### Community 67 - "grove.ts"
Cohesion: 0.11
Nodes (19): broadTree(), createGrove(), cast(), leafKind(), leafy(), look(), skin(), Crown (+11 more)

### Community 68 - "initCoastalDrive"
Cohesion: 0.38
Nodes (8): initCoastalDrive(), applySnapshot(), isFlightRunning(), loadWorld(), onVisibility(), pushAudioTelemetry(), setActive(), syncState()

### Community 69 - "WorldState"
Cohesion: 0.29
Nodes (3): JoltFlightEngine, SceneryRig, WorldState

### Community 70 - "createDriveWorld"
Cohesion: 0.13
Nodes (11): buildCoastalScenery(), createDriveWorld(), buildSnapshot(), frame(), getDpr(), onContextRestored(), resetCurrentAircraft(), resize() (+3 more)

### Community 71 - "landmarks.ts"
Cohesion: 0.13
Nodes (20): circle(), createKit(), createLandmarks(), flag(), fort(), ganpati(), Ground, jetty() (+12 more)

### Community 72 - "town-data.ts"
Cohesion: 0.09
Nodes (15): fold(), furnish(), clear(), gapToWay(), village(), CELLS, FLAT, LANDMARK (+7 more)

### Community 73 - "bake.py"
Cohesion: 0.13
Nodes (13): beaches(), components(), erode(), flatten_runway(), local(), main(), photo(), resize() (+5 more)

### Community 74 - "Game"
Cohesion: 0.09
Nodes (10): View, Pictures, Game, OVERCAST_GLSL, MapData, createSky(), FlightSky, MOODS (+2 more)

### Community 75 - "jet.ts"
Cohesion: 0.12
Nodes (13): createFlame(), halo(), createJet(), add(), rod(), wheel(), finish(), Jet (+5 more)

### Community 76 - "flight.ts"
Cohesion: 0.10
Nodes (19): land(), run(), basis, createFlight(), facing(), FlightPhase, forward, LIMITS (+11 more)

### Community 77 - "land.ts"
Cohesion: 0.14
Nodes (14): buildClipmap(), createLand(), heightTexture(), Land, LandQuality, photoTexture(), LAND_FRAG, LAND_VERT (+6 more)

### Community 78 - "pbr-textures.ts"
Cohesion: 0.31
Nodes (16): AircraftPbrMaps, buildDataTexture(), createAircraftPbrMaps(), createOceanNormalMap(), createTerrainPbrMaps(), heightFieldToNormalRgba(), at(), PbrTextureSet (+8 more)

### Community 79 - "createRoads"
Cohesion: 0.14
Nodes (9): bridgeGeometry(), createRoads(), deckAt(), measureWays(), placeOn(), bend, cutWays(), beside() (+1 more)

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
Cohesion: 0.24
Nodes (14): sea(), fetchBitmap(), fetchHeights(), fetchOk(), fetchPacked(), levelRunway(), loadMap(), MapInfo (+6 more)

### Community 84 - "FlightState"
Cohesion: 0.13
Nodes (3): Cockpit, FlightState, GameOptions

### Community 85 - "world.ts"
Cohesion: 0.18
Nodes (10): DrivePalette, FALLBACK_DRIVE_PALETTE, readDrivePalette(), RGB, toLinear(), toThreeColors(), TerrainPbrMaps, TerrainMeshBundle (+2 more)

### Community 86 - "fetch.py"
Cohesion: 0.22
Nodes (3): grid(), main(), mosaic()

### Community 87 - "ground.py"
Cohesion: 0.19
Nodes (5): forest(), layer(), level(), scan(), spread()

### Community 88 - "camera.ts"
Cohesion: 0.17
Nodes (4): createFlightCamera(), rattle(), FlightCamera, UP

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

### Community 95 - "createHud"
Cohesion: 0.47
Nodes (3): createHud(), place(), toward()

## Knowledge Gaps
- **15 isolated node(s):** `astro/tsconfigs/base`, `humans.txt team and stack credits`, `AlphaForge trading research (private)`, `FastAPI foundation template`, `NebulaDB Rust database` (+10 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 686 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `three` connect `camera-rig.ts` to `scene.ts`, `terrain.ts`, `scenery.ts`, `dependencies`, `jolt-sim.ts`, `hero-scene.ts`, `flight/physics.ts`, `stepFlight`, `game.ts`, `aircraft-mesh.ts`, `roadside.ts`, `package.json`, `vfx.ts`, `advanced.ts`, `town.ts`, `grove.ts`, `landmarks.ts`, `Game`, `jet.ts`, `flight.ts`, `land.ts`, `pbr-textures.ts`, `flight.test.ts`, `world.ts`, `camera.ts`, `createHud`?**
  _High betweenness centrality (0.289) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `createDriveWorld()` (e.g. with `sampleTerrainHeight()` and `frame()`) actually correct?**
  _`createDriveWorld()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **What connects `astro/tsconfigs/base`, `humans.txt team and stack credits`, `AlphaForge trading research (private)` to the rest of the system?**
  _15 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Admin.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07341772151898734 - nodes in this community are weakly interconnected._
- **Why does `astro` connect `astro` to `Page.astro`, `metadata.test.ts`, `package.json`, `structured-data.ts`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._
- **Should `axis-drag.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.0636523266022827 - nodes in this community are weakly interconnected._
- **Should `scene.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06531986531986532 - nodes in this community are weakly interconnected._