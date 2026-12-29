// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://nagalekha.lovable.app',
  build: { inlineStylesheets: 'auto' },
  prefetch: true,
});
