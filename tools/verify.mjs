// 實際用 Chrome 走一遍：npm run build && npm run verify
import { chromium } from 'playwright';
import { preview } from 'vite';
import { mkdirSync } from 'node:fs';

mkdirSync('shots', { recursive: true });
const server = await preview({ preview: { port: 4317, strictPort: false }, logLevel: 'silent' });
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch({ channel: 'chrome' });
const profiles = {
  desktop: { viewport: { width: 1440, height: 900 } },
  phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  short: { viewport: { width: 1366, height: 600 } },
  reduced: { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' },
  'phone-reduced': { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' },
};
const failures = [];

for (const [name, options] of Object.entries(profiles)) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && failures.push(`${name} console: ${m.text()}`));
  page.on('pageerror', (e) => failures.push(`${name} pageerror: ${e.message}`));
  page.on('response', (r) => r.status() >= 400 && failures.push(`${name} ${r.status()} ${r.url()}`));
  await page.goto(url + '?time=dusk', { waitUntil: 'networkidle' });
  const wait = (ms = 900) => page.waitForTimeout(ms);
  const shot = (s) => page.screenshot({ path: `shots/${name}-${s}.png` });
  // 傳入的數字以第 3 幕開頭為 0；前面兩幕共 2.5 個螢幕高
  const at = async (units) => {
    await page.evaluate((u) => window.scrollTo(0, (u + 2.5) * document.querySelector('#stage').clientHeight), units);
    await wait(1100);
  };
  const tap = async (selector, expect) => {
    try {
      await page.locator(selector).click({ timeout: 2500 });
      await page.waitForTimeout(250);
      if (expect && !(await page.evaluate(expect))) failures.push(`${name} ${selector}: 點了沒有反應`);
    } catch (e) {
      failures.push(`${name} 點不到 ${selector}: ${e.message.split('\n').find((l) => l.includes('intercepts')) ?? e.message.split('\n')[0]}`);
    }
  };
  const said = `!document.querySelector('.dialog-box').hidden`;
  const open = `document.querySelector('#panel').open`;

  await wait();
  await shot('0-intro');
  await tap('[data-act=quiet]', `document.querySelector('#intro').classList.contains('recording')`);
  await wait(6500);
  const after = await page.getAttribute('.dots [aria-current]', 'data-id');
  if (after !== 'flight') failures.push(`${name} 開場台詞後應到 flight，實際 ${after}`);
  await shot('0-flight');
  await tap('.wind', said);
  await tap('.birds', said);
  await at(0.05);
  await shot('1-cottage');
  for (const s of ['.outdoor .body', '.ear', '.tail', '.pot', '.path']) await tap(s, said);
  await wait(400);
  await shot('2-cottage-after');

  await at(2.6);
  await shot('3-door');
  await at(3.4);
  await shot('4-room');
  for (const s of ['.desk', '.frame']) {
    await tap(s, open);
    await tap('#panel-close', `!${open}`);
  }
  await tap('.coffee', said);
  await tap('.indoor .body', said);
  await at(5.4);
  await tap('.fridge', `document.querySelector('.fridge').getAttribute('aria-pressed') === 'true'`);
  await wait(500);
  await shot('5-fridge');
  await tap('.fridge', `document.querySelector('.fridge').getAttribute('aria-pressed') === 'false'`);
  await tap('.note', open);
  await tap('#panel-close', `!${open}`);
  await at(6.9);
  await shot('6-map');
  await at(8.6);
  await shot('8-isles');
  await tap('.isle-gear', open);
  await tap('#panel-close', `!${open}`);
  await tap('.isle-post', open);
  await tap('#panel-close', `!${open}`);
  await tap('#explore', `document.querySelector('#stage').classList.contains('exploring')`);
  const where = () => page.evaluate(() => document.querySelector('.world').style.transform);
  await tap('#zoom-in', null);
  await tap('#zoom-in', null);
  const zoomed = await where();
  const box = await page.locator('.isle-cottage').boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x - 60, box.y - 40, { steps: 8 });
  await page.mouse.up();
  await wait(300);
  if ((await where()) === zoomed) failures.push(`${name} 地圖拖不動`);
  if (await page.evaluate(() => document.querySelector('#panel').open)) failures.push(`${name} 拖曳後誤開面板`);
  await shot('9-explore');
  await tap('#explore', `!document.querySelector('#stage').classList.contains('exploring')`);
  await tap('#atlas-open', open);
  await shot('7-atlas');
  const got = await page.locator('.atlas button').count();
  if (got !== 5) failures.push(`${name} 圖鑑應有 5 個聲音（風、鳥、腳步、爆米花、咖啡），實際 ${got}`);
  await tap('#panel-close', `!${open}`);
  await tap('#next', null);
  await wait(2500);
  if ((await page.evaluate(() => scrollY)) > 20) failures.push(`${name} 「回到開頭」沒有回到頂端`);
  for (const id of ['room', 'isles', 'flight', 'map', 'cottage', 'intro']) {
    await tap(`.dots [data-id=${id}]`, null);
    await wait(2200);
    const now = await page.getAttribute('.dots [aria-current]', 'data-id');
    if (now !== id) failures.push(`${name} 導覽點 ${id} 停在 ${now}`);
  }
  const small = await page.evaluate(() =>
    [...document.querySelectorAll('button')]
      .filter((b) => b.checkVisibility({ visibilityProperty: true, opacityProperty: true }))
      .map((b) => [b.className || b.id || b.getAttribute('aria-label'), b.getBoundingClientRect()])
      .filter(([, r]) => r.width < 43.5 || r.height < 43.5)
      .map(([n, r]) => `${n} ${Math.round(r.width)}x${Math.round(r.height)}`),
  );
  if (small.length) console.log(name, '小於 44px：', small.join(', '));
  await context.close();
}

