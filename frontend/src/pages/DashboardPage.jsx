import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { tenantApi } from '../api/client.js';

export default function DashboardPage() {
  const [stats, setStats] = useState({
    bookings: 0,
    handoff: 0,
    waitlist: 0,
    today: 0,
  });

  useEffect(() => {
    Promise.all([
      tenantApi.bookings(),
      tenantApi.conversations('handoff'),
      tenantApi.waitlist(),
    ]).then(([b, c, w]) => {
      const todayKey = new Date().toISOString().slice(0, 10);
      const today = b.bookings.filter(
        (x) => x.services?.[0]?.startAt?.slice(0, 10) === todayKey
      ).length;
      setStats({
        bookings: b.bookings.length,
        handoff: c.conversations.length,
        waitlist: w.waitlist.length,
        today,
      });
    });
  }, []);

  return (
    <div>
      <header className="page-header">
        <h1>Дашборд</h1>
        <p>Обзор бронирований и активности</p>
      </header>
      <div className="stats-grid">
        <div className="card stat-card">
          <span className="stat-value">{stats.today}</span>
          <span className="stat-label">Записей сегодня</span>
        </div>
        <div className="card stat-card">
          <span className="stat-value">{stats.bookings}</span>
          <span className="stat-label">Всего броней</span>
        </div>
        <div className="card stat-card accent">
          <span className="stat-value">{stats.handoff}</span>
          <span className="stat-label">Ожидают оператора</span>
          <Link to="/inbox?status=handoff">Открыть →</Link>
        </div>
        <div className="card stat-card">
          <span className="stat-value">{stats.waitlist}</span>
          <span className="stat-label">В листе ожидания</span>
        </div>
      </div>
      <style>{`
        .stats-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 1rem; }
        .stat-card { display: flex; flex-direction: column; gap: 0.25rem; }
        .stat-value { font-size: 2rem; font-weight: 700; color: var(--accent); }
        .stat-label { color: var(--text-muted); font-size: 0.9rem; }
        .stat-card.accent .stat-value { color: #e879f9; }
        .stat-card a { font-size: 0.85rem; margin-top: 0.5rem; }
      `}</style>
    </div>
  );
}
