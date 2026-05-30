import { useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';

const API = import.meta.env.VITE_API_URL || '/api';

export default function PayPage() {
  const { paymentRef } = useParams();
  const [booking, setBooking] = useState(null);
  const [paid, setPaid] = useState(false);

  useEffect(() => {
    fetch(`${API}/payments/status/${paymentRef}`)
      .then((r) => r.json())
      .then((d) => setBooking(d.booking))
      .catch(() => {});
  }, [paymentRef]);

  const simulatePay = async () => {
    const res = await fetch(`${API}/payments/simulate/${paymentRef}`, { method: 'POST' });
    if (res.ok) {
      setPaid(true);
      const d = await res.json();
      setBooking(d.booking);
    }
  };

  if (!booking) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <p>Загрузка...</p>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 480, margin: '3rem auto', padding: '1.5rem' }} className="card">
      <h1>Оплата брони</h1>
      <p style={{ margin: '1rem 0', color: 'var(--text-muted)' }}>
        Сумма: <strong>{booking.totalPrice}</strong>
      </p>
      <p>
        Статус:{' '}
        <span className={`badge badge-${booking.status}`}>{booking.status}</span>
      </p>
      {booking.status === 'confirmed' || paid ? (
        <p style={{ color: 'var(--success)', marginTop: '1rem' }}>✅ Оплата подтверждена</p>
      ) : (
        <>
          <p style={{ marginTop: '1rem', fontSize: '0.9rem' }}>
            Ссылка действительна 15 минут. В production здесь будет редирект на Stripe/PayPal/Idram.
          </p>
          <button type="button" className="btn-primary" style={{ marginTop: '1rem' }} onClick={simulatePay}>
            Симулировать оплату (dev)
          </button>
        </>
      )}
    </div>
  );
}
