import { CertificateVerifySkeleton } from '@/components/skeletons/CertificateVerifySkeleton';
import Link from 'next/link';

export default function CertificateVerifyLoading() {
  return (
    <div className="min-h-screen bg-ink-50 flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        {/* Header — kept identical to the page so navigation stays available */}
        <div className="text-center mb-8">
          <Link href="/" className="font-display text-xl font-semibold text-ink-900">
            SorobanLard
          </Link>
          <p className="text-sm text-ink-400 mt-1">Certificate Verification</p>
        </div>

        <CertificateVerifySkeleton />
      </div>
    </div>
  );
}
