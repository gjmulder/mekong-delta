// Schematic map of the Mekong Delta with the real positions of the stops.
import { t } from './i18n.js';
// Coordinates are approximate (lat, lon) and drawn for orientation only.
const LON0 = 104.4, LAT0 = 11.15, K = 100;
const P = ([lat, lon]) => [((lon - LON0) * K).toFixed(1), ((LAT0 - lat) * K).toFixed(1)];
const path = (pts) => 'M' + pts.map((p) => P(p).join(',')).join(' L');

const COAST = [[10.38, 104.48], [10.01, 105.08], [9.6, 104.85], [9.2, 104.8], [8.6, 104.72], [8.75, 105.1], [9.05, 105.5], [9.25, 105.85],
  [9.5, 106.2], [9.7, 106.45], [9.95, 106.62], [10.25, 106.78], [10.4, 106.78], [10.42, 106.95], [10.35, 107.08]];
const LAND = [...COAST, [11.15, 107.1], [11.15, 104.4], [10.45, 104.4]];
const BORDER = [[10.42, 104.45], [10.62, 104.8], [10.95, 105.05], [10.96, 105.3], [10.9, 105.6], [10.95, 105.85], [11.15, 106.1]];
const TIEN = [[11.12, 105.2], [10.8, 105.24], [10.6, 105.42], [10.45, 105.63], [10.3, 105.77], [10.26, 105.97], [10.34, 106.03], [10.35, 106.36], [10.27, 106.7], [10.25, 106.78]];
const HAU = [[11.12, 105.02], [10.7, 105.12], [10.38, 105.44], [10.03, 105.79], [9.85, 105.97], [9.65, 106.15], [9.53, 106.28]];
const BRANCHES = [
  [[10.26, 105.97], [10.05, 106.25], [9.85, 106.58]],          // Cổ Chiên
  [[10.3, 106.15], [10.12, 106.45], [10.0, 106.68]],            // Hàm Luông
  [[10.35, 106.36], [10.25, 106.55], [10.15, 106.72]],          // Ba Lai (closed)
];

export function createMinimap(el, stops, onPick) {
  const dots = stops.map((s, i) => {
    const [x, y] = P(s.geo);
    return `<g class="mm-stop" data-i="${i}" style="cursor:pointer"><circle cx="${x}" cy="${y}" r="5" fill="#1a1e1a" stroke="#e8b84a" stroke-width="1.5"/><text x="${x}" y="${(+y + 3).toFixed(1)}" text-anchor="middle" font-size="7" fill="#f6efe2" font-weight="700">${i + 1}</text></g>`;
  }).join('');
  el.innerHTML = `
<svg viewBox="15 -5 270 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${t('mapAria')}">
  <rect x="0" y="-10" width="300" height="280" fill="#173238"/>
  <path d="${path(LAND)} Z" fill="#3c4a2c"/>
  <path d="${path(BORDER)}" fill="none" stroke="#e8b84a" stroke-width="1" stroke-dasharray="3 3" opacity="0.7"/>
  ${BRANCHES.map((b) => `<path d="${path(b)}" fill="none" stroke="#8fb5b8" stroke-width="1.2" opacity="0.8"/>`).join('')}
  <path d="${path(TIEN)}" fill="none" stroke="#9fcfd2" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${path(HAU)}" fill="none" stroke="#9fcfd2" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
  <text x="${P([11.08, 104.6])[0]}" y="${P([11.08, 104.6])[1]}" font-size="8" fill="#cbbfa8" letter-spacing="1">CAMPUCHIA</text>
  <text x="${P([10.62, 105.75])[0]}" y="${P([10.62, 105.75])[1]}" font-size="8" fill="#cbbfa8" letter-spacing="1">VIỆT NAM</text>
  <text x="${P([9.3, 106.45])[0]}" y="${P([9.3, 106.45])[1]}" font-size="8" fill="#9fcfd2" font-style="italic">Biển Đông</text>
  <text x="${P([9.8, 104.45])[0]}" y="${P([9.8, 104.45])[1]}" font-size="7" fill="#9fcfd2" font-style="italic">Vịnh Thái Lan</text>
  <text x="${P([10.62, 105.36])[0]}" y="${P([10.62, 105.36])[1]}" font-size="6.5" fill="#cfe7e8" transform="rotate(-50 ${P([10.62, 105.36]).join(' ')})">S. Tiền</text>
  <text x="${P([10.25, 105.36])[0]}" y="${P([10.25, 105.36])[1]}" font-size="6.5" fill="#cfe7e8" transform="rotate(-45 ${P([10.25, 105.36]).join(' ')})">S. Hậu</text>
  ${dots}
  <circle id="mm-boat" r="4" fill="#c8283a" stroke="#fff" stroke-width="1.2"/>
</svg>`;
  el.querySelectorAll('.mm-stop').forEach((g) => g.addEventListener('click', () => onPick(+g.dataset.i)));
  const boat = el.querySelector('#mm-boat');
  const circles = [...el.querySelectorAll('.mm-stop circle')];
  return {
    // i: index of the stop just passed, t: 0..1 progress to the next
    update(i, t, active) {
      const a = stops[Math.max(0, i)].geo, b = stops[Math.min(stops.length - 1, i + 1)].geo;
      const k = i < 0 ? 0 : t;
      const [x, y] = P([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
      boat.setAttribute('cx', x); boat.setAttribute('cy', y);
      circles.forEach((c, j) => c.setAttribute('fill', j === active ? '#e8b84a' : '#1a1e1a'));
    },
  };
}
