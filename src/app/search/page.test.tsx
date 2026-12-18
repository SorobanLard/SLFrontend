import React from 'react';
import { render, screen, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock next/navigation
const mockGet = vi.fn();
vi.mock('next/navigation', () => ({
  useSearchParams: () => ({
    get: mockGet,
  }),
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
  }),
  usePathname: () => '/search',
}));

// Mock search store hook and helpers
const mockSetQuery = vi.fn();
const mockSetCategory = vi.fn();
const mockSetDuration = vi.fn();
const mockSetPriceRange = vi.fn();
const mockSetPage = vi.fn();
const mockResetFilters = vi.fn();

const defaultStoreState = {
  query: '',
  category: '',
  duration: 'any',
  priceRange: { min: 0, max: 1000 },
  page: 1,
  setQuery: mockSetQuery,
  setCategory: mockSetCategory,
  setDuration: mockSetDuration,
  setPriceRange: mockSetPriceRange,
  setPage: mockSetPage,
  resetFilters: mockResetFilters,
};

let storeState: typeof defaultStoreState = { ...defaultStoreState };

vi.mock('@/store/searchStore', () => ({
  useSearchStore: () => storeState,
  durationToBucket: (d: string) => d,
  DEFAULT_PRICE_RANGE: { min: 0, max: 1000 },
}));

// Mock heavy child components
vi.mock('@/components/search/SearchBar', () => ({
  default: ({ value, onChange }: { value?: string; onChange?: (v: string) => void }) => (
    <div data-testid="search-bar">
      <input
        data-testid="search-input"
        value={value ?? ''}
        onChange={(e) => onChange?.(e.target.value)}
      />
    </div>
  ),
}));

vi.mock('@/components/search/FilterPanel', () => ({
  default: () => <div data-testid="filter-panel">FilterPanel</div>,
}));

vi.mock('@/components/search/FilterDrawer', () => ({
  default: () => <div data-testid="filter-drawer">FilterDrawer</div>,
}));

vi.mock('@/components/search/ActiveFilterChips', () => ({
  default: () => <div data-testid="active-filter-chips">ActiveFilterChips</div>,
}));

vi.mock('@/components/search/EmptyResults', () => ({
  default: () => <div data-testid="empty-results">No results found</div>,
}));

vi.mock('@/components/courses/CourseCard', () => ({
  default: ({ course }: { course: { id: string; title: string } }) => (
    <div data-testid={`course-card-${course.id}`}>{course.title}</div>
  ),
}));

vi.mock('@/components/ui/Pagination', () => ({
  default: () => <div data-testid="pagination">Pagination</div>,
}));

// Mock course data fetching hook
const mockUseCourses = vi.fn();
vi.mock('@/hooks/useCourses', () => ({
  useCourses: (...args: unknown[]) => mockUseCourses(...args),
}));

import SearchPage from './page';

const sampleCourses = [
  { id: '1', title: 'React Basics' },
  { id: '2', title: 'Advanced TypeScript' },
];

describe('SearchPage', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    storeState = { ...defaultStoreState };
    mockGet.mockReset();
    mockGet.mockReturnValue(null);
    mockUseCourses.mockReset();
    mockUseCourses.mockReturnValue({
      courses: sampleCourses,
      total: sampleCourses.length,
      isLoading: false,
      error: null,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('renders the Search Courses heading and results count under typical conditions', async () => {
    render(<SearchPage />);

    await act(async () => {
      vi.advanceTimersByTime(500);
    });

    expect(screen.getByRole('heading', { name: /search courses/i })).toBeInTheDocument();
    expect(screen.getByText(/2/)).toBeInTheDocument();
    expect(screen.getByTestId('course-card-1')).toBeInTheDocument();
    expect(screen.getByTestId('course-card-2')).toBeInTheDocument();
  });

  it('shows the loading skeleton before the 450ms timeout resolves', async () => {
    render(<SearchPage />);

    // Before timeout resolves, loading skeleton should be visible
    expect(screen.getByTestId('search-loading-skeleton')).toBeInTheDocument();

    await act(async () => {
      vi.advanceTimersByTime(450);
    });

    // After timeout, skeleton should be gone
    expect(screen.queryByTestId('search-loading-skeleton')).not.toBeInTheDocument();
  });

  it('renders EmptyResults when no courses match', async () => {
    mockUseCourses.mockReturnValue({
      courses: [],
      total: 0,
      isLoading: false,
      error: null,
    });

    render(<SearchPage />);

    await act(async () => {
      vi.advanceTimersByTime(500);
    });

    expect(screen.getByTestId('empty-results')).toBeInTheDocument();
  });

  it('renders the error/fallback path when a dependency throws', async () => {
    mockUseCourses.mockImplementation(() => {
      throw new Error('Failed to fetch courses');
    });

    render(<SearchPage />);

    await act(async () => {
      vi.advanceTimersByTime(500);
    });

    expect(screen.getByTestId('search-error')).toBeInTheDocument();
  });

  it('initializes the search store from URL query params (q, category)', async () => {
    mockGet.mockImplementation((key: string) => {
      if (key === 'q') return 'react';
      if (key === 'category') return 'frontend';
      return null;
    });

    render(<SearchPage />);

    await act(async () => {
      vi.advanceTimersByTime(500);
    });

    expect(mockGet).toHaveBeenCalledWith('q');
    expect(mockGet).toHaveBeenCalledWith('category');
    expect(mockSetQuery).toHaveBeenCalledWith('react');
    expect(mockSetCategory).toHaveBeenCalledWith('frontend');
  });
});