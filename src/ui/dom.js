export const $ = (id) => document.getElementById(id);

const pad = (n) => String(n).padStart(2, '0');
/** ms -> valor para <input type="datetime-local"> en la hora local del navegador. */
export function toLocalInputValue(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
export const formatShort = (ms) =>
  ms == null ? '—' : new Date(ms).toLocaleString('es-MX', { weekday: 'short', hour: '2-digit', minute: '2-digit' });
export const formatLong = (ms) => new Date(ms).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });

let toastTimer;
export function toast(message) {
  const el = $('toast');
  el.textContent = message;
  el.style.opacity = 1;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.style.opacity = 0), 2600);
}
