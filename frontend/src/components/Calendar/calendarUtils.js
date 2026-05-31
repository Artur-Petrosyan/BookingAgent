export const HOURS = Array.from({ length: 12 }, (_, i) => i + 8);

export function startOfWeek(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

export function formatKey(d) {
  return d.toISOString().slice(0, 10);
}

export function getBookingBlocks(bookings, dateKey) {
  const blocks = [];
  for (const b of bookings) {
    for (const s of b.services || []) {
      const start = new Date(s.startAt);
      if (formatKey(start) !== dateKey) continue;
      blocks.push({
        id: b._id,
        booking: b,
        start,
        end: new Date(s.endAt),
        label: `${start.toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' })} — ${b.status}`,
      });
    }
  }
  return blocks;
}
