import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const toastSuccess = vi.fn();

vi.mock('@/components/ui/ToastProvider', () => ({
  useToastContext: () => ({
    success: toastSuccess,
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  }),
}));

vi.mock('@/components/Header', () => ({
  default: () => <div data-testid="header">Header</div>,
}));

vi.mock('@/components/PricingTiers', () => ({
  default: () => <div data-testid="pricing-tiers">PricingTiers</div>,
}));

vi.mock('@/components/FAQAccordion', () => ({
  default: () => <div data-testid="faq-accordion">FAQAccordion</div>,
}));

import TeamsPage from './page';

describe('TeamsPage', () => {
  beforeEach(() => {
    toastSuccess.mockClear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders the hero heading and trusted-by logos', () => {
    render(<TeamsPage />);

    expect(
      screen.getByRole('heading', { level: 1 })
    ).toBeInTheDocument();

    expect(screen.getByTestId('header')).toBeInTheDocument();
    expect(screen.getByText(/trusted by/i)).toBeInTheDocument();
  });

  it('renders the benefits, pricing, and FAQ sections', () => {
    render(<TeamsPage />);

    expect(screen.getByText(/benefits/i)).toBeInTheDocument();
    expect(screen.getByTestId('pricing-tiers')).toBeInTheDocument();
    expect(screen.getByTestId('faq-accordion')).toBeInTheDocument();
  });

  it('renders the quote form', () => {
    render(<TeamsPage />);

    expect(screen.getByLabelText(/company name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /request a quote/i })
    ).toBeInTheDocument();
  });

  it('shows a validation error when company name is missing', async () => {
    render(<TeamsPage />);

    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'test@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: /request a quote/i }));

    expect(
      await screen.findByText(/company name is required/i)
    ).toBeInTheDocument();
    expect(toastSuccess).not.toHaveBeenCalled();
  });

  it('shows a validation error when email is invalid', async () => {
    render(<TeamsPage />);

    fireEvent.change(screen.getByLabelText(/company name/i), {
      target: { value: 'Acme Inc' },
    });
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'not-an-email' },
    });
    fireEvent.click(screen.getByRole('button', { name: /request a quote/i }));

    expect(
      await screen.findByText(/valid email/i)
    ).toBeInTheDocument();
    expect(toastSuccess).not.toHaveBeenCalled();
  });

  it('shows the submitting state while the form is being submitted', async () => {
    vi.useFakeTimers();

    render(<TeamsPage />);

    fireEvent.change(screen.getByLabelText(/company name/i), {
      target: { value: 'Acme Inc' },
    });
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'test@example.com' },
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /request a quote/i }));
    });

    expect(
      screen.getByRole('button', { name: /submitting/i })
    ).toBeDisabled();
  });

  it('shows the success state and calls toast.success after submission', async () => {
    vi.useFakeTimers();

    render(<TeamsPage />);

    fireEvent.change(screen.getByLabelText(/company name/i), {
      target: { value: 'Acme Inc' },
    });
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'test@example.com' },
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /request a quote/i }));
    });

    await act(async () => {
      vi.advanceTimersByTime(1000);
    });

    expect(toastSuccess).toHaveBeenCalledTimes(1);
    expect(
      screen.getByText(/thank you/i)
    ).toBeInTheDocument();
  });
});