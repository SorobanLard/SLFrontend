import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { BottomTabs } from './BottomTabs';

const mockPathname = vi.fn(() => '/dashboard/home');

vi.mock('next/navigation', () => ({
  usePathname: () => mockPathname(),
}));

vi.mock('next/link', () => ({
  default: function MockLink({ href, children, className, ...rest }: any) {
    return (
      <a href={typeof href === 'string' ? href : String(href)} className={className} {...rest}>
        {children}
      </a>
    );
  },
}));

vi.mock('@/lib/hooks/use-notification-store', () => ({
  useNotificationStore: (selector: (state: any) => unknown) =>
    selector({
      notifications: [],
      fetched: true,
      fetchNotifications: vi.fn(),
    }),
}));

describe('BottomTabs', () => {
  it('marks the current route as the active tab with aria-current', () => {
    mockPathname.mockReturnValue('/dashboard/home');
    render(<BottomTabs />);

    const homeLink = screen.getByRole('link', { name: /home/i });
    expect(homeLink).toHaveAttribute('aria-current', 'page');

    const coursesLink = screen.getByRole('link', { name: /courses/i });
    expect(coursesLink).not.toHaveAttribute('aria-current');
  });

  it('treats nested dashboard routes as active for their parent tab', () => {
    mockPathname.mockReturnValue('/dashboard/courses/123/lessons/1');
    render(<BottomTabs />);

    const coursesLink = screen.getByRole('link', { name: /courses/i });
    expect(coursesLink).toHaveAttribute('aria-current', 'page');

    const homeLink = screen.getByRole('link', { name: /home/i });
    expect(homeLink).not.toHaveAttribute('aria-current');
  });

  it('does not mark any tab active when on an unrelated route', () => {
    mockPathname.mockReturnValue('/courses/some-course');
    render(<BottomTabs />);

    expect(screen.queryByRole('link', { current: 'page' })).not.toBeInTheDocument();
  });
});
