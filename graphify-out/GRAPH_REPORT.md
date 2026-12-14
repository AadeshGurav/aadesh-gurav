# Graph Report - elkhorn-wt-graphify  (2026-12-14)

## Corpus Check
- 6 files · ~19,906 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 319 nodes · 611 edges · 19 communities (13 shown, 6 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 13 edges (avg confidence: 0.84)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Admin editor and form UI
- Stage controller and demos
- Build and package config
- Toast notification UI
- Astro pages and SEO
- Formations math and builders
- Portfolio content modules
- shadcn component config
- Runtime dependencies
- Dev tooling and linting
- WebGL stage scene
- TypeScript configuration
- Portfolio projects and bio
- Admin gate and crawler policy
- Brand icons
- Placeholder asset
- Security contact
- Render deployment

## God Nodes (most connected - your core abstractions)
1. `cn()` - 22 edges
2. `createStage()` - 16 edges
3. `react` - 13 edges
4. `ProjectsEditor()` - 12 edges
5. `Admin()` - 12 edges
6. `SkillsEditor()` - 11 edges
7. `Button` - 11 edges
8. `Label` - 11 edges
9. `Stage` - 11 edges
10. `Input` - 10 edges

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

## Communities (19 total, 6 thin omitted)

### Community 0 - "Admin editor and form UI"
Cohesion: 0.11
Nodes (30): class-variance-authority, lucide-react, @radix-ui/react-switch, @radix-ui/react-tabs, react, Admin(), ADMIN_PASSWORD, esc() (+22 more)

### Community 1 - "Stage controller and demos"
Cohesion: 0.08
Nodes (24): three, Demo, DemoPhase, DEMOS, DemoStep, stepsReached(), DEMO_IDS, buildFormation() (+16 more)

### Community 2 - "Build and package config"
Cohesion: 0.06
Nodes (33): name, private, scripts, build, dev, lint, preview, type (+25 more)

### Community 3 - "Toast notification UI"
Cohesion: 0.14
Nodes (24): Toast, ToastAction, ToastActionElement, ToastClose, ToastDescription, ToastProps, ToastTitle, toastVariants (+16 more)

### Community 4 - "Astro pages and SEO"
Cohesion: 0.09
Nodes (16): content, Props, buildStructuredData(), [bioIntro, bioProblems, bioPhones, bioCraft, bioYears, bioOpen], copy, filterTechs, focusgroupToolbar, github (+8 more)

### Community 5 - "Formations math and builders"
Cohesion: 0.27
Nodes (21): addVec(), alphaforge(), Builder, builders, fastapi(), fibonacciSphere(), Formation, groupCentres() (+13 more)

### Community 6 - "Portfolio content modules"
Cohesion: 0.23
Nodes (12): contact, allProjects, profile, projects, skills, ContactInfo, Profile, Project (+4 more)

### Community 7 - "shadcn component config"
Cohesion: 0.12
Nodes (16): aliases, components, hooks, lib, ui, utils, rsc, $schema (+8 more)

### Community 8 - "Runtime dependencies"
Cohesion: 0.12
Nodes (16): dependencies, astro, @astrojs/react, class-variance-authority, clsx, lucide-react, @radix-ui/react-label, @radix-ui/react-slot (+8 more)

### Community 9 - "Dev tooling and linting"
Cohesion: 0.12
Nodes (16): devDependencies, @astrojs/check, autoprefixer, eslint, @eslint/js, eslint-plugin-react-hooks, eslint-plugin-react-refresh, globals (+8 more)

### Community 10 - "WebGL stage scene"
Cohesion: 0.27
Nodes (12): createStage(), fitDistance(), frame(), placeLabels(), renderOnce(), resize(), setLabels(), stepDemo() (+4 more)

### Community 11 - "TypeScript configuration"
Cohesion: 0.17
Nodes (11): astro/tsconfigs/base, compilerOptions, baseUrl, jsx, jsxImportSource, paths, skipLibCheck, strict (+3 more)

### Community 12 - "Portfolio projects and bio"
Cohesion: 0.18
Nodes (10): humans.txt team and stack credits, Aadesh Gurav (backend engineer), AlphaForge trading research (private), FastAPI foundation template, NebulaDB Rust database, Panchayat tax portal (private), polystore multi-database record, Senderrr WhatsApp broadcasting (+2 more)

## Knowledge Gaps
- **122 isolated node(s):** `ButtonProps`, `TextareaProps`, `ProjectMedia`, `Props`, `Action` (+117 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 150 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `three` connect `Stage controller and demos` to `Build and package config`?**
  _High betweenness centrality (0.174) - this node is a cross-community bridge._
- **What connects `ButtonProps`, `TextareaProps`, `ProjectMedia` to the rest of the system?**
  _122 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Admin editor and form UI` be split into smaller, more focused modules?**
  _Cohesion score 0.1110204081632653 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Admin editor and form UI` to `Build and package config`, `Toast notification UI`?**
  _High betweenness centrality (0.146) - this node is a cross-community bridge._
- **Should `Stage controller and demos` be split into smaller, more focused modules?**
  _Cohesion score 0.07926829268292683 - nodes in this community are weakly interconnected._
- **Why does `dependencies` connect `Runtime dependencies` to `Build and package config`?**
  _High betweenness centrality (0.077) - this node is a cross-community bridge._
- **Should `Build and package config` be split into smaller, more focused modules?**
  _Cohesion score 0.06306306306306306 - nodes in this community are weakly interconnected._