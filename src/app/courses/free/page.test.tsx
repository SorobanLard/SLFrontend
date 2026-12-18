import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockList = vi.fn();

vi.mock('@/lib/api/services', () => ({
  coursesApi: {
    list: (...args: unknown[]) => mockList(...args),
  },
}));

vi.mock('@/components/courses/CourseCard', () => ({
  CourseCard: ({ course }: { course: { id: string; title: string } }) => (
    <div data-testid={`course-card-${course.id}`}>{course.title}</div>
  ),
}));

vi.mock('@/components/courses/CourseCardSkeleton', () => ({
  CourseCardSkeleton: () => <div data-testid="course-card-skeleton" />,
}));

import FreeCoursesPage from './page';

const freeCourse = {
  id: 'free-1',
  title: 'Intro to Free Stuff',
  price: 0,
  isFree: true,
};

const paidCourse = {
  id: 'paid-1',
  title: 'Expensive Course',
  price: 99,
  isFree: false,
};

describe('FreeCoursesPage', () => {
  beforeEach(() => {
    mockList.mockReset();
  });

  it('renders the heading and free course cards, filtering out paid courses', async () => {
    mockList.mockResolvedValue({ data: [freeCourse, paidCourse] });

    render(<FreeCoursesPage />);

    expect(
      screen.getByRole('heading', { name: /free courses/i })
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByTestId('course-card-free-1')).toBeInTheDocument();
    });

    expect(screen.getByText('Intro to Free Stuff')).toBeInTheDocument();
    expect(screen.queryByTestId('course-card-paid-1')).not.toBeInTheDocument();
    expect(screen.queryByText('Expensive Course')).not.toBeInTheDocument();
  });

  it('renders loading skeletons while courses are loading', () => {
    mockList.mockReturnValue(new Promise(() => {}));

    render(<FreeCoursesPage />);

    expect(screen.getAllByTestId('course-card-skeleton').length).toBeGreaterThan(0);
  });

  it('renders the empty state when there are no free courses', async () => {
    mockList.mockResolvedValue({ data: [paidCourse] });

    render(<FreeCoursesPage />);

    await waitFor(() => {
      expect(screen.getByText('No free courses found.')).toBeInTheDocument();
    });
  });

  it('renders the error state when coursesApi.list rejects', async () => {
    mockList.mockRejectedValue(new Error('Network error'));

    render(<FreeCoursesPage />);

    await waitFor(() => {
      expect(screen.getByText('Unable to load courses.')).toBeInTheDocument();
    });
  });
});