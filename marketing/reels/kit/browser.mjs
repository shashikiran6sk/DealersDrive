import { createRequire } from 'node:module';
import { join } from 'node:path';

export function loadPlaywright() {
  const require = createRequire(import.meta.url);
  const candidates = ['playwright', ...(process.env.NODE_PATH ?? '').split(':').filter(Boolean)];
  for (const candidate of candidates) {
    try {
      return candidate === 'playwright'
        ? require('playwright')
        : require(join(candidate, 'playwright'));
    } catch {
      continue;
    }
  }
  throw new Error(
    'playwright is not installed: npm i -g playwright && npx playwright install chromium',
  );
}
