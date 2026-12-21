import { describe, expect, it, vi } from 'vitest';
import { absoluteUrl } from '@/lib/seo';
import sitemap from './sitemap';

vi.mock('@/lib/api/server', () => ({
  getCategoriesForSitemap: async () => [{ name: 'Art & Design' }],
  getCoursesForSitemap: async () => [
    { id: 'sewing basics', status: 'ACTIVE', updatedAt: '2026-01-01T00:00:00Z' },
    { id: 'sewing basics', status: 'ACTIVE' },
    { id: 'draft', status: 'DRAFT' },
  ],
}));

describe('public sitemap', () => {
  it('includes active courses once and encodes category and course values', async () => {
    const urls = (await sitemap()).map(({ url }) => url);
    expect(urls).toContain(absoluteUrl('/courses?category=Art%20%26%20Design'));
    expect(urls.filter((url) => url === absoluteUrl('/courses/sewing%20basics'))).toHaveLength(1);
    expect(urls).not.toContain(absoluteUrl('/courses/draft'));
  });

  it('lists the certificate lookup without individual records or dashboard pages', async () => {
    const paths = (await sitemap()).map(({ url }) => new URL(url).pathname);
    expect(paths).toContain('/certificates');
    expect(paths.some((path) => path.startsWith('/certificates/'))).toBe(false);
    expect(paths.some((path) => /^\/dashboard(?:\/|$)/.test(path))).toBe(false);
  });
});
