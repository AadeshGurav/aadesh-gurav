# Graph Report - elkhorn  (2026-12-11)

## Corpus Check
- 1 files · ~0 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 296 nodes · 568 edges · 18 communities (12 shown, 6 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 12 edges (avg confidence: 0.84)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Admin editor UI
- Build and package config
- Formations math and tests
- WebGL stage scene
- Admin form controls
- SEO and structured data
- shadcn component config
- Runtime dependencies
- Dev tooling and linting
- Toast notification UI
- TypeScript configuration
- Portfolio projects and bio
- Admin gate and crawler policy
- Brand icons
- Placeholder asset
- Security contact
- Render deployment

## God Nodes (most connected - your core abstractions)
1. `cn()` - 22 edges
2. `createStage()` - 14 edges
3. `react` - 13 edges
4. `ProjectsEditor()` - 12 edges
5. `Admin()` - 12 edges
6. `SkillsEditor()` - 11 edges
7. `Button` - 11 edges
8. `Label` - 11 edges
9. `Input` - 10 edges
10. `Builder` - 9 edges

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

## Communities (18 total, 6 thin omitted)

### Community 0 - "Admin editor UI"
Cohesion: 0.09
Nodes (36): class-variance-authority, lucide-react, @radix-ui/react-label, react, ADMIN_PASSWORD, esc(), generateProfileFile(), generateProjectsFile() (+28 more)

### Community 1 - "Build and package config"
Cohesion: 0.07
Nodes (31): name, private, scripts, build, dev, lint, preview, type (+23 more)

### Community 2 - "Formations math and tests"
Cohesion: 0.19
Nodes (25): addVec(), alphaforge(), Builder, builders, buildFormation(), fastapi(), fibonacciSphere(), Formation (+17 more)

### Community 3 - "WebGL stage scene"
Cohesion: 0.10
Nodes (20): three, FormationId, init(), readPalette(), stageEl, createStage(), fitDistance(), frame() (+12 more)

### Community 4 - "Admin form controls"
Cohesion: 0.19
Nodes (17): clsx, @radix-ui/react-tabs, tailwind-merge, Admin(), TabsContent, TabsList, TabsTrigger, Toast (+9 more)

### Community 5 - "SEO and structured data"
Cohesion: 0.12
Nodes (11): content, Props, buildStructuredData(), [bioIntro, bioProblems, bioPhones, bioCraft, bioYears, bioOpen], copy, github, linkedin, listFormat (+3 more)

### Community 6 - "shadcn component config"
Cohesion: 0.12
Nodes (16): aliases, components, hooks, lib, ui, utils, rsc, $schema (+8 more)

### Community 7 - "Runtime dependencies"
Cohesion: 0.12
Nodes (16): dependencies, astro, @astrojs/react, class-variance-authority, clsx, lucide-react, @radix-ui/react-label, @radix-ui/react-slot (+8 more)

### Community 8 - "Dev tooling and linting"
Cohesion: 0.12
Nodes (16): devDependencies, @astrojs/check, autoprefixer, eslint, @eslint/js, eslint-plugin-react-hooks, eslint-plugin-react-refresh, globals (+8 more)

### Community 9 - "Toast notification UI"
Cohesion: 0.17
Nodes (15): ToastActionElement, ToastProps, Action, ActionType, actionTypes, addToRemoveQueue(), dispatch(), genId() (+7 more)

### Community 10 - "TypeScript configuration"
Cohesion: 0.17
Nodes (11): astro/tsconfigs/base, compilerOptions, baseUrl, jsx, jsxImportSource, paths, skipLibCheck, strict (+3 more)

### Community 11 - "Portfolio projects and bio"
Cohesion: 0.18
Nodes (10): humans.txt team and stack credits, Aadesh Gurav (backend engineer), AlphaForge trading research (private), FastAPI foundation template, NebulaDB Rust database, Panchayat tax portal (private), polystore multi-database record, Senderrr WhatsApp broadcasting (+2 more)

## Knowledge Gaps
- **113 isolated node(s):** `ButtonProps`, `TextareaProps`, `ProjectMedia`, `Formation`, `PartLabel` (+108 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 139 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `three` connect `WebGL stage scene` to `Build and package config`?**
  _High betweenness centrality (0.162) - this node is a cross-community bridge._
- **What connects `ButtonProps`, `TextareaProps`, `ProjectMedia` to the rest of the system?**
  _113 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Admin editor UI` be split into smaller, more focused modules?**
  _Cohesion score 0.0929281122150789 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Admin editor UI` to `Build and package config`, `Admin form controls`, `Toast notification UI`?**
  _High betweenness centrality (0.157) - this node is a cross-community bridge._
- **Should `Build and package config` be split into smaller, more focused modules?**
  _Cohesion score 0.06722689075630252 - nodes in this community are weakly interconnected._
- **Why does `dependencies` connect `Runtime dependencies` to `Build and package config`?**
  _High betweenness centrality (0.082) - this node is a cross-community bridge._
- **Should `WebGL stage scene` be split into smaller, more focused modules?**
  _Cohesion score 0.10344827586206896 - nodes in this community are weakly interconnected._