// Video shelves among Browse's recipe shelves (Kyle, 2026-12-06: videos "should just be more
// core on the discovery page", and they are recipe videos). Each recipe shelf that has a
// matching Watch topic is followed by a shelf of those videos; the creator of the week's
// shelf by their own videos. Built at build time from src/lib/watch.ts. A shelf with too few
// videos isn't shown, and the topic shelves follow Watch's seasons (the holiday one only in
// November and December).
import { MIN_SHELF, forCreator, newest, topicShelves, totalFor, totals } from './watch';
import type { VideoCard } from './watch';

export type BrowseVideoShelf = {
  id: string;
  title: string;
  videos: VideoCard[];
  seeAll: { href: string; count: number; kind: string; id: string };
  link?: { href: string; label: string; data?: Record<string, string> };
};

/** Recipe shelf (src/lib/collections.mjs) to the Watch topic (src/lib/watch-topics.mjs) and title of the videos after it. */
const AFTER: Record<string, { topic: string; title: string }> = {
  thanksgiving: { topic: 'holiday', title: 'Holiday cooking videos' },
  curries: { topic: 'curry', title: 'Curry videos' },
  soups: { topic: 'soup', title: 'Soup and stew videos' },
  weeknight: { topic: 'quick', title: 'Quick recipe videos' },
};

const topics = new Map(topicShelves().map((t) => [t.id, t]));

/** The video shelf to show after a recipe shelf, or null. `creator` is the creator of the week on the spotlight shelf. */
export function videosAfter(shelf: string, creator?: { id: string; name: string }): BrowseVideoShelf | null {
  if (shelf === 'new')
    return {
      id: 'v-new',
      title: 'New recipe videos',
      videos: newest(12),
      seeAll: { href: '/watch/?all=1', count: totals.videos, kind: 'all', id: 'all' },
      link: { href: '/watch/', label: 'Go to Watch', data: { watchLink: 'browse' } },
    };
  if (shelf === 'spotlight' && creator) {
    const videos = forCreator(creator.id).videos;
    if (videos.length < MIN_SHELF) return null;
    return { id: 'v-spotlight', title: `Watch ${creator.name}`, videos, seeAll: { href: `/watch/?cook=${encodeURIComponent(creator.id)}`, count: totalFor(creator.id), kind: 'cook', id: creator.id } };
  }
  const m = AFTER[shelf];
  const t = m && topics.get(m.topic);
  if (!m || !t) return null;
  return { id: `v-${shelf}`, title: m.title, videos: t.videos, seeAll: { href: `/watch/?topic=${t.id}`, count: t.total, kind: 'topic', id: t.id } };
}
