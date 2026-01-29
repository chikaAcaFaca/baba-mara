import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { getTranslations } from 'next-intl/server';
import { CofiAssistant } from '@/components/cofin/CofiAssistant';

interface CofiPageProps {
  params: Promise<{ locale: string }>;
}

export default async function CofiPage({ params }: CofiPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Cofin');

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/${locale}/auth/signin?redirect=/cofin/cofi`);
  }

  // Get user's space membership
  const { data: membership } = await supabase
    .from('space_members')
    .select(`
      *,
      shared_spaces (
        id,
        name,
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
  const tokenBalance = space.token_balances;

  // Check if user has access to AI features
  const hasPaidAccess = tokenBalance?.subscription_plan &&
    tokenBalance.subscription_plan !== 'free';
  const hasTokens = tokenBalance?.available_tokens && tokenBalance.available_tokens > 0;

  // Get recent AI interactions
  const { data: recentInteractions } = await supabase
    .from('ai_interactions')
    .select('*')
    .eq('space_id', space.id)
    .order('created_at', { ascending: false })
    .limit(10);

  // Get agreed messages count (for context)
  const { count: agreedCount } = await supabase
    .from('messages')
    .select('*', { count: 'exact', head: true })
    .eq('space_id', space.id)
    .eq('agreement_status', 'agreed');

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-12 h-12 bg-gradient-to-br from-green-400 to-green-600 rounded-full flex items-center justify-center">
            <span className="text-2xl">🤖</span>
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{t('cofi.title')}</h1>
            <p className="text-gray-600">{t('cofi.subtitle')}</p>
          </div>
        </div>
      </div>

      {/* Token status */}
      <div className="bg-white rounded-lg p-4 shadow-sm border mb-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500">{t('cofi.tokensRemaining')}</p>
            <p className="text-2xl font-bold text-gray-900">
              {tokenBalance?.available_tokens || 0}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-500">{t('cofi.agreedMessages')}</p>
            <p className="text-2xl font-bold text-green-600">
              {agreedCount || 0} 💚
            </p>
          </div>
        </div>
        {!hasPaidAccess && (
          <div className="mt-4 p-3 bg-yellow-50 rounded-lg border border-yellow-200">
            <p className="text-sm text-yellow-800">
              {t('cofi.upgradePrompt')}
            </p>
          </div>
        )}
      </div>

      <CofiAssistant
        spaceId={space.id}
        userId={user.id}
        hasAccess={hasPaidAccess || hasTokens}
        recentInteractions={recentInteractions || []}
        locale={locale}
      />
    </div>
  );
}
