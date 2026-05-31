import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { tenantApi } from '../../api/client.js';
import styles from './styles.module.less';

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

      <div className={styles['inbox-layout']}>
        <div className={`card ${styles['inbox-list']}`}>
          {conversations.map((c) => (
            <button
              key={c._id}
              type="button"
              className={`${styles['inbox-item']} ${active?._id === c._id ? styles.active : ''}`}
              onClick={() => open(c._id)}
            >
              <strong>{c.clientId?.name || c.channelUserId}</strong>
              <span>{c.channel} · {c.status}</span>
              {c.status === 'handoff' && <span className="badge badge-handoff">handoff</span>}
            </button>
          ))}
        </div>

        <div className={`card ${styles['inbox-chat']}`}>
          {active ? (
            <>
              <div className={styles['chat-messages']}>
                {active.messages?.map((m) => (
                  <div key={m._id || m.createdAt} className={`${styles.msg} ${styles[`msg-${m.role}`] || ''}`}>
                    <span className={styles['msg-role']}>{m.role}</span>
                    <p>{m.content}</p>
                  </div>
                ))}
              </div>
              <div className={styles['chat-input']}>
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
    </div>
  );
}
