// @ts-check
import { defineConfig } from 'astro/config';
import remarkBreaks from 'remark-breaks';
import remarkTabs from './src/plugins/remark-tabs.mjs';
import rehypeSidenotes from './src/plugins/rehype-sidenotes.mjs';

// https://astro.build/config
export default defineConfig({
  // Public URL, used for absolute links in the RSS feed.
  site: 'https://nukem.dev',
  // Emit /ramblings.html, not /ramblings/index.html, so the host serves
  // /ramblings as-is instead of 301ing to /ramblings/. The redirect made
  // history record the slash URL, so links never showed as :visited.
  trailingSlash: 'never',
  build: { format: 'file' },
  // Old URLs from before writing/projects became ramblings/work.
  redirects: {
    '/writing': '/ramblings',
    '/writing/[slug]': '/ramblings/[slug]',
    '/writing/types/[type]': '/ramblings/types/[type]',
    '/projects': '/work',
    '/projects/[slug]': '/work/[slug]',
    '/watches': '/wristcheck',
  },
  markdown: {
    // remarkTabs: keep tab characters in prose (see the plugin).
    // remarkBreaks: treat a single newline as a line break (<br>).
    remarkPlugins: [remarkTabs, remarkBreaks],
    // rehypeSidenotes: footnotes ([^1]) become margin notes.
    rehypePlugins: [rehypeSidenotes],
    // Typographic dashes: "---" → em dash (—), "--" → en dash (–).
    smartypants: { dashes: 'oldschool' },
  },
});
