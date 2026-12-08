// Interface language. Vietnamese is the default; English is one click away.
// index.html carries the Vietnamese text so a slow connection shows it before
// any script runs. This module loads early (its own <script> tag) and swaps in
// English when ?lang=en or a saved choice asks for it.

export const LANGS = ['vi', 'en'];

const S = {
  vi: {
    docTitle: 'Cửu Long — Hành trình xuôi dòng Mê Kông',
    docDesc: 'Hành trình 3D xuôi dòng Mê Kông từ biên giới Campuchia ra Biển Đông: bè cá, làng hoa, chợ nổi, lò gạch, lò kẹo dừa và lịch sử đồng bằng sông Cửu Long.',
    canvasAria: 'Không gian 3D sông Mê Kông',
    introEyebrow: 'Hành trình 3D qua đồng bằng sông Cửu Long',
    introSpan: '· Xuôi dòng Mê Kông',
    introP: 'Theo con thuyền từ biên giới Campuchia ra tới Biển Đông, qua chín địa danh nơi dòng sông đã góp phần làm nên lịch sử Việt Nam và đến nay vẫn định hình đời sống thường nhật: bè cá và làng Chăm, phế tích một thương cảng hai nghìn năm tuổi, làng hoa, chợ nổi, lò gạch, lò kẹo dừa và những cửa sông.',
    introNote: 'Sông Mê Kông không chạm tới biên giới Việt – Lào. Từ Lào, sông chảy qua Campuchia rồi vào Việt Nam tại Vĩnh Xương – nơi hành trình này bắt đầu. Dòng sông ở đây được cách điệu thành một dòng chảy duy nhất; bản đồ nhỏ ở góc màn hình cho biết vị trí thật của từng chặng.',
    keys: '<li><b>Xuôi dòng</b> để thuyền khởi hành; thuyền sẽ dừng lại ở từng chặng.</li>'
      + '<li><b>Cuộn chuột</b> hoặc <kbd>↑</kbd><kbd>↓</kbd> để di chuyển dọc dòng sông.</li>'
      + '<li><b>Kéo</b> để nhìn quanh. <kbd>←</kbd><kbd>→</kbd> hoặc ⏮ ⏭ để chuyển chặng.</li>'
      + '<li class="touch-only">Trên điện thoại, chạm vào tên chặng để đọc câu chuyện.</li>',
    loading: 'Đang tải…', begin: 'Bắt đầu hành trình', ready: 'Sẵn sàng.', unavailable: 'Không khả dụng',
    noWebgl: 'Trình duyệt này không hỗ trợ WebGL.',
    buildFail: (m) => 'Đã xảy ra lỗi khi dựng dòng sông: ' + m,
    ldRiver: 'Lần theo dòng sông…', ldDelta: 'Bồi đắp đồng bằng từ phù sa…',
    ldVillages: 'Dựng làng mạc, chợ nổi và đình chùa…', ldPalms: 'Trồng những hàng dừa…', ldBoat: 'Chuẩn bị ghe…',
    brandSmall: 'Hành trình Mê Kông',
    timeline: 'Dòng thời gian', timelineTitle: 'Lịch sử đồng bằng',
    sound: (on) => 'Âm thanh: ' + (on ? 'bật' : 'tắt'), soundTitle: 'Tiếng sông nước',
    credits: 'Ghi công', hideUI: 'Ẩn giao diện', hideTitle: 'Ẩn giao diện (H)', showUI: 'Hiện giao diện',
    stopsAria: 'Các chặng', collapse: 'Thu gọn', expand: 'Mở rộng',
    history: 'Lịch sử', life: 'Đời sống trên sông', know: 'Có thể bạn chưa biết', words: 'Tiếng miền Tây',
    prev: 'Chặng trước', next: 'Chặng sau', speedTitle: 'Tốc độ',
    cruise: '▶ Xuôi dòng', pause: '❚❚ Tạm dừng', cruiseTitle: 'Xuôi dòng (phím cách)',
    timelineHead: 'Đồng bằng qua các thời kỳ',
    creditsH: 'Ghi công',
    creditsP: 'Chất liệu bề mặt cho đất và công trình, cùng các mô hình bình gốm, nải chuối và cây dương xỉ, lấy từ <a href="https://polyhaven.com" target="_blank" rel="noopener">Poly Haven</a> theo giấy phép CC0. Đồ họa dựng bằng <a href="https://threejs.org" target="_blank" rel="noopener">three.js</a> (giấy phép MIT). Mọi chi tiết đặc trưng của Mê Kông – ghe thuyền, con người, nhà cửa, đình chùa, lò gạch, hàng dừa và chính dòng sông – đều được lập trình riêng cho dự án này.',
    creditsNote: 'Thông tin được tổng hợp từ các nguồn đã công bố và trình bày giản lược. Tên tỉnh, thành theo đợt sắp xếp đơn vị hành chính năm 2025. Danh sách đầy đủ tài nguyên: tệp CREDITS.md trong kho mã nguồn.',
    close: 'Đóng',
    finaleEyebrow: 'Biển Đông', finaleH: 'Cuối hành trình',
    finaleP: 'Từ Vĩnh Xương, dòng sông đã đưa bạn qua bè cá và làng Chăm, một thương cảng cổ, những giàn hoa, chợ nổi, lò gạch, miệt vườn, tiếng đờn trên cù lao và những rặng dừa, để rồi ra tới biển. Mỗi cánh đồng bạn vừa đi qua đều được bồi đắp từ phù sa của dòng sông này.',
    finaleStay: 'Ở lại ngắm hoàng hôn', finaleRestart: 'Đi lại từ đầu',
    stopOf: (i, n) => `Chặng ${i} / ${n}`,
    nextStop: (name) => `Chặng tới: ${name}`,
    mapAria: 'Bản đồ đồng bằng sông Cửu Long',
    langShort: 'EN', langLong: 'English', langTitle: 'Switch to English',
  },
  en: {
    docTitle: 'Cửu Long — A journey down the Mekong through Vietnam',
    docDesc: 'A 3D journey down the Mekong River from the Cambodian border to the East Sea: floating markets, fish rafts, flower villages, brick kilns, coconut workshops and the history of the delta.',
    canvasAria: '3D view of the Mekong River',
    introEyebrow: 'A journey down the Mekong through Vietnam',
    introSpan: '· the Nine Dragons',
    introP: 'Travel by boat from the Cambodian border to the East Sea, past nine places where the river has shaped Vietnamese history and still shapes daily life: fish rafts and Cham villages, the ruins of a 2,000-year-old port, flower villages, the floating market, brick kilns, coconut workshops and the river mouths.',
    introNote: 'The Mekong does not touch the Vietnam–Laos border. It flows from Laos through Cambodia and enters Vietnam at Vĩnh Xương, where this journey begins. The river in this scene is one stylised channel; the map in the corner shows where each stop really is.',
    keys: '<li><b>Cruise</b> starts the boat; it pauses at each stop.</li>'
      + '<li><b>Scroll</b> or <kbd>↑</kbd><kbd>↓</kbd> to move along the river.</li>'
      + '<li><b>Drag</b> to look around. <kbd>←</kbd><kbd>→</kbd> or ⏮ ⏭ jump between stops.</li>'
      + '<li class="touch-only">On a phone, tap a stop\'s name to open its story.</li>',
    loading: 'Loading…', begin: 'Begin the journey', ready: 'Ready.', unavailable: 'Unavailable',
    noWebgl: 'WebGL is not available in this browser.',
    buildFail: (m) => 'Something went wrong while building the river: ' + m,
    ldRiver: 'Tracing the river…', ldDelta: 'Raising the delta from the silt…',
    ldVillages: 'Building villages, markets and temples…', ldPalms: 'Planting coconut palms…', ldBoat: 'Preparing the boat…',
    brandSmall: 'Mekong journey',
    timeline: 'Timeline', timelineTitle: 'History timeline',
    sound: (on) => 'Sound: ' + (on ? 'on' : 'off'), soundTitle: 'River sound',
    credits: 'Credits', hideUI: 'Hide UI', hideTitle: 'Hide the interface (H)', showUI: 'Show UI',
    stopsAria: 'Stops', collapse: 'Collapse', expand: 'Expand',
    history: 'History', life: 'Life on the river', know: 'Did you know?', words: 'Words',
    prev: 'Previous stop', next: 'Next stop', speedTitle: 'Cruise speed',
    cruise: '▶ Cruise', pause: '❚❚ Pause', cruiseTitle: 'Cruise (Space)',
    timelineHead: 'The delta through time',
    creditsH: 'Credits',
    creditsP: 'Ground and building textures and the vase, banana and fern models are from <a href="https://polyhaven.com" target="_blank" rel="noopener">Poly Haven</a>, released under CC0. Rendering by <a href="https://threejs.org" target="_blank" rel="noopener">three.js</a> (MIT). Everything specific to the Mekong (boats, people, houses, temples, kilns, palms, the river itself) is built in code for this project.',
    creditsNote: 'Facts are drawn from published sources and simplified for the page. Province names follow the 2025 merger of Vietnam\'s provinces. Full list of assets: CREDITS.md in the repository.',
    close: 'Close',
    finaleEyebrow: 'Biển Đông · the East Sea', finaleH: 'Journey\'s end',
    finaleP: 'From Vĩnh Xương the river has carried you past fish rafts and Cham villages, an ancient port, flower racks, the floating market, brick kilns, orchards, island music and coconut groves, to the sea. The silt it brings built every field you passed.',
    finaleStay: 'Stay and watch the sunset', finaleRestart: 'Start again',
    stopOf: (i, n) => `Stop ${i} of ${n}`,
    nextStop: (name) => `Next: ${name}`,
    mapAria: 'Map of the Mekong Delta',
    langShort: 'VI', langLong: 'Tiếng Việt', langTitle: 'Chuyển sang tiếng Việt',
  },
};

