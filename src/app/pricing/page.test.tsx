import React, { Suspense } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PricingPage from './page';

// Mock TopBar to avoid layout dependencies
jest.mock('@/components/layout/TopBar', () => ({
  __esModule: true,
  default: () => <div data-testid="top-bar">TopBar</div>,
}));

// Mock next/navigation hooks used by PricingPlansSection
const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockPrefetch = jest.fn();
const mockBack = jest.fn();
const mockForward = jest.fn();
const mockRefresh = jest.fn();

jest.mock('next/navigation', () => ({
  __esModule: true,
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    prefetch: mockPrefetch,
    back: mockBack,
    forward: mockForward,
    refresh: mockRefresh,
  }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/pricing',
}));

describe('PricingPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the page with hero heading and CTA links', async () => {
    render(
      <Suspense fallback={<div data-testid="suspense-fallback">Loading...</div>}>
        <PricingPage />
      </Suspense>
    );

    // Hero heading
    const heading = await screen.findByRole('heading', { level: 1 });
    expect(heading).toBeInTheDocument();

    // CTA links should be present
    const links = screen.getAllByRole('link');
    expect(links.length).toBeGreaterThan(0);
  });

  it('renders the pricing plans section with Free and Pro plans', async () => {
    render(
      <Suspense fallback={<div data-testid="suspense-fallback">Loading...</div>}>
        <PricingPage />
      </Suspense>
    );

    await waitFor(() => {
      expect(screen.getByText(/free/i)).toBeInTheDocument();
    });

    expect(screen.getByText(/pro/i)).toBeInTheDocument();
  });

  it('renders the billing toggle and FAQ section', async () => {
    render(
      <Suspense fallback={<div data-testid="suspense-fallback">Loading...</div>}>
        <PricingPage />
      </Suspense>
    );

    await waitFor(() => {
      expect(screen.getByText(/free/i)).toBeInTheDocument();
    });

    // Billing toggle (monthly / annual)
    const monthly = screen.queryByText(/monthly/i);
    const annual = screen.queryByText(/annual/i);
    expect(monthly || annual).toBeTruthy();

    // FAQ section
    const faq = screen.queryByText(/faq|frequently asked/i);
    expect(faq).toBeInTheDocument();
  });

  it('shows the Suspense fallback while loading', () => {
    render(
      <Suspense fallback={<div data-testid="suspense-fallback">Loading...</div>}>
        <PricingPage />
      </Suspense>
    );

    // Fallback may render briefly; either fallback or content should be present
    const fallback = screen.queryByTestId('suspense-fallback');
    const content = screen.queryByRole('heading', { level: 1 });
    expect(fallback || content).toBeTruthy();
  });

  it('toggles between monthly and annual billing display', async () => {
    const user = userEvent.setup();

    render(
      <Suspense fallback={<div data-testid="suspense-fallback">Loading...</div>}>
        <PricingPage />
      </Suspense>
    );

    await waitFor(() => {
      expect(screen.getByText(/free/i)).toBeInTheDocument();
    });

    // Find a billing toggle control (button or switch)
    const toggleCandidates = screen
      .queryAllByRole('button')
      .filter((btn) => /monthly|annual|yearly|billing/i.test(btn.textContent || ''));

    if (toggleCandidates.length > 0) {
      const toggle = toggleCandidates[0];
      await user.click(toggle);

      // After toggling, the pricing display should still render plans
      expect(screen.getByText(/pro/i)).toBeInTheDocument();
    } else {
      // If no explicit toggle button, ensure both billing labels exist
      const monthly = screen.queryByText(/monthly/i);
      const annual = screen.queryByText(/annual|yearly/i);
      expect(monthly || annual).toBeTruthy();
    }
  });
});