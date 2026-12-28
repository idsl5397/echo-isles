import '@fontsource/huninn';
import '@fontsource/noto-sans-tc/400.css';
import '@fontsource/fredoka/600.css';
import './style.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { idleSeconds, lines, panels, scenes, sounds, ui, type SceneId, type SoundId } from './content';
import { play, setSound, soundEnabled } from './sound';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;

// ---------- 場景起點（全部從 content.ts 的順序算出來） ----------
let total = 0;
const timeline = scenes.map((s) => {
  const start = total;
  total += s.length;
  return { ...s, start };
});
const startOf = (id: SceneId) => timeline.find((s) => s.id === id)!.start;
const lengthOf = (id: SceneId) => timeline.find((s) => s.id === id)!.length;
/** 導覽跳轉的落點：進到該幕一小段，轉場已完成 */
const anchor: Record<string, number> = {
  cottage: 0,
  room: startOf('room') + 0.4,
  map: startOf('map') + lengthOf('map') * 0.9,
};
const stops = timeline.filter((s) => !('hidden' in s));

// ---------- 日夜 ---------- 可用 ?time=day|dusk|night 覆寫
const hour = new Date().getHours();
root.dataset.time = new URLSearchParams(location.search).get('time') ?? (hour >= 6 && hour < 17 ? 'day' : hour >= 17 && hour < 19 ? 'dusk' : 'night');

// ---------- 靜態文字 ----------
$('.hero-tag').textContent = ui.tagline;
$('.hero-hint').textContent = `${ui.scrollHint} ↓`;
$('.map-card').textContent = ui.mapCard;
$('#atlas-open').textContent = ui.atlas;
$('#sound').textContent = ui.soundOff;
$('#panel-close').textContent = ui.close;
$('#rotate p').textContent = ui.rotate;

// ---------- 對話、提示 ----------
const box = $('.dialog-box');
const say = $('.say');
let talkTimer = 0;
const turn: Partial<Record<keyof typeof lines, number>> = {};

function talk(key: keyof typeof lines) {
  const i = turn[key] ?? 0;
  turn[key] = i + 1;
  say.textContent = lines[key][i % lines[key].length];
  box.hidden = false;
  clearTimeout(talkTimer);
  talkTimer = window.setTimeout(hush, 6000);
}
function hush() {
  // 使用者正在選取台詞時不收起
  if (getSelection()?.toString()) return void (talkTimer = window.setTimeout(hush, 3000));
  box.hidden = true;
}

const toast = $('.toast');
let toastTimer = 0;
function notify(text: string) {
  toast.textContent = text;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('show'), 2600);
}

// ---------- 聲音圖鑑 ----------
const KEY = 'echo-isles-atlas';
function readAtlas(): Set<SoundId> {
  try {
    return new Set(JSON.parse(localStorage.getItem(KEY) ?? '[]'));
  } catch {
    return new Set();
  }
}
const atlas = readAtlas();

function collect(id: SoundId) {
  play(id);
  if (atlas.has(id)) return;
  atlas.add(id);
  try {
    localStorage.setItem(KEY, JSON.stringify([...atlas]));
  } catch {
    /* 無痕模式存不了就只記在這次瀏覽 */
  }
  notify(ui.collected + sounds.find((s) => s.id === id)!.name);
}

