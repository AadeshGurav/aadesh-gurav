# Graph Report - subagent-Graphify-Updater-self-1287e0dc  (2026-12-14)

## Corpus Check
- 49 files · ~40,511 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 16 file(s) not represented in the graph (top: .css 7, (none) 3, .woff2 3)

## Summary
- 370 nodes · 719 edges · 20 communities (14 shown, 6 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 15 edges (avg confidence: 0.84)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `1292ed2d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Admin.tsx
- scene.ts
- package.json
- use-toast.ts
- index.astro
- formations.ts
- content/index.ts
- components.json
- dependencies
- devDependencies
- hero-math.ts
- compilerOptions
- Aadesh Gurav (backend engineer)
- Admin content editor at /admin
- Apple touch icon AG monogram
- Placeholder image
- security.txt vulnerability contact
- Static deployment on Render
- pull-up.test.ts

## God Nodes (most connected - your core abstractions)
1. `cn()` - 22 edges
2. `react` - 13 edges
3. `Admin()` - 12 edges
4. `ProjectsEditor()` - 12 edges
5. `createStage()` - 12 edges
6. `SkillsEditor()` - 11 edges
7. `Button` - 11 edges
8. `Label` - 11 edges
9. `Input` - 10 edges
10. `computeClosedFrames()` - 10 edges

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

## Communities (20 total, 6 thin omitted)

### Community 0 - "Admin.tsx"
Cohesion: 0.10
Nodes (34): class-variance-authority, clsx, lucide-react, @radix-ui/react-label, @radix-ui/react-slot, @radix-ui/react-switch, @radix-ui/react-tabs, react (+26 more)

### Community 1 - "scene.ts"
Cohesion: 0.11
Nodes (24): three, FormationId, init(), activate(), initFocusGroupFallbacks(), initWorkFilterAndStackLinks(), readPalette(), stageEl (+16 more)

### Community 2 - "package.json"
Cohesion: 0.07
Nodes (29): name, private, scripts, build, dev, lint, preview, type (+21 more)

### Community 3 - "use-toast.ts"
Cohesion: 0.14
Nodes (25): Toast, ToastAction, ToastActionElement, ToastClose, ToastDescription, ToastProps, ToastTitle, toastVariants (+17 more)

### Community 4 - "index.astro"
Cohesion: 0.10
Nodes (20): Props, StageConfig, curlQuotes(), slugOf(), splitLead(), [bioIntro, bioProblems, bioPhones, bioCraft, bioYears, bioOpen], copy, filterTechs (+12 more)

### Community 5 - "formations.ts"
Cohesion: 0.21
Nodes (25): addVec(), alphaforge(), Builder, builders, buildFormation(), fastapi(), fibonacciSphere(), Formation (+17 more)

### Community 6 - "content/index.ts"
Cohesion: 0.13
Nodes (18): contact, content, profile, projects, skills, timeline, ContactInfo, Profile (+10 more)

### Community 7 - "components.json"
Cohesion: 0.12
Nodes (16): aliases, components, hooks, lib, ui, utils, rsc, $schema (+8 more)

### Community 8 - "dependencies"
Cohesion: 0.12
Nodes (16): dependencies, astro, @astrojs/react, class-variance-authority, clsx, lucide-react, @radix-ui/react-label, @radix-ui/react-slot (+8 more)

### Community 9 - "devDependencies"
Cohesion: 0.12
Nodes (16): devDependencies, @astrojs/check, autoprefixer, eslint, @eslint/js, eslint-plugin-react-hooks, eslint-plugin-react-refresh, globals (+8 more)

### Community 10 - "hero-math.ts"
Cohesion: 0.09
Nodes (37): accumulateWeldedNormals(), add3(), buildBioluminescentMotes(), buildSignalManifold(), buildTelemetryRings(), computeClosedFrames(), computeParallaxTilt(), cross3() (+29 more)

### Community 11 - "compilerOptions"
Cohesion: 0.17
Nodes (11): astro/tsconfigs/base, compilerOptions, baseUrl, jsx, jsxImportSource, paths, skipLibCheck, strict (+3 more)

### Community 12 - "Aadesh Gurav (backend engineer)"
Cohesion: 0.18
Nodes (10): humans.txt team and stack credits, Aadesh Gurav (backend engineer), AlphaForge trading research (private), FastAPI foundation template, NebulaDB Rust database, Panchayat tax portal (private), polystore multi-database record, Senderrr WhatsApp broadcasting (+2 more)

### Community 19 - "pull-up.test.ts"
Cohesion: 0.26
Nodes (7): initPullUpReveals(), cleanup(), reveal(), scheduleSweep(), sweep(), shouldRevealRect(), FakeEl

## Knowledge Gaps
- **136 isolated node(s):** `$schema`, `style`, `rsc`, `tsx`, `config` (+131 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 159 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `three` connect `scene.ts` to `package.json`, `hero-math.ts`?**
  _High betweenness centrality (0.219) - this node is a cross-community bridge._
- **What connects `$schema`, `style`, `rsc` to the rest of the system?**
  _136 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Admin.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.09643605870020965 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Admin.tsx` to `package.json`, `use-toast.ts`?**
  _High betweenness centrality (0.130) - this node is a cross-community bridge._
- **Should `scene.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10967741935483871 - nodes in this community are weakly interconnected._
- **Why does `dependencies` connect `dependencies` to `package.json`?**
  _High betweenness centrality (0.068) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.07196969696969698 - nodes in this community are weakly interconnected._