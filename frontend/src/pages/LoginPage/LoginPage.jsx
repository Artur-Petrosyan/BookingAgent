import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import styles from './styles.module.less';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles['login-page']}>
      <form className={`${styles['login-card']} card`} onSubmit={handleSubmit}>
        <h1>BookinAgent</h1>
        <p className={styles['login-sub']}>Панель администратора</p>
        {error && <div className={styles['login-error']}>{error}</div>}
        <div className="form-group">
          <label>Логин или email</label>
          <input
            type="text"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="username"
            placeholder="Artur"
          />
        </div>
        <div className="form-group">
          <label>Пароль</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
          />
        </div>
        <button type="submit" className={`btn-primary ${styles['login-btn']}`} disabled={loading}>
          {loading ? 'Вход...' : 'Войти'}
        </button>
        <p className={styles['login-hint']}>Artur / 1234 &nbsp;|&nbsp; admin@demo.local / admin123</p>
      </form>
    </div>
  );
}
