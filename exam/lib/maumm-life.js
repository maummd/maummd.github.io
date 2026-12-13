/* 마음엠 공용 '오늘 뭐 먹지 · 주말 뭐 하지' (MLife)
   - 🍚 삼시세끼 추천: 아침 · 점심 · 저녁을 한 번에 뽑아요 (마샬 도시락 랜덤처럼). 최근 먹은 것 · 못 먹는 것 · 아껴 먹기 · 날씨를 반영해요.
   - 🧑‍🍳 집밥이면 레시피(만개의레시피 · 유튜브 · AI 간단 레시피)와 재료를 장보기 목록에 바로 넣어요.
   - 📍 외식이면 지도(네이버 · 카카오)로 근처 식당을 찾고, 🚌 길찾기로 가는 시간까지.
   - 🎡 주말 뭐 하지: 날씨 · 함께 가는 사람 · 예산에 맞춰 놀거리를 뽑고 지도 · 관광 정보로 이어 줘요.
   MLife.card({ app, color, onShop(names[]), budgetLeft:()=>number|null }) → HTML,  MLife.bind(root)
   자료(못 먹는 것 · 최근 기록)는 이 기기에만 저장돼요. 지도 · 날씨: 네이버 · 카카오 · Open-Meteo.
*/
(function () {
  'use strict';
  if (window.MLife) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LS = { get(k, d) { try { const v = localStorage.getItem('mlife:' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('mlife:' + k, JSON.stringify(v)); } catch (e) { } } };
  const enc = encodeURIComponent;
  const IS_MOB = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  // [이름, 이모지, 끼니(b아침 l점심 d저녁), 어디(h집밥 o외식 x둘다), 태그, 주재료, 값(1싸게 2보통 3특별)]
  const M = [
    ['김치찌개', '🍲', 'ld', 'x', '한식 국물 매운', '김치,돼지고기,두부,대파', 1], ['된장찌개', '🍲', 'bld', 'x', '한식 국물', '된장,두부,애호박,감자,양파', 1], ['순두부찌개', '🍲', 'ld', 'x', '한식 국물 매운 해산물', '순두부,바지락,계란,대파', 1],
    ['부대찌개', '🍲', 'ld', 'x', '한식 국물 매운', '햄,소시지,김치,라면사리,두부', 2], ['미역국', '🥣', 'bd', 'h', '한식 국물 아이', '미역,소고기,국간장,마늘', 1], ['콩나물국밥', '🥣', 'bl', 'x', '한식 국물 해장', '콩나물,밥,계란,대파', 1],
    ['소고기무국', '🥣', 'bd', 'h', '한식 국물 아이', '소고기,무,대파,국간장', 2], ['육개장', '🍲', 'ld', 'o', '한식 국물 매운', '소고기,고사리,숙주,대파', 2], ['갈비탕', '🍲', 'ld', 'o', '한식 국물 아이', '갈비,무,당면,대파', 3],
    ['삼계탕', '🐔', 'ld', 'x', '한식 국물 보양 아이', '닭,찹쌀,인삼,대추,마늘', 3], ['설렁탕', '🥣', 'bld', 'o', '한식 국물 아이', '', 2], ['감자탕', '🍲', 'd', 'o', '한식 국물 매운', '', 2],
    ['제육볶음', '🥘', 'ld', 'x', '한식 매운 고기', '돼지고기,양파,고추장,대파', 1], ['불고기', '🥩', 'ld', 'x', '한식 고기 아이', '소고기,양파,당근,간장,배', 2], ['닭갈비', '🍗', 'd', 'x', '한식 매운 고기', '닭다리살,양배추,고구마,떡,고추장', 2],
    ['삼겹살 구이', '🥓', 'd', 'x', '한식 고기 아이', '삼겹살,상추,깻잎,쌈장,마늘', 2], ['돼지갈비', '🍖', 'd', 'o', '한식 고기 아이', '', 3], ['소갈비찜', '🍖', 'd', 'h', '한식 고기 특별 아이', '소갈비,무,당근,밤,간장', 3],
    ['고등어구이', '🐟', 'ld', 'x', '한식 생선 해산물', '고등어,무', 1], ['갈치조림', '🐟', 'd', 'x', '한식 생선 해산물 매운', '갈치,무,양념', 2], ['생선까스', '🐟', 'l', 'o', '양식 생선 해산물 아이', '', 1],
    ['비빔밥', '🥗', 'ld', 'x', '한식 채소 가벼운', '밥,콩나물,시금치,당근,계란,고추장', 1], ['김밥', '🍙', 'bl', 'x', '분식 가벼운 아이 도시락', '김,밥,단무지,햄,계란,시금치', 1], ['참치마요덮밥', '🍚', 'bl', 'h', '간단 아이', '참치캔,마요네즈,밥,김', 1],
    ['계란볶음밥', '🍳', 'bl', 'h', '간단 아이', '계란,밥,대파,햄', 1], ['김치볶음밥', '🍳', 'bl', 'h', '간단 매운', '김치,밥,햄,계란', 1], ['오므라이스', '🍳', 'l', 'x', '양식 아이', '계란,밥,양파,당근,케첩', 1],
    ['카레라이스', '🍛', 'ld', 'h', '간단 아이', '카레,감자,당근,양파,돼지고기', 1], ['짜장밥', '🍛', 'l', 'h', '중식 아이', '춘장,돼지고기,양파,감자', 1], ['떡국', '🥣', 'bl', 'h', '한식 국물 아이', '떡국떡,소고기,계란,대파,김', 1],
    ['죽 (야채 · 전복)', '🥣', 'b', 'x', '가벼운 아이', '쌀,야채,전복', 1], ['토스트 · 계란', '🍞', 'b', 'h', '간단 가벼운 아이', '식빵,계란,치즈,우유', 1], ['요거트 · 과일 · 그래놀라', '🥣', 'b', 'h', '가벼운 간단', '요거트,바나나,그래놀라', 1],
    ['누룽지 · 계란찜', '🍚', 'b', 'h', '한식 가벼운 아이', '누룽지,계란,대파', 1], ['샌드위치', '🥪', 'bl', 'x', '양식 가벼운 도시락', '식빵,햄,치즈,양상추,토마토', 1], ['시리얼 · 우유', '🥣', 'b', 'h', '간단 아이', '시리얼,우유', 1],
    ['떡볶이', '🌶️', 'ld', 'x', '분식 매운', '떡,어묵,고추장,대파,계란', 1], ['라볶이 · 튀김', '🌶️', 'l', 'o', '분식 매운', '', 1], ['잔치국수', '🍜', 'l', 'x', '한식 면 국물 가벼운', '소면,애호박,계란,멸치육수', 1],
    ['비빔국수', '🍜', 'l', 'x', '한식 면 매운', '소면,김치,오이,고추장', 1], ['칼국수', '🍜', 'l', 'x', '한식 면 국물', '칼국수면,바지락,애호박,감자', 1], ['냉면', '🍜', 'l', 'o', '한식 면 여름', '', 2],
    ['짜장면', '🍜', 'ld', 'o', '중식 면 아이', '', 1], ['짬뽕', '🍜', 'ld', 'o', '중식 면 매운 해산물 국물', '', 2], ['탕수육', '🍖', 'd', 'o', '중식 고기 아이 특별', '', 2],
    ['마파두부', '🥘', 'd', 'x', '중식 매운', '두부,다진돼지고기,두반장,대파', 1], ['볶음밥 (중식)', '🍳', 'l', 'o', '중식', '', 1], ['마라탕', '🌶️', 'ld', 'o', '중식 매운 국물', '', 2],
    ['돈가스', '🍖', 'l', 'x', '양식 고기 아이', '돼지고기,빵가루,계란,양배추', 2], ['스파게티 (토마토)', '🍝', 'ld', 'x', '양식 면 아이', '스파게티면,토마토소스,양파,베이컨', 1], ['크림 파스타', '🍝', 'ld', 'x', '양식 면', '스파게티면,생크림,베이컨,양파,마늘', 2],
    ['피자', '🍕', 'd', 'o', '양식 아이 특별', '', 2], ['햄버거', '🍔', 'l', 'o', '양식 아이', '', 1], ['스테이크', '🥩', 'd', 'x', '양식 고기 특별', '소고기,감자,버터,아스파라거스', 3],
    ['초밥', '🍣', 'ld', 'o', '일식 생선 해산물 특별', '', 3], ['우동', '🍜', 'l', 'x', '일식 면 국물 아이', '우동면,어묵,대파,유부', 1], ['돈부리 (규동 · 가츠동)', '🍚', 'l', 'x', '일식 고기', '소고기,양파,계란,밥,간장', 2],
    ['라멘', '🍜', 'ld', 'o', '일식 면 국물', '', 2], ['연어덮밥', '🐟', 'ld', 'x', '일식 생선 해산물', '연어,밥,양파,간장', 2], ['샤브샤브', '🍲', 'd', 'x', '국물 고기 채소 아이', '소고기,배추,버섯,숙주,칼국수면', 2],
    ['쌀국수', '🍜', 'l', 'o', '면 국물 가벼운', '', 2], ['월남쌈', '🥗', 'd', 'h', '채소 가벼운 아이', '라이스페이퍼,새우,파프리카,오이,파인애플', 2], ['샐러드 · 닭가슴살', '🥗', 'l', 'x', '가벼운 채소 다이어트', '닭가슴살,양상추,방울토마토,드레싱', 1],
    ['치킨', '🍗', 'd', 'o', '고기 아이 특별', '', 2], ['족발 · 보쌈', '🍖', 'd', 'o', '한식 고기 특별', '', 3], ['해물파전', '🥞', 'd', 'x', '한식 해산물 비', '부침가루,쪽파,오징어,새우', 2],
    ['김치전 · 막걸리', '🥞', 'd', 'h', '한식 비', '김치,부침가루,양파', 1], ['수제비', '🥣', 'l', 'x', '한식 국물 비', '밀가루,감자,애호박,멸치육수', 1], ['어묵탕', '🍢', 'd', 'h', '국물 겨울 아이', '어묵,무,대파,곤약', 1],
    ['콩국수', '🍜', 'l', 'x', '한식 면 여름', '소면,콩국물,오이', 2], ['물회', '🐟', 'l', 'o', '해산물 여름 매운', '', 3], ['장어구이', '🐟', 'd', 'o', '보양 특별 해산물', '', 3],
    ['계란말이 · 멸치볶음 집밥', '🍳', 'bld', 'h', '한식 반찬 아이 간단', '계란,멸치,대파,당근', 1], ['두부조림 · 시금치나물', '🍚', 'ld', 'h', '한식 반찬 가벼운', '두부,시금치,간장,고춧가루', 1], ['잡채', '🍝', 'd', 'h', '한식 특별 아이', '당면,시금치,당근,양파,돼지고기,버섯', 2],
  ];
  const AVOID = [['매운', '🌶️ 매운 것'], ['해산물', '🦐 해산물'], ['고기', '🥩 고기'], ['면', '🍜 면'], ['중식', '중식'], ['일식', '일식']];
  const MEALS = [['b', '🌅 아침'], ['l', '☀️ 점심'], ['d', '🌙 저녁']];
  // 🎡 놀거리 [이름, 이모지, 실내(1)/실외(0)/둘다(2), 누구(k아이 c커플 a혼자 f가족), 값(0무료 1조금 2보통 3특별), 지도 검색어]
  const P = [
    ['공원 · 산책', '🌳', 0, 'kcaf', 0, '공원'], ['숲 · 수목원', '🌲', 0, 'kcaf', 1, '수목원'], ['둘레길 · 등산', '⛰️', 0, 'caf', 0, '둘레길'], ['자전거 · 한강', '🚲', 0, 'kcaf', 1, '자전거 대여'],
    ['박물관', '🏛️', 1, 'kcaf', 0, '박물관'], ['미술관 · 전시', '🖼️', 1, 'caf', 1, '전시회'], ['과학관', '🔭', 1, 'kf', 1, '과학관'], ['도서관 · 북카페', '📚', 1, 'kcaf', 0, '도서관'],
    ['키즈카페', '🧸', 1, 'kf', 2, '키즈카페'], ['체험농장 · 딸기따기', '🍓', 0, 'kf', 2, '체험농장'], ['동물원 · 아쿠아리움', '🐠', 2, 'kcf', 3, '아쿠아리움'], ['놀이공원', '🎢', 0, 'kcf', 3, '놀이공원'],
    ['영화관', '🎬', 1, 'kcaf', 2, '영화관'], ['볼링 · 실내 스포츠', '🎳', 1, 'kcaf', 2, '볼링장'], ['수영장 · 워터파크', '🏊', 2, 'kcf', 3, '워터파크'], ['찜질방 · 스파', '♨️', 1, 'cf', 2, '찜질방'],
    ['시장 구경 · 맛집', '🏮', 2, 'kcaf', 1, '전통시장'], ['카페 투어', '☕', 1, 'ca', 1, '카페'], ['바다 · 해변', '🌊', 0, 'kcf', 1, '해수욕장'], ['캠핑 · 글램핑', '🏕️', 0, 'kcf', 3, '캠핑장'],
    ['축제 · 행사', '🎉', 0, 'kcaf', 1, '축제'], ['공방 · 원데이 클래스', '🎨', 1, 'kcaf', 2, '원데이클래스'], ['보드게임 카페', '🎲', 1, 'kca', 1, '보드게임카페'], ['템플스테이 · 명상', '🧘', 2, 'caf', 2, '템플스테이'],
  ];
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const recent = () => LS.get('recent', []).filter((x) => Date.now() - x.t < 7 * 864e5);
  function choose(meal, S) {
    const av = S.avoid || [], rc = recent().map((x) => x.n), mode = S.where || 'x', cheap = S.cheap, wet = S.wet;
    let L = M.filter((m) => m[2].includes(meal) && (mode === 'x' || m[3] === 'x' || m[3] === mode) && !av.some((a) => m[4].split(' ').includes(a)) && (!cheap || m[6] <= 1));
    const fresh = L.filter((m) => !rc.includes(m[0]) && !Object.values(S.pick || {}).includes(m[0])); if (fresh.length >= 3) L = fresh;
    if (wet) { const w = L.filter((m) => /국물|비/.test(m[4])); if (w.length && Math.random() < 0.6) L = w; }
    return L.length ? pick(L)[0] : null;
  }
  const byName = (n) => M.find((m) => m[0] === n);
  let wx = null;
  async function weather() { if (wx) return wx; try { const pos = await new Promise((ok, no) => navigator.geolocation ? navigator.geolocation.getCurrentPosition(ok, no, { timeout: 6000, maximumAge: 36e5 }) : no()); const r = await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${pos.coords.latitude}&longitude=${pos.coords.longitude}&daily=precipitation_probability_max,temperature_2m_max&timezone=auto&forecast_days=7`)).json(); wx = r.daily; } catch (e) { wx = null; } return wx; }
  let st = null;
  const CSS = `.ml{border-radius:16px}.ml h2{display:flex;align-items:center;gap:6px}.ml .seg{display:flex;gap:4px;margin:6px 0}.ml .seg button{flex:1}
.ml .chips{display:flex;gap:5px;flex-wrap:wrap;margin:6px 0}.ml .chips button,.ml .mlb{border:1px solid rgba(0,0,0,.12);background:rgba(0,0,0,.03);border-radius:99px;padding:6px 11px;font:inherit;font-size:13px;cursor:pointer;color:inherit}
.ml .on{background:var(--ml,#2B5C74)!important;color:#fff!important;border-color:transparent!important}
.ml .meal{border:1px solid rgba(0,0,0,.08);border-radius:14px;padding:10px 12px;margin:8px 0}.ml .meal b{font-size:17px}.ml .acts{display:flex;gap:5px;flex-wrap:wrap;margin-top:7px}
.ml .acts a,.ml .acts button{text-decoration:none;border:0;border-radius:10px;padding:7px 10px;font:inherit;font-size:13px;font-weight:700;cursor:pointer;background:rgba(0,0,0,.06);color:inherit}
.ml .go{width:100%;border:0;border-radius:12px;min-height:46px;font:inherit;font-weight:700;background:var(--ml,#2B5C74);color:#fff;cursor:pointer;margin-top:6px}
.ml .rec{white-space:pre-wrap;background:rgba(0,0,0,.04);border-radius:12px;padding:10px 12px;font-size:14px;margin-top:8px}`;
  const S = Object.assign({ tab: 'meal', where: 'x', cheap: false, avoid: [], pick: {}, who: 'f', inout: 2, cost: 3 }, LS.get('st', {}));
  let O = {}, root = null, recipe = {};
  const save = () => LS.set('st', { tab: S.tab, where: S.where, cheap: S.cheap, avoid: S.avoid, pick: S.pick, pickAt: S.pickAt, who: S.who, inout: S.inout, cost: S.cost, play: S.play });
  function mapLinks(q, label) {
    const naver = IS_MOB ? `https://m.map.naver.com/search2/search.naver?query=${enc(q)}` : `https://map.naver.com/p/search/${enc(q)}`;
    return `<a href="${naver}" target="_blank" rel="noopener" style="background:#03C75A;color:#fff">📍 네이버지도${label ? ' ' + label : ''}</a><a href="https://map.kakao.com/?q=${enc(q)}" target="_blank" rel="noopener" style="background:#FEE500;color:#191919">카카오맵</a>`;
  }
  function mealHtml(k, t) {
    const n = S.pick[k], m = n && byName(n); if (!m) return '';
    const home = m[3] !== 'o', out = m[3] !== 'h', r = recipe[n];
    return `<div class="meal"><div style="display:flex;align-items:center;gap:8px"><span style="font-size:13px;color:#666;min-width:52px">${t}</span><b style="flex:1">${m[1]} ${esc(n)}</b><button class="mlb" data-ml="re|${k}" aria-label="다시 뽑기">🎲</button></div>
      <div style="font-size:12px;color:#777;margin-top:2px">${m[4].split(' ').slice(0, 3).join(' · ')} · ${['', '💰 싸게', '💰💰 보통', '💰💰💰 특별'][m[6]]}${home && m[5] ? ` · 재료: ${esc(m[5].split(',').slice(0, 4).join(', '))}` : ''}</div>
      <div class="acts">${home ? `<a href="https://www.10000recipe.com/recipe/list.html?q=${enc(n.replace(/\s*\(.*\)|·.*$/g, '').trim())}" target="_blank" rel="noopener">🧑‍🍳 레시피</a><a href="https://www.youtube.com/results?search_query=${enc(n.replace(/\s*\(.*\)/g, '') + ' 레시피')}" target="_blank" rel="noopener">▶️ 영상</a>${window.MAI ? `<button data-ml="ai|${esc(n)}">🤖 간단 레시피</button>` : ''}${m[5] && O.onShop ? `<button data-ml="shop|${esc(n)}">🛒 재료 담기</button>` : ''}` : ''}
        ${out ? mapLinks(n.replace(/\s*\(.*\)/g, '') + ' 맛집', '근처') : ''}</div>${r ? `<div class="rec">${esc(r)}</div>` : ''}</div>`;
  }
  function playHtml() {
    const L = (S.play || []).map((n) => P.find((p) => p[0] === n)).filter(Boolean), area = LS.get('area', '');
    const w = wx ? (() => { const d = new Date(), sat = (6 - d.getDay() + 7) % 7, i = Math.min(6, sat); return { rain: wx.precipitation_probability_max[i], t: wx.temperature_2m_max[i], sun: wx.precipitation_probability_max[Math.min(6, i + 1)] }; })() : null;
    return `<div class="chips">${[['f', '👨‍👩‍👧 가족'], ['k', '🧒 아이와'], ['c', '💑 둘이'], ['a', '🙋 혼자']].map(([k, t]) => `<button class="${S.who === k ? 'on' : ''}" data-ml="who|${k}">${t}</button>`).join('')}</div>
      <div class="chips">${[[2, '🌦️ 상관없음'], [1, '🏠 실내'], [0, '🌳 실외']].map(([k, t]) => `<button class="${S.inout === k ? 'on' : ''}" data-ml="io|${k}">${t}</button>`).join('')}${[[0, '무료만'], [1, '~1만 원'], [2, '~5만 원'], [3, '상관없음']].map(([k, t]) => `<button class="${S.cost === k ? 'on' : ''}" data-ml="cost|${k}">💳 ${t}</button>`).join('')}</div>
      <div style="display:flex;gap:6px;margin:6px 0"><input id="mlArea" value="${esc(area)}" placeholder="지역 (예: 수원 · 용인 처인구 · 제주)" style="flex:1;min-height:40px;border:1.5px solid #D7DCD9;border-radius:12px;padding:0 10px;font:inherit"><button class="mlb" data-ml="wx">🌤️ 날씨</button></div>
      ${w ? `<p style="font-size:13px;margin:4px 0">이번 주말 날씨: 토 비 ${w.rain}% · 일 비 ${w.sun}% · 최고 ${Math.round(w.t)}°C ${w.rain >= 50 ? '→ 실내 위주로 골랐어요' : ''}</p>` : ''}
      <button class="go" data-ml="play">🎲 주말 놀거리 3곳 뽑기</button>
      ${L.map((p) => { const q = (area ? area + ' ' : '') + p[5]; return `<div class="meal"><b>${p[1]} ${esc(p[0])}</b> <span style="font-size:12px;color:#777">${['무료', '조금', '보통', '특별'][p[4]]} · ${p[2] === 1 ? '실내' : p[2] === 0 ? '실외' : '실내 · 실외'}</span>
        <div class="acts">${mapLinks(q)}<a href="https://korean.visitkorea.or.kr/search/search_list.do?keyword=${enc(q)}" target="_blank" rel="noopener" style="background:#0B6FB8;color:#fff">🇰🇷 구석구석</a>${window.MRoute ? `<button data-ml="route|${esc(q)}">🚌 가는 길</button>` : ''}<a href="https://search.naver.com/search.naver?query=${enc(q + ' 추천')}" target="_blank" rel="noopener">🔎 후기</a></div></div>`; }).join('')}
      ${L.length ? `<p style="font-size:12px;color:#777;margin-top:6px">이번 주 축제는 <a href="https://korean.visitkorea.or.kr/kfes/" target="_blank" rel="noopener">대한민국 구석구석 축제 달력</a>에서 볼 수 있어요.${O.budgetLeft && O.budgetLeft() != null ? ` · 이번 달 남은 예산 ${Math.round(O.budgetLeft()).toLocaleString()}원` : ''}</p>` : ''}`;
  }
  function html() {
    if (!st) { st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); }
    const today = new Date().toDateString(); if (S.pickAt !== today) { S.pick = {}; S.pickAt = today; }
    return `<div class="card ml" id="mlife" style="--ml:${O.color || '#2B5C74'}"><h2>${S.tab === 'meal' ? '🍚 오늘 뭐 먹지' : '🎡 주말 뭐 하지'}</h2>
      <div class="seg">${[['meal', '🍚 삼시세끼'], ['play', '🎡 놀거리 · 여행']].map(([k, t]) => `<button class="mlb ${S.tab === k ? 'on' : ''}" data-ml="tab|${k}">${t}</button>`).join('')}</div>
      ${S.tab === 'meal' ? `<div class="chips">${[['x', '🏠+🍽️ 상관없음'], ['h', '🏠 집밥'], ['o', '🍽️ 외식 · 배달']].map(([k, t]) => `<button class="${S.where === k ? 'on' : ''}" data-ml="where|${k}">${t}</button>`).join('')}<button class="${S.cheap ? 'on' : ''}" data-ml="cheap">💰 아껴 먹기</button></div>
        <details><summary style="font-size:13px;cursor:pointer">🚫 못 먹는 것 · 빼고 싶은 것 ${S.avoid.length ? `(${S.avoid.length})` : ''}</summary><div class="chips">${AVOID.map(([k, t]) => `<button class="${S.avoid.includes(k) ? 'on' : ''}" data-ml="av|${k}">${t}</button>`).join('')}</div></details>
        <button class="go" data-ml="all">🎲 ${Object.keys(S.pick).length ? '다시 뽑기' : '아침 · 점심 · 저녁 뽑기'}</button>
        ${MEALS.map(([k, t]) => mealHtml(k, t)).join('')}
        ${Object.keys(S.pick).length ? `<div style="display:flex;gap:6px;margin-top:4px"><button class="mlb" data-ml="ate">✅ 이걸로 먹었어요 (일주일 동안 덜 나와요)</button>${O.onShop ? `<button class="mlb" data-ml="shopall">🛒 집밥 재료 모두 담기</button>` : ''}</div>` : ''}` : playHtml()}
    </div>`;
  }
  function redraw() { const e = document.getElementById('mlife'); if (e) e.outerHTML = html(); }
  async function act(a, v) {
    if (a === 'tab') { S.tab = v; if (v === 'play') weather().then(redraw); }
    else if (a === 'where') S.where = v; else if (a === 'cheap') S.cheap = !S.cheap;
    else if (a === 'av') S.avoid = S.avoid.includes(v) ? S.avoid.filter((x) => x !== v) : [...S.avoid, v];
    else if (a === 'all') { const w = await weather(); S.wet = !!(w && w.precipitation_probability_max[0] >= 60); S.pick = {}; MEALS.forEach(([k]) => { const n = choose(k, S); if (n) S.pick[k] = n; }); recipe = {}; }
    else if (a === 're') { delete S.pick[v]; const n = choose(v, S); if (n) S.pick[v] = n; }
    else if (a === 'ate') { const L = recent(); Object.values(S.pick).forEach((n) => L.unshift({ n, t: Date.now() })); LS.set('recent', L.slice(0, 40)); toast('기록했어요 — 일주일 동안은 덜 추천할게요'); }
    else if (a === 'shop' || a === 'shopall') { const names = a === 'shop' ? [v] : Object.values(S.pick).filter((n) => (byName(n) || [])[3] !== 'o'); const ing = [...new Set(names.flatMap((n) => ((byName(n) || [])[5] || '').split(',').filter((x) => x && !['밥', '물', '소금'].includes(x))))]; if (ing.length && O.onShop) O.onShop(ing, names); }
    else if (a === 'ai') { recipe[v] = '🤖 레시피를 정리하는 중…'; redraw(); try { recipe[v] = await MAI.ask(`'${v}' 집밥 레시피를 4인분 기준으로 짧고 쉽게 알려 주세요. 형식: 재료(양) 목록 → 만드는 순서 5단계 이내 → 아이와 먹을 때 팁 한 줄. 다른 말은 하지 마세요.`); } catch (e) { recipe[v] = '레시피를 가져오지 못했어요 — AI 설정을 확인해 주세요'; } }
    else if (a === 'who') S.who = v; else if (a === 'io') S.inout = +v; else if (a === 'cost') S.cost = +v;
    else if (a === 'wx') { wx = null; await weather(); if (!wx) toast('날씨를 가져오지 못했어요 (위치 권한 확인)'); }
    else if (a === 'play') { const w = await weather(); const rain = w && w.precipitation_probability_max[Math.min(6, (6 - new Date().getDay() + 7) % 7)] >= 50; const io = S.inout === 2 && rain ? 1 : S.inout;
      let L = P.filter((p) => p[3].includes(S.who) && p[4] <= S.cost && (io === 2 || p[2] === 2 || p[2] === io)); const out = []; while (L.length && out.length < 3) { const x = pick(L); out.push(x[0]); L = L.filter((y) => y !== x); } S.play = out; }
    else if (a === 'route') { window.MRoute && MRoute.open({ to: v, color: O.color, title: '놀러 가는 길 — 몇 시에 나가면 될까요' }); return; }
    save(); redraw();
  }
  function toast(t) { const d = document.createElement('div'); d.textContent = t; d.style.cssText = 'position:fixed;left:50%;bottom:calc(90px + env(safe-area-inset-bottom));transform:translateX(-50%);background:#222;color:#fff;padding:10px 16px;border-radius:99px;z-index:2147483100;font:14px system-ui;max-width:86vw;text-align:center'; document.body.appendChild(d); setTimeout(() => d.remove(), 2600); }
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('#mlife [data-ml]'); if (!b) return; e.preventDefault(); const s = b.dataset.ml, i = s.indexOf('|'); act(i < 0 ? s : s.slice(0, i), i < 0 ? '' : s.slice(i + 1)); });
  document.addEventListener('change', (e) => { if (e.target && e.target.id === 'mlArea') LS.set('area', e.target.value.trim().slice(0, 30)); });
  // 채팅방 투표용: 끼니에 맞는 메뉴 n개 · 놀거리 n곳 (못 먹는 것 · 최근 먹은 것 반영)
  function pickMeals(meal, n) { const out = [], S2 = Object.assign({}, S, { pick: {} }); for (let i = 0; i < 30 && out.length < n; i++) { const x = choose(meal, S2); if (x && !out.includes(x)) { out.push(x); S2.pick['_' + i] = x; } } return out.map((x) => { const m = byName(x); return { n: x, e: m[1] }; }); }
  function pickPlays(n) { let L = P.filter((p) => p[3].includes(S.who || 'f')); const out = []; while (L.length && out.length < n) { const x = pick(L); out.push({ n: x[0], e: x[1], q: x[5] }); L = L.filter((y) => y !== x); } return out; }
  window.MLife = { card(o) { O = o || {}; return html(); }, menus: M, places: P, pickMeals, pickPlays };
})();
