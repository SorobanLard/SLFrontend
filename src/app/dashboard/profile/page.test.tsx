import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import ProfilePage from './page';

const { getMe, updateMe } = vi.hoisted(() => ({
  getMe: vi.fn(),
  updateMe: vi.fn(),
}));

vi.mock('@/lib/api/services', () => ({
  usersApi: { getMe, updateMe },
}));

const updateUser = vi.fn();
vi.mock('@/lib/hooks/use-auth-store', () => ({
  useAuthStore: (selector: any) =>
    selector({
      updateUser,
      user: { avatarUrl: null },
    }),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

vi.mock('@/components/ui/AvatarUpload', () => ({
  AvatarUpload: () => <div data-testid="avatar-upload" />,
}));

vi.mock('@/components/dashboard/ProfileCompletion', () => ({
  ProfileCompletion: () => <div data-testid="profile-completion" />,
}));

describe('Profile dashboard page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows a loading state while the profile is being fetched', () => {
    getMe.mockReturnValue(new Promise(() => {}));

    render(<ProfilePage />);

    expect(screen.getByText('Loading…')).toBeInTheDocument();
  });

  it('renders the profile sections once the user has loaded', async () => {
    getMe.mockResolvedValue({
      name: 'Amina Yusuf',
      email: 'amina@example.com',
      bio: 'Fashion student',
      role: 'STUDENT',
      avatarUrl: null,
    });

    render(<ProfilePage />);

    expect(await screen.findByRole('heading', { name: 'Profile' })).toBeInTheDocument();
    expect(screen.getByText('Your identity')).toBeInTheDocument();
    expect(screen.getByText('Amina Yusuf')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Amina Yusuf')).toBeInTheDocument();
    expect(screen.getByDisplayValue('amina@example.com')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Fashion student')).toBeInTheDocument();
    expect(screen.getByTestId('avatar-upload')).toBeInTheDocument();
    expect(screen.getByTestId('profile-completion')).toBeInTheDocument();
    expect(screen.getByText('Next steps')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeInTheDocument();
  });

  it('shows an error message when loading the profile fails', async () => {
    getMe.mockRejectedValue(new Error('Failed to load profile'));

    render(<ProfilePage />);

    expect(await screen.findByText('Failed to load profile')).toBeInTheDocument();
  });

  it('saves profile changes and shows the saved confirmation', async () => {
    getMe.mockResolvedValue({
      name: 'Amina Yusuf',
      email: 'amina@example.com',
      bio: '',
      role: 'STUDENT',
      avatarUrl: null,
    });
    updateMe.mockResolvedValue({
      name: 'Amina Y.',
      email: 'amina@example.com',
      bio: '',
    });

    render(<ProfilePage />);

    const nameInput = await screen.findByDisplayValue('Amina Yusuf');
    fireEvent.change(nameInput, { target: { value: 'Amina Y.' } });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    });

    await waitFor(() => expect(updateMe).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Amina Y.' }),
    ));
    expect(await screen.findByText('Saved')).toBeInTheDocument();
    expect(updateUser).toHaveBeenCalledWith({ name: 'Amina Y.', email: 'amina@example.com' });
  });
});
