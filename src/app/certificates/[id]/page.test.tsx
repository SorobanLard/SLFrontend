import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import CertificateVerifyPage, { generateMetadata } from './page';
import { certificatesApi } from '@/lib/api/services';

vi.mock('@/lib/api/services', () => ({
  certificatesApi: {
    verify: vi.fn(),
  },
}));

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

const mockVerify = certificatesApi.verify as unknown as ReturnType<typeof vi.fn>;

const verifiedCertificate = {
  valid: true,
  certificate: {
    id: 'cert-123',
    studentName: 'Jane Doe',
    studentAddress: '0x1234567890abcdef1234567890abcdef12345678',
    courseTitle: 'Advanced Solidity',
    issuedAt: '2024-01-15T00:00:00.000Z',
    transactionHash: '0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890',
  },
};

describe('CertificateVerifyPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders verified certificate sections', async () => {
    mockVerify.mockResolvedValue(verifiedCertificate);

    const element = await CertificateVerifyPage({ params: { id: 'cert-123' } });
    render(element);

    expect(mockVerify).toHaveBeenCalledWith('cert-123');

    expect(screen.getByText('Jane Doe')).toBeInTheDocument();
    expect(
      screen.getByText('0x1234567890abcdef1234567890abcdef12345678')
    ).toBeInTheDocument();
    expect(screen.getByText('Advanced Solidity')).toBeInTheDocument();
    expect(screen.getByText('cert-123')).toBeInTheDocument();
    expect(screen.getByText(/2024/)).toBeInTheDocument();
    expect(
      screen.getByText(
        '0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890'
      )
    ).toBeInTheDocument();
    expect(screen.getByText(/verified/i)).toBeInTheDocument();
  });

  it('renders not-found state when verify resolves with no certificate', async () => {
    mockVerify.mockResolvedValue({ valid: false, certificate: null });

    const element = await CertificateVerifyPage({ params: { id: 'cert-123' } });
    render(element);

    expect(screen.getByText(/not found/i)).toBeInTheDocument();
  });

  it('renders not-found state when verify rejects', async () => {
    mockVerify.mockRejectedValue(new Error('Network error'));

    const element = await CertificateVerifyPage({ params: { id: 'cert-123' } });
    render(element);

    expect(screen.getByText(/not found/i)).toBeInTheDocument();
  });

  it('renders invalid certificate state with reason', async () => {
    mockVerify.mockResolvedValue({
      valid: false,
      certificate: null,
      reason: 'Certificate has been revoked',
    });

    const element = await CertificateVerifyPage({ params: { id: 'cert-123' } });
    render(element);

    expect(screen.getByText(/invalid/i)).toBeInTheDocument();
    expect(screen.getByText('Certificate has been revoked')).toBeInTheDocument();
  });

  describe('generateMetadata', () => {
    it('returns populated metadata on success', async () => {
      mockVerify.mockResolvedValue(verifiedCertificate);

      const metadata = await generateMetadata({ params: { id: 'cert-123' } });

      await waitFor(() => {
        expect(mockVerify).toHaveBeenCalledWith('cert-123');
      });

      expect(metadata.title).toContain('Advanced Solidity');
      expect(metadata.description).toContain('Jane Doe');
    });

    it('returns fallback metadata on error', async () => {
      mockVerify.mockRejectedValue(new Error('Network error'));

      const metadata = await generateMetadata({ params: { id: 'cert-123' } });

      expect(metadata.title).toBeTruthy();
      expect(metadata.description).toBeTruthy();
    });
  });
});