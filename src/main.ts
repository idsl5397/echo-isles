import '@fontsource/huninn';
import '@fontsource/noto-sans-tc/400.css';
import '@fontsource/fredoka/600.css';
import './style.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { idleSeconds, isles, lines, opening, panels, scenes, sounds, ui, type SceneId, type SoundId } from './content';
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
  intro: 0,
  flight: startOf('flight') + 0.3,
  cottage: startOf('cottage') + 0.05,
  room: startOf('room') + 0.4,
  map: startOf('map') + lengthOf('map') * 0.7,
  isles: startOf('isles') + lengthOf('isles') * 0.8,
};
const stops = timeline.filter((s) => !('hidden' in s));

// ---------- 日夜 ---------- 可用 ?time=day|dusk|night 覆寫
const hour = new Date().getHours();
root.dataset.time = new URLSearchParams(location.search).get('time') ?? (hour >= 6 && hour < 17 ? 'day' : hour >= 17 && hour < 19 ? 'dusk' : 'night');

// ---------- 靜態文字 ----------
$('.hero-tag').textContent = ui.tagline;
$('.hero-hint').textContent = `${ui.scrollHint} ↓`;
$('.headphones').textContent = ui.headphones;
$('[data-act=withSound]').textContent = ui.withSound;
$('[data-act=quiet]').textContent = ui.quiet;
$('.map-hint').textContent = ui.mapHint;
$('#explore').textContent = ui.explore;
$('#zoom-in').setAttribute('aria-label', ui.zoomIn);
$('#zoom-out').setAttribute('aria-label', ui.zoomOut);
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
  stopOpening();
  const i = turn[key] ?? 0;
  turn[key] = i + 1;
  show(lines[key][i % lines[key].length]);
}
function show(text: string) {
  say.textContent = text;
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

function linkNodes() {
  return panels.about.links.map((l) => {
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
}
function showAbout() {
  openPanel(panels.about.title, [...panels.about.body.map((t) => el('p', t)), ...linkNodes()]);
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

// ---------- 第 1 幕：開場 ----------
let openingTimers: number[] = [];
function stopOpening() {
  openingTimers.forEach(clearTimeout);
  openingTimers = [];
}
function setAudio(on: boolean) {
  setSound(on);
  $('#sound').textContent = on ? ui.soundOn : ui.soundOff;
  $('#sound').setAttribute('aria-pressed', String(on));
}
function begin(withSound: boolean) {
  stopOpening();
  setAudio(withSound);
  play('click');
  $('#intro').classList.add('recording');
  opening.forEach((text, i) => openingTimers.push(window.setTimeout(() => show(text), i * 1100)));
  openingTimers.push(window.setTimeout(() => goTo('flight'), opening.length * 1100 + 400));
}

// ---------- 第 5 幕：群島地圖 ----------
const viewport = $('.viewport');
const world = $('.world');
const view = { x: 0, y: 0, k: 1 };
let exploring = false;
function applyView() {
  view.k = Math.min(3, Math.max(1, view.k));
  // 放大多少，就能往外拖多少；沒放大時保留一點可拖的餘裕
  const lx = Math.max(0, (world.offsetWidth * view.k - viewport.clientWidth) / 2) + 40;
  const ly = Math.max(0, (world.offsetHeight * view.k - viewport.clientHeight) / 2) + 40;
  view.x = Math.min(lx, Math.max(-lx, view.x));
  view.y = Math.min(ly, Math.max(-ly, view.y));
  world.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.k})`;
}
function zoom(factor: number, cx = 0, cy = 0) {
  const k = Math.min(3, Math.max(1, view.k * factor));
  const r = k / view.k;
  view.x = cx - (cx - view.x) * r;
  view.y = cy - (cy - view.y) * r;
  view.k = k;
  applyView();
}
function setExploring(on: boolean) {
  if (on === exploring) return;
  exploring = on;
  $('#stage').classList.toggle('exploring', on);
  root.classList.toggle('exploring', on);
  $('#explore').textContent = on ? ui.leave : ui.explore;
  if (!on) Object.assign(view, { x: 0, y: 0, k: 1 });
  applyView();
  if (on) hush();
}

for (const isle of isles) {
  const b = el('button', '', `isle isle-${isle.id}`) as HTMLButtonElement;
  b.style.left = `${isle.x}%`;
  b.style.top = `${isle.y}%`;
  const img = el('img') as HTMLImageElement;
  img.dataset.map = `img/${isle.img}.webp`;
  img.alt = '';
  b.append(img, el('span', isle.name));
  b.setAttribute('aria-label', `${isle.name}：${isle.role}`);
  b.onclick = () => openIsle(isle);
  b.onfocus = () => {
    if (!exploring || !b.matches(':focus-visible')) return;
    view.x = (world.offsetWidth / 2 - b.offsetLeft) * view.k;
    view.y = (world.offsetHeight / 2 - b.offsetTop) * view.k;
    applyView();
  };
  world.append(b);
}
function openIsle(isle: (typeof isles)[number]) {
  if (isle.id === 'cottage') return goTo('cottage');
  if (isle.id === 'post') return openPanel(isle.name, [el('p', isle.role), ...linkNodes()]);
  openPanel(isle.name, [el('p', isle.role), el('p', isle.teaser), el('p', ui.unexplored, 'tag')]);
}

const pointers = new Map<number, { x: number; y: number }>();
let dragged = 0;
viewport.addEventListener('pointerdown', (e) => {
  if (!exploring) return;
  if (!pointers.size) dragged = 0;
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
});
addEventListener('pointermove', (e) => {
  const last = pointers.get(e.pointerId);
  if (!last) return;
  const before = [...pointers.values()].map((p) => ({ ...p }));
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  const after = [...pointers.values()];
  dragged += Math.hypot(e.clientX - last.x, e.clientY - last.y);
  if (after.length === 1) {
    view.x += e.clientX - last.x;
    view.y += e.clientY - last.y;
    applyView();
  } else {
    const span = (p: { x: number; y: number }[]) => Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1;
    const r = viewport.getBoundingClientRect();
    zoom(span(after) / span(before), (after[0].x + after[1].x) / 2 - r.left - r.width / 2, (after[0].y + after[1].y) / 2 - r.top - r.height / 2);
  }
});
for (const type of ['pointerup', 'pointercancel'] as const) addEventListener(type, (e) => pointers.delete(e.pointerId));
// 拖曳結束時不要誤開島嶼
viewport.addEventListener('click', (e) => {
  if (dragged > 8 && e.detail) e.stopPropagation();
  dragged = 0;
}, true);
viewport.addEventListener('wheel', (e) => {
  if (!exploring) return;
  e.preventDefault();
  const r = viewport.getBoundingClientRect();
  zoom(Math.exp(-e.deltaY / 500), e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2);
}, { passive: false });
addEventListener('keydown', (e) => {
  if (!exploring || panel.open) return;
  const step: Record<string, [number, number]> = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] };
  if (e.key === 'Escape') setExploring(false);
  else if (e.key === '+' || e.key === '=') zoom(1.25);
  else if (e.key === '-') zoom(0.8);
  else if (step[e.key]) {
    e.preventDefault();
    view.x += step[e.key][0];
    view.y += step[e.key][1];
    applyView();
  }
});
$('#explore').onclick = () => setExploring(!exploring);
$('#zoom-in').onclick = () => zoom(1.3);
$('#zoom-out').onclick = () => zoom(1 / 1.3);
addEventListener('resize', applyView);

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
let current: SceneId = 'intro';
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
  withSound: () => begin(true),
  quiet: () => begin(false),
  wind: () => {
    collect('wind');
    talk('wind');
  },
  birds: () => {
    collect('birds');
    talk('birds');
  },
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
  setAudio(!soundEnabled());
  play('click');
};
addEventListener('keydown', resetIdle);
addEventListener('pointerdown', resetIdle);

// ---------- 導覽 ----------
const dots = $('.dots');
const scrollMax = () => ScrollTrigger.maxScroll(window);
function goTo(id: string) {
  setExploring(false);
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
  if (t > startOf('cottage') + 0.6) loadRoom();
  if (t > startOf('map')) document.querySelectorAll<HTMLImageElement>('img[data-map]:not([src])').forEach((img) => (img.src = img.dataset.map!));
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
    // 離開第 1 幕時，開場台詞的排程一起取消
    stopOpening();
    hush();
    asleep = false;
    setFridge(false);
    resetIdle();
  }
  // 看不到的場景設成 off：停動畫，也不會被鍵盤選到
  const visible = (id: string, from: number, to: number) => $(id).classList.toggle('off', t < from || t >= to);
  visible('#intro', 0, startOf('flight'));
  visible('#flight', startOf('flight') - 0.3, startOf('cottage'));
  visible('#cottage', startOf('cottage') - 0.35, startOf('room'));
  visible('#room', startOf('door'), startOf('isles'));
  visible('#isles', startOf('isles') - 0.3, total + 1);
  if (t < startOf('isles') - 0.3) setExploring(false);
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

const flight = startOf('flight');
const cottage = startOf('cottage');
const door = startOf('door');
const room = startOf('room');
const map = startOf('map');
const overview = startOf('isles');

tl.to('#intro', { autoAlpha: 0, duration: 0.3 }, flight - 0.3)
  .to('#flight', { autoAlpha: 0, duration: 0.35 }, cottage - 0.35)
  .fromTo('#isles', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 }, overview - 0.3);

if (!reduced) {
  // 遠、中、近三層速度不同；鏡頭往門口推
  // 第 2 幕：飛船橫越、雲層往上掠過，最後降到小屋前
  tl.fromTo('.airship', { xPercent: -40 }, { xPercent: 60, duration: lengthOf('flight') }, flight)
    .to('#flight .mid', { yPercent: -16, duration: lengthOf('flight') }, flight)
    .to('#flight .near', { yPercent: -40, duration: lengthOf('flight') }, flight)
    .fromTo('#cottage .camera', { scale: 0.55 }, { scale: 1, duration: 0.6, immediateRender: false }, cottage - 0.45)
    .fromTo('#isles .viewport', { scale: 1.3 }, { scale: 1, duration: 0.8, immediateRender: false }, overview - 0.3);
  tl.to('#cottage .far', { yPercent: -4, duration: 2 }, cottage)
    .to('#cottage .mid', { yPercent: -7, duration: 2 }, cottage)
    .to('#cottage .near', { yPercent: -14, duration: 2 }, cottage)
    .to('#cottage .camera', { scale: 1.08, duration: 2, transformOrigin: portrait.matches ? '50% 51%' : '50% 54%' }, cottage)
    .to('#cottage .camera', { scale: 4.2, duration: lengthOf('door'), ease: 'power2.in' }, door)
    .to('#cottage .near', { yPercent: 30, duration: lengthOf('door') }, door)
    .fromTo('#room .camera', { scale: 1.25 }, { scale: 1, duration: 0.7, immediateRender: false }, room - 0.25)
    .to('#room .camera', { scale: 0.72, duration: lengthOf('map') * 0.7 }, map + 0.2);
}
tl.fromTo('#room', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, room - 0.25)
  .set('#cottage', { autoAlpha: 0 }, room + 0.16)
  .to(pan, { at: 1, duration: 1.6, onUpdate: applyPan }, room + 0.8)
  .to(pan, { at: 0.55, duration: 0.6, onUpdate: applyPan }, map)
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
