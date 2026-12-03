import { joinBase } from './paths';

export type VideoSource =
  | { type: 'youtube'; id: string }
  | { type: 'vimeo'; id: string; hash?: string }
  | { type: 'drive'; id: string }
  | { type: 'file'; src: string };

const YOUTUBE_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com']);
const VIMEO_HOSTS = new Set(['vimeo.com', 'www.vimeo.com']);
const DRIVE_HOSTS = new Set(['drive.google.com']);
const ID = /^[\w-]+$/;
const FILE = /\.(mp4|webm)$/i;

const escapeAttr = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** Recognise a video link or local/remote video file. Never throws; returns null when unrecognised. */
export function parseVideo(value: string): VideoSource | null {
  const v = value.trim();
  // Site-local path such as /videos/loop.webm; "//host/..." is a protocol-relative URL, not local.
  if (v.startsWith('/') && !v.startsWith('//')) {
    return FILE.test(v.split(/[?#]/)[0]) ? { type: 'file', src: v } : null;
  }
  let url: URL;
  try {
    url = new URL(v);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  const host = url.hostname.toLowerCase();
  const segs = url.pathname.split('/').filter(Boolean);

  if (host === 'youtu.be' || YOUTUBE_HOSTS.has(host)) {
    let id: string | null | undefined;
    if (host === 'youtu.be') id = segs[0];
    else if (url.pathname === '/watch') id = url.searchParams.get('v');
    else if (segs[0] === 'shorts' || segs[0] === 'embed') id = segs[1];
    return id && ID.test(id) ? { type: 'youtube', id } : null;
  }
  if (VIMEO_HOSTS.has(host)) {
    const m = /^\/(\d+)(?:\/([\w-]+))?\/?$/.exec(url.pathname);
    if (!m) return null;
    return m[2] ? { type: 'vimeo', id: m[1], hash: m[2] } : { type: 'vimeo', id: m[1] };
  }
  if (DRIVE_HOSTS.has(host)) {
    const m = /^\/file\/d\/([\w-]+)/.exec(url.pathname);
    return m ? { type: 'drive', id: m[1] } : null;
  }
  return FILE.test(url.pathname) ? { type: 'file', src: v } : null;
}

export function embedUrl(v: Exclude<VideoSource, { type: 'file' }>): string {
  if (v.type === 'youtube') return `https://www.youtube-nocookie.com/embed/${v.id}`;
  if (v.type === 'vimeo') return `https://player.vimeo.com/video/${v.id}` + (v.hash ? `?h=${v.hash}` : '');
  return `https://drive.google.com/file/d/${v.id}/preview`;
}

export function youtubeThumbnail(id: string): string {
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}

/** Player markup (no CSS; `.player` styling lands in a later task). `base` prefixes site-local files. */
export function videoEmbedHtml(v: VideoSource, title: string, base: string): string {
  const t = escapeAttr(title);
  if (v.type === 'file') {
    const src = v.src.startsWith('/') && !v.src.startsWith('//') ? joinBase(base, v.src) : v.src;
    return `<div class="player"><video controls preload="metadata" src="${escapeAttr(src)}" aria-label="${t}"></video></div>`;
  }
  return `<div class="player"><iframe src="${escapeAttr(embedUrl(v))}" title="${t}" loading="lazy" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe></div>`;
}
