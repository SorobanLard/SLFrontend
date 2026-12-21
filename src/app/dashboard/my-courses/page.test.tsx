import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import MyCoursesPage from './page';

const { getMy } = vi.hoisted(() => ({
  getMy: vi.fn(),
}));

vi.mock('@/lib/api/services', () => ({
  enrollmentsApi: { getMy },
}));

vi.mock('@/components/skeletons', () => ({
  CourseCardSkeleton: () => <div data-testid="course-card-skeleton" />,
}));

function makeEnrollment(overrides: Record<string, any> = {}) {
  return {
    id: 'enrollment-1',
    studentId: 'student-1',
    courseId: 'course-1',
    amountPaid: 100,
    txHash: null,
    status: 'IN_PROGRESS',
    progressPercent: 40,
    completedAt: null,
    enrolledAt: new Date().toISOString(),
    course: {
      id: 'course-1',
      title: 'Tailoring Basics',
      category: 'Tailoring',
      thumbnailUrl: null,
      instructor: { name: 'Ada' },
    },
    lessonProgress: [],
    ...overrides,
  };
}

describe('My Courses dashboard page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows loading skeletons while enrollments are being fetched', () => {
    getMy.mockReturnValue(new Promise(() => {}));

    render(<MyCoursesPage />);

    expect(screen.getByRole('heading', { name: 'My Courses' })).toBeInTheDocument();
    expect(screen.getAllByTestId('course-card-skeleton').length).toBeGreaterThan(0);
  });

  it('renders enrolled courses, tabs and stats once loaded', async () => {
    getMy.mockResolvedValue({
      data: [
        makeEnrollment(),
        makeEnrollment({
          id: 'enrollment-2',
          status: 'COMPLETED',
          progressPercent: 100,
          course: {
            id: 'course-2',
            title: 'Baking at Home',
            category: 'Baking',
            thumbnailUrl: null,
            instructor: { name: 'Zara' },
          },
        }),
      ],
    });

    render(<MyCoursesPage />);

    expect(await screen.findByText('Tailoring Basics')).toBeInTheDocument();
    expect(screen.getByText('Baking at Home')).toBeInTheDocument();
    expect(screen.getByText('2 courses enrolled')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /All Courses/ })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /In Progress/ })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Completed/ })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Archived/ })).toBeInTheDocument();
    expect(screen.getAllByText('Completed').length).toBeGreaterThan(0);
  });

  it('shows an empty state when there are no enrolled courses', async () => {
    getMy.mockResolvedValue({ data: [] });

    render(<MyCoursesPage />);

    expect(await screen.findByText('No courses yet')).toBeInTheDocument();
    expect(
      screen.getByText('Browse the catalogue and start your learning journey.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse courses' })).toHaveAttribute('href', '/');
  });

  it('shows an empty state when the enrollments request fails', async () => {
    getMy.mockRejectedValue(new Error('Failed to load enrollments'));

    render(<MyCoursesPage />);

    expect(await screen.findByText('No courses yet')).toBeInTheDocument();
  });
});
