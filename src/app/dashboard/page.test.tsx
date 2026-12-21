import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import DashboardPage from './page';

const { home } = vi.hoisted(() => ({
  home: vi.fn(),
}));

// The dashboard page is a thin Suspense wrapper around the dashboard home
// content. Mock the home page module so this test exercises the page's own
// composition (Suspense + fallback wiring) in isolation from the home
// page's own data-fetching logic, which is covered separately.
vi.mock('./home/page', () => ({
  default: (...args: unknown[]) => home(...args),
}));

describe('DashboardPage', () => {
  it('renders the dashboard home content once resolved', async () => {
    home.mockImplementation(() => <div>Dashboard home content</div>);

    render(<DashboardPage />);

    expect(await screen.findByText('Dashboard home content')).toBeInTheDocument();
  });

  it('shows the loading skeleton while the dashboard home content suspends', async () => {
    let resolveHome: () => void = () => {};
    const pending = new Promise<void>((resolve) => {
      resolveHome = resolve;
    });

    home.mockImplementation(() => {
      throw pending;
    });

    render(<DashboardPage />);

    expect(screen.getByRole('status', { name: /loading dashboard/i })).toBeInTheDocument();

    home.mockImplementation(() => <div>Dashboard home content</div>);
    resolveHome();

    expect(await screen.findByText('Dashboard home content')).toBeInTheDocument();
    expect(screen.queryByRole('status', { name: /loading dashboard/i })).not.toBeInTheDocument();
  });
});
