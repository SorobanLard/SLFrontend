'use client';
import { useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { abortStaleRequests } from '@/lib/api/client';
import { getUserAddress, isFreighterInstalled } from '@/lib/stellar/freighter';
import { useAuthStore } from '@/lib/hooks/use-auth-store';

const PROTECTED_PREFIXES = ['/dashboard', '/instructor', '/checkout', '/profile'];

/** Cancels stale requests on navigation and reacts to Freighter account changes/disconnects. */
export function WalletSessionWatcher() {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const address = useAuthStore((s) => s.address);
  const accountMismatch = useAuthStore((s) => s.accountMismatch);

  useEffect(() => {
    abortStaleRequests();
  }, [pathname]);

  useEffect(() => {
    if (!address) return;
    let active = true;
    const poll = async () => {
      if (!(await isFreighterInstalled())) return;
      let walletAddress: string | null = null;
      try {
        walletAddress = (await getUserAddress()) || null;
      } catch {
        walletAddress = null;
      }
      if (!active) return;
      if (!walletAddress) {
        // Wallet locked/disconnected: drop session and cached role-sensitive data.
        useAuthStore.getState().logout();
        queryClient.clear();
        return;
      }
      useAuthStore.getState().reconcileWalletAddress(walletAddress);
    };
    poll();
    const id = setInterval(poll, 5000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [address, queryClient]);

  // Account switched: clear stale account data and leave protected routes.
  useEffect(() => {
    if (!accountMismatch) return;
    queryClient.clear();
    useAuthStore.setState({ user: null });
  }, [accountMismatch, queryClient]);

  // Redirect only when a live session ends (disconnect or account switch), not on first load.
  const hadSession = useRef(false);
  useEffect(() => {
    const lost = (hadSession.current && !address) || accountMismatch;
    if (address && !accountMismatch) hadSession.current = true;
    if (lost && PROTECTED_PREFIXES.some((p) => pathname?.startsWith(p))) {
      hadSession.current = false;
      router.replace('/login');
    }
  }, [address, accountMismatch, pathname, router]);

  return null;
}
