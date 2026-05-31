import { useEffect, useState } from 'react';
import { tenantApi } from '../../api/client.js';

export default function ClientsPage() {
  const [clients, setClients] = useState([]);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    tenantApi.clients().then((d) => setClients(d.clients));
  }, []);

  const open = async (id) => {
    const data = await tenantApi.client(id);
    setSelected(data);
  };

  return (
    <div>
      <header className="page-header">
        <h1>Клиенты</h1>
        <p>История без аккаунтов</p>
      </header>
      <div className="grid-2">
        <div className="card">
          <table className="table">
            <thead>
              <tr><th>Имя</th><th>Телефон</th><th>Email</th></tr>
            </thead>
            <tbody>
              {clients.map((c) => (
                <tr key={c._id} style={{ cursor: 'pointer' }} onClick={() => open(c._id)}>
                  <td>{c.name || '—'}</td>
                  <td>{c.phone || '—'}</td>
                  <td>{c.email || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {selected && (
          <div className="card">
            <h3>{selected.client.name || selected.client.phone}</h3>
            <p>Броней: {selected.client.stats?.totalBookings ?? 0}</p>
            <p>Отмен: {selected.client.stats?.cancellations ?? 0}</p>
            <p>No-show: {selected.client.stats?.noShows ?? 0}</p>
            <h4 style={{ marginTop: '1rem' }}>История</h4>
            {selected.bookings?.map((b) => (
              <p key={b._id} style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                {new Date(b.services?.[0]?.startAt).toLocaleString('ru')} — {b.status}
              </p>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
