import { describe, it, expect } from 'vitest';
import { pagePosition, cameraZ, scrollForIndex, scrollHeightVh, wrapLines } from '../src/scripts/sketch/layout';

const m = (s: string) => s.length * 10;
describe('trail layout', () => {
  it('pagePosition', () => {
    expect(pagePosition(0)).toEqual({ x: -3.4, y: 0.3, z: -8 });
    expect(pagePosition(1)).toEqual({ x: 3.4, y: -0.5, z: -17 });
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
});
