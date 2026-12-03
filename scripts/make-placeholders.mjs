// Run once: node scripts/make-placeholders.mjs  (writes placeholder JPGs into src/content)
import sharp from 'sharp';

const PALETTES = [['#1d2b53', '#7e2553', '#ffcf6b', '#ff6b6b'], ['#81b29a', '#3d405b', '#e07a5f', '#f4f1de'], ['#264653', '#2a9d8f', '#e9c46a', '#f4a261'],
  ['#3a0ca3', '#4cc9f0', '#f72585', '#fff3b0'], ['#e76f51', '#f4a261', '#ffffff', '#264653']];
const W = 1600, H = 1200;

function svg(i) {
  const p = PALETTES[i % PALETTES.length];
  let s = i * 977 + 13;
  const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  let circles = '';
  for (let k = 0; k < 9; k++) circles += `<circle cx="${(r() * W).toFixed(0)}" cy="${(r() * H).toFixed(0)}" r="${(50 + r() * 280).toFixed(0)}" fill="${p[2 + (k % 2)]}" opacity=".85"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p[0]}"/><stop offset="1" stop-color="${p[1]}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#g)"/>${circles}</svg>`;
}

const files = [
  'src/content/drawings/fox-in-the-snow.jpg', 'src/content/drawings/harbour-at-dusk.jpg',
  'src/content/drawings/moth-study.jpg', 'src/content/drawings/unfinished-sketch.jpg', 'src/content/videos/night-market.jpg',
];
for (const [i, f] of files.entries()) {
  await sharp(Buffer.from(svg(i))).jpeg({ quality: 82 }).toFile(f);
  console.log('wrote', f);
}
