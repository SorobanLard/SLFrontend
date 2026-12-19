import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { certificatesApi } from '@/lib/api/services';
import type { Certificate } from '@/types';
import CertificatesPage from './page';

vi.mock('@/lib/api/services', () => ({
  certificatesApi: { getMy: vi.fn() },
}));
vi.mock('@/components/ui/SocialShare', () => ({ SocialShare: () => null }));

const certificate = {
  id: 'cert-1',
  courseTitle: 'Soroban Fundamentals',
  issuedAt: '2026-01-01T00:00:00.000Z',
  isRevoked: false,
} as Certificate;

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

describe('Dashboard certificates page', () => {
  it('shows a loading skeleton while fetching certificates', () => {
    vi.mocked(certificatesApi.getMy).mockReturnValue(new Promise(() => {}));
    const { container } = render(<CertificatesPage />);

    expect(container.querySelector('.animate-pulse')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'My Certificates' })).not.toBeInTheDocument();
  });

  it('renders earned certificates', async () => {
    vi.mocked(certificatesApi.getMy).mockResolvedValue([certificate]);
    render(<CertificatesPage />);

    expect(await screen.findByRole('heading', { name: 'Soroban Fundamentals' })).toBeInTheDocument();
    expect(screen.getByText('1 certificate earned')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /view certificate/i })).toHaveAttribute('href', '/certificates/cert-1');
  });

  it('shows the empty state when there are no certificates', async () => {
    vi.mocked(certificatesApi.getMy).mockResolvedValue([]);
    render(<CertificatesPage />);

    expect(await screen.findByText('No certificates yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /go to my courses/i })).toHaveAttribute('href', '/dashboard/courses');
  });

  it('falls back to the empty state when the request fails', async () => {
    vi.mocked(certificatesApi.getMy).mockRejectedValue(new Error('Network error'));
    render(<CertificatesPage />);

    expect(await screen.findByText('No certificates yet')).toBeInTheDocument();
    expect(console.error).toHaveBeenCalled();
  });
});
