import styles from '../../styles.module.less';

const QUICK_PROMPTS = [
  'Где вы находитесь?',
  'Какие услуги и цены?',
  'Хочу записаться на стрижку завтра',
  'Есть свободное время в пятницу?',
];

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
