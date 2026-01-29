import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { CofinNavigation } from '@/components/cofin/CofinNavigation';

interface CofinLayoutProps {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}

export default async function CofinLayout({ children, params }: CofinLayoutProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/${locale}/auth/signin?redirect=/cofin`);
  }

  // Check if user has a space
  const { data: membership } = await supabase
    .from('space_members')
    .select('space_id, heart_color, display_name, shared_spaces(id, name, space_type)')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .single();

  // Extract space from the join result
  const spaceData = membership?.shared_spaces as unknown as { id: string; name: string; space_type: string } | null;

  return (
    <div className="min-h-screen bg-gray-50">
      <CofinNavigation
        user={user}
        space={spaceData}
        heartColor={membership?.heart_color as 'blue' | 'yellow' | null}
        locale={locale}
      />
      <main className="pb-20 md:pb-0 md:pl-64">
        {children}
      </main>
    </div>
  );
}
