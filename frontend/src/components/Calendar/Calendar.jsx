import { useMemo } from 'react';
import { startOfWeek, addDays } from './calendarUtils.js';
import CalendarToolbar from './components/CalendarToolbar/CalendarToolbar.jsx';
import MonthView from './components/MonthView/MonthView.jsx';
import TimeGridView from './components/TimeGridView/TimeGridView.jsx';

export default function Calendar({
  view,
  currentDate,
  onDateChange,
  bookings = [],
  onSelectBooking,
}) {
  const cursor = new Date(currentDate);

  const weekDays = useMemo(() => {
    const start = startOfWeek(cursor);
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [cursor.getTime(), view]);

  const monthDays = useMemo(() => {
    const y = cursor.getFullYear();
    const m = cursor.getMonth();
    const last = new Date(y, m + 1, 0);
    const first = new Date(y, m, 1);
    const days = [];
    const pad = (first.getDay() + 6) % 7;
    for (let i = 0; i < pad; i++) days.push(null);
    for (let d = 1; d <= last.getDate(); d++) {
      days.push(new Date(y, m, d));
    }
    return days;
  }, [cursor.getMonth(), cursor.getFullYear(), view]);

  const navigate = (delta) => {
    const d = new Date(cursor);
    if (view === 'day') d.setDate(d.getDate() + delta);
    else if (view === 'week') d.setDate(d.getDate() + delta * 7);
    else d.setMonth(d.getMonth() + delta);
    onDateChange(d);
  };

  const title =
    view === 'day'
      ? cursor.toLocaleDateString('ru', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
      : view === 'week'
        ? `${weekDays[0].toLocaleDateString('ru', { day: 'numeric', month: 'short' })} — ${weekDays[6].toLocaleDateString('ru', { day: 'numeric', month: 'short', year: 'numeric' })}`
        : cursor.toLocaleDateString('ru', { month: 'long', year: 'numeric' });

  return (
    <div>
      <CalendarToolbar
        title={title}
        onPrev={() => navigate(-1)}
        onNext={() => navigate(1)}
        onToday={() => onDateChange(new Date())}
      />

      {view === 'month' && (
        <MonthView
          monthDays={monthDays}
          cursor={cursor}
          bookings={bookings}
          onSelectDay={onDateChange}
        />
      )}

      {(view === 'day' || view === 'week') && (
        <TimeGridView
          view={view}
          days={view === 'day' ? [cursor] : weekDays}
          bookings={bookings}
          onSelectBooking={onSelectBooking}
        />
      )}
    </div>
  );
}
