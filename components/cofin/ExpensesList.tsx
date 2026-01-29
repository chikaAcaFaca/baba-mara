'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { createClient } from '@/lib/supabase/client';
import type { Expense, Child, SpaceMember, ExpenseCategory, SplitType } from '@/lib/cofin/types';
import { PlusIcon, XMarkIcon, CameraIcon } from '@heroicons/react/24/solid';

interface ExpensesListProps {
  spaceId: string;
  expenses: (Expense & { children?: Child; paid_by_user?: { id: string; full_name: string | null } })[];
  children: Child[];
  members: (SpaceMember & { users?: { id: string; full_name: string | null } })[];
  selectedMonth: number;
  selectedYear: number;
  selectedCategory?: string;
  hasOcr: boolean;
  locale: string;
}

const CATEGORY_ICONS: Record<ExpenseCategory, string> = {
  school: '📚',
  sport: '⚽',
  health: '🏥',
  clothing: '👕',
  food: '🍎',
  entertainment: '🎮',
  transport: '🚗',
  gift_shared: '🎁',
  gift_personal: '🎀',
  other: '📦',
};

export function ExpensesList({
  spaceId,
  expenses,
  children,
  members,
  selectedMonth,
  selectedYear,
  selectedCategory,
  hasOcr,
  locale,
}: ExpensesListProps) {
  const router = useRouter();
  const t = useTranslations('Cofin.expenses');
  const supabase = createClient();

  const [showAddModal, setShowAddModal] = useState(false);
  const [loading, setLoading] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('other');
  const [splitType, setSplitType] = useState<SplitType>('shared');
  const [paidBy, setPaidBy] = useState('');
  const [childId, setChildId] = useState('');
  const [expenseDate, setExpenseDate] = useState(new Date().toISOString().split('T')[0]);
  const [description, setDescription] = useState('');

  const categories: ExpenseCategory[] = [
    'school', 'sport', 'health', 'clothing', 'food',
    'entertainment', 'transport', 'gift_shared', 'gift_personal', 'other'
  ];

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !amount || !paidBy) return;

    setLoading(true);

    try {
      const { error } = await supabase.from('expenses').insert({
        space_id: spaceId,
        title: title.trim(),
        description: description.trim() || null,
        amount: parseFloat(amount),
        currency: 'RSD',
        category,
        split_type: splitType,
        paid_by: paidBy,
        child_id: childId || null,
        expense_date: expenseDate,
        status: 'pending',
      });

      if (error) throw error;

      setShowAddModal(false);
      resetForm();
      router.refresh();
    } catch (err) {
      console.error('Error adding expense:', err);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setTitle('');
    setAmount('');
    setCategory('other');
    setSplitType('shared');
    setPaidBy('');
    setChildId('');
    setExpenseDate(new Date().toISOString().split('T')[0]);
    setDescription('');
  };

  const handleMonthChange = (month: number) => {
    const params = new URLSearchParams();
    params.set('month', String(month));
    params.set('year', String(selectedYear));
    if (selectedCategory) params.set('category', selectedCategory);
    router.push(`?${params.toString()}`);
  };

  const handleCategoryFilter = (cat: string | undefined) => {
    const params = new URLSearchParams();
    params.set('month', String(selectedMonth));
    params.set('year', String(selectedYear));
    if (cat) params.set('category', cat);
    router.push(`?${params.toString()}`);
  };

  return (
    <div className="space-y-4">
      {/* Month selector */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {Array.from({ length: 12 }).map((_, i) => {
          const monthNum = i + 1;
          const monthDate = new Date(selectedYear, i, 1);
          const isSelected = monthNum === selectedMonth;

          return (
            <button
              key={i}
              onClick={() => handleMonthChange(monthNum)}
              className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                isSelected
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {monthDate.toLocaleDateString(locale, { month: 'short' })}
            </button>
          );
        })}
      </div>

      {/* Category filters */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        <button
          onClick={() => handleCategoryFilter(undefined)}
          className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
            !selectedCategory
              ? 'bg-green-100 text-green-700'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          {t('filters.all')}
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => handleCategoryFilter(cat)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
              selectedCategory === cat
                ? 'bg-green-100 text-green-700'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {CATEGORY_ICONS[cat]} {t(`category.${cat}`)}
          </button>
        ))}
      </div>

      {/* Add button */}
      <button
        onClick={() => setShowAddModal(true)}
        className="w-full py-3 bg-green-600 text-white rounded-xl font-medium flex items-center justify-center gap-2 hover:bg-green-700 transition-colors"
      >
        <PlusIcon className="w-5 h-5" />
        {t('addExpense')}
      </button>

      {/* Expenses list */}
      <div className="space-y-3">
        {expenses.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <p>{t('noExpenses')}</p>
          </div>
        ) : (
          expenses.map((expense) => (
            <div
              key={expense.id}
              className="bg-white rounded-xl p-4 shadow-sm border flex items-center gap-4"
            >
              {/* Category icon */}
              <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center text-2xl">
                {CATEGORY_ICONS[expense.category]}
              </div>

              {/* Details */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-medium text-gray-900 truncate">{expense.title}</h3>
                  {expense.split_type === 'shared' && (
                    <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                      50/50
                    </span>
                  )}
                </div>
                <p className="text-sm text-gray-500">
                  {expense.paid_by_user?.full_name}
                  {expense.children && ` • ${expense.children.name}`}
                </p>
                <p className="text-xs text-gray-400">
                  {new Date(expense.expense_date).toLocaleDateString(locale)}
                </p>
              </div>

              {/* Amount */}
              <div className="text-right">
                <p className="font-semibold text-gray-900">
                  {Number(expense.amount).toLocaleString()}
                </p>
                <p className="text-xs text-gray-500">{expense.currency}</p>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add Expense Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="text-lg font-semibold">{t('addExpense')}</h3>
              <button
                onClick={() => {
                  setShowAddModal(false);
                  resetForm();
                }}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddExpense} className="p-4 space-y-4">
              {/* OCR button */}
              {hasOcr && (
                <button
                  type="button"
                  className="w-full py-3 border-2 border-dashed border-gray-300 rounded-xl text-gray-500 flex items-center justify-center gap-2 hover:border-green-500 hover:text-green-600 transition-colors"
                >
                  <CameraIcon className="w-5 h-5" />
                  {t('scanReceipt')}
                </button>
              )}

              {/* Title */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  placeholder="e.g., School supplies"
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>

              {/* Amount */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('amount')} (RSD)
                </label>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>

              {/* Category */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('category.label')}
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`p-2 rounded-lg text-center transition-colors ${
                        category === cat
                          ? 'bg-green-100 ring-2 ring-green-500'
                          : 'bg-gray-50 hover:bg-gray-100'
                      }`}
                    >
                      <span className="text-xl">{CATEGORY_ICONS[cat]}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Split type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('splitType.label')}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSplitType('shared')}
                    className={`py-2 px-4 rounded-lg text-sm font-medium transition-colors ${
                      splitType === 'shared'
                        ? 'bg-green-100 text-green-700 ring-2 ring-green-500'
                        : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {t('splitType.shared')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSplitType('personal')}
                    className={`py-2 px-4 rounded-lg text-sm font-medium transition-colors ${
                      splitType === 'personal'
                        ? 'bg-gray-200 text-gray-700 ring-2 ring-gray-400'
                        : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {t('splitType.personal')}
                  </button>
                </div>
              </div>

              {/* Paid by */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('paidBy')}
                </label>
                <select
                  value={paidBy}
                  onChange={(e) => setPaidBy(e.target.value)}
                  required
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                >
                  <option value="">Select...</option>
                  {members.map((member) => (
                    <option key={member.user_id} value={member.user_id}>
                      {member.display_name || member.users?.full_name}
                    </option>
                  ))}
                </select>
              </div>

              {/* For child */}
              {children.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('forChild')}
                  </label>
                  <select
                    value={childId}
                    onChange={(e) => setChildId(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  >
                    <option value="">Not specific</option>
                    {children.map((child) => (
                      <option key={child.id} value={child.id}>
                        {child.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Date */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Date
                </label>
                <input
                  type="date"
                  value={expenseDate}
                  onChange={(e) => setExpenseDate(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>

              {/* Submit button */}
              <button
                type="submit"
                disabled={loading || !title.trim() || !amount || !paidBy}
                className="w-full py-2.5 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 disabled:opacity-50 transition-colors"
              >
                {loading ? '...' : t('addExpense')}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
