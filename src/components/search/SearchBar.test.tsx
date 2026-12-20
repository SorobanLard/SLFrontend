import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { SearchBar } from './SearchBar';
import type { Course } from '@/types';

// Mock next/navigation's useRouter — SearchBar navigates on submit/select.
const mockPush = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  }),
}));

vi.mock('@/lib/utils', () => ({
  cn: (...args: unknown[]) => args.filter(Boolean).join(' '),
}));

// Drive the real search store so recent/saved searches and the current
// query behave as they would in the app.
vi.mock('@/lib/hooks/use-search-store', () => {
  let query = '';
  const recentSearches: string[] = [];
  const savedSearches: { id: string; query: string }[] = [];
  return {
    useSearchStore: () => ({
      query,
      setQuery: (q: string) => {
        query = q;
      },
      recentSearches,
      savedSearches,
      addRecentSearch: vi.fn(),
      clearRecentSearches: vi.fn(),
      saveSearch: vi.fn(),
      removeSavedSearch: vi.fn(),
    }),
  };
});

function makeCourse(id: string, title: string, instructorName = 'Jane Doe'): Course {
  return {
    id,
    title,
    description: 'desc',
    category: 'Web Development',
    level: 'INTERMEDIATE',
    price: 10,
    originalPrice: 20,
    thumbnailUrl: 'https://example.com/t.jpg',
    totalDuration: 100,
    totalLessons: 5,
    rating: 4.5,
    reviewCount: 10,
    instructor: { id: 'i1', name: instructorName, avatarUrl: null },
    status: 'ACTIVE',
    badge: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  } as Course;
}

const courses: Course[] = [
  makeCourse('course-1', 'Intro to React'),
  makeCourse('course-2', 'Advanced TypeScript'),
];

describe('SearchBar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Rendering', () => {
    it('renders a search input', () => {
      render(<SearchBar />);
      expect(screen.getByRole('combobox')).toBeInTheDocument();
    });

    it('renders with a placeholder', () => {
      render(<SearchBar placeholder="Search courses" />);
      expect(screen.getByPlaceholderText(/search courses/i)).toBeInTheDocument();
    });
  });

  describe('User interaction', () => {
    it('updates the input value as the user types', () => {
      render(<SearchBar courses={courses} />);
      const input = screen.getByRole('combobox');
      fireEvent.change(input, { target: { value: 'react' } });
      expect(input).toHaveValue('react');
    });

    it('clears the input when the clear button is clicked', () => {
      render(<SearchBar courses={courses} />);
      const input = screen.getByRole('combobox');
      fireEvent.change(input, { target: { value: 'react' } });
      fireEvent.click(screen.getByRole('button', { name: /clear search/i }));
      expect(screen.getByRole('combobox')).toHaveValue('');
    });
  });

  describe('Loading and no-results states', () => {
    it('shows a loading indicator in the dropdown while searching', () => {
      render(<SearchBar courses={courses} isLoading />);
      const input = screen.getByRole('combobox');
      fireEvent.change(input, { target: { value: 'react' } });
      fireEvent.focus(input);
      expect(screen.getByText(/searching/i)).toBeInTheDocument();
    });

    it('shows a no-results message when nothing matches', () => {
      render(<SearchBar courses={courses} />);
      const input = screen.getByRole('combobox');
      fireEvent.change(input, { target: { value: 'zzz-no-match' } });
      fireEvent.focus(input);
      expect(screen.getByText(/no results/i)).toBeInTheDocument();
    });
  });

  describe('Keyboard result navigation', () => {
    it('moves the active option with ArrowDown/ArrowUp and syncs aria-activedescendant', () => {
      render(<SearchBar courses={courses} />);
      const input = screen.getByRole('combobox');
      fireEvent.change(input, { target: { value: 'react' } });
      fireEvent.focus(input);

      const options = screen.getAllByRole('option');
      expect(options.length).toBeGreaterThan(0);
      expect(input).not.toHaveAttribute('aria-activedescendant');

      fireEvent.keyDown(input, { key: 'ArrowDown' });
      expect(options[0]).toHaveAttribute('aria-selected', 'true');
      expect(input).toHaveAttribute('aria-activedescendant', options[0].id);

      fireEvent.keyDown(input, { key: 'ArrowUp' });
      expect(input).not.toHaveAttribute('aria-activedescendant');
    });

    it('selects the active option on Enter', () => {
      render(<SearchBar courses={courses} />);
      const input = screen.getByRole('combobox');
      fireEvent.change(input, { target: { value: 'React' } });
      fireEvent.focus(input);

      fireEvent.keyDown(input, { key: 'ArrowDown' });
      fireEvent.keyDown(input, { key: 'Enter' });

      expect(mockPush).toHaveBeenCalledWith(
        expect.stringContaining('/dashboard/courses/course-1'),
      );
    });

    it('closes the dropdown on Escape', () => {
      render(<SearchBar courses={courses} />);
      const input = screen.getByRole('combobox');
      fireEvent.change(input, { target: { value: 'react' } });
      fireEvent.focus(input);
      expect(screen.getAllByRole('option').length).toBeGreaterThan(0);

      fireEvent.keyDown(input, { key: 'Escape' });
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });
  });
});
