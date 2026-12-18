import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockRefresh = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    refresh: mockRefresh,
  }),
}));

const mockUpdateUser = vi.fn();

vi.mock('@/store/auth', () => ({
  useAuthStore: () => ({
    user: { id: 'user-1', name: 'Jane Doe', email: 'jane@example.com', role: 'student' },
    updateUser: mockUpdateUser,
  }),
}));

const mockGetMe = vi.fn();
const mockUpdateMe = vi.fn();

vi.mock('@/services/usersApi', () => ({
  usersApi: {
    getMe: (...args: unknown[]) => mockGetMe(...args),
    updateMe: (...args: unknown[]) => mockUpdateMe(...args),
  },
}));

vi.mock('@/components/AvatarUpload', () => ({
  default: () => <div data-testid="avatar-upload">AvatarUpload</div>,
}));

vi.mock('@/components/Breadcrumb', () => ({
  default: () => <div data-testid="breadcrumb">Breadcrumb</div>,
}));

vi.mock('@/components/ProfileCompletion', () => ({
  default: () => <div data-testid="profile-completion">ProfileCompletion</div>,
}));

import ProfilePage from './page';

const fullUser = {
  id: 'user-1',
  name: 'Jane Doe',
  email: 'jane@example.com',
  role: 'student',
  bio: 'Hello, I am Jane.',
  avatarUrl: 'https://example.com/avatar.png',
};

describe('ProfilePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows loading state before getMe resolves, then renders key sections', async () => {
    let resolveGetMe: (value: unknown) => void = () => {};
    mockGetMe.mockReturnValue(
      new Promise((resolve) => {
        resolveGetMe = resolve;
      })
    );

    render(<ProfilePage />);

    expect(screen.getByText('Loading…')).toBeInTheDocument();

    resolveGetMe(fullUser);

    await waitFor(() => {
      expect(screen.queryByText('Loading…')).not.toBeInTheDocument();
    });

    expect(screen.getByRole('heading', { name: /profile/i })).toBeInTheDocument();
    expect(screen.getByTestId('avatar-upload')).toBeInTheDocument();
    expect(screen.getByTestId('profile-completion')).toBeInTheDocument();

    // Identity block
    expect(screen.getByText('Jane Doe')).toBeInTheDocument();
    expect(screen.getByText('student')).toBeInTheDocument();

    // Prefilled inputs
    const nameInput = screen.getByLabelText(/name/i) as HTMLInputElement;
    const emailInput = screen.getByLabelText(/email/i) as HTMLInputElement;
    const bioInput = screen.getByLabelText(/bio/i) as HTMLTextAreaElement;
    expect(nameInput.value).toBe('Jane Doe');
    expect(emailInput.value).toBe('jane@example.com');
    expect(bioInput.value).toBe('Hello, I am Jane.');

    // Save button
    expect(screen.getByRole('button', { name: /save changes/i })).toBeInTheDocument();

    // Next steps card
    expect(screen.getByText(/next steps/i)).toBeInTheDocument();
    const settingsLink = screen.getByRole('link', { name: /settings/i });
    expect(settingsLink).toHaveAttribute('href', '/settings');
    expect(screen.getByRole('button', { name: /refresh/i })).toBeInTheDocument();
  });

  it('renders fallback values when getMe resolves with minimal user data', async () => {
    mockGetMe.mockResolvedValue({});

    render(<ProfilePage />);

    await waitFor(() => {
      expect(screen.queryByText('Loading…')).not.toBeInTheDocument();
    });

    expect(screen.getByText('Your name')).toBeInTheDocument();
    expect(screen.getByText('student')).toBeInTheDocument();

    const nameInput = screen.getByLabelText(/name/i) as HTMLInputElement;
    const emailInput = screen.getByLabelText(/email/i) as HTMLInputElement;
    expect(nameInput.value).toBe('');
    expect(emailInput.value).toBe('');
  });

  it('shows an error banner when getMe rejects', async () => {
    mockGetMe.mockRejectedValue(new Error('Failed to load profile'));

    render(<ProfilePage />);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });

    expect(screen.getByRole('alert')).toHaveTextContent(/failed to load profile/i);
  });

  it('saves profile changes and shows Saved badge when updateMe resolves', async () => {
    mockGetMe.mockResolvedValue(fullUser);
    mockUpdateMe.mockResolvedValue({ ...fullUser, name: 'Jane Updated' });

    render(<ProfilePage />);

    await waitFor(() => {
      expect(screen.queryByText('Loading…')).not.toBeInTheDocument();
    });

    const nameInput = screen.getByLabelText(/name/i) as HTMLInputElement;
    fireEvent.change(nameInput, { target: { value: 'Jane Updated' } });

    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(mockUpdateMe).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Jane Updated' })
      );
    });

    await waitFor(() => {
      expect(screen.getByText(/saved/i)).toBeInTheDocument();
    });

    expect(mockUpdateUser).toHaveBeenCalled();
  });

  it('shows an error banner when updateMe rejects', async () => {
    mockGetMe.mockResolvedValue(fullUser);
    mockUpdateMe.mockRejectedValue(new Error('Failed to save profile'));

    render(<ProfilePage />);

    await waitFor(() => {
      expect(screen.queryByText('Loading…')).not.toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/failed to save profile/i);
    });
  });
});