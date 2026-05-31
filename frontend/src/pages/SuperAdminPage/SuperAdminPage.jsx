import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { superApi } from '../../api/client.js';

export default function SuperAdminPage() {
  const { user } = useAuth();
  const [businesses, setBusinesses] = useState([]);
  const [form, setForm] = useState({
    name: '',
    adminEmail: '',
    adminPassword: '',
    adminName: '',
  });

  if (user?.role !== 'super_admin') {
    return <Navigate to="/" replace />;
  }

  const load = () => superApi.businesses().then((d) => setBusinesses(d.businesses));

  useEffect(() => {
    load();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    await superApi.createBusiness(form);
    setForm({ name: '', adminEmail: '', adminPassword: '', adminName: '' });
    load();
  };

  return (
    <div>
      <header className="page-header">
        <h1>Super Admin</h1>
        <p>Создание бизнесов и тенантов</p>
      </header>
      <div className="grid-2">
        <form className="card" onSubmit={submit}>
          <h3 style={{ marginBottom: '1rem' }}>Новый бизнес</h3>
          <div className="form-group">
            <label>Название</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div className="form-group">
            <label>Email админа</label>
            <input type="email" value={form.adminEmail} onChange={(e) => setForm({ ...form, adminEmail: e.target.value })} required />
          </div>
          <div className="form-group">
            <label>Пароль админа</label>
            <input type="password" value={form.adminPassword} onChange={(e) => setForm({ ...form, adminPassword: e.target.value })} required />
          </div>
          <div className="form-group">
            <label>Имя админа</label>
            <input value={form.adminName} onChange={(e) => setForm({ ...form, adminName: e.target.value })} />
          </div>
          <button type="submit" className="btn-primary">Создать</button>
        </form>
        <div className="card">
          <table className="table">
            <thead>
              <tr><th>Бизнес</th><th>Статус</th><th>ID</th></tr>
            </thead>
            <tbody>
              {businesses.map((b) => (
                <tr key={b._id}>
                  <td>{b.name}</td>
                  <td>{b.status}</td>
                  <td style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{b._id}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
