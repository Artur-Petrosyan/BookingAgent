import AiStatus from '../AiStatus/AiStatus.jsx';
import QuickPrompts from '../QuickPrompts/QuickPrompts.jsx';
import styles from '../../styles.module.less';

export default function AgentSidebar({
  aiStatus,
  isSuperAdmin,
  businesses,
  businessId,
  onBusinessChange,
  onBusinessIdChange,
  sessionId,
  widgetUrl,
  promptsDisabled,
  onPickPrompt,
}) {
  return (
    <aside className={`card ${styles['agent-test-side']}`}>
      <h3>Статус</h3>
      <AiStatus aiStatus={aiStatus} />

      {isSuperAdmin && businesses.length > 0 && (
        <div className="form-group" style={{ marginTop: '1rem' }}>
          <label>Бизнес</label>
          <select value={businessId} onChange={(e) => onBusinessChange(e.target.value)}>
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
          onChange={(e) => onBusinessIdChange(e.target.value)}
          readOnly={!isSuperAdmin}
        />
      </div>

      <p className={`${styles.muted} ${styles.small}`}>Сессия: {sessionId.slice(0, 20)}…</p>

      {widgetUrl && (
        <a href={widgetUrl} target="_blank" rel="noreferrer" className={styles['widget-link']}>
          Открыть публичный виджет ↗
        </a>
      )}

      <h3 style={{ marginTop: '1.25rem' }}>Быстрые фразы</h3>
      <QuickPrompts disabled={promptsDisabled} onPick={onPickPrompt} />
    </aside>
  );
}
