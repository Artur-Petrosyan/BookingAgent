import ChatMessage from '../ChatMessage/ChatMessage.jsx';
import styles from '../../styles.module.less';

export default function ChatPanel({
  messages,
  loading,
  input,
  onInputChange,
  onSubmit,
  sendDisabled,
  bottomRef,
}) {
  return (
    <section className={`card ${styles['agent-chat']}`}>
      <div className={styles['agent-chat-messages']}>
        {messages.length === 0 && (
          <p className={`${styles.muted} ${styles['chat-empty']}`}>
            Напишите сообщение или выберите быструю фразу слева
          </p>
        )}
        {messages.map((m) => (
          <ChatMessage key={m.ts + m.role} role={m.role} content={m.content} />
        ))}
        {loading && (
          <div className={`${styles['chat-bubble']} ${styles['chat-assistant']} ${styles.typing}`}>
            <span className={styles['chat-role']}>Агент</span>
            <p>Думаю…</p>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <form className={styles['agent-chat-form']} onSubmit={onSubmit}>
        <input
          value={input}
          onChange={(e) => onInputChange(e.target.value)}
          placeholder="Сообщение агенту..."
          disabled={sendDisabled}
        />
        <button type="submit" className="btn-primary" disabled={sendDisabled || !input.trim()}>
          Отправить
        </button>
      </form>
    </section>
  );
}
