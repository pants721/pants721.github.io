import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const ramblings = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/ramblings' }),
  schema: z.object({
    title: z.string(),
    type: z.enum(['essay', 'poem', 'fiction', 'note', 'marginalia']),
    pubDate: z.coerce.date(),
    draft: z.boolean().default(false),
    description: z.string().optional(),
    /** The book a marginalia post is about. Matched loosely against the
        Goodreads shelves (see src/lib/marginalia.ts), so it only has to be
        close: "Ready Player One" finds "Ready Player One (Ready Player One, #1)". */
    book: z.object({
      title: z.string(),
      author: z.string(),
    }).optional(),
  }).refine(data => data.type !== 'marginalia' || data.book, {
    message: 'marginalia posts need a book: { title, author }',
    path: ['book'],
  }),
});

const work = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/work' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    url: z.string().url().optional(),
    tags: z.array(z.string()).default([]),
    pubDate: z.coerce.date(),
    draft: z.boolean().default(false),
  }),
});

const watches = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/watches' }),
  schema: ({ image }) => z.object({
    brand: z.string(),
    model: z.string(),
    /** Reference number, e.g. "SNK809". */
    reference: z.string().optional(),
    /** Movement, e.g. "automatic", "quartz", "hand-wound". */
    movement: z.string().optional(),
    /** Case size, e.g. "37mm". */
    size: z.string().optional(),
    /** Priority on the page: 1 is the top. Watches with the same rank (or
        none) are ordered by acquired, newest first; unranked ones come last. */
    rank: z.number().int().positive().optional(),
    /** When you got it. Breaks ties in rank, newest first. */
    acquired: z.coerce.date(),
    /** A sentence or two about the watch, shown under its details. */
    blurb: z.string().optional(),
    /** Optional photo, relative to the file, e.g. ./images/snk809.jpg */
    photo: image().optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { ramblings, work, watches };
