import { useEffect, useState } from 'react';
import Calendar from '../components/Calendar.jsx';
import { tenantApi } from '../api/client.js';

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
          {['day', 'week', 'month'].map((v) => (
            <button
              key={v}
              type="button"
              className={view === v ? 'btn-primary' : 'btn-ghost'}
              onClick={() => setView(v)}
            >
              {v === 'day' ? 'День' : v === 'week' ? 'Неделя' : 'Месяц'}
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
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="card modal" onClick={(e) => e.stopPropagation()}>
            <h3>Бронь</h3>
            <p>Статус: <span className={`badge badge-${selected.status}`}>{selected.status}</span></p>
            <p>Оплата: {selected.paymentStatus}</p>
            <p>Сумма: {selected.totalPrice}</p>
            {selected.services?.map((s, i) => (
              <p key={i}>{new Date(s.startAt).toLocaleString('ru')}</p>
            ))}
            {['reserved', 'confirmed'].includes(selected.status) && (
              <button type="button" className="btn-danger" onClick={() => cancel(selected._id)}>
                Отменить
              </button>
            )}
          </div>
        </div>
      )}

      <style>{`
        .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.6); display: flex; align-items: center; justify-content: center; z-index: 100; }
        .modal { max-width: 400px; width: 90%; }
        .modal h3 { margin-bottom: 1rem; }
        .modal p { margin-bottom: 0.5rem; font-size: 0.9rem; }
        .modal button { margin-top: 1rem; }
      `}</style>
    </div>
  );
}
