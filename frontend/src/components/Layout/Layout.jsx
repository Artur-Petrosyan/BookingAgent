import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import styles from './styles.module.less';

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

function navLinkClass({ isActive }) {
  return `${styles['nav-link']} ${isActive ? styles.active : ''}`;
}

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className={styles['app-layout']}>
      <aside className={styles.sidebar}>
        <div className={styles['sidebar-brand']}>
          <span className={styles['brand-icon']}>◆</span>
          BookinAgent
        </div>
        <nav className={styles['sidebar-nav']}>
          {navItems.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={navLinkClass}>
              {item.label}
            </NavLink>
          ))}
          {user?.role === 'super_admin' && (
            <NavLink to="/super" className={navLinkClass}>
              Super Admin
            </NavLink>
          )}
        </nav>
        <div className={styles['sidebar-footer']}>
          <div className={styles['user-info']}>
            <strong>{user?.name}</strong>
            <span>{user?.role === 'super_admin' ? 'Super Admin' : 'Business Admin'}</span>
          </div>
          <button type="button" className="btn-ghost" onClick={() => { logout(); navigate('/login'); }}>
            Выйти
          </button>
        </div>
      </aside>
      <main className={styles['main-content']}>
        <Outlet />
      </main>
    </div>
  );
}
