'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, BookOpen, Heart, User, Bell } from 'lucide-react';
import { useNotificationStore } from '@/lib/hooks/use-notification-store';
import { cn } from '@/lib/utils';

interface BottomTabItem {
  href: string;
  label: string;
  icon: typeof Home;
}

const TABS: BottomTabItem[] = [
  { href: '/dashboard/home', label: 'Home', icon: Home },
  { href: '/dashboard/courses', label: 'Courses', icon: BookOpen },
  { href: '/wishlist', label: 'Wishlist', icon: Heart },
  { href: '/notifications', label: 'Notifications', icon: Bell },
  { href: '/account', label: 'Account', icon: User },
];

/** True when `pathname` is the tab's route or a route nested under it (e.g. /dashboard/courses/123). */
function isTabActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function BottomTabs() {
  const pathname = usePathname() ?? '';
  const unreadCount = useNotificationStore((state) =>
    state.notifications.filter((notification) => !notification.read).length,
  );
  const fetched = useNotificationStore((state) => state.fetched);
  const fetchNotifications = useNotificationStore((state) => state.fetchNotifications);

  useEffect(() => {
    if (!fetched) void fetchNotifications();

    const refreshNotifications = () => void fetchNotifications();
    window.addEventListener('sorobanlard:notifications-updated', refreshNotifications);
    return () => window.removeEventListener('sorobanlard:notifications-updated', refreshNotifications);
  }, [fetched, fetchNotifications]);

  return (
    <nav aria-label="Mobile navigation" className="fixed bottom-0 left-0 right-0 bg-white border-t border-ink-100 md:hidden flex justify-around py-2">
      {TABS.map(({ href, label, icon: Icon }) => {
        const active = isTabActive(pathname, href);
        const isNotifications = href === '/notifications';
        const ariaLabel = isNotifications
          ? unreadCount > 0
            ? `Notifications, ${unreadCount} unread`
            : 'Notifications'
          : undefined;

        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            aria-label={ariaLabel}
            className={cn(
              'flex flex-col items-center text-xs transition-colors',
              active ? 'font-semibold text-sorobanlard-primary' : 'text-ink-600',
            )}
          >
            <span className="relative">
              <Icon className="w-5 h-5" aria-hidden="true" />
              {isNotifications && unreadCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-sorobanlard-primary px-1 text-[10px] font-bold leading-none text-white"
                >
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </span>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export default BottomTabs;
