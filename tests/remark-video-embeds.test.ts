import { describe, it, expect } from 'vitest';
import { remarkVideoEmbeds } from '../src/lib/remark-video-embeds';

const yt = 'https://youtu.be/aqz-KE-bpKQ';
const link = (url: string) => ({ type: 'link', url, children: [{ type: 'text', value: url }] });
const run = (children: any[]) => { const tree = { type: 'root', children }; remarkVideoEmbeds({ base: '/' })(tree); return tree.children; };

describe('remarkVideoEmbeds', () => {
  it('replaces a paragraph holding only a video link', () => {
    const [node] = run([{ type: 'paragraph', children: [link(yt)] }]);
    expect(node.type).toBe('html');
    expect(node.value).toContain('youtube-nocookie.com/embed/aqz-KE-bpKQ');
  });
  it('leaves a link inside a sentence alone', () =>
    expect(run([{ type: 'paragraph', children: [{ type: 'text', value: 'see ' }, link(yt)] }])[0].type).toBe('paragraph'));
  it('leaves non-video links alone', () =>
    expect(run([{ type: 'paragraph', children: [link('https://example.com/')] }])[0].type).toBe('paragraph'));
  it('only touches top-level paragraphs', () =>
    expect(run([{ type: 'list', children: [{ type: 'paragraph', children: [link(yt)] }] }])[0].children[0].type).toBe('paragraph'));
});
