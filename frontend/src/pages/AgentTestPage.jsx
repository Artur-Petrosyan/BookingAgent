import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { widgetApi, tenantApi, superApi } from '../api/client.js';
import './AgentTestPage.css';

const QUICK_PROMPTS = [
  'Где вы находитесь?',
  'Какие услуги и цены?',
  'Хочу записаться на стрижку завтра',
  'Есть свободное время в пятницу?',
];

export default function AgentTestPage() {
  const { user } = useAuth();
  const [businessId, setBusinessId] = useState(user?.businessId || '');
  const [businesses, setBusinesses] = useState([]);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [aiStatus, setAiStatus] = useState(null);
  const [sessionId, setSessionId] = useState(() => `test-${Date.now()}`);
  const bottomRef = useRef(null);

  useEffect(() => {
    tenantApi.aiStatus().then(setAiStatus).catch(() => {});
  }, []);

  useEffect(() => {
    if (user?.businessId) {
      setBusinessId(String(user.businessId));
    } else if (user?.role === 'super_admin') {
      superApi.businesses().then((d) => {
        setBusinesses(d.businesses || []);
        if (d.businesses?.[0]) {
          setBusinessId(String(d.businesses[0]._id));
        }
      });
    }
  }, [user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async (text) => {
    const userMsg = text.trim();
    if (!userMsg || !businessId || loading) return;

    setMessages((m) => [...m, { role: 'user', content: userMsg, ts: Date.now() }]);
    setLoading(true);

    try {
      const data = await widgetApi.sendMessage(businessId, {
        channelUserId: sessionId,
        sessionId,
        content: userMsg,
        clientData: { name: 'Test User', phone: '+70000000000' },
      });

      if (data.reply) {
        setMessages((m) => [
          ...m,
          { role: 'assistant', content: data.reply, ts: Date.now() },
        ]);
      }
      if (data.handoff) {
        setMessages((m) => [
          ...m,
          {
            role: 'system',
            content: '⚠ Handoff — диалог ушёл администратору (см. Входящие)',
            ts: Date.now(),
          },
        ]);
      }
      if (!data.reply && !data.handoff) {
        setMessages((m) => [
          ...m,
          { role: 'system', content: '(пустой ответ)', ts: Date.now() },
        ]);
      }
    } catch (err) {
      setMessages((m) => [
        ...m,
        { role: 'error', content: err.message || 'Ошибка запроса', ts: Date.now() },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const text = input;
    setInput('');
    sendMessage(text);
  };

  const resetSession = () => {
    setSessionId(`test-${Date.now()}`);
    setMessages([]);
  };

  const widgetUrl = businessId
    ? `${window.location.origin}/widget/${businessId}`
    : '';

  return (
    <div className="agent-test">
      <header className="page-header">
        <div>
          <h1>Тест AI-агента</h1>
          <p>Локальный чат как клиент (канал web)</p>
        </div>
        <button type="button" className="btn-ghost" onClick={resetSession}>
          Новая сессия
        </button>
      </header>

      <div className="agent-test-grid">
        <aside className="card agent-test-side">
          <h3>Статус</h3>
          {aiStatus ? (
            <ul className="status-list">
              <li>
                <span>Провайдер</span>
                <strong>{aiStatus.label}</strong>
              </li>
              <li>
                <span>Модель</span>
                <code>{aiStatus.model}</code>
              </li>
              {aiStatus.ollamaReachable !== null && (
                <li>
                  <span>Ollama</span>
                  <span className={aiStatus.ollamaReachable ? 'ok' : 'bad'}>
                    {aiStatus.ollamaReachable ? 'онлайн' : 'офлайн'}
                  </span>
                </li>
              )}
            </ul>
          ) : (
            <p className="muted">Загрузка...</p>
          )}

          {user?.role === 'super_admin' && businesses.length > 0 && (
            <div className="form-group" style={{ marginTop: '1rem' }}>
              <label>Бизнес</label>
              <select
                value={businessId}
                onChange={(e) => {
                  setBusinessId(e.target.value);
                  resetSession();
                }}
              >
                {businesses.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="form-group">
            <label>Business ID</label>
            <input
              value={businessId}
              onChange={(e) => setBusinessId(e.target.value)}
              readOnly={user?.role !== 'super_admin'}
            />
          </div>

          <p className="muted small">Сессия: {sessionId.slice(0, 20)}…</p>

          {widgetUrl && (
            <a href={widgetUrl} target="_blank" rel="noreferrer" className="widget-link">
              Открыть публичный виджет ↗
            </a>
          )}

          <h3 style={{ marginTop: '1.25rem' }}>Быстрые фразы</h3>
          <div className="quick-prompts">
            {QUICK_PROMPTS.map((p) => (
              <button
                key={p}
                type="button"
                className="btn-ghost quick-btn"
                disabled={loading || !businessId}
                onClick={() => sendMessage(p)}
              >
                {p}
              </button>
            ))}
          </div>
        </aside>

        <section className="card agent-chat">
          <div className="agent-chat-messages">
            {messages.length === 0 && (
              <p className="muted chat-empty">
                Напишите сообщение или выберите быструю фразу слева
              </p>
            )}
            {messages.map((m) => (
              <div key={m.ts + m.role} className={`chat-bubble chat-${m.role}`}>
                <span className="chat-role">
                  {m.role === 'user'
                    ? 'Вы'
                    : m.role === 'assistant'
                      ? 'Агент'
                      : m.role === 'error'
                        ? 'Ошибка'
                        : 'Система'}
                </span>
                <p>{m.content}</p>
              </div>
            ))}
            {loading && (
              <div className="chat-bubble chat-assistant typing">
                <span className="chat-role">Агент</span>
                <p>Думаю…</p>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form className="agent-chat-form" onSubmit={handleSubmit}>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Сообщение агенту..."
              disabled={loading || !businessId}
            />
            <button
              type="submit"
              className="btn-primary"
              disabled={loading || !input.trim() || !businessId}
            >
              Отправить
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
