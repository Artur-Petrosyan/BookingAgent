import { useMemo } from 'react';
import './Calendar.css';

const HOURS = Array.from({ length: 12 }, (_, i) => i + 8);

function startOfWeek(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

function formatKey(d) {
  return d.toISOString().slice(0, 10);
}

function getBookingBlocks(bookings, dateKey) {
  const blocks = [];
  for (const b of bookings) {
    for (const s of b.services || []) {
      const start = new Date(s.startAt);
      if (formatKey(start) !== dateKey) continue;
      blocks.push({
        id: b._id,
        booking: b,
        start,
        end: new Date(s.endAt),
        label: `${start.toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' })} — ${b.status}`,
      });
    }
  }
  return blocks;
}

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
    const first = new Date(y, m, 1);
    const last = new Date(y, m + 1, 0);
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
    <div className="calendar">
      <div className="calendar-toolbar">
        <button type="button" className="btn-ghost" onClick={() => navigate(-1)}>←</button>
        <h2>{title}</h2>
        <button type="button" className="btn-ghost" onClick={() => navigate(1)}>→</button>
        <button type="button" className="btn-ghost" onClick={() => onDateChange(new Date())}>Сегодня</button>
      </div>

      {view === 'month' && (
        <div className="month-grid">
          {['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((d) => (
            <div key={d} className="month-header">{d}</div>
          ))}
          {monthDays.map((day, i) => {
            if (!day) return <div key={`e-${i}`} className="month-cell empty" />;
            const key = formatKey(day);
            const count = getBookingBlocks(bookings, key).length;
            return (
              <button
                key={key}
                type="button"
                className={`month-cell ${formatKey(cursor) === key ? 'today' : ''}`}
                onClick={() => {
                  onDateChange(day);
                }}
              >
                <span className="day-num">{day.getDate()}</span>
                {count > 0 && <span className="day-count">{count} зап.</span>}
              </button>
            );
          })}
        </div>
      )}

      {(view === 'day' || view === 'week') && (
        <div className={`time-grid ${view === 'week' ? 'week' : 'day'}`}>
          <div className="time-col">
            {HOURS.map((h) => (
              <div key={h} className="time-label">{h}:00</div>
            ))}
          </div>
          {(view === 'day' ? [cursor] : weekDays).map((day) => {
            const key = formatKey(day);
            const blocks = getBookingBlocks(bookings, key);
            return (
              <div key={key} className="day-col">
                {view === 'week' && (
                  <div className="day-col-header">
                    {day.toLocaleDateString('ru', { weekday: 'short', day: 'numeric' })}
                  </div>
                )}
                <div className="day-col-body">
                  {HOURS.map((h) => (
                    <div key={h} className="hour-slot" />
                  ))}
                  {blocks.map((block) => {
                    const top = ((block.start.getHours() - 8) * 60 + block.start.getMinutes()) * (48 / 60);
                    const height = Math.max(
                      24,
                      ((block.end - block.start) / 60000) * (48 / 60)
                    );
                    return (
                      <button
                        key={`${block.id}-${block.start}`}
                        type="button"
                        className={`event-block status-${block.booking.status}`}
                        style={{ top: `${top}px`, height: `${height}px` }}
                        onClick={() => onSelectBooking?.(block.booking)}
                      >
                        {block.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
