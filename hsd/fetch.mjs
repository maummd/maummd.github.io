// 한솥도시락 메뉴 페이지를 브라우저로 열어 메뉴 이름·가격 글자를 모아 hsd/menu.json 에 저장해요
import { chromium } from 'playwright';
import fs from 'fs';
const URL = 'https://www.hsd.co.kr/menu/menu_list';
const b = await chromium.launch();
const pg = await b.newPage({ locale: 'ko-KR', userAgent: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/124 Mobile Safari/537.36' });
const json = [];
pg.on('response', async r => { try { if (/json|ajax|list/i.test(r.url()) && /json/.test(r.headers()['content-type'] || '')) json.push({ url: r.url(), body: await r.text() }); } catch {} });
await pg.goto(URL, { waitUntil: 'domcontentloaded', timeout: 90000 }); await pg.waitForTimeout(6000);
const texts = [], items = [], imgs = {};
// 메뉴 카드(사진 + 이름 + 가격)에서 사진 주소를 모아요
const grabImgs = async () => { const r = await pg.evaluate(() => [...document.querySelectorAll('li,a,div')].filter(e => { const t = (e.innerText || '').trim(); return e.querySelectorAll('img').length === 1 && /[\d,]+\s*원/.test(t) && t.length < 90 && (t.match(/원/g) || []).length === 1; })
  .map(e => { const im = e.querySelector('img'); const L = e.innerText.split('\n').map(x => x.trim()).filter(x => x && !/^(NEW|BEST|HOT|가격\s*:?)$/i.test(x) && !/원$/.test(x)); return [L[0], im.currentSrc || im.src || im.getAttribute('data-src') || '']; }));
  r.forEach(([n, u]) => { if (n && u && /^https?:/.test(u) && !imgs[n]) imgs[n] = u; }); };
const GROUP = { '12월 신메뉴': '신메뉴', 신메뉴: '신메뉴', 스페셜: '스페셜', 프리미엄: '프리미엄', 고기고기: '사각도시락', 모둠: '사각도시락', 더블: '사각도시락', 함박: '사각도시락', 마요: '보울도시락', 볶음밥: '보울도시락', 찌개: '보울도시락', 덮밥: '보울도시락', 비빔밥: '보울도시락', 정식: '보울도시락', '단품/실속반찬': '단품/실속반찬', '미니반찬&집반찬': '단품/실속반찬', 밥: '단품/실속반찬', 소스: '단품/실속반찬', 스낵: '스낵/치킨/디저트', 치킨: '스낵/치킨/디저트', 디저트: '스낵/치킨/디저트' };
// 탭을 누른 뒤 화면 글에서 "<탭이름> → 메뉴 / 가격" 목록을 뽑아요
const pick = (txt, sub) => { const L = txt.split('\n').map(x => x.trim()).filter(x => x && !/^(NEW|BEST|HOT)$/i.test(x));
  const end = L.findIndex(x => /^한솥의 모든 메뉴/.test(x)); const S = end > 0 ? L.slice(0, end) : L;
  let st = -1; for (let i = S.length - 1; i >= 0; i--) if (S[i] === sub) { st = i; break; } if (st < 0) return;
  for (let i = st + 1; i < S.length - 1; i++) { if (/^가격\s*:?$/.test(S[i + 1]) && /^[\d,]+\s*원$/.test(S[i + 2] || '')) { items.push({ name: S[i], price: +S[i + 2].replace(/[^\d]/g, ''), cat: GROUP[sub] || sub, sub }); i += 2; }
    else if (/^[\d,]+\s*원$/.test(S[i + 1])) { items.push({ name: S[i], price: +S[i + 1].replace(/[^\d]/g, ''), cat: GROUP[sub] || sub, sub }); i++; } } };
const grab = async () => { for (let i = 0; i < 15; i++) { await pg.mouse.wheel(0, 3000); await pg.waitForTimeout(300); }
  // "더보기" 버튼이 있으면 다 눌러요
  for (let i = 0; i < 30; i++) { const m = pg.locator('text=/더보기|more/i').first(); if (!(await m.count()) || !(await m.isVisible().catch(() => false))) break; await m.click().catch(() => {}); await pg.waitForTimeout(700); }
  texts.push(await pg.evaluate(() => document.body.innerText)); await grabImgs().catch(() => {}); };
await grab();
// 분류 탭을 하나씩 눌러 보며 모아요
const tabs = await pg.$$eval('a,button,li', els => els.map((e, i) => [i, (e.innerText || '').trim()]).filter(([, t]) => /^(12월 신메뉴|신메뉴|스페셜|프리미엄|고기고기|모둠|더블|함박|마요|볶음밥|찌개|덮밥|비빔밥|정식|단품\/실속반찬|미니반찬&집반찬|밥|소스|스낵|치킨|디저트)$/.test(t)).map(([i, t]) => t));
for (const t of [...new Set(tabs)]) { try { await pg.getByText(t, { exact: true }).first().click({ timeout: 3000 }); await pg.waitForTimeout(2000); await grab(); pick(texts[texts.length - 1], t); } catch {} }
await b.close();
const text = texts.join('\n');
const old = fs.existsSync('hsd/menu.json') ? JSON.parse(fs.readFileSync('hsd/menu.json', 'utf8')) : {};
const priced = (text.match(/[\d,]{4,6}\s*원/g) || []).length;
console.log('tabs', tabs.length, 'chars', text.length, 'prices', priced, 'json', json.length);
console.log(text.slice(0, 1500));
if (priced < 20) { console.log('가격이 너무 적어서 저장하지 않아요'); process.exit(0); }
const seen = new Set(), uniq = items.filter(x => { const k = x.name + '|' + x.sub; if (seen.has(k)) return false; seen.add(k); return true; }).map(x => ({ ...x, img: imgs[x.name] || '' }));
console.log('imgs', Object.keys(imgs).length, JSON.stringify(Object.entries(imgs).slice(0, 3)));
console.log('items', uniq.length, [...new Set(uniq.map(x => x.cat))].join(','));
const out = { at: new Date().toISOString(), src: URL, items: uniq, text };
if (old.text !== text || JSON.stringify(old.items) !== JSON.stringify(uniq)) fs.writeFileSync('hsd/menu.json', JSON.stringify(out));
