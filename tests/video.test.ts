import { describe, it, expect } from 'vitest';
import { parseVideo, embedUrl, youtubeThumbnail, videoEmbedHtml } from '../src/lib/video';

const Y = 'aqz-KE-bpKQ';
describe('parseVideo', () => {
  it.each([
    [`https://www.youtube.com/watch?v=${Y}`, { type: 'youtube', id: Y }],
    [`https://m.youtube.com/watch?v=${Y}&t=42s`, { type: 'youtube', id: Y }],
    [`https://youtu.be/${Y}?si=abc`, { type: 'youtube', id: Y }],
    [`https://youtube.com/shorts/${Y}`, { type: 'youtube', id: Y }],
    ['https://vimeo.com/76979871', { type: 'vimeo', id: '76979871' }],
    ['https://vimeo.com/76979871/abc123def0', { type: 'vimeo', id: '76979871', hash: 'abc123def0' }],
    ['https://drive.google.com/file/d/1AbC_dEf-123/view?usp=sharing', { type: 'drive', id: '1AbC_dEf-123' }],
    ['https://example.com/loop.mp4', { type: 'file', src: 'https://example.com/loop.mp4' }],
    ['/videos/loop.webm', { type: 'file', src: '/videos/loop.webm' }],
  ])('%s', (input, expected) => expect(parseVideo(input)).toEqual(expected));

  it.each(['https://example.com/page', 'https://www.youtube.com/watch?list=PL123', 'loop.mov', ''])(
    'rejects %s', input => expect(parseVideo(input)).toBeNull());
});

describe('embedUrl / youtubeThumbnail', () => {
  it('youtube', () => expect(embedUrl({ type: 'youtube', id: Y })).toBe(`https://www.youtube-nocookie.com/embed/${Y}`));
  it('vimeo unlisted', () => expect(embedUrl({ type: 'vimeo', id: '76979871', hash: 'abc123def0' }))
    .toBe('https://player.vimeo.com/video/76979871?h=abc123def0'));
  it('drive', () => expect(embedUrl({ type: 'drive', id: '1AbC_dEf-123' })).toBe('https://drive.google.com/file/d/1AbC_dEf-123/preview'));
  it('thumbnail', () => expect(youtubeThumbnail(Y)).toBe(`https://i.ytimg.com/vi/${Y}/hqdefault.jpg`));
});

describe('videoEmbedHtml', () => {
  it('iframe escapes the title and lazy-loads', () => {
    const html = videoEmbedHtml({ type: 'youtube', id: Y }, 'Walk & "run"', '/');
    expect(html).toContain('class="player"');
    expect(html).toContain('title="Walk &amp; &quot;run&quot;"');
    expect(html).toContain('loading="lazy"');
    expect(html).toContain('allowfullscreen');
  });
  it('local file gets the base', () =>
    expect(videoEmbedHtml({ type: 'file', src: '/videos/loop.webm' }, 'Loop', '/ray/')).toContain('src="/ray/videos/loop.webm"'));
  it('remote file keeps its URL and uses native controls', () => {
    const html = videoEmbedHtml({ type: 'file', src: 'https://example.com/loop.mp4' }, 'Loop', '/ray/');
    expect(html).toContain('<video controls preload="metadata" src="https://example.com/loop.mp4"');
  });
});
