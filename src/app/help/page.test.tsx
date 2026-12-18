import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import HelpPage from './page';

vi.mock('@/components/TopBar', () => ({
  default: () => <div data-testid="top-bar" />,
}));

vi.mock('@/components/FAQAccordion', () => ({
  default: ({ items }: { items: { question: string; answer: string }[] }) => (
    <div data-testid="faq-accordion" data-count={items.length}>
      {items.map((item) => (
        <div key={item.question}>{item.question}</div>
      ))}
    </div>
  ),
}));

describe('HelpPage', () => {
  it('renders the key sections', () => {
    render(<HelpPage />);

    expect(screen.getByText('Help center')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        name: 'Common questions, answered clearly.',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/answers to the questions we hear most/i),
    ).toBeInTheDocument();

    const contactLink = screen.getByRole('link', { name: /contact us/i });
    expect(contactLink).toHaveAttribute('href', '/contact');
  });

  it('passes the four help items to the FAQ accordion', () => {
    render(<HelpPage />);

    const accordion = screen.getByTestId('faq-accordion');
    expect(accordion).toHaveAttribute('data-count', '4');
  });

  it('renders the TopBar', () => {
    render(<HelpPage />);

    expect(screen.getByTestId('top-bar')).toBeInTheDocument();
  });
});