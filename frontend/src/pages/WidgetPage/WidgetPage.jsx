import { useParams } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import { widgetApi } from '../../api/client.js';
import styles from './styles.module.less';

export default function WidgetPage() {
  const { businessId } = useParams();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sessionId] = useState(() => `web-${Math.random().toString(36).slice(2)}`);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    const userMsg = input.trim();
    setInput('');
    setMessages((m) => [...m, { role: 'user', content: userMsg }]);

    const data = await widgetApi.sendMessage(businessId, {
      channelUserId: sessionId,
      sessionId,
      content: userMsg,
    });

    if (data.reply) {
      setMessages((m) => [...m, { role: 'assistant', content: data.reply }]);
    }
    if (data.handoff) {
      setMessages((m) => [
        ...m,
        { role: 'system', content: 'Диалог передан администратору.' },
      ]);
    }
  };

  return (
    <div className={styles['widget-page']}>
      <div className={styles['widget-window']}>
        <header className={styles['widget-header']}>Запись онлайн</header>
        <div className={styles['widget-messages']}>
          {messages.length === 0 && (
            <p className={styles['widget-hint']}>Здравствуйте! Чем могу помочь?</p>
          )}
          {messages.map((m, i) => (
            <div key={i} className={`${styles['widget-msg']} ${styles[m.role] || ''}`}>
              {m.content}
            </div>
          ))}
          <div ref={bottomRef} />
        </div>
        <form className={styles['widget-form']} onSubmit={send}>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Напишите сообщение..."
          />
          <button type="submit" className="btn-primary">→</button>
        </form>
      </div>
    </div>
  );
}
