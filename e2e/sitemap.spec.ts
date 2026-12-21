import { expect, test } from '@playwright/test';

test('generated sitemap XML includes public pages and excludes private records', async ({ request, page }) => {
  const response = await request.get('/sitemap.xml');
  expect(response.ok()).toBe(true);
  expect(response.headers()['content-type']).toContain('xml');

  const paths = await page.evaluate((xml) => {
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    if (doc.querySelector('parsererror') || doc.documentElement.localName !== 'urlset') {
      throw new Error('Invalid sitemap XML');
    }
    return Array.from(doc.querySelectorAll('url > loc'), (node) => {
      const url = new URL(node.textContent!.trim());
      return url.pathname + url.search;
    });
  }, await response.text());

  expect(paths).toEqual(expect.arrayContaining([
    '/', '/courses', '/courses/free', '/courses/new', '/courses/top-rated', '/certificates',
  ]));
  expect(paths.filter((path) => /^\/dashboard(?:[/?]|$)|^\/certificates\//.test(path))).toEqual([]);
});
