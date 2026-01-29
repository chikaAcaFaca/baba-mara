import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { getTranslations } from 'next-intl/server';
import { OnboardingForm } from '@/components/cofin/OnboardingForm';

interface OnboardingPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ invite?: string }>;
}

export default async function OnboardingPage({ params, searchParams }: OnboardingPageProps) {
  const { locale } = await params;
  const { invite } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations('Cofin');

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/${locale}/auth/signin?redirect=/cofin/onboarding`);
  }

  // Check if user already has a space
  const { data: existingMembership } = await supabase
    .from('space_members')
    .select('space_id')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .single();

  if (existingMembership) {
    redirect(`/${locale}/cofin`);
  }

  // If invite code provided, validate it
  let inviteSpace = null;
  if (invite) {
    const { data: space } = await supabase
      .from('shared_spaces')
      .select(`
        *,
        space_members (
          id,
          display_name,
          heart_color
        )
      `)
      .eq('invite_code', invite)
      .eq('is_active', true)
      .gte('invite_expires_at', new Date().toISOString())
      .single();

    if (space && (space.space_members?.length || 0) < 2) {
      inviteSpace = space;
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-white">
      <div className="max-w-lg mx-auto px-4 py-12">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {t('onboarding.title')}
          </h1>
          <p className="text-gray-600">
            {t('onboarding.subtitle')}
          </p>
        </div>

        <OnboardingForm
          user={user}
          inviteSpace={inviteSpace}
          locale={locale}
        />
      </div>
    </div>
  );
}
