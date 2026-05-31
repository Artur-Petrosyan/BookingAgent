import styles from '../../styles.module.less';

export default function CalendarToolbar({ title, onPrev, onNext, onToday }) {
  return (
    <div className={styles['calendar-toolbar']}>
      <button type="button" className="btn-ghost" onClick={onPrev}>←</button>
      <h2>{title}</h2>
      <button type="button" className="btn-ghost" onClick={onNext}>→</button>
      <button type="button" className="btn-ghost" onClick={onToday}>Сегодня</button>
    </div>
  );
}
