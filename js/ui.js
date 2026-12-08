// DOM interface: stop list, info panel, controls, timeline, credits.
import { t, lang, onLang } from './i18n.js';
import { STOPS_VI, TIMELINE_VI } from './text-vi.js';

const $ = (id) => document.getElementById(id);

// A stop's text in the current language. English keeps the Vietnamese name as
// the title; Vietnamese gets its own subtitle, province label and glossary.
function local(s) {
  return lang === 'vi' ? { ...s, ...STOPS_VI[s.id] } : { ...s, sub: s.en };
}

export function createUI({ stops, timeline, onJump, onCruise, onSpeed, onSound, onRestart }) {
  const nav = $('stops');
  stops.forEach((s, i) => {
    const b = document.createElement('button');
    b.innerHTML = `<span class="n">${i + 1}</span><span class="label" lang="vi" translate="no">${s.vi}</span>`;
    b.addEventListener('click', () => onJump(i));
    nav.appendChild(b);
  });
  const navBtns = [...nav.children];
  function relabel() {
    navBtns.forEach((b, i) => { b.title = `${stops[i].vi}: ${local(stops[i]).sub}`; });
    const tl = lang === 'vi' ? TIMELINE_VI : timeline;
    $('timeline-list').innerHTML = tl.map(([y, h, d]) => `<li><span class="yr">${y}</span><b>${h}</b>${d}</li>`).join('');
    $('btn-cruise').textContent = cruising ? t('pause') : t('cruise');
    $('btn-sound').textContent = t('sound', sound);
    $('panel-close').title = $('panel').classList.contains('collapsed') ? t('expand') : t('collapse');
    if (!$('start').disabled) $('start').textContent = t('begin');
    const s = shown; shown = -2; if (s >= -1) api.showStop(s);
  }
  let cruising = false, sound = false, shown = -1;
  $('btn-timeline').onclick = () => $('timeline').classList.toggle('hidden');
  $('timeline-close').onclick = () => $('timeline').classList.add('hidden');
  $('btn-credits').onclick = () => $('credits').classList.remove('hidden');
  $('credits-close').onclick = () => $('credits').classList.add('hidden');
  $('btn-hide').onclick = () => toggleUI(false);
  $('show-ui').onclick = () => toggleUI(true);
  $('btn-cruise').onclick = () => onCruise();
  $('btn-prev').onclick = () => onJump('prev');
  $('btn-next').onclick = () => onJump('next');
  const speeds = [1, 2, 4]; let si = 0;
  $('btn-speed').onclick = () => { si = (si + 1) % speeds.length; $('btn-speed').textContent = speeds[si] + '×'; onSpeed(speeds[si]); };
  $('btn-sound').onclick = () => { sound = !sound; $('btn-sound').textContent = t('sound', sound); $('btn-sound').setAttribute('aria-pressed', sound); onSound(sound); };
  const setCollapsed = (c) => { $('panel').classList.toggle('collapsed', c); $('panel-close').textContent = c ? '+' : '–'; $('panel-close').title = c ? t('expand') : t('collapse'); $('p-head').setAttribute('aria-expanded', !c); };
  const narrow = matchMedia('(max-width: 820px), (max-height: 500px)');
  setCollapsed(narrow.matches);
  $('panel-close').onclick = () => setCollapsed(!$('panel').classList.contains('collapsed'));
  $('p-head').onclick = () => setCollapsed(!$('panel').classList.contains('collapsed'));
  $('finale-close').onclick = () => $('finale').classList.add('hidden');
  $('finale-restart').onclick = () => { $('finale').classList.add('hidden'); onRestart(); };

  function toggleUI(show) { $('ui').classList.toggle('hidden', !show); $('show-ui').classList.toggle('hidden', show); }

  const api = {
    toggleUI,
    isUIShown: () => !$('ui').classList.contains('hidden'),
    setCruising(on) { cruising = on; $('btn-cruise').textContent = on ? t('pause') : t('cruise'); },
    setProgress(p) { $('progress-fill').style.width = (p * 100).toFixed(1) + '%'; },
    setVisited(i) { navBtns.forEach((b, j) => b.classList.toggle('visited', j <= i)); },
    showStop(i) {
      if (i === shown) return;
      shown = i;
      navBtns.forEach((b, j) => b.classList.toggle('active', j === i));
      if (i >= 0 && nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: navBtns[i].offsetLeft - 8, behavior: 'smooth' });
      const panel = $('panel');
      if (i < 0) { panel.classList.remove('open'); return; }
      const s = local(stops[i]);
      $('p-num').textContent = t('stopOf', i + 1, stops.length);
      $('p-vi').textContent = s.vi;
      $('p-en').textContent = s.sub;
      $('p-prov').textContent = s.province;
      $('p-hist').textContent = s.history;
      $('p-life').textContent = s.life;
      $('p-know').textContent = s.know;
      $('p-words').classList.toggle('gloss', lang === 'vi');
      $('p-words').innerHTML = s.words.map(([v, e]) => `<li><b lang="vi" translate="no">${v}</b> ${lang === 'vi' ? '– ' : ''}${e}</li>`).join('');
      panel.querySelector('.panel-inner').scrollTop = 0;
      panel.classList.add('open');
    },
    setBetween(text) { const b = $('between'); b.textContent = text || ''; b.classList.toggle('hidden', !text); },
    showFinale() { $('finale').classList.remove('hidden'); },
    fade(on) { $('fade').classList.toggle('on', on); },
    loading(p, text) { $('loading-bar').style.width = (p * 100).toFixed(0) + '%'; if (text) $('loading-text').textContent = text; },
    failed(text) { $('loading-text').textContent = text; $('start').textContent = t('unavailable'); },
    ready(onStart) {
      $('start').disabled = false; $('start').textContent = t('begin');
      $('loading-text').textContent = t('ready');
      $('start').onclick = () => { $('intro').classList.add('hidden'); $('ui').classList.remove('hidden'); onStart(); };
    },
    credits(list) { $('credit-list').innerHTML = list.map((c) => `<li>${c}</li>`).join(''); },
  };
  relabel();
  onLang(relabel);
  return api;
}

// Soft river ambience: filtered brown noise with a slow swell. Off by default.
export function createAudio() {
  let ctx = null, gain = null;
  return (on) => {
    if (on && !ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const len = ctx.sampleRate * 4, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520;
      gain = ctx.createGain(); gain.gain.value = 0;
      const lfo = ctx.createOscillator(), lfoGain = ctx.createGain(); lfo.frequency.value = 0.12; lfoGain.gain.value = 0.05;
      lfo.connect(lfoGain).connect(gain.gain);
      src.connect(lp).connect(gain).connect(ctx.destination);
      src.start(); lfo.start();
    }
    if (!ctx) return;
    if (on) ctx.resume();
    gain.gain.setTargetAtTime(on ? 0.22 : 0, ctx.currentTime, 0.5);
  };
}
