import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, ConeGeometry, CylinderGeometry, DodecahedronGeometry, Fog, Group, IcosahedronGeometry,
  Line, LineDashedMaterial, Mesh, MeshBasicMaterial, OctahedronGeometry, PerspectiveCamera, PlaneGeometry, Raycaster, Scene, TorusGeometry,
  Vector2, Vector3, WebGLRenderer,
} from 'three';
import { CAMERA_START_Z, GAP, cameraFov, cameraPan, cameraZ, pagePosition, penLoop, scrollForIndex, scrollHeightVh } from './sketch/layout';
import { boil, boilable, sketchy } from './sketch/lines';
import { pageTexture, type TrailItem } from './sketch/page-card';

export function startSketchWorld(list: HTMLOListElement): boolean {
  const canvas = document.createElement('canvas');
  if (!(canvas.getContext('webgl2'))) return false;

  const coarse = matchMedia('(pointer: coarse)').matches;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const links = [...list.querySelectorAll('a')];
  const items: TrailItem[] = links.map(a => ({
    title: a.dataset.title ?? '', meta: a.dataset.meta ?? '', type: a.dataset.type as TrailItem['type'], image: a.dataset.image ?? '', href: a.href,
  }));
  const count = items.length;

  // reuses the probe's context, whose default attributes already give antialias and alpha
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(1); // 1px lines get scaled up on hi-dpi screens and read softer, like pencil
  renderer.setClearColor(0x000000, 0);
  const scene = new Scene();
  scene.fog = new Fog('#f5efe3', 18, 44);
  const camera = new PerspectiveCamera(50, 1, 0.1, 120);

  // the work, as taped-up pages along a path
  const pics: Mesh[] = [];
  const cards = items.map((item, i) => {
    const grp = new Group();
    const pic = new Mesh(new PlaneGeometry(4, 3), new MeshBasicMaterial({ map: pageTexture(item) }));
    pics.push(pic); grp.add(pic);
    grp.add(sketchy(new BoxGeometry(4.3, 3.3, 0.06), { fill: false, amt: 0.06 }));
    const tape = new Mesh(new PlaneGeometry(1.1, 0.38), new MeshBasicMaterial({ color: '#e6d6a5', transparent: true, opacity: 0.85 }));
    tape.position.set(0, 1.62, 0.04); tape.rotation.z = (Math.random() - 0.5) * 0.3; grp.add(tape);
    const { x, y, z } = pagePosition(i);
    grp.position.set(x, y, z);
    grp.rotation.set(0, x > 0 ? -0.28 : 0.28, (Math.random() - 0.5) * 0.1);
    grp.userData.ry = grp.rotation.y;
    scene.add(grp);
    return grp;
  });

  // doodles floating between the pages
  const depth = (count - 1) * GAP;
  const doodleGeos = [new IcosahedronGeometry(1, 0), new BoxGeometry(1.4, 1.4, 1.4), new ConeGeometry(0.9, 1.8, 7),
    new CylinderGeometry(0.7, 0.7, 1.6, 9), new OctahedronGeometry(1), new DodecahedronGeometry(0.95), new TorusGeometry(0.8, 0.3, 6, 12)];
  const doodles: Group[] = [];
  for (let i = 0; i < (coarse ? 18 : 36); i++) {
    const m = sketchy(doodleGeos[i % doodleGeos.length]);
    m.position.set((i % 2 ? 1 : -1) * (6.5 + Math.random() * 5), (Math.random() - 0.5) * 9, 8 - Math.random() * (depth + 26));
    m.scale.setScalar(0.5 + Math.random() * 0.9);
    m.rotation.set(Math.random() * 6, Math.random() * 6, 0);
    m.userData = { sx: (Math.random() - 0.5) * 0.006, sy: (Math.random() - 0.5) * 0.01, bob: Math.random() * 6, y0: m.position.y };
    scene.add(m); doodles.push(m);
  }

  // a dashed red trail you follow
  const pts = [new Vector3(0, -3.2, 12), ...cards.map(c => new Vector3(c.position.x * 0.3, c.position.y - 2.7, c.position.z))];
  const path = new Line(new BufferGeometry().setFromPoints(new CatmullRomCurve3(pts).getPoints(500)),
    new LineDashedMaterial({ color: '#d6452b', dashSize: 0.35, gapSize: 0.25 }));
  path.computeLineDistances(); scene.add(boilable(path, 0.03));

  // interaction
  const intro = document.getElementById('intro')!, label = document.getElementById('label')!, dot = document.getElementById('dot')!;
  const end = document.getElementById('trail-end')!, title = label.querySelector('b')!, meta = label.querySelector('span')!;
  let prog = 0, mx = 0, my = 0, px = 0, py = 0, hovered = -1, focused = -1, labelW = 0; // px/py: eased parallax
  const ndc = new Vector2(9, 9), ray = new Raycaster(), v = new Vector3();
  const maxScroll = () => document.documentElement.scrollHeight - innerHeight;
  const onScroll = () => {
    prog = Math.min(1, scrollY / maxScroll());
    intro.style.opacity = String(Math.max(0, 1 - prog * 22));
    dot.style.top = prog * 100 + '%';
    end.classList.toggle('show', prog > 0.97);
  };
  const resize = () => {
    renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.fov = cameraFov(camera.aspect);
    camera.updateProjectionMatrix(); onScroll();
  };

  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;inset:0;z-index:0';
  document.body.append(canvas);
  document.body.style.height = scrollHeightVh(count) + 'vh';
  document.documentElement.classList.add('has-3d');

  addEventListener('scroll', onScroll);
  addEventListener('resize', resize); resize();
  if (!coarse) addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; ndc.set(mx, -my); });
  addEventListener('wheel', () => { focused = -1; }, { passive: true });
  addEventListener('pointerdown', () => { focused = -1; });
  // leaving: the red pen circles the picked page, the scene fades to paper, then we go
  const pen = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  pen.setAttribute('aria-hidden', 'true');
  pen.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:7;pointer-events:none';
  document.body.append(pen);
  let leaving = false;
  const leave = (card: Group, href: string) => {
    leaving = true;
    document.head.append(Object.assign(document.createElement('link'), { rel: 'prefetch', href })); // loads while the pen draws
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [cx, cy] of [[-2.15, -1.65], [2.15, -1.65], [2.15, 1.65], [-2.15, 1.65]]) {
      v.set(cx, cy, 0).applyMatrix4(card.matrixWorld).project(camera);
      const sx = (v.x + 1) / 2 * innerWidth, sy = (1 - v.y) / 2 * innerHeight;
      x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
    }
    pen.innerHTML = `<path d="${penLoop(x0, y0, x1 - x0, y1 - y0)}" fill="none" stroke="#d6452b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
    const path = pen.firstElementChild as SVGPathElement, len = path.getTotalLength();
    path.style.strokeDasharray = `${len} ${len}`;
    path.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 420, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' }).finished
      .then(() => document.body.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, delay: 60, fill: 'forwards' }).finished)
      .then(() => { location.href = href; }, () => {}); // cancelled by a bfcache restore: stay
  };
  // Back restores this page from the bfcache with the fade still applied
  addEventListener('pageshow', e => {
    if (!e.persisted) return;
    document.body.getAnimations({ subtree: true }).forEach(a => a.cancel()); // the pen's draw too, or its finish would still navigate
    leaving = false; pen.innerHTML = '';
  });
  canvas.addEventListener('click', e => {
    if (hovered < 0 || leaving) return;
    const { href } = items[hovered];
    if (e.ctrlKey || e.metaKey) open(href, '_blank', 'noopener');
    else if (still) location.href = href;
    else leave(cards[hovered], href);
  });
  canvas.addEventListener('auxclick', e => { if (e.button === 1 && hovered >= 0) open(items[hovered].href, '_blank', 'noopener'); });
  links.forEach((a, i) => {
    // the clipped link's outline can't be seen, so its page's label is the focus indicator
    a.addEventListener('focus', () => { focused = i; scrollTo({ top: scrollForIndex(i, count, maxScroll()) }); });
    a.addEventListener('blur', () => { focused = -1; });
  });

  camera.position.set(0, 0, CAMERA_START_Z);
  boil(); // reduced motion still gets one jitter, so lines stay sketchy
  let lastBoil = 0;
  renderer.setAnimationLoop(t => {
    if (leaving) return; // hold the last frame so the pen ring stays on the picked page
    if (!still && t - lastBoil > 110) { boil(); lastBoil = t; }
    const tz = cameraZ(prog, count);
    camera.position.z = still ? tz : camera.position.z + (tz - camera.position.z) * 0.08;
    if (!still) {
      px += (mx * 1.3 - px) * 0.05;
      py += (-my * 0.8 - py) * 0.05;
      for (const m of doodles) { m.rotation.x += m.userData.sx; m.rotation.y += m.userData.sy; m.position.y = m.userData.y0 + Math.sin(t * 0.0007 + m.userData.bob) * 0.3; }
    }
    const pan = cameraPan(camera.position.z, count, camera.aspect);
    camera.position.x = pan + px; camera.position.y = py;
    camera.lookAt(pan + px * 0.4, py * 0.4, camera.position.z - 10);

    let h = focused;
    if (h < 0 && coarse) {
      // the page whose viewing spot (10 units in front of it, as scrollForIndex uses) is nearest the camera;
      // plain nearest would pick the page just passed, which sits beside the camera out of view
      let best = Infinity;
      cards.forEach((c, i) => { const d = Math.abs(camera.position.z - c.position.z - 10); if (d < best && d < GAP / 2) { best = d; h = i; } });
    } else if (h < 0) {
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects(pics)[0];
      h = hit && hit.distance < 24 ? pics.indexOf(hit.object as Mesh) : -1;
    }
    if (h !== hovered) {
      hovered = h; document.body.style.cursor = h >= 0 ? 'pointer' : '';
      label.style.opacity = h >= 0 ? '1' : '0';
      if (h >= 0) { title.textContent = items[h].title; meta.textContent = items[h].meta; labelW = label.offsetWidth; }
    }
    cards.forEach((c, i) => {
      const on = i === hovered;
      c.rotation.y += ((on ? 0 : c.userData.ry) - c.rotation.y) * 0.1;
      c.scale.setScalar(c.scale.x + ((on ? 1.08 : 1) - c.scale.x) * 0.1);
    });
    if (hovered >= 0) {
      v.set(-2.1, 2.1, 0).applyMatrix4(cards[hovered].matrixWorld).project(camera);
      label.style.opacity = v.z > 1 ? '0' : '1'; // behind the camera project() mirrors the point
      // clamped so the label stays on screen; a long title over a page near the edge would run off it
      const lx = Math.max(8, Math.min((v.x + 1) / 2 * innerWidth, innerWidth - labelW - 8));
      label.style.transform = `translate(${lx}px,${(1 - v.y) / 2 * innerHeight - 60}px) rotate(-3deg)`;
    }
    renderer.render(scene, camera);
  });
  return true;
}
