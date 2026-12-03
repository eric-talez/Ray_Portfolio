import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import { remarkVideoEmbeds } from './src/lib/remark-video-embeds';

export const base = '/';

export default defineConfig({
  base,
  markdown: { processor: unified({ remarkPlugins: [[remarkVideoEmbeds, { base }]] }) },
});
