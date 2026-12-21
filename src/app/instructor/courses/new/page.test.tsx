import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockPush = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}));

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

const mockCreateCourse = vi.fn();
const mockSubmitForReview = vi.fn();
const mockCreateModule = vi.fn();
const mockCreateLesson = vi.fn();
const mockUpload = vi.fn();

vi.mock('@/lib/api/services', () => ({
  coursesApi: {
    create: (...args: unknown[]) => mockCreateCourse(...args),
    submitForReview: (...args: unknown[]) => mockSubmitForReview(...args),
  },
  lessonsApi: {
    createModule: (...args: unknown[]) => mockCreateModule(...args),
    createLesson: (...args: unknown[]) => mockCreateLesson(...args),
  },
  uploadsApi: {
    upload: (...args: unknown[]) => mockUpload(...args),
  },
}));

vi.mock('@/lib/hooks/use-auth-store', () => ({
  useAuthStore: () => ({ address: 'GABCDEF1234567890' }),
}));

import NewCoursePage from './page';

const fillStep1 = () => {
  fireEvent.change(screen.getByLabelText(/course title/i), {
    target: { value: 'Professional Tailoring' },
  });
  fireEvent.change(screen.getByLabelText(/category/i), {
    target: { value: 'Tailoring' },
  });
};

const goNext = async () => {
  const stepHeading = screen.getByRole('heading', { level: 2 }).textContent;
  fireEvent.click(screen.getByRole('button', { name: /^next$/i }));
  await waitFor(() => {
    expect(screen.getByRole('heading', { level: 2 }).textContent).not.toBe(stepHeading);
  });
};

describe('NewCoursePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    mockCreateCourse.mockResolvedValue({ id: 'course-1' });
    mockCreateModule.mockResolvedValue({ id: 'module-1' });
    mockCreateLesson.mockResolvedValue({ id: 'lesson-1' });
    mockSubmitForReview.mockResolvedValue({});
  });

  it('renders step 1 basics with required fields and step indicator', () => {
    render(<NewCoursePage />);

    expect(
      screen.getByRole('heading', { name: /create a new course/i })
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/course title/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/category/i)).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: /form steps/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^next$/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /back$/i })).not.toBeInTheDocument();
  });

  it('blocks navigation to step 2 and shows validation errors when required fields are empty', async () => {
    render(<NewCoursePage />);

    fireEvent.click(screen.getByRole('button', { name: /^next$/i }));

    expect(
      await screen.findByText('Course title is required.')
    ).toBeInTheDocument();
    expect(screen.getByText('Please select a category.')).toBeInTheDocument();
    // Still on step 1
    expect(screen.getByLabelText(/course title/i)).toBeInTheDocument();
  });

  it('advances through steps after filling required fields and saves a draft', async () => {
    render(<NewCoursePage />);

    fillStep1();
    await goNext();

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 2, name: /curriculum/i })).toBeInTheDocument();
    });
    expect(screen.getByText(/draft auto-saved through step 1/i)).toBeInTheDocument();
    expect(localStorage.getItem('sorobanlard_course_draft')).not.toBeNull();

    // Back takes us to step 1 with data retained
    fireEvent.click(screen.getByRole('button', { name: /back/i }));
    expect((screen.getByLabelText(/course title/i) as HTMLInputElement).value).toBe(
      'Professional Tailoring'
    );
  });

  it('adds a new section and lesson in the curriculum step', async () => {
    render(<NewCoursePage />);

    fillStep1();
    await goNext();

    await waitFor(() => {
      expect(screen.getByText(/1 section/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /add lesson/i }));
    expect(screen.getByText(/1 lessons/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /add section/i }));
    expect(screen.getByText(/2 sections/i)).toBeInTheDocument();
  });

  it('requires a valid price before leaving the pricing step when paid', async () => {
    render(<NewCoursePage />);

    fillStep1();
    await goNext(); // step 2
    await goNext(); // step 3
    await goNext(); // step 4

    await waitFor(() => {
      expect(screen.getByText(/pricing type/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /^next$/i }));

    expect(await screen.findByText('Enter a valid price.')).toBeInTheDocument();
  });

  it('shows the review step summary once all steps are complete', async () => {
    render(<NewCoursePage />);

    fillStep1();
    await goNext(); // step 2
    await goNext(); // step 3
    await goNext(); // step 4

    fireEvent.click(screen.getByRole('button', { name: /free/i }));
    await goNext(); // step 5

    await waitFor(() => {
      expect(screen.getByText(/ready to publish/i)).toBeInTheDocument();
    });
    expect(screen.getByText('Professional Tailoring')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /submit for review/i })).toBeInTheDocument();
  });

  it('publishes the course, saving curriculum and redirecting on success', async () => {
    render(<NewCoursePage />);

    fillStep1();
    await goNext();
    await goNext();
    await goNext();

    fireEvent.click(screen.getByRole('button', { name: /free/i }));
    await goNext();

    fireEvent.click(screen.getByRole('button', { name: /submit for review/i }));

    await waitFor(() => {
      expect(mockCreateCourse).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'Professional Tailoring', category: 'Tailoring', price: 0 })
      );
    });

    await waitFor(() => {
      expect(mockSubmitForReview).toHaveBeenCalledWith(expect.any(String));
    });

    expect(mockPush).toHaveBeenCalledWith('/dashboard/instructor');
    expect(localStorage.getItem('sorobanlard_course_draft')).toBeNull();
  });

  it('shows a generic error banner when publishing fails for a non-wallet reason', async () => {
    mockCreateCourse.mockRejectedValue(new Error('Server exploded'));

    render(<NewCoursePage />);

    fillStep1();
    await goNext();
    await goNext();
    await goNext();

    fireEvent.click(screen.getByRole('button', { name: /free/i }));
    await goNext();

    fireEvent.click(screen.getByRole('button', { name: /submit for review/i }));

    await waitFor(() => {
      expect(screen.getByText('Server exploded')).toBeInTheDocument();
    });
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('shows a classified Freighter error banner when the wallet signature is rejected', async () => {
    mockCreateCourse.mockRejectedValue(new Error('User rejected the request'));

    render(<NewCoursePage />);

    fillStep1();
    await goNext();
    await goNext();
    await goNext();

    fireEvent.click(screen.getByRole('button', { name: /free/i }));
    await goNext();

    fireEvent.click(screen.getByRole('button', { name: /submit for review/i }));

    await waitFor(() => {
      expect(screen.getByTestId('chain-error-rejected')).toBeInTheDocument();
    });
    expect(mockPush).not.toHaveBeenCalled();
  });
});
