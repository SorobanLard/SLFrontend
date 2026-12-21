import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import CourseDetailPage from './page';
import { coursesApi, enrollmentsApi } from '@/lib/api/services';
import { useAuthStore } from '@/lib/hooks/use-auth-store';

const mockPush = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
  useParams: () => ({ id: 'course-stellar-101' }),
}));

vi.mock('next/link', () => ({
  default: ({ children, href, className }: any) => (
    <a href={href} className={className}>{children}</a>
  ),
}));

vi.mock('@/lib/api/services', () => ({
  coursesApi: { get: vi.fn() },
  enrollmentsApi: { get: vi.fn(), create: vi.fn() },
}));

vi.mock('@/lib/stellar/contract', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/stellar/contract')>();
  return { ...actual, enrollInCourse: vi.fn() };
});

vi.mock('@/components/ui', () => ({
  Breadcrumb: () => <nav aria-label="breadcrumb" />,
}));

const STUB_COURSE = {
  id: 'course-stellar-101',
  title: 'Intro to Stellar',
  description: 'Build on Stellar.',
  price: 10,
  category: 'Web Development',
  level: 'Beginner',
  instructor: { name: 'Alice Dev' },
  modules: [
    {
      id: 'module-1',
      title: 'Getting started',
      lessons: [
        { id: 'lesson-1', title: 'Welcome', isFree: true, videoDuration: 120 },
        { id: 'lesson-2', title: 'Setup', isFree: false, videoDuration: 300 },
      ],
    },
  ],
  _count: { enrollments: 5 },
  totalDuration: 420,
};

function seedAuth(overrides: Partial<ReturnType<typeof useAuthStore.getState>> = {}) {
  useAuthStore.setState({
    address: null,
    token: null,
    user: null,
    isConnected: false,
    ...overrides,
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockPush.mockReset();
  seedAuth();
});

describe('Course detail page', () => {
  it('shows a loading spinner while fetching the course', () => {
    vi.mocked(coursesApi.get).mockReturnValue(new Promise(() => {}));
    vi.mocked(enrollmentsApi.get).mockReturnValue(new Promise(() => {}));

    const { container } = render(<CourseDetailPage />);

    expect(container.querySelector('.animate-spin')).toBeInTheDocument();
  });

  it('shows a not-found state when the course fails to load', async () => {
    vi.mocked(coursesApi.get).mockRejectedValue(new Error('404'));

    render(<CourseDetailPage />);

    expect(await screen.findByText('Course not found.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to courses/i })).toBeInTheDocument();
  });

  it('renders course details and curriculum once loaded', async () => {
    vi.mocked(coursesApi.get).mockResolvedValue(STUB_COURSE as any);
    vi.mocked(enrollmentsApi.get).mockRejectedValue(new Error('not enrolled'));

    render(<CourseDetailPage />);

    expect(await screen.findByRole('heading', { name: 'Intro to Stellar' })).toBeInTheDocument();
    expect(screen.getByText('Build on Stellar.')).toBeInTheDocument();
    expect(screen.getByText('Getting started', { exact: false })).toBeInTheDocument();
    expect(screen.getByText('Welcome')).toBeInTheDocument();
    expect(screen.getByText('Setup')).toBeInTheDocument();
  });

  it('prompts a signed-out visitor to sign in instead of enrolling', async () => {
    vi.mocked(coursesApi.get).mockResolvedValue(STUB_COURSE as any);
    vi.mocked(enrollmentsApi.get).mockRejectedValue(new Error('not enrolled'));

    render(<CourseDetailPage />);

    await screen.findByRole('heading', { name: 'Intro to Stellar' });
    expect(screen.getByRole('link', { name: /sign in to enroll/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /enroll for/i })).not.toBeInTheDocument();
  });

  it('shows an enroll button for a connected, non-enrolled user', async () => {
    seedAuth({ isConnected: true, address: 'GABCDEF' });
    vi.mocked(coursesApi.get).mockResolvedValue(STUB_COURSE as any);
    vi.mocked(enrollmentsApi.get).mockRejectedValue(new Error('not enrolled'));

    render(<CourseDetailPage />);

    const enrollButton = await screen.findByRole('button', { name: /enroll for/i });
    expect(enrollButton).toBeInTheDocument();
    expect(enrollButton).not.toBeDisabled();
  });

  it('offers a "Continue learning" link when the user is already enrolled', async () => {
    seedAuth({ isConnected: true, address: 'GABCDEF' });
    vi.mocked(coursesApi.get).mockResolvedValue(STUB_COURSE as any);
    vi.mocked(enrollmentsApi.get).mockResolvedValue({ id: 'enrollment-1' } as any);

    render(<CourseDetailPage />);

    const continueLink = await screen.findByRole('link', { name: /continue learning/i });
    expect(continueLink).toHaveAttribute('href', '/dashboard/courses/course-stellar-101/learn');
    expect(screen.queryByRole('button', { name: /enroll for/i })).not.toBeInTheDocument();
  });

  it('shows an error banner with a retryable enroll button when enrollment creation fails unexpectedly', async () => {
    seedAuth({ isConnected: true, address: 'GABCDEF' });
    vi.mocked(coursesApi.get).mockResolvedValue(STUB_COURSE as any);
    vi.mocked(enrollmentsApi.get).mockRejectedValue(new Error('not enrolled'));

    const { enrollInCourse } = await import('@/lib/stellar/contract');
    vi.mocked(enrollInCourse).mockRejectedValue(new Error('RPC timeout'));

    render(<CourseDetailPage />);
    await userEvent.click(await screen.findByRole('button', { name: /enroll for/i }));

    const banner = await screen.findByTestId('enroll-error');
    expect(banner).toHaveTextContent(/RPC timeout/i);
    expect(screen.getByRole('button', { name: /enroll for/i })).not.toBeDisabled();
  });
});
