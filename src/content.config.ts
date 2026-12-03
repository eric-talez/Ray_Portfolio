import { defineCollection, type ImageFunction } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { parseVideo } from './lib/video';

// image() lets any non-path string through (e.g. "javascript:..."), so reject other schemes before it sees the value
const art = (image: ImageFunction) =>
  z.preprocess(
    (v, ctx) => {
      if (typeof v === 'string' && /^[a-z][a-z0-9+.-]*:/i.test(v) && !/^https?:/i.test(v)) {
        ctx.issues.push({ code: 'custom', message: 'must be a local image path or an http(s) URL', input: v });
      }
      return v;
    },
    z.union([image(), z.url({ protocol: /^https?$/ })]),
  );

const shared = {
  title: z.string().min(1),
  date: z.coerce.date(),
  featured: z.boolean().default(false),
  summary: z.string().optional(),
  draft: z.boolean().default(false),
};

const videos = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/videos' }),
  schema: ({ image }) =>
    z
      .object({
        ...shared,
        video: z.string().refine(v => parseVideo(v) !== null, 'video must be a YouTube, Vimeo or Google Drive link, or an .mp4/.webm file'),
        kind: z.enum(['animation', 'recording']).default('animation'),
        thumbnail: art(image).optional(),
      })
      .refine(d => d.thumbnail !== undefined || parseVideo(d.video)?.type === 'youtube', {
        message: 'thumbnail is required unless the video is on YouTube',
        path: ['thumbnail'],
      }),
});

const drawings = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/drawings' }),
  schema: ({ image }) =>
    z.object({
      ...shared,
      image: art(image),
      medium: z.string().optional(),
      alt: z.string().optional(),
    }),
});

const writing = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/writing' }),
  schema: ({ image }) => z.object({ ...shared, cover: art(image).optional() }),
});

export const collections = { videos, drawings, writing };
