import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { getTranslations } from 'next-intl/server';
import { ExpensesList } from '@/components/cofin/ExpensesList';

interface ExpensesPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    month?: string;
    year?: string;
    category?: string;
  }>;
}

export default async function ExpensesPage({ params, searchParams }: ExpensesPageProps) {
  const { locale } = await params;
  const { month, year, category } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations('Cofin');

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/${locale}/auth/signin?redirect=/cofin/expenses`);
  }

  // Get user's space membership
  const { data: membership } = await supabase
    .from('space_members')
    .select(`
      *,
      shared_spaces (
        id,
        name,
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

  // Build date filters
  const now = new Date();
  const selectedYear = year ? parseInt(year) : now.getFullYear();
  const selectedMonth = month ? parseInt(month) : now.getMonth() + 1;

  const startDate = new Date(selectedYear, selectedMonth - 1, 1);
  const endDate = new Date(selectedYear, selectedMonth, 0);

  // Build query
  let query = supabase
    .from('expenses')
    .select(`
      *,
      children (*),
      paid_by_user:users!expenses_paid_by_fkey (
        id,
        full_name,
        avatar_url
      ),
      created_by_user:users!expenses_created_by_fkey (
        id,
        full_name
      )
    `)
    .eq('space_id', space.id)
    .gte('expense_date', startDate.toISOString().split('T')[0])
    .lte('expense_date', endDate.toISOString().split('T')[0])
    .order('expense_date', { ascending: false });

  if (category) {
    query = query.eq('category', category);
  }

  const { data: expenses } = await query;

  // Get expense balance
  const { data: balanceData } = await supabase
    .rpc('calculate_expense_balance', {
      p_space_id: space.id,
      p_start_date: startDate.toISOString().split('T')[0],
      p_end_date: endDate.toISOString().split('T')[0],
    });

  // Get space members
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

  // Calculate totals
  const totalExpenses = expenses?.reduce((sum, e) => sum + Number(e.amount), 0) || 0;
  const sharedExpenses = expenses?.filter(e => e.split_type === 'shared')
    .reduce((sum, e) => sum + Number(e.amount), 0) || 0;

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{t('expenses.title')}</h1>
        <p className="text-gray-600">{t('expenses.subtitle')}</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-lg p-4 shadow-sm border">
          <p className="text-sm text-gray-500">{t('expenses.total')}</p>
          <p className="text-2xl font-bold text-gray-900">
            {totalExpenses.toLocaleString()} RSD
          </p>
        </div>
        <div className="bg-white rounded-lg p-4 shadow-sm border">
          <p className="text-sm text-gray-500">{t('expenses.shared')}</p>
          <p className="text-2xl font-bold text-green-600">
            {sharedExpenses.toLocaleString()} RSD
          </p>
        </div>
        {balanceData?.map((balance: { user_id: string; net_balance: number }) => {
          const member = members?.find(m => m.user_id === balance.user_id);
          const isPositive = balance.net_balance > 0;
          return (
            <div key={balance.user_id} className="bg-white rounded-lg p-4 shadow-sm border">
              <p className="text-sm text-gray-500">
                {member?.display_name || member?.users?.full_name}
              </p>
              <p className={`text-2xl font-bold ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
                {isPositive ? '+' : ''}{Math.round(balance.net_balance).toLocaleString()} RSD
              </p>
            </div>
          );
        })}
      </div>

      <ExpensesList
        spaceId={space.id}
        expenses={expenses || []}
        children={space.children || []}
        members={members || []}
        selectedMonth={selectedMonth}
        selectedYear={selectedYear}
        selectedCategory={category}
        hasOcr={!!space.token_balances?.subscription_plan && space.token_balances.subscription_plan !== 'free'}
        locale={locale}
      />
    </div>
  );
}
