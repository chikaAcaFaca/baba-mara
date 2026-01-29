import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { getTranslations } from 'next-intl/server';
import { SettingsForm } from '@/components/cofin/SettingsForm';

interface SettingsPageProps {
  params: Promise<{ locale: string }>;
}

export default async function SettingsPage({ params }: SettingsPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Cofin');

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/${locale}/auth/signin?redirect=/cofin/settings`);
  }

  // Get user's space membership
  const { data: membership } = await supabase
    .from('space_members')
    .select(`
      *,
      shared_spaces (
        *,
        children (*),
        token_balances (*)
      )
    `)
    .eq('user_id', user.id)
    .eq('is_active', true)
    .single();

  if (!membership) {
    redirect(`/${locale}/cofin/onboarding`);
  }

  const space = membership.shared_spaces;

  // Get notification preferences
  const { data: notificationPrefs } = await supabase
    .from('notification_preferences')
    .select('*')
    .eq('user_id', user.id)
    .eq('space_id', space.id)
    .single();

  // Get all space members
  const { data: members } = await supabase
    .from('space_members')
    .select(`
      *,
      users (
        id,
        email,
        full_name,
        avatar_url
      )
    `)
    .eq('space_id', space.id)
    .eq('is_active', true);

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{t('settings.title')}</h1>
        <p className="text-gray-600">{t('settings.subtitle')}</p>
      </div>

      <SettingsForm
        user={user}
        membership={membership}
        space={space}
        members={members || []}
        notificationPrefs={notificationPrefs}
        locale={locale}
      />
    </div>
  );
}
