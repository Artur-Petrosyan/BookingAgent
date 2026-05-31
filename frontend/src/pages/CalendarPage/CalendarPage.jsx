import { useEffect, useState } from 'react';
import Calendar from '../../components/Calendar/Calendar.jsx';
import { tenantApi } from '../../api/client.js';
import { CALENDAR_VIEWS, CALENDAR_VIEW_LABELS } from '../../constants/calendar.js';
import { CANCELLABLE_STATUSES } from '../../constants/booking.js';
import styles from './styles.module.less';

export default function CalendarPage() {
  const [view, setView] = useState('week');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [bookings, setBookings] = useState([]);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    const from = new Date(currentDate);
    from.setDate(from.getDate() - 14);
    const to = new Date(currentDate);
    to.setDate(to.getDate() + 45);
    tenantApi
      .bookings({ from: from.toISOString(), to: to.toISOString() })
      .then((d) => setBookings(d.bookings));
  }, [currentDate]);

  const cancel = async (id) => {
    await tenantApi.cancelBooking(id, 'Admin cancelled');
    setSelected(null);
    const data = await tenantApi.bookings();
    setBookings(data.bookings);
  };

  return (
    <div>
      <header className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1>Календарь</h1>
          <p>День / неделя / месяц</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {CALENDAR_VIEWS.map((v) => (
            <button
              key={v}
              type="button"
              className={view === v ? 'btn-primary' : 'btn-ghost'}
              onClick={() => setView(v)}
            >
              {CALENDAR_VIEW_LABELS[v]}
            </button>
          ))}
        </div>
      </header>

      <Calendar
        view={view}
        currentDate={currentDate}
        onDateChange={(d) => {
          setCurrentDate(d);
          if (view === 'month') setView('day');
        }}
        bookings={bookings}
        onSelectBooking={setSelected}
      />

      {selected && (
        <div className={styles['modal-overlay']} onClick={() => setSelected(null)}>
          <div className={`card ${styles.modal}`} onClick={(e) => e.stopPropagation()}>
            <h3>Бронь</h3>
            <p>Статус: <span className={`badge badge-${selected.status}`}>{selected.status}</span></p>
            <p>Оплата: {selected.paymentStatus}</p>
            <p>Сумма: {selected.totalPrice}</p>
            {selected.services?.map((s, i) => (
              <p key={i}>{new Date(s.startAt).toLocaleString('ru')}</p>
            ))}
            {CANCELLABLE_STATUSES.includes(selected.status) && (
              <button type="button" className="btn-danger" onClick={() => cancel(selected._id)}>
                Отменить
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
