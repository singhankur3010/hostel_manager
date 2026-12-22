const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// '2026-06-14' or '2026-06' -> 'Jun 2026'
export function formatMonth(value) {
  if (!value) return '—';
  const [y, m] = String(value).slice(0, 7).split('-');
  return `${MONTHS[Number(m) - 1]} ${y}`;
}

// '2026-06-14' -> '14 Jun 2026'
export function formatDate(value) {
  if (!value) return '—';
  const [y, m, d] = String(value).slice(0, 10).split('-');
  return `${Number(d)} ${MONTHS[Number(m) - 1]} ${y}`;
}

// Calendar months touched by a stay, counting both the first and last month.
export function monthsStayed(from, to) {
  const [fy, fm] = String(from).slice(0, 7).split('-').map(Number);
  const [ty, tm] = String(to).slice(0, 7).split('-').map(Number);
  return (ty - fy) * 12 + (tm - fm) + 1;
}

export const todayString = () => new Date().toISOString().slice(0, 10);
