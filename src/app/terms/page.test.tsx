import { render, screen, act } from '@testing-library/react';
import TermsPage from './page';

jest.mock('@/components/TopBar', () => ({
  __esModule: true,
  default: () => <div data-testid="top-bar">TopBar</div>,
}));

type ObserverCallback = (entries: IntersectionObserverEntry[]) => void;

let observerCallbacks: ObserverCallback[] = [];
let observeMock: jest.Mock;
let disconnectMock: jest.Mock;
let unobserveMock: jest.Mock;

const mockIntersectionObserver = jest.fn((callback: ObserverCallback) => {
  observerCallbacks.push(callback);
  return {
    observe: observeMock,
    unobserve: unobserveMock,
    disconnect: disconnectMock,
    takeRecords: jest.fn(),
    root: null,
    rootMargin: '',
    thresholds: [],
  };
});

const triggerIntersection = (id: string, isIntersecting = true) => {
  const entry = {
    isIntersecting,
    target: { id } as Element,
    intersectionRatio: isIntersecting ? 1 : 0,
    boundingClientRect: {} as DOMRectReadOnly,
    intersectionRect: {} as DOMRectReadOnly,
    rootBounds: null,
    time: 0,
  } as IntersectionObserverEntry;

  act(() => {
    observerCallbacks.forEach((cb) => cb([entry]));
  });
};

const sectionHeadings = [
  'Overview',
  'User Accounts',
  'Intellectual Property Rights',
  'User Conduct',
  'Limitations of Liability',
  'Indemnification',
  'Modifications to Service',
  'Termination',
  'Governing Law',
  'Contact Us',
];

describe('TermsPage', () => {
  beforeEach(() => {
    observerCallbacks = [];
    observeMock = jest.fn();
    disconnectMock = jest.fn();
    unobserveMock = jest.fn();
    mockIntersectionObserver.mockClear();

    (global as unknown as { IntersectionObserver: unknown }).IntersectionObserver =
      mockIntersectionObserver;
    (window as unknown as { IntersectionObserver: unknown }).IntersectionObserver =
      mockIntersectionObserver;
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renders the Terms of Service heading and last-updated line', () => {
    render(<TermsPage />);

    expect(
      screen.getByRole('heading', { name: /terms of service/i, level: 1 })
    ).toBeInTheDocument();
    expect(screen.getByText(/last updated/i)).toBeInTheDocument();
  });

  it('renders all ten section headings', () => {
    render(<TermsPage />);

    sectionHeadings.forEach((heading) => {
      expect(
        screen.getByRole('heading', { name: heading, level: 2 })
      ).toBeInTheDocument();
    });
  });

  it('renders table-of-contents sidebar links pointing to the correct anchors', () => {
    render(<TermsPage />);

    const nav = screen.getByRole('navigation', { name: /table of contents/i });
    const links = nav.querySelectorAll('a');

    expect(links).toHaveLength(sectionHeadings.length);

    sectionHeadings.forEach((heading, index) => {
      const link = links[index];
      expect(link).toHaveTextContent(heading);
      const href = link.getAttribute('href');
      expect(href).toMatch(/^#/);
      const targetId = href!.slice(1);
      expect(document.getElementById(targetId)).toBeInTheDocument();
    });
  });

  it('updates the active section highlight when IntersectionObserver reports a section as intersecting', () => {
    render(<TermsPage />);

    const nav = screen.getByRole('navigation', { name: /table of contents/i });
    const links = Array.from(nav.querySelectorAll('a'));

    const targetLink = links.find((link) =>
      link.textContent?.includes('User Conduct')
    );
    expect(targetLink).toBeDefined();

    const targetId = targetLink!.getAttribute('href')!.slice(1);
    triggerIntersection(targetId, true);

    expect(targetLink).toHaveAttribute('aria-current', 'true');
  });

  it('disconnects the IntersectionObserver on unmount', () => {
    const { unmount } = render(<TermsPage />);

    expect(disconnectMock).not.toHaveBeenCalled();

    unmount();

    expect(disconnectMock).toHaveBeenCalled();
  });

  it('renders gracefully when IntersectionObserver is unavailable', () => {
    (global as unknown as { IntersectionObserver?: unknown }).IntersectionObserver =
      undefined;
    (window as unknown as { IntersectionObserver?: unknown }).IntersectionObserver =
      undefined;

    expect(() => render(<TermsPage />)).not.toThrow();

    expect(
      screen.getByRole('heading', { name: /terms of service/i, level: 1 })
    ).toBeInTheDocument();
    sectionHeadings.forEach((heading) => {
      expect(
        screen.getByRole('heading', { name: heading, level: 2 })
      ).toBeInTheDocument();
    });
  });

  // Loading, empty, and error states are not applicable: the Terms page is
  // fully static and performs no data fetching.
});