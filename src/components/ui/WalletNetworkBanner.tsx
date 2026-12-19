'use client';
import { useCallback, useEffect, useState } from 'react';
import { assertCorrectNetwork, WrongNetworkError } from '@/lib/stellar/contract';
import { isFreighterInstalled } from '@/lib/stellar/freighter';
import { useAuthStore } from '@/lib/hooks/use-auth-store';

/** Warns when Freighter is on a different network than the app; signing is blocked by `assertCorrectNetwork`. */
export function WalletNetworkBanner() {
  const isConnected = useAuthStore((s) => s.isConnected);
  const [message, setMessage] = useState<string | null>(null);

  const check = useCallback(async () => {
    if (!isConnected || !(await isFreighterInstalled())) return setMessage(null);
    try {
      await assertCorrectNetwork();
      setMessage(null);
    } catch (err) {
      setMessage(err instanceof WrongNetworkError ? err.message : null);
    }
  }, [isConnected]);

  useEffect(() => {
    check();
    const id = setInterval(check, 5000);
    return () => clearInterval(id);
  }, [check]);

  if (!message) return null;

  return (
    <div
      role="alert"
      className="sticky top-0 z-50 flex items-center justify-center gap-3 bg-amber-500 px-4 py-2 text-sm text-black"
    >
      <span>{message}</span>
      <button type="button" onClick={check} className="rounded border border-black px-2 py-0.5 font-semibold">
        Check again
      </button>
    </div>
  );
}
