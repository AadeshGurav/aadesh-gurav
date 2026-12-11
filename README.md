# aadeshgurav.online

Personal portfolio for Aadesh Gurav. Astro (static output) + React + TypeScript.
The public site is plain static HTML; React, Tailwind CSS and shadcn/ui are used
only by the `/admin` content editor.

## Develop

```sh
npm install
npm run dev      # http://localhost:4000
```

```sh
npm run build    # type-check (astro check) + static build to dist/
npm run preview  # serve the production build locally
```

## Editing content

All real content — bio, skills, contact info, projects — lives in `src/content/`
and is the single source of truth for the site and the admin editor.

- `src/content/profile.ts` — name, role, bio, socials.
- `src/content/skills.ts` — skill groups.
- `src/content/contact.ts` — email + socials shown in the contact section.
- `src/content/projects.ts` — the project list. Each entry has:
  - `show: boolean` — whether it appears on the site.
  - `order: number` — display order (lower = first).

  To feature a project: find its entry and set `show: true`. To add a new one,
  add an entry with real `description`/`stack`/`repoUrl` and `show: true` — new
  entries default to `show: false` until you write real content for them.

## Admin editor

`/admin` (`src/pages/admin.astro`, mounting the React app in `src/admin/`) is a lightweight content editor gated by a password — not a real
backend, just a nicer way to edit content than hand-writing TypeScript:

1. Set `PUBLIC_ADMIN_PASSWORD` in Render → this service → Environment, and redeploy.
   (For local dev, put it in `.env.local`, which is gitignored.) Astro only exposes
   `PUBLIC_`-prefixed variables to client code, hence the name.
2. Visit `/admin`, enter the password.
3. Edit projects (show/hide, reorder, description, stack, links), profile, or
   skills, then hit **Copy** — it generates the exact file content for
   `src/content/*.ts`. Paste it in, commit, push.

**Important:** this is a soft gate, not real security. `PUBLIC_ADMIN_PASSWORD`
is a build-time env var, so it ends up readable in the shipped JS bundle —
anyone who opens dev tools can find it. It only keeps casual visitors from
finding the edit screen; it does not protect against a determined one, and
nothing behind it can change the live site by itself (every action just
generates text for you to paste and push yourself).

## Deployment

Static build (`npm run build` -> `dist/`), deployed on Render's static site tier,
served at `aadeshgurav.online`.

- **Publish directory:** `dist`
- **Build command:** `npm run build`
- **Environment:** `PUBLIC_ADMIN_PASSWORD` (renamed from `VITE_ADMIN_PASSWORD`).
- No rewrite rules: `/admin` is a real static page (`dist/admin/index.html`) and
  unknown URLs are served `dist/404.html`. Delete the old `/* -> /index.html`
  rewrite from the Render dashboard.
