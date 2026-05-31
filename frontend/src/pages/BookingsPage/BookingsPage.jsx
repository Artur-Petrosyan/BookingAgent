import { useEffect, useState } from 'react';
import { tenantApi } from '../../api/client.js';
import { BOOKING_STATUS_FILTERS } from '../../constants/booking.js';

export default function BookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [filter, setFilter] = useState('');

  const load = () => {
    tenantApi.bookings(filter ? { status: filter } : {}).then((d) => setBookings(d.bookings));
  };

  useEffect(load, [filter]);

  const markAttendance = async (id, attended) => {
    await tenantApi.attendance(id, attended);
    load();
  };

  return (
    <div>
      <header className="page-header">
        <h1>Бронирования</h1>
        <p>Управление записями и no-show</p>
      </header>

      <div style={{ marginBottom: '1rem', display: 'flex', gap: '0.5rem' }}>
        {BOOKING_STATUS_FILTERS.map((s) => (
          <button
            key={s || 'all'}
            type="button"
            className={filter === s ? 'btn-primary' : 'btn-ghost'}
            onClick={() => setFilter(s)}
          >
            {s || 'Все'}
          </button>
        ))}
      </div>

      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>Клиент</th>
              <th>Время</th>
              <th>Статус</th>
              <th>Оплата</th>
              <th>Действия</th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((b) => (
              <tr key={b._id}>
                <td>{b.clientId?.name || b.clientId?.phone || '—'}</td>
                <td>{b.services?.[0] ? new Date(b.services[0].startAt).toLocaleString('ru') : '—'}</td>
                <td><span className={`badge badge-${b.status}`}>{b.status}</span></td>
                <td>{b.paymentStatus}</td>
                <td>
                  {b.status === 'confirmed' && b.attended === null && (
                    <>
                      <button type="button" className="btn-ghost" onClick={() => markAttendance(b._id, true)}>Пришёл</button>
                      <button type="button" className="btn-danger" style={{ marginLeft: 4 }} onClick={() => markAttendance(b._id, false)}>No-show</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
