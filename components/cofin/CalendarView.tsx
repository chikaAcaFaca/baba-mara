'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { createClient } from '@/lib/supabase/client';
import type { CalendarEvent, Child, SpaceMember, LocationType, EventType } from '@/lib/cofin/types';
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon, XMarkIcon } from '@heroicons/react/24/solid';

interface CalendarViewProps {
  spaceId: string;
  events: (CalendarEvent & { children?: Child; assigned_user?: { id: string; full_name: string | null } })[];
  children: Child[];
  members: (SpaceMember & { users?: { id: string; full_name: string | null } })[];
  selectedMonth: number;
  selectedYear: number;
  locale: string;
}

export function CalendarView({
  spaceId,
  events,
  children,
  members,
  selectedMonth,
  selectedYear,
  locale,
}: CalendarViewProps) {
  const router = useRouter();
  const t = useTranslations('Cofin.calendar');
  const supabase = createClient();

  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [loading, setLoading] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [eventType, setEventType] = useState<EventType>('one_time');
  const [locationType, setLocationType] = useState<LocationType>('home_a');
  const [assignedTo, setAssignedTo] = useState<string>('');
  const [childId, setChildId] = useState<string>('');
  const [isAllDay, setIsAllDay] = useState(false);

  const currentDate = new Date(selectedYear, selectedMonth, 1);
  const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
  const firstDayOfMonth = new Date(selectedYear, selectedMonth, 1).getDay();

  const monthName = currentDate.toLocaleDateString(locale, { month: 'long', year: 'numeric' });

  const navigateMonth = (delta: number) => {
    let newMonth = selectedMonth + delta;
    let newYear = selectedYear;

    if (newMonth > 11) {
      newMonth = 0;
      newYear++;
    } else if (newMonth < 0) {
      newMonth = 11;
      newYear--;
    }

    router.push(`?month=${newMonth + 1}&year=${newYear}`);
  };

  const getEventsForDay = (day: number) => {
    const date = new Date(selectedYear, selectedMonth, day);
    return events.filter((event) => {
      const eventDate = new Date(event.start_time);
      return (
        eventDate.getFullYear() === date.getFullYear() &&
        eventDate.getMonth() === date.getMonth() &&
        eventDate.getDate() === date.getDate()
      );
    });
  };

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDate || !title.trim()) return;

    setLoading(true);

    try {
      const startDateTime = new Date(selectedDate);
      const [startHours, startMinutes] = startTime.split(':').map(Number);
      startDateTime.setHours(startHours, startMinutes, 0, 0);

      const endDateTime = new Date(selectedDate);
      const [endHours, endMinutes] = endTime.split(':').map(Number);
      endDateTime.setHours(endHours, endMinutes, 0, 0);

      const { error } = await supabase.from('calendar_events').insert({
        space_id: spaceId,
        title: title.trim(),
        description: description.trim() || null,
        event_type: eventType,
        start_time: startDateTime.toISOString(),
        end_time: isAllDay ? null : endDateTime.toISOString(),
        is_all_day: isAllDay,
        location_type: locationType,
        assigned_to: assignedTo || null,
        child_id: childId || null,
        status: 'scheduled',
      });

      if (error) throw error;

      setShowAddModal(false);
      resetForm();
      router.refresh();
    } catch (err) {
      console.error('Error adding event:', err);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setStartTime('09:00');
    setEndTime('10:00');
    setEventType('one_time');
    setLocationType('home_a');
    setAssignedTo('');
    setChildId('');
    setIsAllDay(false);
    setSelectedDate(null);
  };

  const openAddModal = (day: number) => {
    setSelectedDate(new Date(selectedYear, selectedMonth, day));
    setShowAddModal(true);
  };

  const today = new Date();
  const isToday = (day: number) =>
    today.getFullYear() === selectedYear &&
    today.getMonth() === selectedMonth &&
    today.getDate() === day;

  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <div className="bg-white rounded-xl shadow-sm border">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b">
        <button
          onClick={() => navigateMonth(-1)}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <ChevronLeftIcon className="w-5 h-5" />
        </button>
        <h2 className="text-lg font-semibold text-gray-900">{monthName}</h2>
        <button
          onClick={() => navigateMonth(1)}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <ChevronRightIcon className="w-5 h-5" />
        </button>
      </div>

      {/* Calendar grid */}
      <div className="p-4">
        {/* Day headers */}
        <div className="grid grid-cols-7 mb-2">
          {days.map((day) => (
            <div key={day} className="text-center text-xs font-medium text-gray-500 py-2">
              {day}
            </div>
          ))}
        </div>

        {/* Days grid */}
        <div className="grid grid-cols-7 gap-1">
          {/* Empty cells for days before the first of the month */}
          {Array.from({ length: firstDayOfMonth }).map((_, i) => (
            <div key={`empty-${i}`} className="aspect-square" />
          ))}

          {/* Days of the month */}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const day = i + 1;
            const dayEvents = getEventsForDay(day);

            return (
              <button
                key={day}
                onClick={() => openAddModal(day)}
                className={`
                  aspect-square p-1 rounded-lg text-left transition-colors hover:bg-gray-50
                  ${isToday(day) ? 'bg-green-50 ring-2 ring-green-500' : ''}
                `}
              >
                <div className={`text-sm font-medium ${isToday(day) ? 'text-green-700' : 'text-gray-900'}`}>
                  {day}
                </div>
                {dayEvents.length > 0 && (
                  <div className="mt-1 space-y-0.5">
                    {dayEvents.slice(0, 2).map((event) => (
                      <div
                        key={event.id}
                        className="text-xs bg-green-100 text-green-700 px-1 py-0.5 rounded truncate"
                      >
                        {event.title}
                      </div>
                    ))}
                    {dayEvents.length > 2 && (
                      <div className="text-xs text-gray-500">+{dayEvents.length - 2}</div>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Add Event Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="text-lg font-semibold">{t('addEvent')}</h3>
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

            <form onSubmit={handleAddEvent} className="p-4 space-y-4">
              {/* Date display */}
              {selectedDate && (
                <div className="text-sm text-gray-600">
                  {selectedDate.toLocaleDateString(locale, {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </div>
              )}

              {/* Title */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('eventTitle')}
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('eventDescription')}
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>

              {/* All day toggle */}
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={isAllDay}
                  onChange={(e) => setIsAllDay(e.target.checked)}
                  className="rounded text-green-600 focus:ring-green-500"
                />
                <span className="text-sm text-gray-700">All day event</span>
              </label>

              {/* Time */}
              {!isAllDay && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Start Time
                    </label>
                    <input
                      type="time"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      End Time
                    </label>
                    <input
                      type="time"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>
                </div>
              )}

              {/* Location */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('location.label')}
                </label>
                <select
                  value={locationType}
                  onChange={(e) => setLocationType(e.target.value as LocationType)}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                >
                  {(['home_a', 'home_b', 'external', 'school', 'other'] as LocationType[]).map((loc) => (
                    <option key={loc} value={loc}>
                      {t(`location.${loc}`)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Assign to */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('assignTo')}
                </label>
                <select
                  value={assignedTo}
                  onChange={(e) => setAssignedTo(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                >
                  <option value="">Not assigned</option>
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
                    {t('assignToChild')}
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

              {/* Submit button */}
              <button
                type="submit"
                disabled={loading || !title.trim()}
                className="w-full py-2.5 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 disabled:opacity-50 transition-colors"
              >
                {loading ? '...' : t('addEvent')}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
