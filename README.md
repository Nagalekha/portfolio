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
6. **Craft in the details.** A ⌘K / Ctrl+K (or `/`) command menu, Boston local time, a copy-email button, light and dark themes that follow your system and remember your choice, and subtle scroll reveals.
7. **Fast and accessible by default.** Static HTML, under 1 MB total including fonts and the PDF, a skip link, visible focus rings, semantic landmarks, native `<details>` and `<dialog>`, and respect for `prefers-reduced-motion`. The page works fully without JavaScript.

## Deploying

The output in `dist/` is plain static files, so it runs on any static host:

- **Vercel / Netlify / Cloudflare Pages:** framework preset "Astro", build command `npm run build`, output directory `dist`.
- **GitHub Pages:** use the official [`withastro/action`](https://github.com/withastro/action).

If you deploy to a custom domain, update `site` in `astro.config.mjs` so canonical URLs and the share image resolve correctly.
