import { CHAT_ROLE_LABELS } from '../../../../constants/agent.js';
import styles from '../../styles.module.less';

export default function ChatMessage({ role, content }) {
  return (
    <div className={`${styles['chat-bubble']} ${styles[`chat-${role}`] || ''}`}>
      <span className={styles['chat-role']}>{CHAT_ROLE_LABELS[role] || 'Система'}</span>
      <p>{content}</p>
    </div>
  );
}
