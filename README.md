# Portfolio

The personal site of **Nagalekha Ramesh**, software engineer in Boston. It's built with [Astro](https://astro.build): a static site that ships almost no JavaScript.

## Quick start

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # static output in dist/
npm run preview   # serve the built site
```

## Editing content

**Every word on the site lives in [`src/data/content.ts`](src/data/content.ts).** Update roles, projects, open-source PRs, Substack posts or testimonials there; the components only handle layout.

| What | Where |
|:--|:--|
| Text, links, metrics | `src/data/content.ts` |
| Résumé PDF | `public/Nagalekha_Ramesh_Resume.pdf` |
| Testimonial photos | `src/assets/people/` (auto-optimized to WebP at build) |
| Colours, type, spacing | `src/styles/global.css` (`:root` tokens) |
| Social share image | `public/og.png` (1200×630) |

## Design principles

The redesign borrows the habits that the most-referenced developer portfolios share (Brittany Chiang, Lee Robinson, Rauno Freiberg, Paco Coursey, Josh Comeau, Emil Kowalski and others):

1. **Say who you are in one line.** The hero leads with a clear statement, a live "Now" panel and two calls to action (email, résumé), all above the fold.
2. **Outcomes over adjectives.** Every project is a short case study (*problem → approach → outcome*) anchored on a number that moved: 5h → 30m, −30% MTTR, 100K+ tickets.
3. **Proof beats claims.** Merged open-source PRs, hackathon wins, published writing and full recommendation letters are all one click away.
4. **Typographic restraint.** One serif for display (Instrument Serif), one sans for reading (Inter), one mono for metadata (JetBrains Mono), one accent colour. Fonts are self-hosted; there are no icon fonts or UI libraries.
5. **Scannable, then deep.** Numbered sections, collapsible experience, and letters in a dialog: skimmable in 30 seconds, with detail on demand.
6. **Craft in the details.** A ⌘K / Ctrl+K (or `/`) command menu, Boston local time, a copy-email button, Dark (default), Light and Plain modes that remember your choice, and subtle scroll reveals.
7. **Make it fun enough to stay.** A cinematic superhero-team look, all original: polished-metal titles with a light glint, an armour-style 3D badge, a holographic HUD and an “assemble” intro where the name flies together. There’s a built-in arcade game, *Incident Response*: defend HQ from bugs, alerts and P1 outages, and collect gold intel files that each reveal a fact about me (12 in all, saved as a dossier). Thirteen hidden medals reward exploring. Recruiters still get the essentials first: role, location, experience and education on the first screen. Built with three.js, GSAP, Lenis, canvas 2D and canvas-confetti. Motion is off for `prefers-reduced-motion`, and Plain mode keeps it quiet.

8. **Let visitors try the work, not just read about it.**
   - **Fit check:** a recruiter pastes a job description and gets a fit score, skills backed by links to real work, honest gaps, the most relevant experience and a summary to copy. It runs entirely in the browser (`src/data/skills.ts`, `src/scripts/fitcheck.ts`).
   - **Playable case studies:** the Ticketdude check-in race (spreadsheet vs. scanner, timed) and the incident war room, a grounded-answer demo on sample incidents (`src/scripts/demos.ts`).
   - **Ask my AI:** a chat panel that answers from the site's own content with numbered sources. By default it runs offline (BM25 retrieval in the browser). Deploy the worker in [`worker/`](worker/README.md) and set the `PUBLIC_ASK_ENDPOINT` repo variable to get Claude-written answers grounded in the same knowledge base (`/knowledge.json`, built from `content.ts`).

To add a profile photo, save it as `src/assets/profile.jpg` (or .png/.webp) and it appears on the hero ID card in About.
8. **Fast and accessible by default.** Static HTML that paints instantly (the 3D scene and motion load afterwards), a skip link, visible focus rings, semantic landmarks, native `<details>` and `<dialog>`, and respect for `prefers-reduced-motion`. The page works fully without JavaScript.

## Deploying

The site deploys to **GitHub Pages** automatically on every push to `main`, via [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). It's live at <https://nagalekha.github.io/portfolio/>.

One-time setup: in the repo go to **Settings → Pages → Source** and choose **GitHub Actions**.

Because it's served from `/portfolio/`, `astro.config.mjs` sets `base: '/portfolio'`. Paths to files in `public/` go through `withBase()` from `src/data/content.ts`.

**Moving to a custom domain or Vercel/Netlify:** set `site` to the new URL and remove `base` in `astro.config.mjs`. Nothing else needs to change. On Vercel, import the repo and keep the defaults (framework preset "Astro", output `dist`).
