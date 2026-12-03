import { searchHref } from '@/lib/vehicle-search';

import { HOME_SEARCH_PATH, type HomeCategory } from './home.constants';

export function categoryHref(category: Pick<HomeCategory, 'params'>): string {
  return searchHref(HOME_SEARCH_PATH, category.params);
}

interface Spreadable {
  slug: string;
}

function scarcestFirst(pools: readonly (readonly Spreadable[])[]): number[] {
  return pools
    .map((pool, index) => ({ index, size: pool.length }))
    .sort((a, b) => a.size - b.size || a.index - b.index)
    .map((entry) => entry.index);
}

export function spreadCategoryCars<T extends Spreadable>(
  pools: readonly (readonly T[])[],
  count: number,
): T[][] {
  const shown = new Set<string>();
  const picked: T[][] = pools.map(() => []);
  const order = scarcestFirst(pools);

  for (let slot = 0; slot < count; slot += 1) {
    for (const index of order) {
      const pool = pools[index] ?? [];
      const chosen = picked[index] ?? [];
      const unpicked = pool.filter((car) => !chosen.some((taken) => taken.slug === car.slug));
      const next = unpicked.find((car) => !shown.has(car.slug)) ?? unpicked[0];
      if (!next) continue;
      chosen.push(next);
      shown.add(next.slug);
    }
  }
  return picked;
}
