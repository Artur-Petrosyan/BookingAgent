import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { tenantApi } from '../api/client.js';

export default function InboxPage() {
  const [params] = useSearchParams();
  const statusFilter = params.get('status') || '';
  const [conversations, setConversations] = useState([]);
  const [active, setActive] = useState(null);
  const [reply, setReply] = useState('');

  const loadList = () => {
    tenantApi.conversations(statusFilter || undefined).then((d) => setConversations(d.conversations));
  };

  useEffect(loadList, [statusFilter]);

  const open = async (id) => {
    const data = await tenantApi.conversation(id);
    setActive(data.conversation);
  };

  const sendReply = async () => {
    if (!active || !reply.trim()) return;
    await tenantApi.reply(active._id, reply);
    setReply('');
    const data = await tenantApi.conversation(active._id);
    setActive(data.conversation);
    loadList();
  };

  return (
    <div>
      <header className="page-header">
        <h1>Входящие</h1>
        <p>Диалоги из всех каналов</p>
      </header>

      <div className="inbox-layout">
        <div className="card inbox-list">
          {conversations.map((c) => (
            <button
              key={c._id}
              type="button"
              className={`inbox-item ${active?._id === c._id ? 'active' : ''}`}
              onClick={() => open(c._id)}
            >
              <strong>{c.clientId?.name || c.channelUserId}</strong>
              <span>{c.channel} · {c.status}</span>
              {c.status === 'handoff' && <span className="badge badge-handoff">handoff</span>}
            </button>
          ))}
        </div>

        <div className="card inbox-chat">
          {active ? (
            <>
              <div className="chat-messages">
                {active.messages?.map((m) => (
                  <div key={m._id || m.createdAt} className={`msg msg-${m.role}`}>
                    <span className="msg-role">{m.role}</span>
                    <p>{m.content}</p>
                  </div>
                ))}
              </div>
              <div className="chat-input">
                <textarea
                  rows={2}
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder="Ответ администратора..."
                />
                <button type="button" className="btn-primary" onClick={sendReply}>Отправить</button>
              </div>
            </>
          ) : (
            <p style={{ color: 'var(--text-muted)' }}>Выберите диалог</p>
          )}
        </div>
      </div>

      <style>{`
        .inbox-layout { display: grid; grid-template-columns: 280px 1fr; gap: 1rem; min-height: 480px; }
        .inbox-list { padding: 0; overflow: auto; max-height: 70vh; }
        .inbox-item { display: block; width: 100%; text-align: left; padding: 0.75rem 1rem; background: none; border: none; border-bottom: 1px solid var(--border); color: var(--text); }
        .inbox-item:hover, .inbox-item.active { background: var(--surface-2); }
        .inbox-item span { display: block; font-size: 0.8rem; color: var(--text-muted); }
        .inbox-chat { display: flex; flex-direction: column; }
        .chat-messages { flex: 1; overflow: auto; max-height: 400px; margin-bottom: 1rem; }
        .msg { margin-bottom: 0.75rem; padding: 0.5rem 0.75rem; border-radius: 8px; background: var(--surface-2); }
        .msg-user { border-left: 3px solid var(--accent); }
        .msg-admin { border-left: 3px solid var(--success); }
        .msg-role { font-size: 0.7rem; color: var(--text-muted); text-transform: uppercase; }
        .chat-input { display: flex; gap: 0.5rem; align-items: flex-end; }
        .chat-input textarea { flex: 1; resize: none; }
      `}</style>
    </div>
  );
}
