import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import './Layout.css';

const navItems = [
  { to: '/', label: 'Дашборд', end: true },
  { to: '/calendar', label: 'Календарь' },
  { to: '/bookings', label: 'Брони' },
  { to: '/inbox', label: 'Входящие' },
  { to: '/agent-test', label: 'Тест AI' },
  { to: '/services', label: 'Услуги' },
  { to: '/specialists', label: 'Специалисты' },
  { to: '/faq', label: 'FAQ' },
  { to: '/clients', label: 'Клиенты' },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span className="brand-icon">◆</span>
          BookinAgent
        </div>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `nav-link ${isActive ? 'active' : ''}`
              }
            >
              {item.label}
            </NavLink>
          ))}
          {user?.role === 'super_admin' && (
            <NavLink to="/super" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              Super Admin
            </NavLink>
          )}
        </nav>
        <div className="sidebar-footer">
          <div className="user-info">
            <strong>{user?.name}</strong>
            <span>{user?.role === 'super_admin' ? 'Super Admin' : 'Business Admin'}</span>
          </div>
          <button type="button" className="btn-ghost" onClick={() => { logout(); navigate('/login'); }}>
            Выйти
          </button>
        </div>
      </aside>
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
