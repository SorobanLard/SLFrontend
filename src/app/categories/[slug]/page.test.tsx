import { render, screen } from '@testing-library/react';
import { notFound } from 'next/navigation';
import CategoryPage from './page';
import { coursesApi } from '@/lib/api/services';

jest.mock('next/navigation', () => ({
  notFound: jest.fn(() => {
    throw new Error('NEXT_NOT_FOUND');
  }),
}));

jest.mock('next/image', () => ({
  __esModule: true,
  default: (props: { alt?: string; src?: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={props.alt ?? ''} src={props.src ?? ''} />
  ),
}));

jest.mock('@/lib/api/services', () => ({
  coursesApi: {
    list: jest.fn(),
    getCategories: jest.fn(),
  },
}));

const mockedList = coursesApi.list as jest.Mock;
const mockedGetCategories = coursesApi.getCategories as jest.Mock;
const mockedNotFound = notFound as unknown as jest.Mock;

const categories = [
  { id: 'cat-1', name: 'Design', slug: 'design' },
  { id: 'cat-2', name: 'Development', slug: 'development' },
];

const courses = [
  {
    id: 'course-1',
    title: 'Intro to Design',
    slug: 'intro-to-design',
    description: 'Learn the basics of design.',
    level: 'beginner',
    duration: '2h',
    category: 'design',
    subcategory: 'ui',
    createdAt: '2024-01-01T00:00:00.000Z',
  },
  {
    id: 'course-2',
    title: 'Advanced Design',
    slug: 'advanced-design',
    description: 'Deep dive into design systems.',
    level: 'advanced',
    duration: '4h',
    category: 'design',
    subcategory: 'ux',
    createdAt: '2024-03-01T00:00:00.000Z',
  },
];

async function renderPage(
  slug: string,
  searchParams: Record<string, string | string[] | undefined> = {},
) {
  const element = await CategoryPage({
    params: { slug },
    searchParams,
  } as never);
  return render(element as React.ReactElement);
}

describe('CategoryPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedGetCategories.mockResolvedValue(categories);
    mockedList.mockResolvedValue(courses);
  });

  it('renders the category hero, filter pills, result count, and course cards', async () => {
    await renderPage('design');

    expect(screen.getByRole('heading', { name: /design/i })).toBeInTheDocument();
    expect(screen.getByText(/2 courses/i)).toBeInTheDocument();
    expect(screen.getByText('Intro to Design')).toBeInTheDocument();
    expect(screen.getByText('Advanced Design')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /all/i })).toBeInTheDocument();
  });

  it('renders the empty state when the API returns no courses', async () => {
    mockedList.mockResolvedValue([]);

    await renderPage('design');

    expect(screen.getByText(/no courses found/i)).toBeInTheDocument();
  });

  it('calls notFound for an unknown slug with no courses', async () => {
    mockedList.mockResolvedValue([]);

    await expect(renderPage('unknown-category')).rejects.toThrow(
      'NEXT_NOT_FOUND',
    );
    expect(mockedNotFound).toHaveBeenCalled();
  });

  it('renders the empty state when the API rejects', async () => {
    mockedList.mockRejectedValue(new Error('API failure'));

    await renderPage('design');

    expect(screen.getByText(/no courses found/i)).toBeInTheDocument();
  });

  it('filters courses by subcategory search param', async () => {
    await renderPage('design', { sub: 'ui' });

    expect(screen.getByText('Intro to Design')).toBeInTheDocument();
    expect(screen.queryByText('Advanced Design')).not.toBeInTheDocument();
    expect(screen.getByText(/1 course/i)).toBeInTheDocument();
  });

  it('sorts courses by the sort search param', async () => {
    await renderPage('design', { sort: 'title' });

    const titles = screen
      .getAllByRole('heading', { level: 3 })
      .map((el) => el.textContent);

    expect(titles).toEqual(['Advanced Design', 'Intro to Design']);
  });
});