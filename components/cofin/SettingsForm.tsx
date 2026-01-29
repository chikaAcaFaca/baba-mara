'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { User } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/client';
import type { SpaceMember, Child, NotificationPreferences, TokenBalance } from '@/lib/cofin/types';
import { PlusIcon, TrashIcon, ClipboardIcon } from '@heroicons/react/24/outline';

interface SettingsFormProps {
  user: User;
  membership: SpaceMember;
  space: {
    id: string;
    name: string;
    space_type: string;
    invite_code: string;
    children?: Child[];
    token_balances?: TokenBalance[];
  };
  members: (SpaceMember & { users?: { id: string; email: string; full_name: string | null } })[];
  notificationPrefs: NotificationPreferences | null;
  locale: string;
}

export function SettingsForm({
  user,
  membership,
  space,
  members,
  notificationPrefs,
  locale,
}: SettingsFormProps) {
  const router = useRouter();
  const t = useTranslations('Cofin.settings');
  const supabase = createClient();

  const [loading, setLoading] = useState(false);
  const [displayName, setDisplayName] = useState(membership.display_name || '');
  const [spaceName, setSpaceName] = useState(space.name);
  const [copied, setCopied] = useState(false);

  // Child form
  const [showAddChild, setShowAddChild] = useState(false);
  const [childName, setChildName] = useState('');
  const [childNickname, setChildNickname] = useState('');
  const [childBirthDate, setChildBirthDate] = useState('');

  // Notifications
  const [pushEnabled, setPushEnabled] = useState(notificationPrefs?.push_enabled ?? true);
  const [pushNewMessage, setPushNewMessage] = useState(notificationPrefs?.push_new_message ?? true);
  const [pushAgreement, setPushAgreement] = useState(notificationPrefs?.push_agreement_confirmed ?? true);
  const [pushCalendar, setPushCalendar] = useState(notificationPrefs?.push_calendar_reminder ?? true);
  const [pushExpense, setPushExpense] = useState(notificationPrefs?.push_expense_added ?? true);

  const tokenBalance = space.token_balances?.[0];

  const handleCopyInvite = async () => {
    await navigator.clipboard.writeText(space.invite_code.toUpperCase());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleUpdateProfile = async () => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from('space_members')
        .update({ display_name: displayName })
        .eq('id', membership.id);

      if (error) throw error;
      router.refresh();
    } catch (err) {
      console.error('Error updating profile:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateSpace = async () => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from('shared_spaces')
        .update({ name: spaceName })
        .eq('id', space.id);

      if (error) throw error;
      router.refresh();
    } catch (err) {
      console.error('Error updating space:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddChild = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!childName.trim()) return;

    setLoading(true);
    try {
      const ageYears = childBirthDate
        ? Math.floor((Date.now() - new Date(childBirthDate).getTime()) / (365.25 * 24 * 60 * 60 * 1000))
        : null;

      const { error } = await supabase.from('children').insert({
        space_id: space.id,
        name: childName.trim(),
        nickname: childNickname.trim() || null,
        birth_date: childBirthDate || null,
        age_years: ageYears,
        created_by: user.id,
      });

      if (error) throw error;

      setChildName('');
      setChildNickname('');
      setChildBirthDate('');
      setShowAddChild(false);
      router.refresh();
    } catch (err) {
      console.error('Error adding child:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteChild = async (childId: string) => {
    if (!confirm('Are you sure you want to remove this child?')) return;

    setLoading(true);
    try {
      const { error } = await supabase.from('children').delete().eq('id', childId);
      if (error) throw error;
      router.refresh();
    } catch (err) {
      console.error('Error deleting child:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveNotifications = async () => {
    setLoading(true);
    try {
      const prefs = {
        user_id: user.id,
        space_id: space.id,
        push_enabled: pushEnabled,
        push_new_message: pushNewMessage,
        push_agreement_confirmed: pushAgreement,
        push_calendar_reminder: pushCalendar,
        push_expense_added: pushExpense,
      };

      if (notificationPrefs) {
        const { error } = await supabase
          .from('notification_preferences')
          .update(prefs)
          .eq('id', notificationPrefs.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('notification_preferences').insert(prefs);
        if (error) throw error;
      }
      router.refresh();
    } catch (err) {
      console.error('Error saving notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Profile section */}
      <section className="bg-white rounded-xl shadow-sm border p-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">{t('profile.title')}</h2>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('profile.email')}
            </label>
            <input
              type="email"
              value={user.email || ''}
              disabled
              className="w-full px-3 py-2 border rounded-lg bg-gray-50 text-gray-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('profile.displayName')}
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="flex-1 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
              <button
                onClick={handleUpdateProfile}
                disabled={loading}
                className="px-4 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 disabled:opacity-50"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Space section */}
      <section className="bg-white rounded-xl shadow-sm border p-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">{t('space.title')}</h2>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('space.name')}
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={spaceName}
                onChange={(e) => setSpaceName(e.target.value)}
                className="flex-1 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
              <button
                onClick={handleUpdateSpace}
                disabled={loading}
                className="px-4 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 disabled:opacity-50"
              >
                Save
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('space.inviteCode')}
            </label>
            <div className="flex gap-2">
              <div className="flex-1 px-3 py-2 border rounded-lg bg-gray-50 font-mono text-lg tracking-widest">
                {space.invite_code.toUpperCase()}
              </div>
              <button
                onClick={handleCopyInvite}
                className="px-4 py-2 border rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-2"
              >
                <ClipboardIcon className="w-5 h-5" />
                {copied ? 'Copied!' : 'Copy'}
              </button>
            </div>
          </div>

          {/* Members */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Members</label>
            <div className="space-y-2">
              {members.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg"
                >
                  <span className="text-xl">
                    {member.heart_color === 'blue' ? '💙' : '💛'}
                  </span>
                  <div>
                    <p className="font-medium text-gray-900">
                      {member.display_name || member.users?.full_name}
                      {member.user_id === user.id && (
                        <span className="text-gray-500 text-sm ml-1">(You)</span>
                      )}
                    </p>
                    <p className="text-sm text-gray-500">{member.users?.email}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Children section */}
      <section className="bg-white rounded-xl shadow-sm border p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">{t('children.title')}</h2>
          <button
            onClick={() => setShowAddChild(true)}
            className="flex items-center gap-1 text-green-600 hover:text-green-700 text-sm font-medium"
          >
            <PlusIcon className="w-4 h-4" />
            {t('children.add')}
          </button>
        </div>

        {space.children && space.children.length > 0 ? (
          <div className="space-y-2">
            {space.children.map((child) => (
              <div
                key={child.id}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                    {child.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">
                      {child.name}
                      {child.nickname && (
                        <span className="text-gray-500 text-sm ml-1">({child.nickname})</span>
                      )}
                    </p>
                    {child.age_years && (
                      <p className="text-sm text-gray-500">{child.age_years} years old</p>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => handleDeleteChild(child.id)}
                  className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                >
                  <TrashIcon className="w-5 h-5" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500 text-sm">{t('children.noChildren') || 'No children added yet'}</p>
        )}

        {showAddChild && (
          <form onSubmit={handleAddChild} className="mt-4 p-4 border rounded-lg space-y-3">
            <input
              type="text"
              value={childName}
              onChange={(e) => setChildName(e.target.value)}
              placeholder={t('children.name')}
              required
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
            <input
              type="text"
              value={childNickname}
              onChange={(e) => setChildNickname(e.target.value)}
              placeholder={t('children.nickname')}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
            <input
              type="date"
              value={childBirthDate}
              onChange={(e) => setChildBirthDate(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowAddChild(false)}
                className="flex-1 py-2 border rounded-lg text-gray-600 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || !childName.trim()}
                className="flex-1 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 disabled:opacity-50"
              >
                Add
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Notifications section */}
      <section className="bg-white rounded-xl shadow-sm border p-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">{t('notifications.title')}</h2>

        <div className="space-y-3">
          <label className="flex items-center justify-between">
            <span className="text-gray-700">{t('notifications.push')}</span>
            <input
              type="checkbox"
              checked={pushEnabled}
              onChange={(e) => setPushEnabled(e.target.checked)}
              className="rounded text-green-600 focus:ring-green-500"
            />
          </label>

          {pushEnabled && (
            <>
              <label className="flex items-center justify-between pl-4">
                <span className="text-gray-600 text-sm">{t('notifications.newMessage')}</span>
                <input
                  type="checkbox"
                  checked={pushNewMessage}
                  onChange={(e) => setPushNewMessage(e.target.checked)}
                  className="rounded text-green-600 focus:ring-green-500"
                />
              </label>
              <label className="flex items-center justify-between pl-4">
                <span className="text-gray-600 text-sm">{t('notifications.agreements')}</span>
                <input
                  type="checkbox"
                  checked={pushAgreement}
                  onChange={(e) => setPushAgreement(e.target.checked)}
                  className="rounded text-green-600 focus:ring-green-500"
                />
              </label>
              <label className="flex items-center justify-between pl-4">
                <span className="text-gray-600 text-sm">{t('notifications.calendar')}</span>
                <input
                  type="checkbox"
                  checked={pushCalendar}
                  onChange={(e) => setPushCalendar(e.target.checked)}
                  className="rounded text-green-600 focus:ring-green-500"
                />
              </label>
              <label className="flex items-center justify-between pl-4">
                <span className="text-gray-600 text-sm">{t('notifications.expenses')}</span>
                <input
                  type="checkbox"
                  checked={pushExpense}
                  onChange={(e) => setPushExpense(e.target.checked)}
                  className="rounded text-green-600 focus:ring-green-500"
                />
              </label>
            </>
          )}

          <button
            onClick={handleSaveNotifications}
            disabled={loading}
            className="w-full mt-4 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 disabled:opacity-50"
          >
            Save Notifications
          </button>
        </div>
      </section>

      {/* Subscription section */}
      <section className="bg-white rounded-xl shadow-sm border p-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">{t('subscription.title')}</h2>

        <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
          <div>
            <p className="text-sm text-gray-500">{t('subscription.currentPlan')}</p>
            <p className="font-semibold text-gray-900 capitalize">
              {tokenBalance?.subscription_plan || 'free'}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-500">Tokens</p>
            <p className="font-semibold text-gray-900">{tokenBalance?.available_tokens || 0}</p>
          </div>
        </div>

        {tokenBalance?.subscription_plan === 'free' && (
          <button className="w-full mt-4 py-2.5 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-lg font-medium hover:from-green-700 hover:to-green-800 transition-colors">
            {t('subscription.upgrade')}
          </button>
        )}
      </section>

      {/* Danger zone */}
      <section className="bg-white rounded-xl shadow-sm border border-red-200 p-5">
        <h2 className="text-lg font-semibold text-red-600 mb-4">{t('danger.title')}</h2>
        <p className="text-sm text-gray-600 mb-4">{t('danger.leaveWarning')}</p>
        <button className="px-4 py-2 border border-red-300 text-red-600 rounded-lg hover:bg-red-50 transition-colors">
          {t('danger.leaveSpace')}
        </button>
      </section>
    </div>
  );
}
