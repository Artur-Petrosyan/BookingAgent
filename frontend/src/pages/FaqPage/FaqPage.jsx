import { useEffect, useState } from 'react';
import { tenantApi } from '../../api/client.js';

export default function FaqPage() {
  const [faqs, setFaqs] = useState([]);
  const [form, setForm] = useState({ question: '', answer: '' });

  const load = () => tenantApi.faq().then((d) => setFaqs(d.faqs));

  useEffect(() => {
    load();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    await tenantApi.createFaq(form);
    setForm({ question: '', answer: '' });
    load();
  };

  return (
    <div>
      <header className="page-header">
        <h1>FAQ</h1>
        <p>База знаний для AI-агента</p>
      </header>
      <div className="grid-2">
        <form className="card" onSubmit={submit}>
          <h3 style={{ marginBottom: '1rem' }}>Добавить вопрос</h3>
          <div className="form-group">
            <label>Вопрос</label>
            <input value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })} required />
          </div>
          <div className="form-group">
            <label>Ответ</label>
            <textarea value={form.answer} onChange={(e) => setForm({ ...form, answer: e.target.value })} rows={4} required />
          </div>
          <button type="submit" className="btn-primary">Сохранить</button>
        </form>
        <div className="card">
          {faqs.map((f) => (
            <div key={f._id} style={{ marginBottom: '1rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border)' }}>
              <strong>{f.question}</strong>
              <p style={{ marginTop: '0.35rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>{f.answer}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
