import { EdgesGeometry, Group, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial } from 'three';
import type { BufferAttribute, BufferGeometry, Line } from 'three';

// "boiling" pencil lines: two jittered copies of every edge, re-jittered ~9 times a second
const boilers: { pos: BufferAttribute; base: Float32Array; amt: number }[] = [];
const fillMat = new MeshBasicMaterial({ color: '#fbf8f1', polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
const ink = new LineBasicMaterial({ color: '#2a2622' });
const ink2 = new LineBasicMaterial({ color: '#2a2622', transparent: true, opacity: 0.4 });

export function boilable<T extends LineSegments | Line>(obj: T, amt: number): T {
  const pos = obj.geometry.attributes.position as BufferAttribute;
  boilers.push({ pos, base: Float32Array.from(pos.array), amt });
  return obj;
}

export function sketchy(geo: BufferGeometry, { fill = true, amt = 0.045 }: { fill?: boolean; amt?: number } = {}): Group {
  const g = new Group();
  if (fill) g.add(new Mesh(geo, fillMat));
  const edges = new EdgesGeometry(geo, 15);
  for (const m of [ink, ink2]) g.add(boilable(new LineSegments(edges.clone(), m), amt));
  return g;
}

export function boil(): void {
  for (const { pos, base, amt } of boilers) {
    for (let i = 0; i < base.length; i++) pos.array[i] = base[i] + (Math.random() - 0.5) * amt;
    pos.needsUpdate = true;
  }
}
