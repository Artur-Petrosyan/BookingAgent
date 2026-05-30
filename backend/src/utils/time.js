export function parseTimeToMinutes(timeStr) {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + (m || 0);
}

export function minutesToTime(totalMinutes) {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function getDayOfWeek(date) {
  return new Date(date).getDay();
}

export function formatDateKey(date) {
  const d = new Date(date);
  return d.toISOString().slice(0, 10);
}

export function addMinutes(date, minutes) {
  return new Date(new Date(date).getTime() + minutes * 60 * 1000);
}

export function rangesOverlap(startA, endA, startB, endB) {
  return startA < endB && startB < endA;
}
