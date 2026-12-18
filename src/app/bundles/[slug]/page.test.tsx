import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import BundlePage from './page';
import { bundlesApi } from '@/lib/api/services';

// Mock next/navigation
const mockUseParams = vi.fn();
vi.mock('next/navigation', () => ({
  useParams: () => mockUseParams(),
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => '/bundles/test-bundle',
  useSearchParams: () => new URLSearchParams(),
}));

// Mock next/link
vi.mock('next/link', () => ({
  default: ({ children, href, ...props }: any) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

// Mock next/image
vi.mock('next/image', () => ({
  default: ({ src, alt, ...props }: any) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} {...props} />
  ),
}));

// Mock cart store
const mockAddItem = vi.fn();
vi.mock('@/stores/cartStore', () => ({
  useCartStore: () => ({
    addItem: mockAddItem,
    items: [],
    total: 0,
  }),
}));

// Mock bundlesApi
vi.mock('@/lib/api/services', () => ({
  bundlesApi: {
    getBySlug: vi.fn(),
  },
}));

const mockBundle = {
  id: 'bundle-1',
  slug: 'test-bundle',
  title: 'Test Bundle',
  description: 'A test bundle description',
  price: 99.99,
  originalPrice: 149.99,
  discountPercentage: 33,
  thumbnail: '/images/bundle.jpg',
  level: 'beginner',
  duration: 1200,
  courseCount: 2,
  totalLessons: 20,
  rating: 4.5,
  reviewCount: 10,
  studentsCount: 100,
  isFeatured: true,
  isPublished: true,
  courses: [
    {
      id: 'course-1',
      slug: 'course-one',
      title: 'Course One',
      description: 'First course',
      thumbnail: '/images/course1.jpg',
      price: 49.99,
      duration: 600,
      level: 'beginner',
      lessonsCount: 10,
      rating: 4.5,
      studentsCount: 50,
      instructor: {
        id: 'instructor-1',
        name: 'Jane Doe',
        avatar: '/images/jane.jpg',
      },
    },
    {
      id: 'course-2',
      slug: 'course-two',
      title: 'Course Two',
      description: 'Second course',
      thumbnail: '/images/course2.jpg',
      price: 59.99,
      duration: 600,
      level: 'intermediate',
      lessonsCount: 10,
      rating: 4.7,
      studentsCount: 75,
      instructor: {
        id: 'instructor-2',
        name: 'John Smith',
        avatar: '/images/john.jpg',
      },
    },
  ],
  relatedBundles: [
    {
      id: 'bundle-2',
      slug: 'related-bundle',
      title: 'Related Bundle',
      description: 'A related bundle',
      thumbnail: '/images/related.jpg',
      price: 79.99,
      courseCount: 3,
    },
  ],
};

describe('BundlePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseParams.mockReturnValue({ slug: 'test-bundle' });
  });

  it('renders loading state while the bundle promise is pending', () => {
    vi.mocked(bundlesApi.getBySlug).mockReturnValue(new Promise(() => {}));

    render(<BundlePage />);

    expect(screen.getByText(/loading/i)).toBeInTheDocument();
  });

  it('renders BundleHero, summary strip, included CourseCards, and related bundle links for typical bundle data', async () => {
    vi.mocked(bundlesApi.getBySlug).mockResolvedValue(mockBundle as any);

    render(<BundlePage />);

    await waitFor(() => {
      expect(screen.getByText('Test Bundle')).toBeInTheDocument();
    });

    // BundleHero
    expect(screen.getByText('A test bundle description')).toBeInTheDocument();

    // Summary strip
    expect(screen.getByText(/2 courses/i)).toBeInTheDocument();
    expect(screen.getByText(/20 lessons/i)).toBeInTheDocument();

    // Included CourseCards
    expect(screen.getByText('Course One')).toBeInTheDocument();
    expect(screen.getByText('Course Two')).toBeInTheDocument();

    // Related bundle links
    expect(screen.getByText('Related Bundle')).toBeInTheDocument();
    const relatedLink = screen.getByRole('link', { name: /related bundle/i });
    expect(relatedLink).toHaveAttribute('href', '/bundles/related-bundle');
  });

  it('renders Bundle not found state when the API resolves null', async () => {
    vi.mocked(bundlesApi.getBySlug).mockResolvedValue(null as any);

    render(<BundlePage />);

    await waitFor(() => {
      expect(screen.getByText(/bundle not found/i)).toBeInTheDocument();
    });
  });

  it('renders Bundle not found state when the API rejects', async () => {
    vi.mocked(bundlesApi.getBySlug).mockRejectedValue(new Error('Not found'));

    render(<BundlePage />);

    await waitFor(() => {
      expect(screen.getByText(/bundle not found/i)).toBeInTheDocument();
    });
  });

  it('renders an error message on rejection', async () => {
    vi.mocked(bundlesApi.getBySlug).mockRejectedValue(new Error('Network error'));

    render(<BundlePage />);

    await waitFor(() => {
      expect(screen.getByText(/error/i)).toBeInTheDocument();
    });
  });

  it('calls bundlesApi.getBySlug with the slug from useParams', async () => {
    vi.mocked(bundlesApi.getBySlug).mockResolvedValue(mockBundle as any);

    render(<BundlePage />);

    await waitFor(() => {
      expect(bundlesApi.getBySlug).toHaveBeenCalledWith('test-bundle');
    });
  });
});