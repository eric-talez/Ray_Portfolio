import { getCollection, type CollectionEntry } from 'astro:content';
import { newestFirst } from './collections';
import { withBase } from './paths';
import { youtubeThumbnail, parseVideo } from './video';

export type Section = 'videos' | 'drawings' | 'writing';
export type Piece = {
  section: Section; id: string; title: string; date: Date; featured: boolean;
  href: string; image: ImageMetadata | string | null; meta: string;
};

export async function getPublished<S extends Section>(s: S): Promise<CollectionEntry<S>[]> {
  return newestFirst(await getCollection(s, e => !e.data.draft));
}

export async function allPieces(): Promise<Piece[]> {
  const [videos, drawings, writing] = await Promise.all([getPublished('videos'), getPublished('drawings'), getPublished('writing')]);
  const base = (section: Section, e: { id: string; data: { title: string; date: Date; featured: boolean } }) => ({
    section, id: e.id, title: e.data.title, date: e.data.date, featured: e.data.featured, href: withBase(`/${section}/${e.id}/`),
  });
  const year = (d: Date) => d.getUTCFullYear();
  const pieces: Piece[] = [
    ...videos.map(e => {
      const v = parseVideo(e.data.video);
      const image = e.data.thumbnail ?? (v?.type === 'youtube' ? youtubeThumbnail(v.id) : null);
      return { ...base('videos', e), image, meta: `${e.data.kind} · ${year(e.data.date)}` };
    }),
    ...drawings.map(e => ({ ...base('drawings', e), image: e.data.image, meta: `${e.data.medium ?? 'drawing'} · ${year(e.data.date)}` })),
    ...writing.map(e => ({ ...base('writing', e), image: e.data.cover ?? null, meta: `essay · ${year(e.data.date)}` })),
  ];
  return pieces.sort((a, b) => b.date.getTime() - a.date.getTime());
}
