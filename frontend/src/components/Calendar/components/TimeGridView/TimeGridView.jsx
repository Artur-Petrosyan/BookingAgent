import { DAY_HOURS } from '../../../../constants/calendar.js';
import { formatKey, getBookingBlocks } from '../../calendarUtils.js';
import styles from '../../styles.module.less';

function EventBlock({ block, onSelectBooking }) {
  const top = ((block.start.getHours() - 8) * 60 + block.start.getMinutes()) * (48 / 60);
  const height = Math.max(24, ((block.end - block.start) / 60000) * (48 / 60));
  return (
    <button
      type="button"
      className={`${styles['event-block']} ${styles[`status-${block.booking.status}`] || ''}`}
      style={{ top: `${top}px`, height: `${height}px` }}
      onClick={() => onSelectBooking?.(block.booking)}
    >
      {block.label}
    </button>
  );
}

function DayColumn({ day, view, bookings, onSelectBooking }) {
  const key = formatKey(day);
  const blocks = getBookingBlocks(bookings, key);
  return (
    <div className={styles['day-col']}>
      {view === 'week' && (
        <div className={styles['day-col-header']}>
          {day.toLocaleDateString('ru', { weekday: 'short', day: 'numeric' })}
        </div>
      )}
      <div className={styles['day-col-body']}>
        {DAY_HOURS.map((h) => (
          <div key={h} className={styles['hour-slot']} />
        ))}
        {blocks.map((block) => (
          <EventBlock key={`${block.id}-${block.start}`} block={block} onSelectBooking={onSelectBooking} />
        ))}
      </div>
    </div>
  );
}

export default function TimeGridView({ view, days, bookings = [], onSelectBooking }) {
  return (
    <div className={`${styles['time-grid']} ${view === 'week' ? styles.week : styles.day}`}>
      <div className={styles['time-col']}>
        {DAY_HOURS.map((h) => (
          <div key={h} className={styles['time-label']}>{h}:00</div>
        ))}
      </div>
      {days.map((day) => (
        <DayColumn
          key={formatKey(day)}
          day={day}
          view={view}
          bookings={bookings}
          onSelectBooking={onSelectBooking}
        />
      ))}
    </div>
  );
}
