import { describe, expect, it } from 'vitest';

import { imageSources, retryUrl } from '@/lib/use-image-fallback';

describe('retryUrl', () => {
  it('adds a retry marker so the browser asks again instead of reusing the failure', () => {
    expect(retryUrl('/images/home-keys.webp')).toBe('/images/home-keys.webp?retry=1');
  });

  it('keeps an existing query string', () => {
    expect(retryUrl('https://cdn.test/a.webp?w=640')).toBe('https://cdn.test/a.webp?w=640&retry=1');
  });
});

describe('imageSources', () => {
  it('drops empty candidates and repeats, keeping the order', () => {
    expect(imageSources('/a.webp', null, '', undefined, '/a.webp', '/b.webp')).toEqual([
      '/a.webp',
      '/b.webp',
    ]);
  });
});
