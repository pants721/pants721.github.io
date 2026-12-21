// RSS feed of ramblings at /rss.xml.
import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import type { APIContext } from 'astro';
import { firstSentence } from '../lib/first-sentence';
import { titleText } from '../lib/title';

export async function GET(context: APIContext) {
  const posts = (await getCollection('ramblings', ({ data }) => !data.draft))
    .sort((a, b) => b.data.pubDate.getTime() - a.data.pubDate.getTime());

  return rss({
    title: 'nukem.dev',
    description: 'of wires and words and stars',
    site: context.site!,
    trailingSlash: false,
    items: posts.map(post => ({
      title: titleText(post.data.title),
      pubDate: post.data.pubDate,
      description: post.data.description || firstSentence(post.body),
      categories: [post.data.type],
      link: `/ramblings/${post.id}`,
    })),
  });
}
