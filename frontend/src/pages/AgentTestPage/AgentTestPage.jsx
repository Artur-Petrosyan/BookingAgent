import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { widgetApi, tenantApi, superApi } from '../../api/client.js';
import AgentSidebar from './components/AgentSidebar/AgentSidebar.jsx';
import ChatPanel from './components/ChatPanel/ChatPanel.jsx';
import styles from './styles.module.less';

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
        setMessages((m) => [...m, { role: 'assistant', content: data.reply, ts: Date.now() }]);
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
        setMessages((m) => [...m, { role: 'system', content: '(пустой ответ)', ts: Date.now() }]);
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

  const widgetUrl = businessId ? `${window.location.origin}/widget/${businessId}` : '';
  const isSuperAdmin = user?.role === 'super_admin';

  return (
    <div>
      <header className={`page-header ${styles['page-head']}`}>
        <div>
          <h1>Тест AI-агента</h1>
          <p>Локальный чат как клиент (канал web)</p>
        </div>
        <button type="button" className="btn-ghost" onClick={resetSession}>
          Новая сессия
        </button>
      </header>

      <div className={styles['agent-test-grid']}>
        <AgentSidebar
          aiStatus={aiStatus}
          isSuperAdmin={isSuperAdmin}
          businesses={businesses}
          businessId={businessId}
          onBusinessChange={(value) => {
            setBusinessId(value);
            resetSession();
          }}
          onBusinessIdChange={setBusinessId}
          sessionId={sessionId}
          widgetUrl={widgetUrl}
          promptsDisabled={loading || !businessId}
          onPickPrompt={sendMessage}
        />

        <ChatPanel
          messages={messages}
          loading={loading}
          input={input}
          onInputChange={setInput}
          onSubmit={handleSubmit}
          sendDisabled={loading || !businessId}
          bottomRef={bottomRef}
        />
      </div>
    </div>
  );
}
