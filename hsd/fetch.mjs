// 한솥도시락 메뉴 페이지를 브라우저로 열어 메뉴 이름·가격 글자를 모아 hsd/menu.json 에 저장해요
import { chromium } from 'playwright';
import fs from 'fs';
const URL = 'https://www.hsd.co.kr/menu/menu_list';
const b = await chromium.launch();
const pg = await b.newPage({ locale: 'ko-KR', userAgent: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/124 Mobile Safari/537.36' });
const json = [];
pg.on('response', async r => { try { if (/json|ajax|list/i.test(r.url()) && /json/.test(r.headers()['content-type'] || '')) json.push({ url: r.url(), body: await r.text() }); } catch {} });
await pg.goto(URL, { waitUntil: 'networkidle', timeout: 60000 });
const texts = [];
const grab = async () => { for (let i = 0; i < 15; i++) { await pg.mouse.wheel(0, 3000); await pg.waitForTimeout(300); }
  // "더보기" 버튼이 있으면 다 눌러요
  for (let i = 0; i < 30; i++) { const m = pg.locator('text=/더보기|more/i').first(); if (!(await m.count()) || !(await m.isVisible().catch(() => false))) break; await m.click().catch(() => {}); await pg.waitForTimeout(700); }
  texts.push(await pg.evaluate(() => document.body.innerText)); };
await grab();
// 분류 탭을 하나씩 눌러 보며 모아요
const tabs = await pg.$$eval('a,button,li', els => els.map((e, i) => [i, (e.innerText || '').trim()]).filter(([, t]) => /^(12월 신메뉴|신메뉴|스페셜|프리미엄|고기고기|모둠|더블|함박|마요|볶음밥|찌개|덮밥|비빔밥|정식|단품\/실속반찬|미니반찬&집반찬|밥|소스|스낵|치킨|디저트)$/.test(t)).map(([i, t]) => t));
for (const t of [...new Set(tabs)]) { try { await pg.getByText(t, { exact: true }).first().click({ timeout: 3000 }); await pg.waitForLoadState('networkidle').catch(() => {}); await pg.waitForTimeout(800); await grab(); } catch {} }
await b.close();
const text = texts.join('\n');
const old = fs.existsSync('hsd/menu.json') ? JSON.parse(fs.readFileSync('hsd/menu.json', 'utf8')) : {};
const priced = (text.match(/[\d,]{4,6}\s*원/g) || []).length;
console.log('tabs', tabs.length, 'chars', text.length, 'prices', priced, 'json', json.length);
console.log(text.slice(0, 1500));
if (priced < 20) { console.log('가격이 너무 적어서 저장하지 않아요'); process.exit(0); }
const out = { at: new Date().toISOString(), src: URL, text, json: json.slice(0, 20) };
if (old.text !== text) fs.writeFileSync('hsd/menu.json', JSON.stringify(out));
