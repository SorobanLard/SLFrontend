import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import LearnPage from './page';
import { coursesApi, enrollmentsApi, lessonsApi } from '@/lib/api/services';

vi.mock('next/navigation', () => ({
  useParams: () => ({ id: 'course-stellar-101' }),
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('next/link', () => ({
  default: ({ children, href, className }: any) => (
    <a href={href} className={className}>{children}</a>
  ),
}));

vi.mock('@/lib/api/services', () => ({
  coursesApi: { get: vi.fn() },
  enrollmentsApi: { get: vi.fn() },
  lessonsApi: { markComplete: vi.fn() },
}));

vi.mock('@/components/learn/VideoPlayer', () => ({
  VideoPlayer: ({ lesson }: any) => <div data-testid="video-player">{lesson?.title}</div>,
}));

vi.mock('@/components/learn/CourseCompletionModal', () => ({
  default: ({ open }: any) => (open ? <div data-testid="completion-modal" /> : null),
}));

vi.mock('@/components/learn/AutoplayCountdown', () => ({
  AutoplayCountdown: () => <div data-testid="autoplay-countdown" />,
}));

const STUB_COURSE = {
  id: 'course-stellar-101',
  title: 'Intro to Stellar',
  modules: [
    {
      id: 'module-1',
      title: 'Getting started',
      lessons: [
        { id: 'lesson-1', title: 'Welcome', duration: 120, resources: [] },
        { id: 'lesson-2', title: 'Setup', duration: 300, resources: [] },
      ],
    },
  ],
};

const STUB_ENROLLMENT = {
  id: 'enrollment-1',
  lessonProgress: [],
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe('Course learn page', () => {
  it('shows a loading spinner while fetching course and enrollment data', () => {
    vi.mocked(coursesApi.get).mockReturnValue(new Promise(() => {}));
    vi.mocked(enrollmentsApi.get).mockReturnValue(new Promise(() => {}));

    const { container } = render(<LearnPage />);

    expect(container.querySelector('.animate-spin')).toBeInTheDocument();
  });

  it('shows a not-found state when the course fails to load', async () => {
    vi.mocked(coursesApi.get).mockRejectedValue(new Error('404'));
    vi.mocked(enrollmentsApi.get).mockRejectedValue(new Error('404'));

    render(<LearnPage />);

    expect(await screen.findByText('Course not found.')).toBeInTheDocument();
  });

  it('renders the first incomplete lesson, video player, and sidebar once loaded', async () => {
    vi.mocked(coursesApi.get).mockResolvedValue(STUB_COURSE as any);
    vi.mocked(enrollmentsApi.get).mockResolvedValue(STUB_ENROLLMENT as any);

    render(<LearnPage />);

    expect(await screen.findByTestId('video-player')).toHaveTextContent('Welcome');
    expect(screen.getByRole('heading', { name: 'Welcome', level: 1 })).toBeInTheDocument();
    expect(screen.getByText('Getting started')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /mark complete/i })).toBeInTheDocument();
  });

  it('marks the active lesson complete and refreshes enrollment data', async () => {
    vi.mocked(coursesApi.get).mockResolvedValue(STUB_COURSE as any);
    vi.mocked(enrollmentsApi.get)
      .mockResolvedValueOnce(STUB_ENROLLMENT as any)
      .mockResolvedValueOnce({
        ...STUB_ENROLLMENT,
        lessonProgress: [{ lessonId: 'lesson-1', completed: true }],
      } as any);
    vi.mocked(lessonsApi.markComplete).mockResolvedValue({} as any);

    render(<LearnPage />);
    await screen.findByTestId('video-player');

    await userEvent.click(screen.getByRole('button', { name: /mark complete/i }));

    expect(lessonsApi.markComplete).toHaveBeenCalledWith('lesson-1', 'enrollment-1');
    await waitFor(() => expect(screen.getByRole('button', { name: /completed/i })).toBeDisabled());
  });

  it('shows a message when there are no lessons to display', async () => {
    vi.mocked(coursesApi.get).mockResolvedValue({ ...STUB_COURSE, modules: [] } as any);
    vi.mocked(enrollmentsApi.get).mockResolvedValue({ ...STUB_ENROLLMENT, lessonProgress: [] } as any);

    render(<LearnPage />);

    expect(await screen.findByText('Select a lesson to begin.')).toBeInTheDocument();
  });

  it('switches to the resources tab and shows the empty resources message', async () => {
    vi.mocked(coursesApi.get).mockResolvedValue(STUB_COURSE as any);
    vi.mocked(enrollmentsApi.get).mockResolvedValue(STUB_ENROLLMENT as any);

    render(<LearnPage />);
    await screen.findByTestId('video-player');

    await userEvent.click(screen.getByRole('button', { name: 'Resources' }));

    expect(screen.getByText('No resources for this lesson.')).toBeInTheDocument();
  });
});
