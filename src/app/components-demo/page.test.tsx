import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const addItemMock = vi.fn();
let itemCount = 0;

vi.mock('@/lib/hooks/use-cart-store', () => ({
  useCartStore: () => ({
    getItemCount: () => itemCount,
    addItem: addItemMock,
  }),
}));

// SearchBar and ShoppingCart pull in their own stores/state machinery that is
// already covered by their own unit tests; stub them so this page test stays
// focused on how the page itself wires things up (cart badge, add-to-cart
// flow, documentation content).
vi.mock('@/components/search/SearchBar', () => ({
  SearchBar: ({ courses }: { courses: Array<{ id: string }> }) => (
    <div data-testid="search-bar">{courses.length} courses</div>
  ),
}));
vi.mock('@/components/cart/ShoppingCart', () => ({
  ShoppingCart: ({ isOpen }: { isOpen: boolean }) => (
    <div data-testid="shopping-cart">{isOpen ? 'open' : 'closed'}</div>
  ),
}));

describe('ComponentsDemoPage', () => {
  beforeEach(() => {
    addItemMock.mockClear();
    itemCount = 0;
  });

  it('renders the button, search bar and cart demo sections', async () => {
    const { default: ComponentsDemoPage } = await import('./page');
    render(<ComponentsDemoPage />);

    expect(screen.getByRole('heading', { name: /component library demo/i })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { name: /^button component$/i })).toHaveLength(2);
    expect(screen.getAllByRole('heading', { name: /search bar component/i }).length).toBeGreaterThan(0);
    expect(screen.getByTestId('search-bar')).toHaveTextContent('2 courses');
    expect(screen.getByTestId('shopping-cart')).toBeInTheDocument();
  });

  it('lists the sample courses and adds a course to the cart when clicked', async () => {
    const { default: ComponentsDemoPage } = await import('./page');
    render(<ComponentsDemoPage />);

    expect(screen.getByText('Professional Tailoring Masterclass')).toBeInTheDocument();
    expect(screen.getByText('Artisan Baking: From Basics to Pastries')).toBeInTheDocument();

    const addButtons = screen.getAllByRole('button', { name: /^add$/i });
    expect(addButtons).toHaveLength(2);

    fireEvent.click(addButtons[0]);
    expect(addItemMock).toHaveBeenCalledTimes(1);
    expect(addItemMock).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'course-1', title: 'Professional Tailoring Masterclass' }),
    );
  });

  it('shows the cart item count badge only once items are present', async () => {
    itemCount = 3;
    const { default: ComponentsDemoPage } = await import('./page');
    render(<ComponentsDemoPage />);

    expect(screen.getByText('3')).toBeInTheDocument();
  });

  it('hides the cart badge when the cart is empty', async () => {
    itemCount = 0;
    const { default: ComponentsDemoPage } = await import('./page');
    render(<ComponentsDemoPage />);

    expect(screen.queryByText('0')).not.toBeInTheDocument();
  });

  it('renders the component documentation section with file locations', async () => {
    const { default: ComponentsDemoPage } = await import('./page');
    render(<ComponentsDemoPage />);

    expect(screen.getByRole('heading', { name: /component documentation/i })).toBeInTheDocument();
    expect(screen.getByText('src/components/ui/Button.tsx')).toBeInTheDocument();
    expect(screen.getByText('src/components/search/SearchBar.tsx')).toBeInTheDocument();
    expect(screen.getByText('src/components/cart/ShoppingCart.tsx')).toBeInTheDocument();
  });
});
