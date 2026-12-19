'use client';
import { useEffect, useState } from 'react';
import { API_AVAILABILITY_EVENT, apiClient } from '@/lib/api/client';

/** Global banner shown when the SorobanLard API cannot be reached. */
export function ApiUnavailableBanner() {
  const [down, setDown] = useState(false);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    const onChange = (e: Event) => setDown((e as CustomEvent<boolean>).detail);
    window.addEventListener(API_AVAILABILITY_EVENT, onChange);
    return () => window.removeEventListener(API_AVAILABILITY_EVENT, onChange);
  }, []);

  if (!down) return null;

  const retry = async () => {
    setRetrying(true);
    try {
      await apiClient.get('/health');
    } catch {
      // availability event keeps the banner visible
    } finally {
      setRetrying(false);
    }
  };

  return (
    <div
      role="alert"
      className="sticky top-0 z-50 flex items-center justify-center gap-3 bg-red-600 px-4 py-2 text-sm text-white"
    >
      <span>We can&apos;t reach SorobanLard right now. Some features may be unavailable.</span>
      <button
        type="button"
        onClick={retry}
        disabled={retrying}
        className="rounded border border-white px-2 py-0.5 font-semibold disabled:opacity-60"
      >
        {retrying ? 'Retrying…' : 'Retry'}
      </button>
    </div>
  );
}
