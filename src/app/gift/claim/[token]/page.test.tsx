import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockPush = vi.fn();
const mockReplace = vi.fn();
const mockUseParams = vi.fn();

vi.mock('next/navigation', () => ({
  useParams: () => mockUseParams(),
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

const mockGetByToken = vi.fn();
const mockClaim = vi.fn();

vi.mock('@/lib/api/services', () => ({
  giftsApi: {
    getByToken: (...args: unknown[]) => mockGetByToken(...args),
    claim: (...args: unknown[]) => mockClaim(...args),
  },
}));

const mockUseAuthStore = vi.fn();

vi.mock('@/lib/stores/authStore', () => ({
  useAuthStore: (selector?: (state: unknown) => unknown) => {
    const state = mockUseAuthStore();
    return selector ? selector(state) : state;
  },
}));

const mockToast = vi.fn();

vi.mock('@/hooks/use-toast', () => ({
  useToast: () => ({
    toast: mockToast,
  }),
}));

import GiftClaimPage from './page';

const baseGift = {
  id: 'gift-1',
  token: 'abc-token',
  status: 'READY',
  course: {
    id: 'course-1',
    title: 'Advanced TypeScript Mastery',
    description: 'Learn advanced TypeScript patterns',
  },
  message: 'Enjoy this course on us!',
  senderName: 'Alice',
  recipientEmail: 'bob@example.com',
  expiresAt: '2030-01-01T00:00:00.000Z',
};

describe('GiftClaimPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseParams.mockReturnValue({ token: 'abc-token' });
    mockUseAuthStore.mockReturnValue({ isConnected: true });
  });

  it('renders a loading spinner while the gift is being fetched', () => {
    mockGetByToken.mockReturnValue(new Promise(() => {}));

    render(<GiftClaimPage />);

    expect(screen.getByTestId('loading-spinner')).toBeInTheDocument();
  });

  it('renders the ready state with course title, message, and claim button', async () => {
    mockGetByToken.mockResolvedValue(baseGift);

    render(<GiftClaimPage />);

    expect(await screen.findByText('Advanced TypeScript Mastery')).toBeInTheDocument();
    expect(screen.getByText('Enjoy this course on us!')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /claim/i })).toBeInTheDocument();
    expect(mockGetByToken).toHaveBeenCalledWith('abc-token');
  });

  it('renders the claimed state when the gift status is CLAIMED', async () => {
    mockGetByToken.mockResolvedValue({ ...baseGift, status: 'CLAIMED' });

    render(<GiftClaimPage />);

    expect(await screen.findByText(/already been claimed/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /claim/i })).not.toBeInTheDocument();
  });

  it('renders the error state when the gift status is EXPIRED', async () => {
    mockGetByToken.mockResolvedValue({ ...baseGift, status: 'EXPIRED' });

    render(<GiftClaimPage />);

    expect(await screen.findByText(/expired/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /claim/i })).not.toBeInTheDocument();
  });

  it('renders the error state when getByToken rejects', async () => {
    mockGetByToken.mockRejectedValue(new Error('Gift not found'));

    render(<GiftClaimPage />);

    expect(await screen.findByText(/gift not found/i)).toBeInTheDocument();
  });

  it('claims the gift, transitions to claimed state, and shows a success toast', async () => {
    const user = userEvent.setup();
    mockGetByToken.mockResolvedValue(baseGift);
    mockClaim.mockResolvedValue({ ...baseGift, status: 'CLAIMED' });

    render(<GiftClaimPage />);

    const claimButton = await screen.findByRole('button', { name: /claim/i });
    await user.click(claimButton);

    await waitFor(() => {
      expect(mockClaim).toHaveBeenCalledWith('abc-token');
    });

    expect(await screen.findByText(/already been claimed/i)).toBeInTheDocument();
    expect(mockToast).toHaveBeenCalledWith(
      expect.objectContaining({
        title: expect.stringMatching(/success/i),
      })
    );
  });

  it('redirects to /login with callbackUrl when claiming while disconnected', async () => {
    const user = userEvent.setup();
    mockUseAuthStore.mockReturnValue({ isConnected: false });
    mockGetByToken.mockResolvedValue(baseGift);

    render(<GiftClaimPage />);

    const claimButton = await screen.findByRole('button', { name: /claim/i });
    await user.click(claimButton);

    expect(mockPush).toHaveBeenCalledWith(
      `/login?callbackUrl=${encodeURIComponent('/gift/claim/abc-token')}`
    );
    expect(mockClaim).not.toHaveBeenCalled();
  });
});