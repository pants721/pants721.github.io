// @ts-check
import { defineConfig } from 'astro/config';
import remarkBreaks from 'remark-breaks';

// https://astro.build/config
export default defineConfig({
  markdown: {
    // Treat a single newline in Markdown as a line break (<br>).
    remarkPlugins: [remarkBreaks],
  },
});
