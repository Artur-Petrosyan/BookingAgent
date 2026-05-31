import { WEEKDAYS_SHORT } from '../../../../constants/calendar.js';
import { formatKey, getBookingBlocks } from '../../calendarUtils.js';
import styles from '../../styles.module.less';

export default function MonthView({ monthDays, cursor, bookings, onSelectDay }) {
  const cursorKey = formatKey(cursor);

  return (
    <div className={styles['month-grid']}>
      {WEEKDAYS_SHORT.map((d) => (
        <div key={d} className={styles['month-header']}>{d}</div>
      ))}
      {monthDays.map((day, i) => {
        if (!day) {
          return <div key={`e-${i}`} className={`${styles['month-cell']} ${styles.empty}`} />;
        }
        const key = formatKey(day);
        const count = getBookingBlocks(bookings, key).length;
        return (
          <button
            key={key}
            type="button"
            className={`${styles['month-cell']} ${cursorKey === key ? styles.today : ''}`}
            onClick={() => onSelectDay(day)}
          >
            <span className={styles['day-num']}>{day.getDate()}</span>
            {count > 0 && <span className={styles['day-count']}>{count} зап.</span>}
          </button>
        );
      })}
    </div>
  );
}