function pick() {
  const q = new URLSearchParams(location.search).get('lang');
  if (LANGS.includes(q)) return q;
  try { const s = localStorage.getItem('lang'); if (LANGS.includes(s)) return s; } catch (e) { /* storage blocked */ }
  return 'vi';
}

export let lang = pick();
const listeners = [];

export function t(key, ...args) {
  const v = S[lang][key] ?? S.en[key] ?? key;
  return typeof v === 'function' ? v(...args) : v;
}

export function onLang(fn) { listeners.push(fn); }

export function setLang(l) {
  if (!LANGS.includes(l) || l === lang) return;
  lang = l;
  try { localStorage.setItem('lang', l); } catch (e) { /* storage blocked */ }
  applyStatic();
  listeners.forEach((fn) => fn(l));
}

// Fill every element marked with data-i18n (text), data-i18n-html (markup),
// data-i18n-title and data-i18n-aria from the current language.
export function applyStatic() {
  document.documentElement.lang = lang;
  document.title = t('docTitle');
  document.querySelector('meta[name="description"]')?.setAttribute('content', t('docDesc'));
  document.querySelectorAll('[data-i18n]').forEach((e) => { e.textContent = t(e.dataset.i18n); });
  document.querySelectorAll('[data-i18n-html]').forEach((e) => { e.innerHTML = t(e.dataset.i18nHtml); });
  document.querySelectorAll('[data-i18n-title]').forEach((e) => { e.title = t(e.dataset.i18nTitle); });
  document.querySelectorAll('[data-i18n-aria]').forEach((e) => { e.setAttribute('aria-label', t(e.dataset.i18nAria)); });
  document.querySelectorAll('.lang-toggle').forEach((b) => {
    b.textContent = b.classList.contains('short') ? t('langShort') : t('langLong');
    b.title = t('langTitle');
    b.lang = lang === 'vi' ? 'en' : 'vi';
  });
}

// ?notranslate stops the browser's machine translation, for checking the real text.
if (new URLSearchParams(location.search).has('notranslate')) document.documentElement.setAttribute('translate', 'no');
applyStatic();
document.querySelectorAll('.lang-toggle').forEach((b) => b.addEventListener('click', () => setLang(lang === 'vi' ? 'en' : 'vi')));
