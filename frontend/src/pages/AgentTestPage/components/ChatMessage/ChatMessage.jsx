import styles from '../../styles.module.less';

const ROLE_LABELS = {
  user: 'Вы',
  assistant: 'Агент',
  error: 'Ошибка',
  system: 'Система',
};

export default function ChatMessage({ role, content }) {
  return (
    <div className={`${styles['chat-bubble']} ${styles[`chat-${role}`] || ''}`}>
      <span className={styles['chat-role']}>{ROLE_LABELS[role] || 'Система'}</span>
      <p>{content}</p>
    </div>
  );
}
