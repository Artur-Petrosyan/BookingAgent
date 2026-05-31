import { useEffect, useState } from 'react';
import { tenantApi } from '../../api/client.js';

export default function SpecialistsPage() {
  const [specialists, setSpecialists] = useState([]);
  const [branches, setBranches] = useState([]);
  const [services, setServices] = useState([]);

  useEffect(() => {
    Promise.all([
      tenantApi.specialists(),
      tenantApi.branches(),
      tenantApi.services(),
    ]).then(([s, b, sv]) => {
      setSpecialists(s.specialists);
      setBranches(b.branches);
      setServices(sv.services);
    });
  }, []);

  return (
    <div>
      <header className="page-header">
        <h1>Специалисты</h1>
        <p>Расписание и привязка услуг</p>
      </header>
      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>Имя</th>
              <th>Филиал</th>
              <th>Услуги</th>
              <th>Расписание</th>
            </tr>
          </thead>
          <tbody>
            {specialists.map((sp) => (
              <tr key={sp._id}>
                <td>{sp.name}</td>
                <td>{branches.find((b) => b._id === sp.branchId)?.name || '—'}</td>
                <td>{sp.services?.map((s) => s.name || s).join(', ')}</td>
                <td>
                  {sp.schedule?.map((s) => (
                    <span key={`${s.dayOfWeek}-${s.startTime}`} style={{ display: 'block', fontSize: '0.8rem' }}>
                      День {s.dayOfWeek}: {s.startTime}–{s.endTime}
                    </span>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p style={{ marginTop: '1rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
        Редактирование расписания — через API PATCH /tenant/specialists/:id
      </p>
    </div>
  );
}
