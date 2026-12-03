import { parseVideo, videoEmbedHtml } from './video';

type MdNode = { type: string; children?: MdNode[]; value?: string; url?: string };

/** Turns a paragraph holding only a recognised video link into a player. Top-level paragraphs only. */
export function remarkVideoEmbeds({ base }: { base: string }): (tree: MdNode) => void {
  return (tree) => {
    const children = tree.children;
    if (!children) return;
    children.forEach((node, i) => {
      if (node.type !== 'paragraph' || node.children?.length !== 1) return;
      const [child] = node.children;
      if (child.type !== 'link' || !child.url) return;
      const source = parseVideo(child.url);
      if (source) children[i] = { type: 'html', value: videoEmbedHtml(source, 'Video', base) };
    });
  };
}
