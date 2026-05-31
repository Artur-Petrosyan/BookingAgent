import { QUICK_PROMPTS } from '../../../../constants/agent.js';
import styles from '../../styles.module.less';

export default function QuickPrompts({ disabled, onPick }) {
  return (
    <div className={styles['quick-prompts']}>
      {QUICK_PROMPTS.map((p) => (
        <button
          key={p}
          type="button"
          className={`btn-ghost ${styles['quick-btn']}`}
          disabled={disabled}
          onClick={() => onPick(p)}
        >
          {p}
        </button>
      ))}
    </div>
  );
}
