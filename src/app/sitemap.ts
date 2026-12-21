import type { MetadataRoute } from 'next';
import { getCategoriesForSitemap, getCoursesForSitemap } from '@/lib/api/server';
import { absoluteUrl, DISALLOWED_PATHS, PUBLIC_ROUTES } from '@/lib/seo';

/** Regenerate the sitemap hourly rather than pinning it at build time. */
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = PUBLIC_ROUTES.map((route) => ({
    url: absoluteUrl(route.path),
    lastModified: now,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  // Resolves to [] when the API is unreachable, so a backend outage degrades the
  // sitemap to its static routes instead of failing the request.
  const [categories, courses] = await Promise.all([
    getCategoriesForSitemap(),
    getCoursesForSitemap(),
  ]);

  const categoryRoutes: MetadataRoute.Sitemap = categories.map((category) => ({
    url: absoluteUrl(`/courses?category=${encodeURIComponent(category.name)}`),
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  const courseRoutes: MetadataRoute.Sitemap = courses
    .filter((course) => course.status === 'ACTIVE' && course.id && !/^\.{1,2}$/.test(course.id))
    .map((course) => ({
      url: absoluteUrl(`/courses/${encodeURIComponent(course.id)}`),
      lastModified: course.updatedAt && Number.isFinite(Date.parse(course.updatedAt)) ? new Date(course.updatedAt) : now,
      changeFrequency: 'weekly',
      priority: 0.8,
    }));

  const routes = [...staticRoutes, ...categoryRoutes, ...courseRoutes];
  const seen = new Set<string>();
  return routes.filter(({ url }) => {
    const { pathname } = new URL(url);
    if (DISALLOWED_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`))) return false;
    if (seen.has(url)) return false;
    seen.add(url);
    return true;
  });
}
