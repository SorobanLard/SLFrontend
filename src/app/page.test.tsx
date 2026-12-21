import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { describe, expect, it, vi } from 'vitest';

// HomePage composes several heavy, already independently-tested sections
// (TopBar hits the notifications API, HeroSection/PricingPlansSection pull in
// next/navigation, carousels read from localStorage, etc). Stub them so this
// test stays focused on the page's own responsibility: wiring the sections
// together in the right order with the right content.
vi.mock('@/components/layout/TopBar', () => ({
  TopBar: () => <div data-testid="top-bar">TopBar</div>,
}));
vi.mock('@/components/layout/HeroSection', () => ({
  HeroSection: () => <div data-testid="hero-section">HeroSection</div>,
}));
vi.mock('@/components/pricing/PricingPlansSection', () => ({
  PricingPlansSection: ({ heading, intro }: { heading: string; intro: string }) => (
    <div data-testid="pricing-plans-section">
      <h2>{heading}</h2>
      <p>{intro}</p>
    </div>
  ),
}));
vi.mock('@/components/home', () => ({
  HomepageCarousels: () => <div data-testid="homepage-carousels">HomepageCarousels</div>,
  RecentlyViewed: () => <div data-testid="recently-viewed">RecentlyViewed</div>,
  TestimonialsCarousel: ({ testimonials }: { testimonials: Array<{ id: string }> }) => (
    <div data-testid="testimonials-carousel">{testimonials.length} testimonials</div>
  ),
}));
vi.mock('@/lib/seo', () => ({
  buildMetadata: vi.fn((config: unknown) => config),
}));

describe('HomePage', () => {
  it('renders every key section of the landing page', async () => {
    const { default: HomePage } = await import('./page');
    render(<HomePage />);

    expect(screen.getByTestId('top-bar')).toBeInTheDocument();
    expect(screen.getByTestId('hero-section')).toBeInTheDocument();
    expect(screen.getByTestId('recently-viewed')).toBeInTheDocument();
    expect(screen.getByTestId('homepage-carousels')).toBeInTheDocument();
    expect(screen.getByTestId('testimonials-carousel')).toBeInTheDocument();
    expect(screen.getByTestId('pricing-plans-section')).toBeInTheDocument();
  });

  it('renders the sections in the expected top-to-bottom order', async () => {
    const { default: HomePage } = await import('./page');
    const { container } = render(<HomePage />);

    const order = Array.from(
      container.querySelectorAll('[data-testid]'),
    ).map((node) => node.getAttribute('data-testid'));

    expect(order).toEqual([
      'top-bar',
      'hero-section',
      'recently-viewed',
      'homepage-carousels',
      'testimonials-carousel',
      'pricing-plans-section',
    ]);
  });

  it('passes a non-empty, well-formed testimonials list to the carousel', async () => {
    const { default: HomePage } = await import('./page');
    render(<HomePage />);

    // Six curated testimonials ship with the page; guards against accidental
    // truncation/removal when the sample data is edited.
    expect(screen.getByTestId('testimonials-carousel')).toHaveTextContent('6 testimonials');
  });

  it('passes a heading and intro into the pricing section', async () => {
    const { default: HomePage } = await import('./page');
    render(<HomePage />);

    expect(
      screen.getByRole('heading', { name: /plans that support every stage/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/students can start with the free plan/i)).toBeInTheDocument();
  });
});
