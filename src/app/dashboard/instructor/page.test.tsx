import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import InstructorDashboardPage from './page';

const { getInstructorStats } = vi.hoisted(() => ({
  getInstructorStats: vi.fn(),
}));

vi.mock('@/lib/api/services', () => ({
  usersApi: { getInstructorStats },
  coursesApi: {},
}));

vi.mock('@/components/courses/CourseCard', () => ({
  CourseCard: ({ course }: any) => <div data-testid="course-card">{course.title}</div>,
}));

vi.mock('@/components/instructor/RevenueChart', () => ({
  RevenueChart: ({ isLoading }: any) => (
    <div data-testid="revenue-chart">{isLoading ? 'chart-loading' : 'chart-loaded'}</div>
  ),
}));

vi.mock('@/components/instructor/RevenueDateRangePicker', () => ({
  RevenueDateRangePicker: () => <div data-testid="revenue-date-range-picker" />,
  formatRangeLabel: () => 'Last 12 months',
  rangeForPreset: () => ({ from: '2024-01-01', to: '2024-12-01' }),
}));

describe('Instructor dashboard page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders stats, revenue analytics and the courses list once loaded', async () => {
    getInstructorStats.mockResolvedValue({
      totalCourses: 2,
      totalStudents: 40,
      totalRevenue: 1200,
      courses: [
        { id: 'course-1', title: 'Tailoring Basics', status: 'PUBLISHED' },
        { id: 'course-2', title: 'Baking at Home', status: 'DRAFT' },
      ],
    });

    render(<InstructorDashboardPage />);

    expect(screen.getByRole('heading', { name: 'Instructor Dashboard' })).toBeInTheDocument();
    expect(await screen.findByText('Tailoring Basics')).toBeInTheDocument();
    expect(screen.getByText('Baking at Home')).toBeInTheDocument();
    expect(screen.getByText('Courses')).toBeInTheDocument();
    expect(screen.getByText('Students')).toBeInTheDocument();
    expect(screen.getAllByText('Total Revenue').length).toBeGreaterThan(0);
    expect(screen.getAllByText('This Month').length).toBeGreaterThan(0);
    expect(screen.getByRole('heading', { name: /Revenue Analytics/ })).toBeInTheDocument();
    expect(screen.getByTestId('revenue-date-range-picker')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Promo Codes/ })).toHaveAttribute(
      'href',
      '/dashboard/instructor/promo-codes',
    );
    expect(screen.getByRole('link', { name: /New course/ })).toHaveAttribute(
      'href',
      '/dashboard/courses/create',
    );
  });

  it('shows the revenue chart in a loading state before the simulated fetch resolves', async () => {
    getInstructorStats.mockResolvedValue({
      totalCourses: 0,
      totalStudents: 0,
      totalRevenue: 0,
      courses: [],
    });

    render(<InstructorDashboardPage />);

    expect(screen.getByTestId('revenue-chart')).toHaveTextContent('chart-loading');
    expect(await screen.findByText('chart-loaded', undefined, { timeout: 2000 })).toBeInTheDocument();
  });

  it('shows an empty state when the instructor has no courses', async () => {
    getInstructorStats.mockResolvedValue({
      totalCourses: 0,
      totalStudents: 0,
      totalRevenue: 0,
      courses: [],
    });

    render(<InstructorDashboardPage />);

    expect(await screen.findByText('No courses yet')).toBeInTheDocument();
    expect(screen.getByText('Create your first course to start teaching.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Create course/ })).toHaveAttribute(
      'href',
      '/dashboard/courses/create',
    );
  });

  it('falls back to zeroed stats and an empty course list when the stats request fails', async () => {
    getInstructorStats.mockRejectedValue(new Error('Failed to load instructor stats'));

    render(<InstructorDashboardPage />);

    expect(await screen.findByText('No courses yet')).toBeInTheDocument();
    expect(screen.getAllByText('0').length).toBeGreaterThan(0);
  });
});
