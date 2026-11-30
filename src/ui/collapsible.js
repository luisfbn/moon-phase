// Botones –/+ que colapsan un panel (se recuerda entre visitas).
import { storage } from '../storage.js';

export function setupCollapsibles() {
  document.querySelectorAll('.colBtn').forEach((btn) => {
    const card = document.getElementById(btn.dataset.col);
    const key = `moon.col.${btn.dataset.col}`;
    const set = (collapsed) => {
      card.classList.toggle('collapsed', collapsed);
      btn.textContent = collapsed ? '+' : '–';
      storage.set(key, collapsed);
    };
    set(storage.get(key, false) === true);
    btn.addEventListener('click', () => set(!card.classList.contains('collapsed')));
  });
}
