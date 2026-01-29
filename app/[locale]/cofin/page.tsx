import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { getTranslations } from 'next-intl/server';
import { SpaceDashboard } from '@/components/cofin/SpaceDashboard';

interface CofinPageProps {
  params: Promise<{ locale: string }>;
}

export default async function CofinPage({ params }: CofinPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Cofin');

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/${locale}/auth/signin?redirect=/cofin`);
  }

  // Check if user has an active space membership
  const { data: membership } = await supabase
    .from('space_members')
    .select(`
      *,
      shared_spaces (
        *,
        space_members (
          id,
          user_id,
          display_name,
          heart_color,
          is_active,
          users (
            id,
            email,
            full_name,
            avatar_url
          )
        ),
        children (*),
        token_balances (*)
      )
    `)
    .eq('user_id', user.id)
    .eq('is_active', true)
    .single();

  // No space - redirect to onboarding
  if (!membership) {
    redirect(`/${locale}/cofin/onboarding`);
  }

  const space = membership.shared_spaces;

  // Get recent activity
  const { data: recentMessages } = await supabase
    .from('messages')
    .select('*')
    .eq('space_id', space.id)
    .eq('is_deleted', false)
    .order('created_at', { ascending: false })
    .limit(5);

  const { data: upcomingEvents } = await supabase
    .from('calendar_events')
    .select('*, children(*)')
    .eq('space_id', space.id)
    .eq('status', 'scheduled')
    .gte('start_time', new Date().toISOString())
    .order('start_time', { ascending: true })
    .limit(5);

  const { data: recentExpenses } = await supabase
    .from('expenses')
    .select('*, children(*)')
    .eq('space_id', space.id)
    .order('created_at', { ascending: false })
    .limit(5);

  // Count agreed messages
  const { count: agreedCount } = await supabase
    .from('messages')
    .select('*', { count: 'exact', head: true })
    .eq('space_id', space.id)
    .eq('agreement_status', 'agreed');

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <SpaceDashboard
        space={space}
        membership={membership}
        recentMessages={recentMessages || []}
        upcomingEvents={upcomingEvents || []}
        recentExpenses={recentExpenses || []}
        agreedCount={agreedCount || 0}
        locale={locale}
      />
    </div>
  );
}
