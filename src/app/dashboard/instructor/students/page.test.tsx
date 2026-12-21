import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, beforeEach, vi } from 'vitest';

const { getStudents, getStudentDetail } = vi.hoisted(() => ({
  getStudents: vi.fn(),
  getStudentDetail: vi.fn(),
}));

vi.mock('@/lib/api/services', () => ({
  instructorAnalyticsApi: { getStudents, getStudentDetail },
}));

import InstructorStudentsPage from './page';
import type { StudentEnrollmentRow } from '@/types';

const ROW_A: StudentEnrollmentRow = {
  studentId: 'student-1',
  studentName: 'Ada Lovelace',
  studentEmail: 'ada@example.com',
  studentAvatarUrl: null,
  courseId: 'course-1',
  courseTitle: 'Intro to Tailoring',
  enrolledAt: '2026-01-01T00:00:00.000Z',
  progressPercent: 40,
  lastActiveAt: '2026-01-05T00:00:00.000Z',
};

const ROW_B: StudentEnrollmentRow = {
  studentId: 'student-2',
  studentName: 'Grace Hopper',
  studentEmail: 'grace@example.com',
  studentAvatarUrl: null,
  courseId: 'course-2',
  courseTitle: 'Advanced Baking',
  enrolledAt: '2026-01-02T00:00:00.000Z',
  progressPercent: 80,
  lastActiveAt: '2026-01-06T00:00:00.000Z',
};

describe('InstructorStudentsPage', () => {
  beforeEach(() => {
    getStudents.mockReset();
    getStudentDetail.mockReset();
  });

  it('renders the page heading and aggregate stats once students load', async () => {
    getStudents.mockResolvedValue({ data: [ROW_A, ROW_B] });
    render(<InstructorStudentsPage />);

    expect(screen.getByRole('heading', { name: /student analytics/i })).toBeInTheDocument();

    await screen.findByText('Ada Lovelace');
    expect(screen.getByText('Grace Hopper')).toBeInTheDocument();

    // Two unique students, average completion of (40 + 80) / 2 = 60%.
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('60%')).toBeInTheDocument();
  });

  it('shows an empty state and disables CSV export when there are no students', async () => {
    getStudents.mockResolvedValue({ data: [] });
    render(<InstructorStudentsPage />);

    await waitFor(() => expect(getStudents).toHaveBeenCalled());

    const exportButton = screen.getByRole('button', { name: /export csv/i });
    expect(exportButton).toBeDisabled();
  });

  it('shows an error state with a retry action when the fetch fails', async () => {
    getStudents.mockRejectedValueOnce(new Error('Network error'));
    getStudents.mockResolvedValueOnce({ data: [ROW_A] });

    render(<InstructorStudentsPage />);

    const retryButton = await screen.findByRole('button', { name: /retry|try again/i });
    fireEvent.click(retryButton);

    await screen.findByText('Ada Lovelace');
    expect(getStudents).toHaveBeenCalledTimes(2);
  });

  it('loads and displays student detail when a row is clicked', async () => {
    getStudents.mockResolvedValue({ data: [ROW_A] });
    getStudentDetail.mockResolvedValue({
      studentId: 'student-1',
      studentName: 'Ada Lovelace',
      studentEmail: 'ada@example.com',
      studentAvatarUrl: null,
      enrollments: [
        {
          courseId: 'course-1',
          courseTitle: 'Intro to Tailoring',
          enrolledAt: '2026-01-01T00:00:00.000Z',
          progressPercent: 40,
          lessonProgress: [],
        },
      ],
    });

    render(<InstructorStudentsPage />);

    const row = await screen.findByText('Ada Lovelace');
    fireEvent.click(row);

    await waitFor(() => expect(getStudentDetail).toHaveBeenCalledWith('student-1'));
  });
});
