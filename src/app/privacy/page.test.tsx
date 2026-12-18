import { render, screen, act } from '@testing-library/react';
import PrivacyPage from './page';

jest.mock('@/components/TopBar', () => ({
  __esModule: true,
  default: () => <div data-testid="top-bar" />,
}));

type ObserverCallback = (entries: IntersectionObserverEntry[], observer: IntersectionObserver) => void;

let observerCallback: ObserverCallback | null = null;
const observeMock = jest.fn();
const unobserveMock = jest.fn();
const disconnectMock = jest.fn();

class MockIntersectionObserver implements IntersectionObserver {
  readonly root: Element | Document | null = null;
  readonly rootMargin: string = '';
  readonly thresholds: ReadonlyArray<number> = [];
  constructor(callback: IntersectionObserverCallback) {
    observerCallback = callback as unknown as ObserverCallback;
  }
  observe = observeMock;
  unobserve = unobserveMock;
  disconnect = disconnectMock;
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
}

beforeAll(() => {
  // @ts-expect-error - jsdom lacks IntersectionObserver
  global.IntersectionObserver = MockIntersectionObserver;
});

afterAll(() => {
  // @ts-expect-error - cleanup
  delete global.IntersectionObserver;
});

beforeEach(() => {
  observerCallback = null;
  observeMock.mockClear();
  unobserveMock.mockClear();
  disconnectMock.mockClear();
});

const sectionIds = [
  'overview',
  'information-we-collect',
  'how-we-use-your-information',
  'information-sharing',
  'data-security',
  'cookies-and-tracking',
  'your-rights',
  'data-retention',
  'third-party-services',
  'contact-us',
];

const sectionHeadings = [
  'Overview',
  'Information We Collect',
  'How We Use Your Information',
  'Information Sharing',
  'Data Security',
  'Cookies and Tracking',
  'Your Rights',
  'Data Retention',
  'Third-Party Services',
  'Contact Us',
];

describe('PrivacyPage', () => {
  it('renders the TopBar', () => {
    render(<PrivacyPage />);
    expect(screen.getByTestId('top-bar')).toBeInTheDocument();
  });

  it('renders the eyebrow, heading, and last updated line', () => {
    render(<PrivacyPage />);
    expect(screen.getByText('Privacy Policy')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Your privacy matters to us.' })).toBeInTheDocument();
    expect(screen.getByText(/Last updated/i)).toBeInTheDocument();
  });

  it('renders table-of-contents nav links for each section id', () => {
    render(<PrivacyPage />);
    const nav = screen.getByRole('navigation', { name: /table of contents/i });
    expect(nav).toBeInTheDocument();

    sectionIds.forEach((id) => {
      const link = nav.querySelector(`a[href="#${id}"]`);
      expect(link).not.toBeNull();
    });
  });

  it('renders all main policy sections with headings', () => {
    render(<PrivacyPage />);
    sectionHeadings.forEach((heading) => {
      expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument();
    });
  });

  it('renders the contact email and website links', () => {
    render(<PrivacyPage />);
    const emailLink = screen.getByRole('link', { name: /privacy@/i });
    expect(emailLink).toHaveAttribute('href', expect.stringMatching(/^mailto:/));

    const websiteLink = screen.getByRole('link', { name: /website/i });
    expect(websiteLink).toHaveAttribute('href', expect.stringMatching(/^https?:\/\//));
  });

  it('marks the corresponding TOC link active when the observer reports an intersecting section', () => {
    render(<PrivacyPage />);
    expect(observerCallback).not.toBeNull();

    const target = document.getElementById('data-security');
    expect(target).not.toBeNull();

    act(() => {
      observerCallback!(
        [
          {
            isIntersecting: true,
            target: target as Element,
            intersectionRatio: 1,
          } as IntersectionObserverEntry,
        ],
        {} as IntersectionObserver
      );
    });

    const nav = screen.getByRole('navigation', { name: /table of contents/i });
    const activeLink = nav.querySelector('a[href="#data-security"]');
    expect(activeLink).not.toBeNull();
    expect(activeLink).toHaveAttribute('aria-current', 'true');
  });

  it('does not throw when the observer callback receives no entries', () => {
    render(<PrivacyPage />);
    expect(observerCallback).not.toBeNull();

    expect(() => {
      act(() => {
        observerCallback!([], {} as IntersectionObserver);
      });
    }).not.toThrow();
  });

  it('does not throw when the observer reports entries for missing elements', () => {
    render(<PrivacyPage />);
    expect(observerCallback).not.toBeNull();

    expect(() => {
      act(() => {
        observerCallback!(
          [
            {
              isIntersecting: true,
              target: document.createElement('div'),
              intersectionRatio: 1,
            } as IntersectionObserverEntry,
          ],
          {} as IntersectionObserver
        );
      });
    }).not.toThrow();
  });

  it('cleans up the observer on unmount', () => {
    const { unmount } = render(<PrivacyPage />);
    unmount();
    expect(disconnectMock).toHaveBeenCalled();
  });
});