import { describe, expect, it } from 'vitest';
import { pageFromPath, pageRoutes, pages } from './navigation';

describe('page navigation', () => {
  it('gives every sidebar page a distinct direct URL', () => {
    const routes = Object.values(pageRoutes);
    expect(new Set(routes).size).toBe(pages.length);
    for (const page of pages) expect(pageFromPath(pageRoutes[page])).toBe(page);
  });
  it('falls back safely for an unknown path', () => expect(pageFromPath('/not-a-page')).toBe('Explore'));
});
