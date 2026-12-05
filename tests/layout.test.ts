import { describe, it, expect } from 'vitest';
import { pagePosition, cameraFov, cameraPan, cameraZ, scrollForIndex, scrollHeightVh, wrapLines, penLoop } from '../src/scripts/sketch/layout';

const m = (s: string) => s.length * 10;
describe('trail layout', () => {
  it('pagePosition', () => {
    expect(pagePosition(0)).toEqual({ x: -3.4, y: 0.3, z: -8 });
    expect(pagePosition(1)).toEqual({ x: 3.4, y: -0.5, z: -17 });
  });
  it('wide screens keep the plain view: no pan, FOV 50', () => {
    for (const a of [4 / 3, 1280 / 800, 16 / 9, 21 / 9]) {
      expect(cameraFov(a)).toBe(50);
      for (const z of [14, 2, -3, -61]) expect(cameraPan(z, 8, a)).toBeCloseTo(0);
    }
  });
  const tan = (a: number) => Math.tan((cameraFov(a) / 2) * Math.PI / 180) * a; // visible half-width per unit ahead
  const narrow = [320 / 568, 375 / 812, 390 / 844, 768 / 1024, 1, 1.2];
  it('at its viewing spot a page fits on screen at its hovered size', () => {
    for (const a of [...narrow, 16 / 9, 21 / 9]) for (let i = 0; i < 8; i++) {
      const pan = cameraPan(pagePosition(i).z + 10, 8, a);
      expect(Math.abs(pagePosition(i).x - pan) + 4.3 * 1.08 / 2).toBeLessThanOrEqual(10 * tan(a));
    }
  });
  it('on narrow screens the camera faces each page on its own side, and the page just passed is out of view', () => {
    for (const a of narrow) for (let i = 1; i < 8; i++) {
      const pan = cameraPan(pagePosition(i).z + 10, 8, a);
      expect(Math.sign(pan)).toBe(Math.sign(pagePosition(i).x));
      // page i-1 sits 1 unit ahead, turned 0.28 rad: its inner edge must clear the view at its far corner
      const inner = Math.abs(pagePosition(i - 1).x - pan) - 2.15 * Math.cos(0.28);
      expect(inner).toBeGreaterThan((1 + 2.15 * Math.sin(0.28)) * tan(a));
    }
  });
  it('cameraPan eases between spots and stays within the trail', () => {
    expect(cameraPan(pagePosition(0).z + 10 - 4.5, 8, 375 / 812)).toBeCloseTo(0);
    expect(cameraPan(14, 8, 375 / 812)).toBe(cameraPan(2, 8, 375 / 812));
    expect(cameraPan(-500, 8, 375 / 812)).toBe(cameraPan(pagePosition(7).z + 10, 8, 375 / 812));
    expect(cameraFov(375 / 812)).toBeGreaterThan(50);
    expect(cameraFov(375 / 812)).toBeLessThan(60);
  });
  it('cameraZ', () => {
    expect(cameraZ(0, 8)).toBe(14);
    expect(cameraZ(1, 8)).toBe(-61);
    expect(cameraZ(1, 1)).toBe(2);
    expect(cameraZ(NaN, 5)).toBe(14);
    expect(cameraZ(2, 5)).toBe(cameraZ(1, 5));
  });
  it('scrollForIndex', () => {
    expect(scrollForIndex(7, 8, 1000)).toBe(1000);
    expect(scrollForIndex(0, 8, 1000)).toBeCloseTo(160);
    expect(scrollForIndex(0, 1, 0)).toBe(0);
    expect(Number.isFinite(scrollForIndex(0, 0, 500))).toBe(true);
  });
  it('scrollHeightVh', () => { expect(scrollHeightVh(0)).toBe(180); expect(scrollHeightVh(8)).toBe(720); });
  it('wrapLines wraps by measured width', () =>
    expect(wrapLines('How I storyboard a 30-second loop', 120, m, 4)).toEqual(['How I', 'storyboard a', '30-second', 'loop']));
  it('wrapLines caps lines with an ellipsis', () =>
    expect(wrapLines('How I storyboard a 30-second loop', 120, m)).toEqual(['How I', 'storyboard a', '30-second…']));
  it('wrapLines keeps an over-long word on its own line', () =>
    expect(wrapLines('Supercalifragilistic', 50, m)).toEqual(['Supercalifragilistic']));
  it('penLoop circles the box with one smooth path', () => {
    const d = penLoop(100, 50, 200, 150);
    const pts = [...d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map(p => [+p[1], +p[2]]);
    expect(d.startsWith('M')).toBe(true);
    expect(pts).toHaveLength(65);
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    // it reaches past every side of the box, so it reads as a loop around it
    expect(Math.min(...xs)).toBeLessThan(100);
    expect(Math.max(...xs)).toBeGreaterThan(300);
    expect(Math.min(...ys)).toBeLessThan(50);
    expect(Math.max(...ys)).toBeGreaterThan(200);
  });
});
