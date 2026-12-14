# Graph Report - subagent-GraphKeeper-Graphify-Updater-self-abb7510f  (2026-12-14)

## Corpus Check
- 72 files · ~54,289 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 21 file(s) not represented in the graph (top: .css 10, (none) 5, .woff2 3)

## Summary
- 571 nodes · 1179 edges · 21 communities (15 shown, 6 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 22 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `87150d7b`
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
- pull-up.test.ts
- drive/index.ts

## God Nodes (most connected - your core abstractions)
1. `cn()` - 22 edges
2. `AxisDragController` - 18 edges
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
- `copyGenerated()` --calls--> `generateProfileFile()`  [EXTRACTED]
  src/admin/ProfileEditor.tsx → src/admin/generators.ts
- `copyGenerated()` --calls--> `generateProjectsFile()`  [EXTRACTED]
  src/admin/ProjectsEditor.tsx → src/admin/generators.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Portfolio projects listed in llms.txt** — public_llms_senderrr, public_llms_fastapi_foundation, public_llms_panchayat_tax_portal, public_llms_alphaforge, public_llms_polystore, public_llms_tiffin, public_llms_nebuladb [EXTRACTED 1.00]

## Communities (21 total, 6 thin omitted)

### Community 0 - "Admin.tsx"
Cohesion: 0.07
Nodes (53): class-variance-authority, lucide-react, @radix-ui/react-toast, react, Admin(), ADMIN_PASSWORD, esc(), generateProfileFile() (+45 more)

### Community 1 - "scene.ts"
Cohesion: 0.10
Nodes (23): FormationId, init(), activate(), initFocusGroupFallbacks(), initWorkFilterAndStackLinks(), readPalette(), stageEl, createStage() (+15 more)

### Community 2 - "package.json"
Cohesion: 0.06
Nodes (34): name, private, scripts, build, dev, lint, preview, type (+26 more)

### Community 3 - "physics.ts"
Cohesion: 0.06
Nodes (62): three, Props, createCameraRig(), buildMonumentSculpture(), buildStationVisuals(), StationVisual, DrivePalette, ThreeDriveColors (+54 more)

### Community 4 - "axis-drag.test.ts"
Cohesion: 0.07
Nodes (27): attachAxisDragControls(), AttachAxisDragOptions, AxisDragController, AxisDragControllerOptions, createAxisDragController(), TrackedPointer, AxisDragInput, AxisMode (+19 more)

### Community 5 - "formations.ts"
Cohesion: 0.21
Nodes (25): addVec(), alphaforge(), Builder, builders, buildFormation(), fastapi(), fibonacciSphere(), Formation (+17 more)

### Community 6 - "index.astro"
Cohesion: 0.05
Nodes (46): Props, Props, StageConfig, contact, allProjects, content, profile, projects (+38 more)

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
Cohesion: 0.07
Nodes (44): AxisDragHandle, accumulateWeldedNormals(), add3(), buildBioluminescentMotes(), buildSignalManifold(), buildTelemetryRings(), computeClosedFrames(), computeParallaxTilt() (+36 more)

### Community 11 - "compilerOptions"
Cohesion: 0.17
Nodes (11): astro/tsconfigs/base, compilerOptions, baseUrl, jsx, jsxImportSource, paths, skipLibCheck, strict (+3 more)

### Community 12 - "Aadesh Gurav (backend engineer)"
Cohesion: 0.18
Nodes (10): humans.txt team and stack credits, Aadesh Gurav (backend engineer), AlphaForge trading research (private), FastAPI foundation template, NebulaDB Rust database, Panchayat tax portal (private), polystore multi-database record, Senderrr WhatsApp broadcasting (+2 more)

### Community 19 - "pull-up.test.ts"
Cohesion: 0.26
Nodes (7): initPullUpReveals(), cleanup(), reveal(), scheduleSweep(), sweep(), shouldRevealRect(), FakeEl

### Community 20 - "drive/index.ts"
Cohesion: 0.07
Nodes (17): AxisAngles, AxisMode, CameraRig, DEFAULT_ANGLES, attachDriveControls(), emitInput(), updateStick(), ControlsOptions (+9 more)

## Knowledge Gaps
- **158 isolated node(s):** `$schema`, `style`, `rsc`, `tsx`, `config` (+153 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 219 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `three` connect `physics.ts` to `scene.ts`, `package.json`, `hero-scene.ts`, `drive/index.ts`?**
  _High betweenness centrality (0.342) - this node is a cross-community bridge._
- **What connects `$schema`, `style`, `rsc` to the rest of the system?**
  _158 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Admin.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07416267942583732 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Admin.tsx` to `package.json`?**
  _High betweenness centrality (0.102) - this node is a cross-community bridge._
- **Should `scene.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10483870967741936 - nodes in this community are weakly interconnected._
- **Why does `dependencies` connect `dependencies` to `package.json`?**
  _High betweenness centrality (0.047) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.06116642958748222 - nodes in this community are weakly interconnected._