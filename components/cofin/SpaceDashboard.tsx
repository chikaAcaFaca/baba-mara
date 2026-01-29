'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { formatDistanceToNow } from 'date-fns';
import type { Message, CalendarEvent, Expense, SpaceMember, Child, TokenBalance, HEART_EMOJI } from '@/lib/cofin/types';

interface SpaceDashboardProps {
  space: {
    id: string;
    name: string;
    space_type: string;
    invite_code: string;
    space_members?: (SpaceMember & { users?: { id: string; email: string; full_name: string | null; avatar_url: string | null } })[];
    children?: Child[];
    token_balances?: TokenBalance[];
  };
  membership: SpaceMember;
  recentMessages: Message[];
  upcomingEvents: (CalendarEvent & { children?: Child })[];
  recentExpenses: (Expense & { children?: Child })[];
  agreedCount: number;
  locale: string;
}

const HEART_EMOJI_MAP: Record<string, string> = {
  none: '🤍',
  blue_confirmed: '💙',
  yellow_confirmed: '💛',
  agreed: '💚',
};

export function SpaceDashboard({
  space,
  membership,
  recentMessages,
  upcomingEvents,
  recentExpenses,
  agreedCount,
  locale,
}: SpaceDashboardProps) {
  const t = useTranslations('Cofin.dashboard');

  const partner = space.space_members?.find(m => m.user_id !== membership.user_id);
  const tokenBalance = space.token_balances?.[0];

  return (
    <div className="space-y-6">
      {/* Welcome header */}
      <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-2xl p-6 text-white">
        <h1 className="text-2xl font-bold mb-1">{t('welcome')}, {membership.display_name}!</h1>
        <p className="text-green-100">{space.name}</p>

        {/* Quick stats */}
        <div className="grid grid-cols-3 gap-4 mt-6">
          <div className="bg-white/20 rounded-xl p-3 text-center">
            <p className="text-3xl font-bold">{agreedCount}</p>
            <p className="text-sm text-green-100">💚 {t('agreements')}</p>
          </div>
          <div className="bg-white/20 rounded-xl p-3 text-center">
            <p className="text-3xl font-bold">{space.children?.length || 0}</p>
            <p className="text-sm text-green-100">👧 Children</p>
          </div>
          <div className="bg-white/20 rounded-xl p-3 text-center">
            <p className="text-3xl font-bold">{tokenBalance?.available_tokens || 0}</p>
            <p className="text-sm text-green-100">🪙 Tokens</p>
          </div>
        </div>
      </div>

      {/* Partner status */}
      {!partner && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
          <p className="text-yellow-800 font-medium mb-2">
            {t('waitingForPartner') || 'Waiting for partner to join...'}
          </p>
          <div className="flex items-center gap-2">
            <span className="text-sm text-yellow-700">Invite code:</span>
            <code className="bg-white px-3 py-1 rounded-lg font-mono text-lg">
              {space.invite_code.toUpperCase()}
            </code>
          </div>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {/* Recent messages */}
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">{t('recentActivity')}</h2>
            <Link
              href={`/${locale}/cofin/chat`}
              className="text-sm text-green-600 hover:text-green-700"
            >
              {t('viewAll')}
            </Link>
          </div>

          {recentMessages.length === 0 ? (
            <p className="text-gray-500 text-sm">No messages yet</p>
          ) : (
            <div className="space-y-3">
              {recentMessages.slice(0, 4).map((message) => (
                <div key={message.id} className="flex items-start gap-3">
                  <span className="text-lg">{HEART_EMOJI_MAP[message.agreement_status]}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-900 line-clamp-1">
                      {message.content || (message.message_type === 'image' ? '📷 Image' : '🎤 Voice')}
                    </p>
                    <p className="text-xs text-gray-500">
                      {formatDistanceToNow(new Date(message.created_at), { addSuffix: true })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming events */}
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">{t('upcomingEvents')}</h2>
            <Link
              href={`/${locale}/cofin/calendar`}
              className="text-sm text-green-600 hover:text-green-700"
            >
              {t('viewAll')}
            </Link>
          </div>

          {upcomingEvents.length === 0 ? (
            <p className="text-gray-500 text-sm">{t('noUpcoming')}</p>
          ) : (
            <div className="space-y-3">
              {upcomingEvents.slice(0, 4).map((event) => (
                <div key={event.id} className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center text-sm font-medium text-green-700">
                    {new Date(event.start_time).getDate()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-900 font-medium line-clamp-1">{event.title}</p>
                    <p className="text-xs text-gray-500">
                      {new Date(event.start_time).toLocaleDateString(locale, {
                        weekday: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                      {event.children && ` • ${event.children.name}`}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent expenses */}
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">{t('recentExpenses')}</h2>
            <Link
              href={`/${locale}/cofin/expenses`}
              className="text-sm text-green-600 hover:text-green-700"
            >
              {t('viewAll')}
            </Link>
          </div>

          {recentExpenses.length === 0 ? (
            <p className="text-gray-500 text-sm">{t('noRecentExpenses')}</p>
          ) : (
            <div className="space-y-3">
              {recentExpenses.slice(0, 4).map((expense) => (
                <div key={expense.id} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full ${expense.split_type === 'shared' ? 'bg-green-500' : 'bg-gray-400'}`} />
                    <div>
                      <p className="text-sm text-gray-900">{expense.title}</p>
                      <p className="text-xs text-gray-500">{expense.category}</p>
                    </div>
                  </div>
                  <p className="text-sm font-medium text-gray-900">
                    {Number(expense.amount).toLocaleString()} {expense.currency}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Children */}
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">Children</h2>
            <Link
              href={`/${locale}/cofin/settings`}
              className="text-sm text-green-600 hover:text-green-700"
            >
              Manage
            </Link>
          </div>

          {!space.children || space.children.length === 0 ? (
            <p className="text-gray-500 text-sm">No children added yet</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {space.children.map((child) => (
                <div
                  key={child.id}
                  className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2"
                >
                  <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center text-sm">
                    {child.avatar_url ? (
                      <img
                        src={child.avatar_url}
                        alt={child.name}
                        className="w-8 h-8 rounded-full object-cover"
                      />
                    ) : (
                      child.name.charAt(0).toUpperCase()
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">{child.name}</p>
                    {child.age_years && (
                      <p className="text-xs text-gray-500">{child.age_years} years</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
