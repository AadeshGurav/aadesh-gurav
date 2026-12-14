# Graph Report - subagent-GraphKeeper-Graphify-Updater-self-e623800b  (2026-12-14)

## Corpus Check
- 71 files · ~53,752 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 21 file(s) not represented in the graph (top: .css 10, (none) 5, .woff2 3)

## Summary
- 566 nodes · 1161 edges · 25 communities (17 shown, 8 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 18 edges (avg confidence: 0.84)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `fb840553`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Admin.tsx
- scene.ts
- package.json
- physics.ts
- axis-drag.test.ts
- formations.ts
- index.astro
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
- use-toast.ts
- world.ts
- eslint.config.js
- scripts
- astro.config.mjs
- tailwindcss

## God Nodes (most connected - your core abstractions)
1. `cn()` - 22 edges
2. `AxisDragController` - 17 edges
3. `attachAxisDragControls()` - 17 edges
4. `createDriveWorld()` - 15 edges
5. `DriveWorld` - 14 edges
6. `createStage()` - 14 edges
7. `react` - 13 edges
8. `Admin()` - 12 edges
9. `ProjectsEditor()` - 12 edges
10. `SkillsEditor()` - 11 edges

## Surprising Connections (you probably didn't know these)
- `Open Graph share card: exactly-once messaging hero, 4+ years` --references--> `Aadesh Gurav (backend engineer)`  [INFERRED]
  public/og-image.png → public/llms.txt
- `robots.txt disallows /admin` --rationale_for--> `Admin content editor at /admin`  [INFERRED]
  public/robots.txt → README.md
- `setLabels()` --calls--> `partLabels()`  [EXTRACTED]
  src/scripts/stage/scene.ts → src/scripts/stage/formations.ts
- `Admin()` --calls--> `Toaster()`  [EXTRACTED]
  src/admin/Admin.tsx → src/components/ui/toaster.tsx
- `copyGenerated()` --calls--> `generateProfileFile()`  [EXTRACTED]
  src/admin/ProfileEditor.tsx → src/admin/generators.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Portfolio projects listed in llms.txt** — public_llms_senderrr, public_llms_fastapi_foundation, public_llms_panchayat_tax_portal, public_llms_alphaforge, public_llms_polystore, public_llms_tiffin, public_llms_nebuladb [EXTRACTED 1.00]

## Communities (25 total, 8 thin omitted)

### Community 0 - "Admin.tsx"
Cohesion: 0.06
Nodes (55): class-variance-authority, clsx, @radix-ui/react-label, @radix-ui/react-slot, @radix-ui/react-switch, @radix-ui/react-tabs, react, tailwind-merge (+47 more)

### Community 1 - "scene.ts"
Cohesion: 0.10
Nodes (25): AxisDragHandle, lockOriginPosition(), FormationId, init(), activate(), initFocusGroupFallbacks(), initWorkFilterAndStackLinks(), readPalette() (+17 more)

### Community 2 - "package.json"
Cohesion: 0.12
Nodes (16): name, private, type, version, @astrojs/check, autoprefixer, eslint, lucide-react (+8 more)

### Community 3 - "physics.ts"
Cohesion: 0.08
Nodes (45): Props, ACCEL_FORWARD, ACCEL_REVERSE, BOOST_ACCEL_MULT, BOOST_SPEED_MULT, createInitialVehicle(), createWorldState(), HOP_IMPULSE (+37 more)

### Community 4 - "axis-drag.test.ts"
Cohesion: 0.08
Nodes (23): attachAxisDragControls(), AttachAxisDragOptions, AxisDragController, AxisDragControllerOptions, createAxisDragController(), TrackedPointer, AxisDragInput, AxisMode (+15 more)

### Community 5 - "formations.ts"
Cohesion: 0.21
Nodes (25): addVec(), alphaforge(), Builder, builders, buildFormation(), fastapi(), fibonacciSphere(), Formation (+17 more)

### Community 6 - "index.astro"
Cohesion: 0.06
Nodes (30): Props, Props, StageConfig, curlQuotes(), slugOf(), splitLead(), [bioIntro, bioProblems, bioPhones, bioCraft, bioYears, bioOpen], copy (+22 more)

### Community 7 - "components.json"
Cohesion: 0.12
Nodes (16): aliases, components, hooks, lib, ui, utils, rsc, $schema (+8 more)

### Community 8 - "dependencies"
Cohesion: 0.12
Nodes (16): dependencies, astro, @astrojs/react, class-variance-authority, clsx, lucide-react, @radix-ui/react-label, @radix-ui/react-slot (+8 more)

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

### Community 19 - "use-toast.ts"
Cohesion: 0.14
Nodes (25): Toast, ToastAction, ToastActionElement, ToastClose, ToastDescription, ToastProps, ToastTitle, toastVariants (+17 more)

### Community 20 - "world.ts"
Cohesion: 0.05
Nodes (34): three, AxisAngles, AxisMode, CameraRig, createCameraRig(), DEFAULT_ANGLES, attachDriveControls(), emitInput() (+26 more)

### Community 21 - "eslint.config.js"
Cohesion: 0.33
Nodes (5): @eslint/js, eslint-plugin-react-hooks, eslint-plugin-react-refresh, globals, typescript-eslint

### Community 22 - "scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, lint, preview

## Knowledge Gaps
- **156 isolated node(s):** `$schema`, `style`, `rsc`, `tsx`, `config` (+151 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 216 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `three` connect `world.ts` to `hero-scene.ts`, `scene.ts`, `package.json`, `physics.ts`?**
  _High betweenness centrality (0.349) - this node is a cross-community bridge._
- **What connects `$schema`, `style`, `rsc` to the rest of the system?**
  _156 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Admin.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.059097127222982215 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Admin.tsx` to `package.json`, `use-toast.ts`?**
  _High betweenness centrality (0.106) - this node is a cross-community bridge._
- **Should `scene.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.09747899159663866 - nodes in this community are weakly interconnected._
- **Why does `dependencies` connect `dependencies` to `package.json`?**
  _High betweenness centrality (0.048) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.11764705882352941 - nodes in this community are weakly interconnected._