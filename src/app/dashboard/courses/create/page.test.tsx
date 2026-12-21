import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import CreateCoursePage from './page';
import { coursesApi, uploadsApi } from '@/lib/api/services';
import { useAuthStore } from '@/lib/hooks/use-auth-store';

const mockPush = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}));

vi.mock('next/link', () => ({
  default: ({ children, href, className }: any) => (
    <a href={href} className={className}>{children}</a>
  ),
}));

vi.mock('@/lib/api/services', () => ({
  coursesApi: { create: vi.fn(), submitForReview: vi.fn() },
  uploadsApi: { upload: vi.fn() },
}));

vi.mock('@/lib/stellar/contract', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/stellar/contract')>();
  return { ...actual, registerCourseOnChain: vi.fn() };
});

function seedAuth(address: string | null) {
  useAuthStore.setState({
    address,
    token: address ? 'test-token' : null,
    user: null,
    isConnected: !!address,
  });
}

async function fillRequiredFields() {
  await userEvent.type(screen.getByPlaceholderText(/professional tailoring/i), 'My Course');
  await userEvent.selectOptions(screen.getAllByRole('combobox')[0], 'Baking');
  await userEvent.type(screen.getByPlaceholderText('50.00'), '25');
}

beforeEach(() => {
  vi.clearAllMocks();
  mockPush.mockReset();
  seedAuth('GABCDEF');
});

describe('Create course page', () => {
  it('renders the form with its key sections', () => {
    render(<CreateCoursePage />);

    expect(screen.getByRole('heading', { name: /create a new course/i })).toBeInTheDocument();
    expect(screen.getByText('Course details')).toBeInTheDocument();
    expect(screen.getByText('Course thumbnail')).toBeInTheDocument();
    expect(screen.getByText('Pricing')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /register course & submit for review/i })).toBeInTheDocument();
  });

  it('uploads a thumbnail and shows the preview once the API responds', async () => {
    vi.mocked(uploadsApi.upload).mockResolvedValue({ url: 'https://cdn.example.com/thumb.png' });

    const { container } = render(<CreateCoursePage />);
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['thumb'], 'thumb.png', { type: 'image/png' });

    await userEvent.upload(fileInput, file);

    expect(await screen.findByText('Thumbnail uploaded ✓')).toBeInTheDocument();
    expect(uploadsApi.upload).toHaveBeenCalledWith(file, 'thumbnail');
  });

  it('submits the course, registers on-chain, and navigates to the instructor dashboard on success', async () => {
    vi.mocked(coursesApi.create).mockResolvedValue({} as any);
    vi.mocked(coursesApi.submitForReview).mockResolvedValue({} as any);
    const { registerCourseOnChain } = await import('@/lib/stellar/contract');
    vi.mocked(registerCourseOnChain).mockResolvedValue('tx-hash-ok');

    render(<CreateCoursePage />);
    await fillRequiredFields();
    await userEvent.click(screen.getByRole('button', { name: /register course & submit for review/i }));

    await screen.findByText(/register course & submit for review/i);
    expect(mockPush).toHaveBeenCalledWith(expect.stringContaining('/dashboard/instructor'));
    expect(coursesApi.create).toHaveBeenCalled();
    expect(coursesApi.submitForReview).toHaveBeenCalledWith(expect.any(String), 'tx-hash-ok');
  });

  it('shows a recoverable error banner when the user rejects the Freighter signing popup', async () => {
    vi.mocked(coursesApi.create).mockResolvedValue({} as any);
    const { registerCourseOnChain, UserRejectedError } = await import('@/lib/stellar/contract');
    vi.mocked(registerCourseOnChain).mockRejectedValue(new UserRejectedError());

    render(<CreateCoursePage />);
    await fillRequiredFields();
    await userEvent.click(screen.getByRole('button', { name: /register course & submit for review/i }));

    const banner = await screen.findByTestId('rejected-error');
    expect(banner).toHaveTextContent(/rejected/i);
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('shows a hard error banner when course creation fails unexpectedly', async () => {
    vi.mocked(coursesApi.create).mockRejectedValue(new Error('Server error'));

    render(<CreateCoursePage />);
    await fillRequiredFields();
    await userEvent.click(screen.getByRole('button', { name: /register course & submit for review/i }));

    const banner = await screen.findByTestId('create-error');
    expect(banner).toHaveTextContent(/server error/i);
    expect(mockPush).not.toHaveBeenCalled();
  });
});
