import styles from '../../styles.module.less';

export default function AiStatus({ aiStatus }) {
  if (!aiStatus) {
    return <p className={styles.muted}>Загрузка...</p>;
  }

  return (
    <ul className={styles['status-list']}>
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
          <span className={aiStatus.ollamaReachable ? styles.ok : styles.bad}>
            {aiStatus.ollamaReachable ? 'онлайн' : 'офлайн'}
          </span>
        </li>
      )}
    </ul>
  );
}
