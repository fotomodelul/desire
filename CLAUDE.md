# About this site

This file describes this site's stack, structure, and conventions. **Keep it updated and short**: when the site gains a backend, new conventions, or significant structure, edit this file (and the README) in place so future sessions inherit that knowledge. This file is loaded into every session, so it describes the current state only. Never add dated or per-task entries, change logs, or test results, even if earlier ones exist. Put notable decisions in `docs/HISTORY.md` as one line each, and keep this file under about 200 lines.

## Stack

- Website built with Astro 7, TypeScript (strict mode, extends `astro/tsconfigs/strict`), Tailwind CSS when the project uses it (v4 via `@tailwindcss/vite`, or v3 via `tailwind.config.js`; stay on the major the project uses; without it, follow the project's existing styling approach and don't add Tailwind unless asked)
- Pages are **static-first** (`output: "static"`, with per-page opt-out for on-demand rendering) with React 19 **islands** (via `@astrojs/react`) for interactive sections only
- `@astrojs/sitemap` for sitemap generation
- `@/*` (and `~/*`) alias `src/` (see `tsconfig.json`)
- Use **yarn**, never npm

## Architecture

### Static-first rendering

Pages are prerendered to static HTML at build time by default. Do NOT set `prerender = false` on a page unless it genuinely requires server rendering. Pages and API endpoints (`src/pages/**/*.ts`) that need request-time server code opt out with `export const prerender = false`, which requires a server adapter in `astro.config.ts`: keep the existing one, or add `@astrojs/cloudflare` if there is none.

### Islands architecture

- Build content with `.astro` components. They ship zero JavaScript by default.
- Use React components ONLY for sections that need client-side interactivity (forms with state, carousels, toggles).
- Every React island must have an explicit `client:*` directive:

```astro
---
import SignupForm from "@/components/SignupForm";
---
<SignupForm client:visible />
```

- Prefer `client:visible` (hydrate when scrolled into view) or `client:idle`; use `client:load` only for above-the-fold interactivity.

## Theming

Keep colors and typography centralized in the site's existing theme setup (`src/styles/global.css`, Tailwind config, or theme files) and use them through Tailwind classes (or the project's own styling approach) — never hardcode values per page. When changing colors/typography, update the central definitions. Support both light and dark with readable contrast if the site supports both. Use the site's existing component and icon libraries before adding new ones.

### Layouts & Navigation

- Shared page chrome lives in `src/layouts/` (e.g. `Layout.astro` with `<head>`, nav, footer)
- Every page sets a unique `title` and `description` through its layout props
- Navigation uses plain `<a href="/path">` links (Astro is an MPA — no client router)

## File Structure & Conventions

### Adding a New Page

1. Create a `.astro` file in `src/pages/` (e.g., `src/pages/pricing.astro`) — the file path is the URL
2. Wrap content in the shared layout from `src/layouts/` (e.g. `import Layout from "@/layouts/Layout.astro";`)
3. Dynamic routes use bracket syntax (`src/pages/blog/[slug].astro`) and, when prerendered, must export `getStaticPaths()`

### Images

Use `astro:assets` for optimized images (create `src/assets/` for source images on first use):

```astro
---
import { Image } from "astro:assets";
import hero from "@/assets/hero.png";
---
<Image src={hero} alt="Product screenshot" />
```

### Environment Variables

- Prefix with `PUBLIC_` for client-side access
- Access via `import.meta.env.PUBLIC_MY_VAR` (server-only vars omit the prefix)
- Files: `.env`, `.env.local`, `.env.development`, `.env.production`

### Domains & Deployment

Publishing and custom domains are managed through Draftbit's **Publishing settings**. Static builds for external hosting use `DESIRENET_STANDALONE_BUILD=1` to exclude preview integrations and are uploaded to the destination domain root. Do NOT set `site` (or any domain/hostname) in `astro.config.ts` — the platform supplies the real site URL at publish time, and the sitemap integration gets its absolute URLs from that.

## SEO Requirements

- Unique `<title>` and meta description per page
- Semantic HTML: one `<h1>` per page, ordered heading hierarchy
- Descriptive `alt` text on all images
- The sitemap integration generates `sitemap-index.xml` automatically at publish time

## Important Notes

- Use **yarn** (never npm)
- Do NOT add react-router or any SPA routing — Astro file-based routing only
- Do NOT import React components without a `client:*` directive if they need interactivity
- Tailwind CSS for all styling when the project uses it; avoid scoped `<style>` blocks unless a one-off is genuinely simpler

## Astro 7 Requirements

- The compiler errors on malformed HTML: close every non-void element and never use invalid nesting (e.g., no block elements like `<div>` inside `<p>`).
- `compressHTML: true` is set in `astro.config.ts` to preserve whitespace between inline elements; do not remove it.
- Do NOT create `src/fetch.ts` — that filename is reserved by Astro advanced routing.
- Markdown renders with Astro's native pipeline (Sätteri); remark/rehype plugins additionally require `@astrojs/markdown-remark` with `processor: unified()`.

## Draftbit starter structure (if present)

Sites created from the Draftbit starter ship with the pieces below. Follow them where they exist; don't add them to sites that don't have them.

- **Theming:** Dark is the default in `src/styles/global.css`. The light override uses `data-theme=light` on the document root and the shared layout restores the user's preference before rendering. Keep the color values in `src/theming/themes/` matched to the CSS tokens. Shared chat styling lives in `src/styles/webchat.css`.
- **Utilities:** `src/lib/utils.ts` exports the `cn` class-merge helper; `tailwindcss-animate` is installed.

## Current state

<!-- Update this section as the site evolves: connected backend and how data flows,
     key pages, content structure, env vars the site expects, known TODOs. -->

- Romanian routes for welcome (`/`), channels and private conversations (`/conversatii/`), and preferences (`/preferinte/`). The chat workspace is a React island and the pages remain prerendered.
- The nickname and preferences can be saved in the browser. The starting channels are #trivia, #modele, and #scrabble.
- The React chat island connects to the existing DesireNET IRC network through the secure gateway adapter in `src/lib/chat/irc.ts`. The default gateway and IRC target are configured in `src/lib/chat/transport.ts` and can be overridden with `PUBLIC_DESIRENET_GATEWAY_URL` and `PUBLIC_DESIRENET_IRC_SERVER`.
- The chat composer inserts Unicode emoji and IRC emoticons, and starts video rooms on DesireNET’s existing Jitsi service at `https://web.desirenet.org`. Invitations are sent through the selected IRC conversation.