// ---------- 面板 ----------
const panel = $<HTMLDialogElement>('#panel');
function el(tag: string, text = '', cls = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function openPanel(title: string, nodes: Node[]) {
  $('#panel-title').textContent = title;
  $('#panel-body').replaceChildren(...nodes);
  root.classList.add('locked');
  panel.showModal();
}
panel.addEventListener('close', () => root.classList.remove('locked'));

function showAtlas() {
  const list = el('ul', '', 'atlas');
  for (const s of sounds) {
    const got = atlas.has(s.id);
    const item = el('li');
    const name = el('span', got ? s.name : '？？？');
    name.append(el('small', got ? '★'.repeat(s.rarity) : `線索：${s.hint}`));
    item.append(el('span', s.no), name);
    if (got) {
      const replay = el('button', '播放', 'pill') as HTMLButtonElement;
      replay.setAttribute('aria-label', `播放${s.name}`);
      replay.onclick = () => (soundEnabled() ? play(s.id) : notify('先打開右上角的聲音'));
      item.append(replay);
    }
    list.append(item);
  }
  openPanel(`${ui.atlas}（${atlas.size}／${sounds.length}）`, [list]);
}

function showAbout() {
  const links = panels.about.links.map((l) => {
    const p = el('p');
    if (l.url) {
      const a = el('a', l.label) as HTMLAnchorElement;
      a.href = l.url;
      a.target = '_blank';
      a.rel = 'noopener';
      p.append(a);
    } else p.textContent = l.label;
    return p;
  });
  openPanel(panels.about.title, [...panels.about.body.map((t) => el('p', t)), ...links]);
}

function showPhoto() {
  const nodes: Node[] = panels.photo.body.map((t) => el('p', t));
  if (panels.photo.image) {
    const img = el('img') as HTMLImageElement;
    img.src = panels.photo.image;
    img.alt = panels.photo.body[panels.photo.body.length - 1];
    nodes.unshift(img);
  }
  openPanel(panels.photo.title, nodes);
}

// ---------- Ella 與物件 ----------
const outdoorImg = $<HTMLImageElement>('.outdoor .body img');
let outdoorTimer = 0;
function outdoorPose(name: 'squat' | 'surprised' | 'ears' | 'stare', ms = 2600) {
  outdoorImg.src = `img/ella-${name}.webp`;
  $('.outdoor').dataset.pose = name;
  clearTimeout(outdoorTimer);
  if (name !== 'squat') outdoorTimer = window.setTimeout(() => outdoorPose('squat'), ms);
}

const indoor = $('.indoor');
const fridge = $<HTMLButtonElement>('.fridge');
let atMap = false;
let asleep = false;
let idleTimer = 0;
const idle = Number(new URLSearchParams(location.search).get('idle')) || idleSeconds; // ?idle=3 方便測試

function indoorPose() {
  indoor.dataset.pose = atMap ? 'map' : fridge.getAttribute('aria-pressed') === 'true' ? 'block' : asleep ? 'sleep' : 'wave';
}
function setFridge(open: boolean) {
  fridge.setAttribute('aria-pressed', String(open));
  fridge.setAttribute('aria-label', open ? '關上冰箱' : '打開冰箱');
  indoorPose();
}
let current: SceneId = 'cottage';
function resetIdle() {
  clearTimeout(idleTimer);
  if (current === 'room')
    idleTimer = window.setTimeout(() => {
      if (panel.open) return resetIdle();
      asleep = true;
      setFridge(false);
      talk('sleeping');
    }, idle * 1000);
}
function wake() {
  asleep = false;
  indoorPose();
}

const actions: Record<string, () => void> = {
  hello: () => talk('hello'),
  popcorn: () => {
    collect('popcorn');
    outdoorPose('surprised', 3200);
    talk('popcorn');
    if (!reduced)
      gsap.timeline()
        .set('.popcorn', { opacity: 1, x: 0, y: 0, rotation: 0 })
        .to('.popcorn', { y: () => -$('.island').clientHeight * 0.2, x: () => $('.island').clientWidth * 0.11, rotation: 220, duration: 0.45, ease: 'power2.out' })
        .to('.popcorn', { opacity: 0, duration: 0.15 });
  },
  steps: () => {
    collect('steps');
    talk('steps');
  },
  ears: () => {
    outdoorPose('ears');
    talk('ears');
  },
  stare: () => {
    outdoorPose('stare');
    talk('stare');
  },
  roomHello: () => {
    if (asleep) {
      collect('snore');
      talk('sleeping');
      return;
    }
    talk(atMap ? 'map' : 'roomHello');
  },
  about: () => {
    wake();
    showAbout();
  },
  photo: () => {
    wake();
    showPhoto();
  },
  coffee: () => {
    wake();
    collect('coffee');
    talk('coffee');
  },
  fridge: () => {
    const open = fridge.getAttribute('aria-pressed') !== 'true';
    asleep = false;
    play('fridge');
    setFridge(open);
    if (open) talk('block');
    else {
      hush();
      $('.note').classList.add('show');
    }
  },
  research: () => showPanelResearch(),
};
const showPanelResearch = () => openPanel(panels.research.title, panels.research.body.map((t) => el('p', t)));

$('#stage').addEventListener('click', (e) => {
  const target = (e.target as Element).closest<HTMLElement>('[data-act]');
  if (!target) return;
  actions[target.dataset.act!]();
  resetIdle();
});
$('#atlas-open').onclick = showAtlas;
$('#sound').onclick = () => {
  setSound(!soundEnabled());
  $('#sound').textContent = soundEnabled() ? ui.soundOn : ui.soundOff;
  $('#sound').setAttribute('aria-pressed', String(soundEnabled()));
  play('click');
};
addEventListener('keydown', resetIdle);
addEventListener('pointerdown', resetIdle);

// ---------- 導覽 ----------
const dots = $('.dots');
const scrollMax = () => ScrollTrigger.maxScroll(window);
function goTo(id: string) {
  window.scrollTo({ top: (anchor[id] / total) * scrollMax(), behavior: reduced ? 'auto' : 'smooth' });
}
for (const s of stops) {
  const b = el('button') as HTMLButtonElement;
  b.setAttribute('aria-label', `前往：${s.label}`);
  b.dataset.id = s.id;
  b.onclick = () => goTo(s.id);
  dots.append(b);
}
const nextButton = $('#next');
const stopOf = (id: SceneId) => (id === 'door' ? 'cottage' : id);
nextButton.onclick = () => {
  const i = stops.findIndex((s) => s.id === stopOf(current));
  goTo(stops[(i + 1) % stops.length].id);
};

const portrait = matchMedia('(orientation: portrait)');

// ---------- 延後載入第 4 幕 ----------
let roomLoaded = false;
function loadRoom() {
  if (roomLoaded) return;
  roomLoaded = true;
  document.querySelectorAll<HTMLImageElement>('img[data-src]').forEach((img) => (img.src = img.dataset.src!));
}

// ---------- 場景狀態 ----------
function applyState(t: number) {
  if (t > 0.6) loadRoom();
  const scene = [...timeline].reverse().find((s) => t >= s.start - 1e-3)!;
  // 地圖姿勢在該幕走到一半時切換
  const map = t >= startOf('map') + lengthOf('map') * 0.35;
  if (map !== atMap) {
    atMap = map;
    asleep = false;
    setFridge(false);
    if (map) talk('map');
  }
  if (scene.id !== current) {
    current = scene.id;
    hush();
    asleep = false;
    setFridge(false);
    resetIdle();
  }
  $('#cottage').classList.toggle('off', t >= startOf('room'));
  $('#room').classList.toggle('off', t < startOf('door'));
  const stop = stopOf(current);
  dots.querySelectorAll('button').forEach((b) => (b.dataset.id === stop ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
  nextButton.textContent = stop === stops[stops.length - 1].id ? ui.restart : `${ui.next} →`;
}

// ---------- 手機直式：房間左右平移 ----------
const pan = { at: 0 }; // 0 = 看書桌，1 = 看冰箱
function applyPan() {
  const w = $('.house').clientWidth;
  const at = reduced ? Math.round(pan.at) : pan.at; // 減少動態：只切兩個定點
  root.style.setProperty('--pan', portrait.matches ? `${w * (0.17 - 0.34 * at)}px` : '0px');
}

// ---------- 時間軸 ----------
$('#scroll-space').style.height = `calc(${total} * 100lvh + 100lvh)`;

const tl = gsap.timeline({
  defaults: { ease: 'none' },
  scrollTrigger: {
    trigger: '#scroll-space',
    start: 'top top',
    end: 'bottom bottom',
    scrub: reduced ? true : 0.4,
    invalidateOnRefresh: true,
    onRefresh: () => applyPan(),
  },
  onUpdate: () => applyState(tl.time()),
});

const cottage = startOf('cottage');
const door = startOf('door');
const room = startOf('room');
const map = startOf('map');

tl.to('.hero', { autoAlpha: 0, duration: 0.5 }, cottage + 0.2);

if (!reduced) {
  // 遠、中、近三層速度不同；鏡頭往門口推
  tl.to('.far', { yPercent: -4, duration: 2 }, cottage)
    .to('.mid', { yPercent: -7, duration: 2 }, cottage)
    .to('.near', { yPercent: -14, duration: 2 }, cottage)
    .to('#cottage .camera', { scale: 1.08, duration: 2, transformOrigin: portrait.matches ? '50% 51%' : '50% 54%' }, cottage)
    .to('#cottage .camera', { scale: 4.2, duration: lengthOf('door'), ease: 'power2.in' }, door)
    .to('.near', { yPercent: 30, duration: lengthOf('door') }, door)
    .fromTo('#room .camera', { scale: 1.25 }, { scale: 1, duration: 0.7, immediateRender: false }, room - 0.25)
    .to('#room .camera', { scale: 0.72, duration: lengthOf('map') * 0.7 }, map + 0.2);
}
tl.fromTo('#room', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, room - 0.25)
  .set('#cottage', { autoAlpha: 0 }, room + 0.16)
  .to(pan, { at: 1, duration: 1.6, onUpdate: applyPan }, room + 0.8)
  .to(pan, { at: 0.55, duration: 0.6, onUpdate: applyPan }, map)
  .fromTo('.map-card', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 }, map + 0.6)
  .set({}, {}, total); // 讓時間軸長度等於場景總長

// 鍵盤聚焦到房間物件時，手機直式要把它平移進畫面
document.querySelectorAll<HTMLElement>('.house button').forEach((b) =>
  b.addEventListener('focus', () => {
    if (!portrait.matches || !b.matches(':focus-visible')) return;
    pan.at = b.offsetLeft > $('.house').clientWidth / 2 ? 1 : 0;
    applyPan();
  }),
);

// ---------- 游標／手指光暈 ----------
const glow = $('.glow');
let glowTimer = 0;
function moveGlow(e: PointerEvent) {
  const r = $('#stage').getBoundingClientRect();
  glow.style.transform = `translate(${e.clientX - r.left}px, ${e.clientY - r.top}px)`;
  glow.style.opacity = '1';
  clearTimeout(glowTimer);
  if (e.pointerType !== 'mouse') glowTimer = window.setTimeout(() => (glow.style.opacity = '0'), 900);
}
addEventListener('pointermove', moveGlow, { passive: true });
addEventListener('pointerdown', moveGlow, { passive: true });
root.addEventListener('pointerleave', () => (glow.style.opacity = '0'));

// ---------- 防止點兩下放大（雙指縮放保留） ----------
document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });

// ---------- 手機橫放：轉回直向時停在原本進度 ----------
const rotated = matchMedia('(orientation: landscape) and (pointer: coarse) and (max-height: 500px)');
let kept = 0;
addEventListener('scroll', () => {
  if (!rotated.matches) kept = window.scrollY / (scrollMax() || 1);
}, { passive: true });
rotated.addEventListener('change', (e) => {
  $('#stage').inert = e.matches;
  if (!e.matches)
    requestAnimationFrame(() => {
      ScrollTrigger.refresh();
      window.scrollTo(0, kept * scrollMax());
    });
});

indoorPose();
applyState(0);
applyPan();
