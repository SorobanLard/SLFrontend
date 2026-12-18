import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import GiftCoursePage from './page';

const mockPush = vi.fn();

vi.mock('next/navigation', () => ({
  useParams: () => ({ courseId: 'course-1' }),
  useRouter: () => ({ push: mockPush }),
}));

const mockGetCourse = vi.fn();
const mockCreateGift = vi.fn();

vi.mock('@/lib/api/services', () => ({
  coursesApi: {
    get: (...args: unknown[]) => mockGetCourse(...args),
  },
  giftsApi: {
    create: (...args: unknown[]) => mockCreateGift(...args),
  },
}));

const mockToastError = vi.fn();
const mockToastSuccess = vi.fn();

vi.mock('@/lib/hooks/use-toast', () => ({
  useToast: () => ({
    toast: {
      error: mockToastError,
      success: mockToastSuccess,
    },
  }),
}));

const mockCourse = {
  id: 'course-1',
  title: 'Advanced TypeScript Mastery',
  description: 'Master TypeScript generics and advanced patterns.',
  price: 99,
  currency: 'USD',
  instructor: 'Jane Doe',
  category: 'Programming',
  level: 'Advanced',
  duration: '10 hours',
  lessons: 42,
  rating: 4.8,
  students: 1200,
  thumbnail: '/images/course.jpg',
};

describe('GiftCoursePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetCourse.mockResolvedValue(mockCourse);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders the gift page with course details and form fields', async () => {
    render(<GiftCoursePage />);

    expect(
      await screen.findByRole('heading', { name: /gift this course/i })
    ).toBeInTheDocument();

    expect(
      screen.getByText(/Advanced TypeScript Mastery/i)
    ).toBeInTheDocument();

    expect(screen.getByRole('navigation')).toBeInTheDocument();

    const backLink = screen.getByRole('link', { name: /back to course/i });
    expect(backLink).toHaveAttribute('href', '/courses/course-1');

    expect(screen.getByLabelText(/recipient email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/delivery date/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/message/i)).toBeInTheDocument();

    expect(
      screen.getByRole('button', { name: /send this gift/i })
    ).toBeInTheDocument();

    expect(mockGetCourse).toHaveBeenCalledWith('course-1');
  });

  it('shows a loading spinner while the course is being fetched', async () => {
    let resolveCourse: (value: typeof mockCourse) => void = () => {};
    mockGetCourse.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveCourse = resolve;
        })
    );

    render(<GiftCoursePage />);

    expect(screen.getByLabelText('Loading')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /send this gift/i })
    ).not.toBeInTheDocument();

    resolveCourse(mockCourse);

    expect(
      await screen.findByRole('heading', { name: /gift this course/i })
    ).toBeInTheDocument();
  });

  it('shows the not-found state when the course cannot be loaded', async () => {
    mockGetCourse.mockRejectedValue(new Error('Not found'));

    render(<GiftCoursePage />);

    expect(
      await screen.findByRole('heading', { name: /course not found/i })
    ).toBeInTheDocument();

    expect(
      screen.getByText(/this course could not be found/i)
    ).toBeInTheDocument();

    const browseLink = screen.getByRole('link', { name: /browse courses/i });
    expect(browseLink).toHaveAttribute('href', '/courses');
  });

  it('shows an error toast when gift creation fails', async () => {
    const user = userEvent.setup();
    mockCreateGift.mockRejectedValue(new Error('Payment declined'));

    render(<GiftCoursePage />);

    await screen.findByRole('heading', { name: /gift this course/i });

    await user.type(
      screen.getByLabelText(/recipient email/i),
      'recipient@example.com'
    );

    await user.click(screen.getByRole('button', { name: /send this gift/i }));

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Gift failed',
          description: expect.stringContaining('Payment declined'),
        })
      );
    });

    expect(mockPush).not.toHaveBeenCalled();
  });

  it('navigates to the confirmation page after a successful gift', async () => {
    const user = userEvent.setup();
    mockCreateGift.mockResolvedValue({
      id: 'gift-1',
      claimToken: 'claim-token-123',
      recipientEmail: 'recipient@example.com',
    });

    render(<GiftCoursePage />);

    await screen.findByRole('heading', { name: /gift this course/i });

    await user.type(
      screen.getByLabelText(/recipient email/i),
      'recipient@example.com'
    );

    await user.click(screen.getByRole('button', { name: /send this gift/i }));

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalled();
    });

    const pushedUrl = mockPush.mock.calls[0][0] as string;
    expect(pushedUrl).toContain('claim-token-123');
    expect(pushedUrl).toContain(encodeURIComponent('recipient@example.com'));
  });
});