// 閒置睡覺 → 收打呼聲；鍵盤操作與焦點框
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  page.on('pageerror', (e) => failures.push(`idle pageerror: ${e.message}`));
  await page.goto(url + '?time=night&idle=2', { waitUntil: 'networkidle' });
  const focused = [];
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    focused.push(await page.evaluate(() => (document.activeElement.closest('#room') ? 'ROOM' : document.activeElement.getAttribute('aria-label') ?? document.activeElement.textContent)));
    if (i === 3) await page.screenshot({ path: 'shots/keyboard-focus.png' });
  }
  console.log('Tab 順序：', focused.join(' → '));
  if (focused.includes('ROOM')) failures.push('看不到的屋內按鈕被 Tab 選到');
  await page.screenshot({ path: 'shots/night.png' });
  await page.evaluate(() => window.scrollTo(0, 5.9 * document.querySelector('#stage').clientHeight));
  await page.waitForTimeout(4500);
  await page.screenshot({ path: 'shots/sleep.png' });
  if ((await page.getAttribute('.indoor', 'data-pose')) !== 'sleep') failures.push('閒置後沒有睡著');
  await page.locator('.indoor .body').click();
  const saved = await page.evaluate(() => localStorage.getItem('echo-isles-atlas'));
  if (!saved?.includes('snore')) failures.push('點睡著的 Ella 沒有收到打呼聲');
  await context.close();
}

// 手機橫放 → 轉回直向，進度要留著
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const page = await context.newPage();
await page.goto(url, { waitUntil: 'networkidle' });
await page.evaluate(() => window.scrollTo(0, 5.9 * document.querySelector('#stage').clientHeight));
await page.waitForTimeout(1200);
await page.setViewportSize({ width: 844, height: 390 });
await page.waitForTimeout(800);
await page.screenshot({ path: 'shots/landscape.png' });
if (!(await page.locator('#rotate').isVisible())) failures.push('橫放沒有顯示請轉直');
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(1500);
const stop = await page.getAttribute('.dots [aria-current]', 'data-id');
if (stop !== 'room') failures.push(`轉回直向後停在 ${stop}，應為 room`);

await browser.close();
await server.close();
console.log(failures.length ? `失敗 ${failures.length} 項：\n${failures.join('\n')}` : '全部通過');
process.exit(failures.length ? 1 : 0);
