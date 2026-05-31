import { useEffect, useState } from 'react';
import { tenantApi } from '../../api/client.js';

export default function ServicesPage() {
  const [services, setServices] = useState([]);
  const [form, setForm] = useState({ name: '', description: '', price: '', durationMinutes: '30' });

  const load = () => tenantApi.services().then((d) => setServices(d.services));

  useEffect(() => {
    load();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    await tenantApi.createService({
      name: form.name,
      description: form.description,
      price: Number(form.price),
      durationMinutes: Number(form.durationMinutes),
    });
    setForm({ name: '', description: '', price: '', durationMinutes: '30' });
    load();
  };

  return (
    <div>
      <header className="page-header">
        <h1>Услуги</h1>
      </header>
      <div className="grid-2">
        <form className="card" onSubmit={submit}>
          <h3 style={{ marginBottom: '1rem' }}>Добавить услугу</h3>
          <div className="form-group">
            <label>Название</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div className="form-group">
            <label>Описание</label>
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} />
          </div>
          <div className="form-group">
            <label>Цена</label>
            <input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required />
          </div>
          <div className="form-group">
            <label>Длительность (мин)</label>
            <input type="number" value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })} required />
          </div>
          <button type="submit" className="btn-primary">Сохранить</button>
        </form>
        <div className="card">
          <table className="table">
            <thead>
              <tr><th>Услуга</th><th>Цена</th><th>Мин</th></tr>
            </thead>
            <tbody>
              {services.map((s) => (
                <tr key={s._id}>
                  <td>{s.name}</td>
                  <td>{s.price}</td>
                  <td>{s.durationMinutes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
