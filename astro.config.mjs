// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  // GitHub Pages project site: https://nagalekha.github.io/portfolio/
  // For a custom domain or Vercel, set `site` to that URL and remove `base`.
  site: 'https://nagalekha.github.io',
  base: '/portfolio',
  build: { inlineStylesheets: 'auto' },
  prefetch: true,
});
