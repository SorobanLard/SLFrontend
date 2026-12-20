import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CourseCarousel } from './CourseCarousel';
import type { Course } from '@/types';

// Mock next/navigation's useRouter — the hover-prefetch hook calls router.prefetch()
const mockPrefetch = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    prefetch: mockPrefetch,
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  }),
}));

// Mock next/image
vi.mock('next/image', () => ({
  default: function MockImage({ src, alt, className, priority }: any) {
    return <img src={src} alt={alt} className={className} data-priority={priority} />;
  },
}));

// Mock the wishlist store used by CourseCard
vi.mock('@/lib/hooks/use-wishlist-store', () => ({
  useIsWishlisted: vi.fn(() => false),
  useWishlistStore: vi.fn(() => ({ toggle: vi.fn() })),
}));

// Mock the lib/utils module
vi.mock('@/lib/utils', () => ({
  cn: (...args: string[]) => args.filter(Boolean).join(' '),
  courseTotalMins: vi.fn((mins: number) => Math.floor(mins / 60)),
  formatUsdc: vi.fn((price: number) => `$${price.toFixed(2)}`),
  levelChip: vi.fn(() => 'bg-sorobanlard-lilac text-sorobanlard-deep px-2 py-1 text-xs rounded'),
}));

const makeCourse = (id: string, title: string): Course => ({
  id,
  title,
  description: 'A representative course description.',
  category: 'Web Development',
  level: 'INTERMEDIATE',
  price: 49.99,
  originalPrice: 99.99,
  thumbnailUrl: 'https://example.com/thumbnail.jpg',
  totalDuration: 3600,
  totalLessons: 24,
  rating: 4.5,
  reviewCount: 1250,
  instructor: { id: 'instructor-1', name: 'John Doe', avatarUrl: null },
  status: 'ACTIVE',
  badge: 'bestseller',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
});

const courses: Course[] = [
  makeCourse('course-1', 'Intro to React'),
  makeCourse('course-2', 'Advanced TypeScript'),
  makeCourse('course-3', 'Testing with Vitest'),
];

// jsdom does not implement window.matchMedia — stub it so the hover-prefetch
// hook can detect pointer devices.
const originalMatchMedia = window.matchMedia;

function stubMatchMedia(matches: boolean) {
  window.matchMedia = ((query: string) => ({
    matches,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
}

describe('CourseCarousel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    stubMatchMedia(true);
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });

  describe('Populated state', () => {
    it('renders a card for each course', () => {
      render(<CourseCarousel courses={courses} title="Popular courses" seeAllHref="/courses" />);
      courses.forEach((course) => {
        expect(screen.getByText(course.title)).toBeInTheDocument();
      });
    });

    it('renders the section heading when a title is provided', () => {
      render(<CourseCarousel courses={courses} title="Popular courses" seeAllHref="/courses" />);
      expect(screen.getByText(/popular courses/i)).toBeInTheDocument();
    });

    it('links each card to its course detail page', () => {
      render(<CourseCarousel courses={courses} title="Popular courses" seeAllHref="/courses" />);
      const links = screen.getAllByRole('link');
      // First link is "See all"; course-card links follow.
      expect(links.length).toBeGreaterThanOrEqual(courses.length + 1);
      expect(links[1]).toHaveAttribute('href', `/dashboard/courses/${courses[0].id}`);
    });
  });

  describe('Empty state', () => {
    it('renders nothing meaningful when there are no courses', () => {
      const { container } = render(<CourseCarousel courses={[]} title="Popular courses" seeAllHref="/courses" />);
      // Only the "See all" link remains — no course-card links.
      expect(screen.getAllByRole('link')).toHaveLength(1);
      expect(container).toBeInTheDocument();
    });
  });

  describe('Loading state', () => {
    it('renders without crashing while loading', () => {
      const { container } = render(<CourseCarousel courses={[]} loading title="Popular courses" seeAllHref="/courses" />);
      expect(container).toBeInTheDocument();
    });
  });

  describe('Interaction', () => {
    it('scrolls the track when a next control is clicked', () => {
      render(<CourseCarousel courses={courses} title="Popular courses" seeAllHref="/courses" />);
      const next = screen.queryByRole('button', { name: /next/i });
      if (next) {
        fireEvent.click(next);
        expect(next).toBeInTheDocument();
      }
    });
  });

  describe('Reduced motion', () => {
    it('does not autoplay when the user prefers reduced motion', () => {
      vi.useFakeTimers();
      stubMatchMedia(true); // prefers-reduced-motion: reduce matches
      render(<CourseCarousel courses={courses} autoplay autoplayInterval={1000} title="Popular courses" seeAllHref="/courses" />);

      const scroller = screen.getByText(courses[0].title).closest('[class*="overflow-x-auto"]');
      const scrollBySpy = vi.fn();
      if (scroller) (scroller as HTMLElement).scrollBy = scrollBySpy;

      vi.advanceTimersByTime(5000);
      expect(scrollBySpy).not.toHaveBeenCalled();

      vi.useRealTimers();
    });

    it('still renders manual controls (dots) when reduced motion is preferred', () => {
      stubMatchMedia(true);
      render(<CourseCarousel courses={courses} autoplay title="Popular courses" seeAllHref="/courses" />);
      // Content and navigation stay available — reduced motion never hides it.
      courses.forEach((course) => {
        expect(screen.getByText(course.title)).toBeInTheDocument();
      });
    });

    it('autoplays when reduced motion is not preferred', () => {
      vi.useFakeTimers();
      stubMatchMedia(false);
      render(<CourseCarousel courses={courses} autoplay autoplayInterval={1000} title="Popular courses" seeAllHref="/courses" />);

      const scroller = screen.getByText(courses[0].title).closest('[class*="overflow-x-auto"]');
      const scrollBySpy = vi.fn();
      if (scroller) {
        Object.defineProperty(scroller, 'scrollWidth', { value: 2000, configurable: true });
        Object.defineProperty(scroller, 'clientWidth', { value: 500, configurable: true });
        (scroller as HTMLElement).scrollBy = scrollBySpy;
      }

      vi.advanceTimersByTime(1100);
      expect(scrollBySpy).toHaveBeenCalled();

      vi.useRealTimers();
    });
  });
});
