'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { User } from '@supabase/supabase-js';
import {
  HomeIcon,
  ChatBubbleLeftRightIcon,
  CalendarDaysIcon,
  CurrencyDollarIcon,
  Cog6ToothIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline';
import {
  HomeIcon as HomeIconSolid,
  ChatBubbleLeftRightIcon as ChatIconSolid,
  CalendarDaysIcon as CalendarIconSolid,
  CurrencyDollarIcon as CurrencyIconSolid,
  Cog6ToothIcon as CogIconSolid,
  SparklesIcon as SparklesIconSolid,
} from '@heroicons/react/24/solid';

interface CofinNavigationProps {
  user: User;
  space: { id: string; name: string; space_type: string } | null;
  heartColor: 'blue' | 'yellow' | null;
  locale: string;
}

export function CofinNavigation({ user, space, heartColor, locale }: CofinNavigationProps) {
  const pathname = usePathname();
  const t = useTranslations('Cofin.navigation');

  const navItems = [
    {
      href: `/${locale}/cofin`,
      label: t('home'),
      icon: HomeIcon,
      activeIcon: HomeIconSolid,
    },
    {
      href: `/${locale}/cofin/chat`,
      label: t('chat'),
      icon: ChatBubbleLeftRightIcon,
      activeIcon: ChatIconSolid,
    },
    {
      href: `/${locale}/cofin/calendar`,
      label: t('calendar'),
      icon: CalendarDaysIcon,
      activeIcon: CalendarIconSolid,
    },
    {
      href: `/${locale}/cofin/expenses`,
      label: t('expenses'),
      icon: CurrencyDollarIcon,
      activeIcon: CurrencyIconSolid,
    },
    {
      href: `/${locale}/cofin/cofi`,
      label: t('cofi'),
      icon: SparklesIcon,
      activeIcon: SparklesIconSolid,
    },
    {
      href: `/${locale}/cofin/settings`,
      label: t('settings'),
      icon: Cog6ToothIcon,
      activeIcon: CogIconSolid,
    },
  ];

  const isActive = (href: string) => {
    if (href === `/${locale}/cofin`) {
      return pathname === href;
    }
    return pathname.startsWith(href);
  };

  const heartEmoji = heartColor === 'blue' ? '💙' : heartColor === 'yellow' ? '💛' : '🤍';

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-64 md:fixed md:inset-y-0 bg-white border-r">
        {/* Logo/Brand */}
        <div className="flex items-center gap-3 h-16 px-6 border-b">
          <span className="text-2xl">💚</span>
          <span className="font-bold text-xl text-gray-900">COFIN</span>
        </div>

        {/* Space info */}
        {space && (
          <div className="px-4 py-3 border-b bg-gray-50">
            <div className="flex items-center gap-2">
              <span className="text-lg">{heartEmoji}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{space.name}</p>
                <p className="text-xs text-gray-500 truncate">{user.email}</p>
              </div>
            </div>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const active = isActive(item.href);
            const Icon = active ? item.activeIcon : item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`
                  flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors
                  ${active
                    ? 'bg-green-50 text-green-700'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }
                `}
              >
                <Icon className="w-5 h-5" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Mobile bottom navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t z-50">
        <div className="flex justify-around py-2">
          {navItems.slice(0, 5).map((item) => {
            const active = isActive(item.href);
            const Icon = active ? item.activeIcon : item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`
                  flex flex-col items-center gap-1 px-3 py-1 rounded-lg transition-colors
                  ${active ? 'text-green-600' : 'text-gray-500'}
                `}
              >
                <Icon className="w-6 h-6" />
                <span className="text-xs">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Mobile top header */}
      <header className="md:hidden fixed top-0 left-0 right-0 h-14 bg-white border-b z-40 flex items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <span className="text-xl">💚</span>
          <span className="font-bold text-lg text-gray-900">COFIN</span>
        </div>
        <Link href={`/${locale}/cofin/settings`} className="p-2">
          <span className="text-xl">{heartEmoji}</span>
        </Link>
      </header>

      {/* Mobile header spacer */}
      <div className="md:hidden h-14" />
    </>
  );
}
