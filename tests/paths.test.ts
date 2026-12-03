import { describe, it, expect } from 'vitest';
import { joinBase } from '../src/lib/paths';

describe('joinBase', () => {
  it('root base', () => expect(joinBase('/', '/videos/')).toBe('/videos/'));
  it('sub-path base with slash', () => expect(joinBase('/ray/', '/videos/')).toBe('/ray/videos/'));
  it('sub-path base without slash', () => expect(joinBase('/ray', '/')).toBe('/ray/'));
  it('path without leading slash', () => expect(joinBase('/ray/', 'about/')).toBe('/ray/about/'));
});
