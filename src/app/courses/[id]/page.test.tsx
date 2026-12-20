import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import CoursePage from './page';
import { coursesApi } from '@/lib/api/services';
import type { Course } from '@/types';

vi.mock('@/lib/api/services', () => ({
  coursesApi: {
    get: vi.fn(),
  },
}));

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock('@/components/courses/RecentlyViewedTracker', () => ({
  default: () => null,
}));

vi.mock('@/components/ui', () => ({
  Breadcrumb: ({ items }: { items: { label: string }[] }) => (
    <nav data-testid="breadcrumb">{items.map((i) => i.label).join(' / ')}</nav>
  ),
}));

vi.mock('@/components/courses/CurriculumAccordion', () => ({
  default: ({ modules }: { modules: unknown[] }) => (
    <div data-testid="curriculum-accordion">{modules.length} modules</div>
  ),
}));

const mockGet = coursesApi.get as unknown as ReturnType<typeof vi.fn>;

const baseCourse: Course = {
  id: 'course-123',
  instructorAddress: '0xabc',
  title: 'Advanced Baking Techniques',
  description: 'Learn advanced baking from scratch.',
  category: 'Baking',
  level: 'Advanced',
  language: 'English',
  thumbnailUrl: null,
  previewVideoUrl: null,
  price: 49.99,
  platformFeePercent: 10,
  status: 'PUBLISHED' as Course['status'],
  totalLessons: 12,
  totalDuration: 3600,
  totalEnrollments: 100,
  totalRevenue: 0,
  txHash: null,
  approvedAt: null,
  publishedAt: null,
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
  instructor: {
    name: 'Jane Doe',
    stellarAddress: '0xinstructor',
    avatarUrl: null,
    bio: null,
  },
  modules: [
    {
      id: 'module-1',
      courseId: 'course-123',
      title: 'Module 1',
      position: 1,
      lessons: [
        { id: 'lesson-1' } as never,
        { id: 'lesson-2' } as never,
      ],
    },
  ],
  _count: { enrollments: 100 },
};

describe('CoursePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders course details when the course loads successfully', async () => {
    mockGet.mockResolvedValue(baseCourse);

    const element = await CoursePage({ params: { id: 'course-123' } });
    render(element);

    expect(mockGet).toHaveBeenCalledWith('course-123');
    expect(screen.getByText('Advanced Baking Techniques')).toBeInTheDocument();
    expect(screen.getByText('Learn advanced baking from scratch.')).toBeInTheDocument();
    expect(screen.getByText('Baking')).toBeInTheDocument();
    expect(screen.getByText('Advanced')).toBeInTheDocument();
    expect(screen.getByText('English')).toBeInTheDocument();
    expect(screen.getByText('Jane Doe')).toBeInTheDocument();
    expect(screen.getByText(/49\.99/)).toBeInTheDocument();
    expect(screen.getByText(/2 lessons|Lessons:/)).toBeInTheDocument();
    expect(screen.getByTestId('curriculum-accordion')).toHaveTextContent('1 modules');
    expect(screen.getByText('Sign in to enroll')).toBeInTheDocument();
    expect(screen.getByText(/Gift this course/)).toBeInTheDocument();
  });

  it('falls back to default description when the course has none', async () => {
    mockGet.mockResolvedValue({ ...baseCourse, description: null });

    const element = await CoursePage({ params: { id: 'course-123' } });
    render(element);

    expect(
      screen.getByText(/verified lessons and certification/i)
    ).toBeInTheDocument();
  });

  it('falls back to a default instructor label when instructor name is missing', async () => {
    mockGet.mockResolvedValue({
      ...baseCourse,
      instructor: { ...baseCourse.instructor, name: null },
    });

    const element = await CoursePage({ params: { id: 'course-123' } });
    render(element);

    expect(screen.getByText('SorobanLard Instructor')).toBeInTheDocument();
  });

  it('renders the not-found state when the course does not exist', async () => {
    mockGet.mockResolvedValue(null);

    const element = await CoursePage({ params: { id: 'missing-course' } });
    render(element);

    expect(screen.getByText('Course not found')).toBeInTheDocument();
    expect(screen.getByText('This course is unavailable')).toBeInTheDocument();
    expect(screen.getByText('Back to homepage')).toBeInTheDocument();
  });

  it('renders the not-found state when the API request fails', async () => {
    mockGet.mockRejectedValue(new Error('Network error'));

    const element = await CoursePage({ params: { id: 'course-123' } });
    render(element);

    expect(screen.getByText('Course not found')).toBeInTheDocument();
  });
});
