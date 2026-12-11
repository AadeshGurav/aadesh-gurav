# Graph Report - elkhorn  (2026-12-11)

## Corpus Check
- Corpus is ~41,100 words - fits in a single context window. You may not need a graph.

## Summary
- 219 nodes · 400 edges · 16 communities (10 shown, 6 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 3 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Admin UI dependencies
- Build and package config
- Content data and generators
- shadcn component config
- Toast notification state
- Runtime dependencies
- Dev tooling and linting
- TypeScript configuration
- Toast UI components
- Portfolio projects and profile
- Astro layouts and pages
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
9. `ProfileEditor()` - 9 edges
10. `Toaster()` - 9 edges

## Surprising Connections (you probably didn't know these)
- `Open Graph share card` --references--> `Aadesh Gurav (backend engineer)`  [INFERRED]
  public/og-image.png → public/llms.txt
- `robots.txt disallows /admin` --rationale_for--> `Admin content editor at /admin`  [INFERRED]
  public/robots.txt → README.md
- `Admin()` --calls--> `Toaster()`  [EXTRACTED]
  src/admin/Admin.tsx → src/components/ui/toaster.tsx
- `copyGenerated()` --calls--> `generateProfileFile()`  [EXTRACTED]
  src/admin/ProfileEditor.tsx → src/admin/generators.ts
- `copyGenerated()` --calls--> `generateProjectsFile()`  [EXTRACTED]
  src/admin/ProjectsEditor.tsx → src/admin/generators.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Portfolio projects listed in llms.txt** — public_llms_senderrr, public_llms_tiffin, public_llms_fastapi_boilerplate, public_llms_optiflow, public_llms_nebuladb, public_llms_jarvis [EXTRACTED 1.00]

## Communities (16 total, 6 thin omitted)

### Community 0 - "Admin UI dependencies"
Cohesion: 0.10
Nodes (31): class-variance-authority, clsx, lucide-react, @radix-ui/react-label, @radix-ui/react-slot, react, tailwind-merge, Admin() (+23 more)

### Community 1 - "Build and package config"
Cohesion: 0.07
Nodes (32): name, private, scripts, build, dev, lint, preview, type (+24 more)

### Community 2 - "Content data and generators"
Cohesion: 0.21
Nodes (13): contact, allProjects, content, profile, projects, skills, ContactInfo, Profile (+5 more)

### Community 3 - "shadcn component config"
Cohesion: 0.12
Nodes (16): aliases, components, hooks, lib, ui, utils, rsc, $schema (+8 more)

### Community 4 - "Toast notification state"
Cohesion: 0.16
Nodes (16): ToastActionElement, ToastProps, Action, ActionType, actionTypes, addToRemoveQueue(), dispatch(), genId() (+8 more)

### Community 5 - "Runtime dependencies"
Cohesion: 0.12
Nodes (16): dependencies, astro, @astrojs/react, class-variance-authority, clsx, lucide-react, @radix-ui/react-label, @radix-ui/react-slot (+8 more)

### Community 6 - "Dev tooling and linting"
Cohesion: 0.12
Nodes (16): devDependencies, @astrojs/check, autoprefixer, eslint, @eslint/js, eslint-plugin-react-hooks, eslint-plugin-react-refresh, globals (+8 more)

### Community 7 - "TypeScript configuration"
Cohesion: 0.17
Nodes (11): astro/tsconfigs/base, compilerOptions, baseUrl, jsx, jsxImportSource, paths, skipLibCheck, strict (+3 more)

### Community 8 - "Toast UI components"
Cohesion: 0.42
Nodes (9): Toast, ToastAction, ToastClose, ToastDescription, ToastTitle, toastVariants, ToastViewport, Toaster() (+1 more)

### Community 9 - "Portfolio projects and profile"
Cohesion: 0.25
Nodes (8): Aadesh Gurav (backend engineer), FastAPI Boilerplate, JARVIS AI operating system, NebulaDB Rust database, OptiFlow clinic system, Senderrr WhatsApp gateway, tiffin canteen system, Open Graph share card

## Knowledge Gaps
- **100 isolated node(s):** `$schema`, `style`, `rsc`, `tsx`, `config` (+95 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 114 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `Admin UI dependencies` to `Toast UI components`, `Build and package config`, `Toast notification state`?**
  _High betweenness centrality (0.200) - this node is a cross-community bridge._
- **What connects `$schema`, `style`, `rsc` to the rest of the system?**
  _100 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Admin UI dependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.10448979591836735 - nodes in this community are weakly interconnected._
- **Why does `dependencies` connect `Runtime dependencies` to `Build and package config`?**
  _High betweenness centrality (0.104) - this node is a cross-community bridge._
- **Should `Build and package config` be split into smaller, more focused modules?**
  _Cohesion score 0.06507936507936508 - nodes in this community are weakly interconnected._
- **Why does `devDependencies` connect `Dev tooling and linting` to `Build and package config`?**
  _High betweenness centrality (0.104) - this node is a cross-community bridge._
- **Should `shadcn component config` be split into smaller, more focused modules?**
  _Cohesion score 0.11764705882352941 - nodes in this community are weakly interconnected._