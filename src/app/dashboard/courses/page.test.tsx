import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { enrollmentsApi } from '@/lib/api/services';
import type { Course, Enrollment } from '@/types';
import DashboardCoursesPage from './page';

const { authState } = vi.hoisted(() => ({ authState: { user: null as { role: string } | null } }));

vi.mock('@/lib/api/services', () => ({
  enrollmentsApi: { getMy: vi.fn() },
}));
vi.mock('@/lib/hooks/use-auth-store', () => ({ useAuthStore: () => authState }));
vi.mock('@/components/courses/CourseCard', () => ({
  CourseCard: ({ course }: { course: Course }) => <div data-testid="course-card">{course.title}</div>,
}));
vi.mock('@/components/skeletons', () => ({
  CourseCardSkeleton: () => <div data-testid="course-skeleton" />,
}));

const enrollment = {
  id: 'enrollment-1',
  courseId: 'course-1',
  progressPercent: 40,
  course: { id: 'course-1', title: 'Introduction to Design' },
} as Enrollment;

beforeEach(() => {
  vi.resetAllMocks();
  authState.user = { role: 'STUDENT' };
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

describe('Dashboard courses page', () => {
  it('shows skeletons while loading enrollments', () => {
    vi.mocked(enrollmentsApi.getMy).mockReturnValue(new Promise(() => {}));
    render(<DashboardCoursesPage />);

    expect(screen.getByRole('heading', { name: 'My Learning' })).toBeInTheDocument();
    expect(screen.getAllByTestId('course-skeleton')).toHaveLength(3);
  });

  it('renders enrolled courses', async () => {
    vi.mocked(enrollmentsApi.getMy).mockResolvedValue({ data: [enrollment] } as never);
    render(<DashboardCoursesPage />);

    expect(await screen.findByText('Introduction to Design')).toBeInTheDocument();
    expect(screen.getByText('1 course enrolled')).toBeInTheDocument();
  });

  it('shows the empty state when there are no enrollments', async () => {
    vi.mocked(enrollmentsApi.getMy).mockResolvedValue({ data: [] } as never);
    render(<DashboardCoursesPage />);

    expect(await screen.findByText('No courses yet')).toBeInTheDocument();
  });

  it('falls back to the empty state when the request fails', async () => {
    vi.mocked(enrollmentsApi.getMy).mockRejectedValue(new Error('Network error'));
    render(<DashboardCoursesPage />);

    expect(await screen.findByText('No courses yet')).toBeInTheDocument();
    expect(console.error).toHaveBeenCalled();
  });

  it('shows the instructor view without fetching enrollments', () => {
    authState.user = { role: 'INSTRUCTOR' };
    render(<DashboardCoursesPage />);

    expect(screen.getByRole('link', { name: /view dashboard/i })).toHaveAttribute('href', '/dashboard/instructor');
    expect(enrollmentsApi.getMy).not.toHaveBeenCalled();
  });
});
