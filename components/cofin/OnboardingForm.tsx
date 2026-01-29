'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { User } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/client';
import type { SpaceType } from '@/lib/cofin/types';

interface OnboardingFormProps {
  user: User;
  inviteSpace: {
    id: string;
    name: string;
    space_type: string;
    invite_code: string;
    space_members?: { heart_color: string }[];
  } | null;
  locale: string;
}

export function OnboardingForm({ user, inviteSpace, locale }: OnboardingFormProps) {
  const router = useRouter();
  const t = useTranslations('Cofin.onboarding');
  const [mode, setMode] = useState<'create' | 'join'>(inviteSpace ? 'join' : 'create');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdSpace, setCreatedSpace] = useState<{ invite_code: string } | null>(null);

  // Form fields
  const [spaceType, setSpaceType] = useState<SpaceType>('parents');
  const [spaceName, setSpaceName] = useState('');
  const [displayName, setDisplayName] = useState(user.user_metadata?.full_name || '');
  const [inviteCode, setInviteCode] = useState(inviteSpace?.invite_code || '');

  const supabase = createClient();

  const handleCreateSpace = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      // Create the shared space
      const { data: space, error: spaceError } = await supabase
        .from('shared_spaces')
        .insert({
          name: spaceName || `${displayName}'s Space`,
          space_type: spaceType,
        })
        .select()
        .single();

      if (spaceError) throw spaceError;

      // Add user as first member (blue heart)
      const { error: memberError } = await supabase
        .from('space_members')
        .insert({
          space_id: space.id,
          user_id: user.id,
          role: spaceType === 'parents' ? 'parent' : spaceType === 'housemates' ? 'housemate' : 'partner',
          display_name: displayName,
          heart_color: 'blue',
        });

      if (memberError) throw memberError;

      setCreatedSpace({ invite_code: space.invite_code });
    } catch (err) {
      console.error('Error creating space:', err);
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleJoinSpace = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      // Find the space by invite code
      const { data: space, error: spaceError } = await supabase
        .from('shared_spaces')
        .select('*, space_members(*)')
        .eq('invite_code', inviteCode.trim())
        .eq('is_active', true)
        .gte('invite_expires_at', new Date().toISOString())
        .single();

      if (spaceError || !space) {
        throw new Error(t('invalidInvite'));
      }

      // Check if space is full
      if (space.space_members && space.space_members.length >= 2) {
        throw new Error('This space already has 2 members');
      }

      // Determine heart color (opposite of existing member)
      const existingColor = space.space_members?.[0]?.heart_color;
      const myColor = existingColor === 'blue' ? 'yellow' : 'blue';

      // Join the space
      const { error: memberError } = await supabase
        .from('space_members')
        .insert({
          space_id: space.id,
          user_id: user.id,
          role: space.space_type === 'parents' ? 'parent' : space.space_type === 'housemates' ? 'housemate' : 'partner',
          display_name: displayName,
          heart_color: myColor,
        });

      if (memberError) throw memberError;

      // Redirect to dashboard
      router.push(`/${locale}/cofin`);
      router.refresh();
    } catch (err) {
      console.error('Error joining space:', err);
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleContinue = () => {
    router.push(`/${locale}/cofin`);
    router.refresh();
  };

  // Show invite code after creation
  if (createdSpace) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-6 space-y-6">
        <div className="text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl">💚</span>
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Space Created!</h2>
          <p className="text-gray-600">{t('shareInvite')}</p>
        </div>

        <div className="bg-gray-50 rounded-xl p-4 text-center">
          <p className="text-3xl font-mono font-bold tracking-widest text-gray-900">
            {createdSpace.invite_code.toUpperCase()}
          </p>
          <p className="text-sm text-gray-500 mt-2">{t('inviteExpires')}</p>
        </div>

        <button
          onClick={handleContinue}
          className="w-full py-3 px-4 bg-green-600 text-white rounded-xl font-medium hover:bg-green-700 transition-colors"
        >
          Continue to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Mode selector */}
      <div className="flex gap-2 bg-gray-100 p-1 rounded-xl">
        <button
          onClick={() => setMode('create')}
          className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-medium transition-colors ${
            mode === 'create'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          {t('createSpace')}
        </button>
        <button
          onClick={() => setMode('join')}
          className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-medium transition-colors ${
            mode === 'join'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          {t('joinSpace')}
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-50 text-red-700 rounded-xl text-sm">
          {error}
        </div>
      )}

      {mode === 'create' ? (
        <form onSubmit={handleCreateSpace} className="bg-white rounded-2xl shadow-lg p-6 space-y-5">
          {/* Space type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t('spaceType.label')}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['parents', 'housemates', 'couple'] as SpaceType[]).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setSpaceType(type)}
                  className={`py-3 px-4 rounded-xl text-sm font-medium transition-all ${
                    spaceType === type
                      ? 'bg-green-100 text-green-700 ring-2 ring-green-500'
                      : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {type === 'parents' && '👨‍👩‍👧'}
                  {type === 'housemates' && '🏠'}
                  {type === 'couple' && '💑'}
                  <br />
                  <span className="text-xs">{t(`spaceType.${type}`)}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Space name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t('spaceName')}
            </label>
            <input
              type="text"
              value={spaceName}
              onChange={(e) => setSpaceName(e.target.value)}
              placeholder={t('spaceNamePlaceholder')}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
          </div>

          {/* Display name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t('yourName')}
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={t('yourNamePlaceholder')}
              required
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
          </div>

          <button
            type="submit"
            disabled={loading || !displayName}
            className="w-full py-3 px-4 bg-green-600 text-white rounded-xl font-medium hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? '...' : t('create')}
          </button>
        </form>
      ) : (
        <form onSubmit={handleJoinSpace} className="bg-white rounded-2xl shadow-lg p-6 space-y-5">
          {inviteSpace && (
            <div className="p-4 bg-green-50 rounded-xl">
              <p className="text-sm text-green-700">
                You're joining: <strong>{inviteSpace.name}</strong>
              </p>
            </div>
          )}

          {/* Invite code */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t('inviteCode')}
            </label>
            <input
              type="text"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              placeholder={t('inviteCodePlaceholder')}
              required
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-green-500 focus:border-transparent text-center font-mono text-lg tracking-widest uppercase"
            />
            <p className="text-xs text-gray-500 mt-2">{t('inviteCodeHelp')}</p>
          </div>

          {/* Display name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t('yourName')}
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={t('yourNamePlaceholder')}
              required
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
          </div>

          <button
            type="submit"
            disabled={loading || !displayName || !inviteCode}
            className="w-full py-3 px-4 bg-green-600 text-white rounded-xl font-medium hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? '...' : t('join')}
          </button>
        </form>
      )}
    </div>
  );
}
