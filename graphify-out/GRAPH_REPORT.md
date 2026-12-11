# Graph Report - elkhorn  (2026-12-11)

## Corpus Check
- 43 files · ~31,832 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 282 nodes · 521 edges · 17 communities (12 shown, 5 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 12 edges (avg confidence: 0.84)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Admin editor UI
- Build and package config
- WebGL stage scene
- Toast notification UI
- Formations math and tests
- Content generators
- shadcn component config
- Runtime dependencies
- Dev tooling and linting
- Astro layouts and pages
- TypeScript configuration
- Portfolio projects and hero
- Admin gate and crawler policy
- Brand icons
- Placeholder asset
- Render deployment

## God Nodes (most connected - your core abstractions)
1. `cn()` - 22 edges
2. `react` - 13 edges
3. `Admin()` - 12 edges
4. `ProjectsEditor()` - 12 edges
5. `SkillsEditor()` - 11 edges
6. `Button` - 11 edges
7. `Label` - 11 edges
8. `Input` - 10 edges
9. `Builder` - 9 edges
10. `ProfileEditor()` - 9 edges

## Surprising Connections (you probably didn't know these)
- `Open Graph share card: exactly-once messaging hero` --references--> `Aadesh Gurav (backend engineer)`  [INFERRED]
  public/og-image.png → public/llms.txt
- `robots.txt disallows /admin` --rationale_for--> `Admin content editor at /admin`  [INFERRED]
  public/robots.txt → README.md
- `ToastAction` --calls--> `cn()`  [EXTRACTED]
  src/components/ui/toast.tsx → src/lib/utils.ts
- `Admin()` --calls--> `Toaster()`  [EXTRACTED]
  src/admin/Admin.tsx → src/components/ui/toaster.tsx
- `copyGenerated()` --calls--> `generateSkillsFile()`  [EXTRACTED]
  src/admin/SkillsEditor.tsx → src/admin/generators.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Portfolio projects listed in llms.txt** — public_llms_senderrr, public_llms_tiffin, public_llms_fastapi_boilerplate, public_llms_optiflow, public_llms_nebuladb, public_llms_jarvis [EXTRACTED 1.00]

## Communities (17 total, 5 thin omitted)

### Community 0 - "Admin editor UI"
Cohesion: 0.15
Nodes (23): class-variance-authority, lucide-react, react, Admin(), ADMIN_PASSWORD, generateSkillsFile(), ProfileEditor(), ProjectsEditor() (+15 more)

### Community 1 - "Build and package config"
Cohesion: 0.06
Nodes (35): name, private, scripts, build, dev, lint, preview, type (+27 more)

### Community 2 - "WebGL stage scene"
Cohesion: 0.11
Nodes (18): three, FormationId, init(), readPalette(), stageEl, createStage(), fitDistance(), frame() (+10 more)

### Community 3 - "Toast notification UI"
Cohesion: 0.13
Nodes (24): Toast, ToastAction, ToastActionElement, ToastClose, ToastDescription, ToastProps, ToastTitle, toastVariants (+16 more)

### Community 4 - "Formations math and tests"
Cohesion: 0.18
Nodes (20): addVec(), Builder, builders, buildFormation(), fastapi(), fibonacciSphere(), Formation, FORMATION_IDS (+12 more)

### Community 5 - "Content generators"
Cohesion: 0.17
Nodes (17): esc(), generateProfileFile(), generateProjectsFile(), copyGenerated(), copyGenerated(), contact, allProjects, profile (+9 more)

### Community 6 - "shadcn component config"
Cohesion: 0.12
Nodes (16): aliases, components, hooks, lib, ui, utils, rsc, $schema (+8 more)

### Community 7 - "Runtime dependencies"
Cohesion: 0.12
Nodes (16): dependencies, astro, @astrojs/react, class-variance-authority, clsx, lucide-react, @radix-ui/react-label, @radix-ui/react-slot (+8 more)

### Community 8 - "Dev tooling and linting"
Cohesion: 0.12
Nodes (16): devDependencies, @astrojs/check, autoprefixer, eslint, @eslint/js, eslint-plugin-react-hooks, eslint-plugin-react-refresh, globals (+8 more)

### Community 9 - "Astro layouts and pages"
Cohesion: 0.12
Nodes (9): content, jsonLd, Props, [bioIntro, bioProblems, bioPhones, bioCraft, bioYears, bioOpen], github, linkedin, listFormat, stageFor (+1 more)

### Community 10 - "TypeScript configuration"
Cohesion: 0.17
Nodes (11): astro/tsconfigs/base, compilerOptions, baseUrl, jsx, jsxImportSource, paths, skipLibCheck, strict (+3 more)

### Community 11 - "Portfolio projects and hero"
Cohesion: 0.22
Nodes (8): Aadesh Gurav (backend engineer), FastAPI Boilerplate, JARVIS AI operating system, NebulaDB Rust database, OptiFlow clinic system, Senderrr WhatsApp gateway, tiffin canteen system, Open Graph share card: exactly-once messaging hero

## Knowledge Gaps
- **108 isolated node(s):** `ButtonProps`, `TextareaProps`, `Action`, `ActionType`, `State` (+103 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 135 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `three` connect `WebGL stage scene` to `Build and package config`?**
  _High betweenness centrality (0.164) - this node is a cross-community bridge._
- **What connects `ButtonProps`, `TextareaProps`, `Action` to the rest of the system?**
  _108 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Admin editor UI` be split into smaller, more focused modules?**
  _Cohesion score 0.148664343786295 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Admin editor UI` to `Build and package config`, `Toast notification UI`?**
  _High betweenness centrality (0.163) - this node is a cross-community bridge._
- **Should `Build and package config` be split into smaller, more focused modules?**
  _Cohesion score 0.059379217273954114 - nodes in this community are weakly interconnected._
- **Why does `dependencies` connect `Runtime dependencies` to `Build and package config`?**
  _High betweenness centrality (0.086) - this node is a cross-community bridge._
- **Should `WebGL stage scene` be split into smaller, more focused modules?**
  _Cohesion score 0.10846560846560846 - nodes in this community are weakly interconnected._