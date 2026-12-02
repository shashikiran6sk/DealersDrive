import { describe, expect, it } from 'vitest';

import { spreadCategoryCars } from '@/features/home/utils';

/**
 * Five categories overlap — an automatic SUV with low kilometres is in three of
 * them — so the homepage asks each for a pool and deals the cars out, rather
 * than showing each category's newest three and repeating one car everywhere.
 */
function pool(...slugs: string[]) {
  return slugs.map((slug) => ({ slug }));
}

function slugs(picked: { slug: string }[][]): string[][] {
  return picked.map((cars) => cars.map((car) => car.slug));
}

describe('spreadCategoryCars', () => {
  it('gives every category a different lead car when the pools allow it', () => {
    const picked = spreadCategoryCars(
      [pool('shared', 'a1', 'a2'), pool('shared', 'b1'), pool('shared', 'c1', 'c2')],
      1,
    );
    expect(new Set(picked.map((cars) => cars[0]?.slug)).size).toBe(3);
  });

  it('lets the category with the fewest cars choose first', () => {
    const picked = spreadCategoryCars([pool('x', 'a1', 'a2', 'a3'), pool('x')], 1);
    expect(slugs(picked)).toEqual([['a1'], ['x']]);
  });

  it('keeps each pool’s own order — newest first stays newest first', () => {
    expect(slugs(spreadCategoryCars([pool('a', 'b', 'c')], 3))).toEqual([['a', 'b', 'c']]);
  });

  it('deals lead cars to every category before anyone gets a second', () => {
    const picked = spreadCategoryCars([pool('p', 'q', 'r'), pool('q', 'p', 's')], 2);
    expect(slugs(picked)).toEqual([
      ['p', 'r'],
      ['q', 's'],
    ]);
  });

  it('repeats a car only when a category has nothing unseen left', () => {
    const picked = spreadCategoryCars([pool('only'), pool('only', 'other')], 2);
    expect(slugs(picked)).toEqual([['only'], ['other', 'only']]);
  });

  it('never shows the same car twice inside one category', () => {
    expect(slugs(spreadCategoryCars([pool('a', 'a', 'b')], 3))).toEqual([['a', 'b']]);
  });

  it('leaves an empty pool empty', () => {
    expect(slugs(spreadCategoryCars([pool(), pool('a')], 3))).toEqual([[], ['a']]);
  });
});
