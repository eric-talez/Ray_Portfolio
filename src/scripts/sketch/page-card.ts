import { CanvasTexture, SRGBColorSpace } from 'three';
import { wrapLines } from './layout';

export type TrailItem = { title: string; meta: string; type: 'video' | 'drawing' | 'writing'; image: string; href: string };

// a lined-paper page with the title in handwriting and the meta in red
export function paperCardCanvas(item: TrailItem): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 384;
  const x = c.getContext('2d')!;
  x.fillStyle = '#fbf8f1'; x.fillRect(0, 0, 512, 384);
  x.strokeStyle = '#d4cab8'; x.lineWidth = 2;
  for (let y = 150; y < 360; y += 30) { x.beginPath(); x.moveTo(36, y); x.lineTo(476, y); x.stroke(); }
  x.fillStyle = '#2a2622'; x.font = '600 46px Caveat, cursive';
  wrapLines(item.title, 440, s => x.measureText(s).width).forEach((line, i) => x.fillText(line, 36, 70 + i * 48));
  x.fillStyle = '#d6452b'; x.font = '400 28px Caveat, cursive'; x.fillText(item.meta, 36, 350);
  return c;
}

export function pageTexture(item: TrailItem): CanvasTexture {
  const canvas = paperCardCanvas(item);
  const x = canvas.getContext('2d')!;
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  let pictured = false;
  // canvas text needs Caveat loaded: redraw the card once it is, unless the image has replaced it
  Promise.all([document.fonts.load('600 46px Caveat'), document.fonts.load('400 28px Caveat')])
    .catch(() => {})
    .then(() => { if (!pictured) { x.drawImage(paperCardCanvas(item), 0, 0); tex.needsUpdate = true; } });
  if (item.image) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      pictured = true;
      const s = Math.max(512 / img.naturalWidth, 384 / img.naturalHeight), w = img.naturalWidth * s, h = img.naturalHeight * s;
      x.drawImage(img, (512 - w) / 2, (384 - h) / 2, w, h);
      if (item.type === 'video') {
        x.fillStyle = 'rgba(255,255,255,.92)'; x.beginPath(); x.arc(256, 192, 42, 0, 7); x.fill();
        x.fillStyle = '#111'; x.beginPath(); x.moveTo(244, 168); x.lineTo(244, 216); x.lineTo(282, 192); x.fill();
      }
      tex.needsUpdate = true;
    };
    img.src = item.image; // on error the paper card stays
  }
  return tex;
}
