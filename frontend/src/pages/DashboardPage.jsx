import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { tenantApi } from '../api/client.js';
import './DashboardPage.css';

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
    </div>
  );
}
