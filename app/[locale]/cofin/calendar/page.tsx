import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { getTranslations } from 'next-intl/server';
import { CalendarView } from '@/components/cofin/CalendarView';

interface CalendarPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ month?: string; year?: string }>;
}

export default async function CalendarPage({ params, searchParams }: CalendarPageProps) {
  const { locale } = await params;
  const { month, year } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations('Cofin');

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/${locale}/auth/signin?redirect=/cofin/calendar`);
  }

  // Get user's space membership
  const { data: membership } = await supabase
    .from('space_members')
    .select(`
      *,
      shared_spaces (
        id,
        name,
        children (*)
      )
    `)
    .eq('user_id', user.id)
    .eq('is_active', true)
    .single();

  if (!membership) {
    redirect(`/${locale}/cofin/onboarding`);
  }

  const space = membership.shared_spaces;

  // Calculate date range for the month
  const now = new Date();
  const selectedYear = year ? parseInt(year) : now.getFullYear();
  const selectedMonth = month ? parseInt(month) - 1 : now.getMonth();

  const startOfMonth = new Date(selectedYear, selectedMonth, 1);
  const endOfMonth = new Date(selectedYear, selectedMonth + 1, 0, 23, 59, 59);

  // Extend range to include surrounding weeks for calendar display
  const startOfWeek = new Date(startOfMonth);
  startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());

  const endOfWeek = new Date(endOfMonth);
  endOfWeek.setDate(endOfWeek.getDate() + (6 - endOfWeek.getDay()));

  // Get events for the month
  const { data: events } = await supabase
    .from('calendar_events')
    .select(`
      *,
      children (*),
      assigned_user:users!calendar_events_assigned_to_fkey (
        id,
        full_name,
        avatar_url
      )
    `)
    .eq('space_id', space.id)
    .gte('start_time', startOfWeek.toISOString())
    .lte('start_time', endOfWeek.toISOString())
    .order('start_time', { ascending: true });

  // Get space members for assignment
  const { data: members } = await supabase
    .from('space_members')
    .select(`
      *,
      users (
        id,
        full_name,
        avatar_url
      )
    `)
    .eq('space_id', space.id)
    .eq('is_active', true);

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{t('calendar.title')}</h1>
        <p className="text-gray-600">{t('calendar.subtitle')}</p>
      </div>

      <CalendarView
        spaceId={space.id}
        events={events || []}
        children={space.children || []}
        members={members || []}
        selectedMonth={selectedMonth}
        selectedYear={selectedYear}
        locale={locale}
      />
    </div>
  );
}
