/* 마음엠 공용 길찾기 · 시간 계산 (MRoute)
   - 어디서 → 어디로 가는지 고르면 지도에 보여 주고, 걷기 · 버스 · 지하철 · 택시로 얼마나 걸리는지 어림해서
     "몇 시까지 도착하려면 몇 시에 나가야 하는지" 계산해요.
   - 정확한 실시간 버스 · 지하철 시간은 카카오맵 · 네이버지도 · 구글지도로 한 번에 넘겨서 봐요 (앱이 있으면 앱으로 열려요).
   - 주소 찾기 · 지도: OpenStreetMap (무료 · 열쇠 없음). 자주 가는 곳(집 · 직장 · 센터)은 이 기기에만 저장돼요.
   MRoute.open({ app, color, to:'목적지 이름이나 주소', toName, at:'YYYY-MM-DDTHH:MM'(도착 희망), title })
   MRoute.button(label?, opts?) → 버튼 HTML (data-mroute) · MRoute.bind(rootEl, getOpts)
*/
(function () {
  'use strict';
  if (window.MRoute) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const LS = { get(k, d) { try { const v = localStorage.getItem('mroute:' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('mroute:' + k, JSON.stringify(v)); } catch (e) { } } };
  const toast = (t) => { const d = document.createElement('div'); d.textContent = t; d.style.cssText = 'position:fixed;left:50%;bottom:calc(90px + env(safe-area-inset-bottom));transform:translateX(-50%);background:#222;color:#fff;padding:10px 16px;border-radius:99px;z-index:2147483100;font:14px system-ui;max-width:86vw;text-align:center'; document.body.appendChild(d); setTimeout(() => d.remove(), 2600); };
  const CSS = `.mr-bg{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center;font:15px/1.5 'Noto Sans KR','Apple SD Gothic Neo',system-ui,sans-serif;color:#1d1d1f}
.mr{background:#fff;width:100%;max-width:560px;max-height:92vh;overflow:auto;border-radius:20px 20px 0 0;padding:16px 16px calc(18px + env(safe-area-inset-bottom));box-sizing:border-box}
.mr h3{margin:0 0 2px;font-size:18px}.mr .sub{margin:0 0 10px;font-size:13px;color:#666}
.mr label{display:block;font-size:13px;font-weight:700;margin:10px 0 4px;color:#333}
.mr input,.mr select{width:100%;box-sizing:border-box;min-height:44px;border:1.5px solid #D7DCD9;border-radius:12px;padding:0 10px;font:inherit;background:#fff;color:inherit}
.mr .row{display:flex;gap:6px;align-items:center}.mr .row>*{flex:1}.mr .row>button{flex:none}
.mr .chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}.mr .chips button{border:1px solid #D7DCD9;background:#F4F6F5;border-radius:99px;padding:6px 12px;font:inherit;font-size:13px;cursor:pointer;color:inherit}
.mr .chips button.on{background:var(--mr,#2F6B5E);color:#fff;border-color:transparent}
.mr .btn{border:0;border-radius:12px;min-height:44px;padding:0 14px;font:inherit;font-weight:700;cursor:pointer;background:var(--mr,#2F6B5E);color:#fff}
.mr .ghost{background:#EEF1EF;color:#333}
.mr .cands button{display:block;width:100%;text-align:left;border:0;border-bottom:1px solid #eee;background:none;padding:9px 4px;font:inherit;font-size:14px;cursor:pointer;color:inherit}
.mr .map{width:100%;height:220px;border:0;border-radius:14px;margin-top:12px;background:#eef}
.mr .res{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}.mr .res div{background:#F4F6F5;border-radius:14px;padding:10px 12px}.mr .res b{display:block;font-size:20px}.mr .res small{font-size:12px;color:#555}
.mr .lv{margin-top:10px;background:#FFF6E0;border-radius:14px;padding:10px 12px;font-size:14px}
.mr .apps{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin-top:12px}.mr .apps a{display:flex;align-items:center;justify-content:center;min-height:46px;border-radius:12px;text-decoration:none;font-weight:700;font-size:14px;color:#fff;text-align:center;line-height:1.2}
.mr .note{font-size:12px;color:#777;margin-top:8px}`;
  let st = null;
  const R = 6371;
  const km = (a, b) => { const t = Math.PI / 180, dLa = (b.la - a.la) * t, dLo = (b.lo - a.lo) * t, x = Math.sin(dLa / 2) ** 2 + Math.cos(a.la * t) * Math.cos(b.la * t) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
  // 어림 계산: 직선거리 × 1.35(길이 꺾이는 만큼). 서울 · 수도권 평균 속도와 기다리는 시간을 더해요.
  function estimate(d) {
    const road = d * 1.35, r = (x) => Math.max(1, Math.round(x));
    const out = [];
    if (road <= 4) out.push({ k: 'walk', e: '🚶', t: '걸어서', m: r(road / 4.3 * 60) });
    // 버스: 정류장까지 걷기 · 기다림 + 시내 16km/h · 광역 30km/h / 지하철: 역까지 걷기 · 기다림 + 철도(길이 덜 꺾여 ×1.25) 33~42km/h + 갈아타기
    out.push({ k: 'bus', e: '🚌', t: '버스', m: r(road < 1 ? road / 4.3 * 60 : 6 + 7 + road / (road > 15 ? 30 : 16) * 60 + (road > 12 ? 6 : 0)) });
    const rail = d * 1.25;
    if (road >= 3) out.push({ k: 'sub', e: '🚇', t: '지하철 + 버스', m: r(8 + 4 + 7 + rail / (rail > 20 ? 42 : 33) * 60 + (rail > 8 ? 5 : 0) + (rail > 30 ? 5 : 0)) });
    out.push({ k: 'car', e: '🚕', t: '택시 · 자가용', m: r(5 + road / (road > 20 ? 40 : 22) * 60) });
    return out;
  }
  // 💳 교통비 어림 (교통카드 · 성인 · 수도권 기준, 요금은 바뀔 수 있어요)
  function fare(k, d) {
    const road = d * 1.35, rail = d * 1.25, won = (n) => Math.round(n / 100) * 100;
    if (k === 'walk') return 0;
    if (k === 'bus') return road > 15 ? 3000 : 1500;
    if (k === 'sub') return won(1550 + (rail > 10 ? Math.ceil(Math.min(rail - 10, 40) / 5) * 100 : 0) + (rail > 50 ? Math.ceil((rail - 50) / 8) * 100 : 0));
    if (k === 'car') return won(4800 + Math.max(0, road - 1.6) * 1000 / 131 * 100 + road / 22 * 60 * 0);
    return 0;
  }
  async function geocode(q) {
    const c = LS.get('geo', {}); if (c[q] && Date.now() - c[q].at < 30 * 864e5) return c[q].r;
    const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&countrycodes=kr&accept-language=ko&q=${encodeURIComponent(q)}`, { headers: { Accept: 'application/json' } });
    if (!r.ok) throw new Error('geo');
    const j = (await r.json()).map((x) => ({ n: (x.name || x.display_name.split(',')[0]).trim(), a: x.display_name.split(',').slice(0, 4).join(','), la: +x.lat, lo: +x.lon }));
    c[q] = { at: Date.now(), r: j }; const ks = Object.keys(c); if (ks.length > 60) delete c[ks[0]]; LS.set('geo', c); return j;
  }
  const here = () => new Promise((ok, no) => { if (!navigator.geolocation) return no(new Error('no')); navigator.geolocation.getCurrentPosition((p) => ok({ n: '지금 위치', la: p.coords.latitude, lo: p.coords.longitude }), no, { timeout: 10000, maximumAge: 3e5, enableHighAccuracy: false }); });
  const hm = (d) => `${d.getHours() < 12 ? '오전' : '오후'} ${((d.getHours() + 11) % 12) + 1}:${pad(d.getMinutes())}`;
  const localDT = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

  function open(o) {
    o = o || {};
    if (!st) { st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); }
    const S = { from: null, to: null, pad: LS.get('pad', 10), mode: LS.get('mode', 'sub') };
    const places = () => LS.get('places', []);
    const bg = document.createElement('div'); bg.className = 'mr-bg'; bg.style.setProperty('--mr', o.color || '#2F6B5E');
    const def = o.at || (() => { const d = new Date(Date.now() + 60 * 6e4); d.setMinutes(Math.ceil(d.getMinutes() / 10) * 10, 0, 0); return localDT(d); })();
    bg.innerHTML = `<div class="mr" role="dialog" aria-label="길찾기"><div class="row" style="align-items:flex-start"><div><h3>🚌 길찾기 · 시간 계산</h3><p class="sub">${esc(o.title || '버스 · 지하철로 얼마나 걸리는지, 언제 나가야 하는지 알려 드려요')}</p></div><button class="btn ghost" data-x aria-label="닫기" style="flex:none">✕</button></div>
      <label>출발</label><div class="row"><select id="mr-f"></select></div><div class="cands" id="mr-fc"></div>
      <label>도착</label><div class="row"><input id="mr-t" placeholder="예: 서울대학교병원, 수원역, 주소" value="${esc(o.to || '')}"><button class="btn" id="mr-tg">찾기</button></div>
      <div class="chips" id="mr-tp"></div><div class="cands" id="mr-tc"></div>
      <label>도착하고 싶은 시각</label><input type="datetime-local" id="mr-at" value="${esc(def)}">
      <div class="chips" id="mr-pad">${[0, 10, 20, 30].map((p) => `<button data-pad="${p}" class="${p === S.pad ? 'on' : ''}">여유 ${p}분</button>`).join('')}</div>
      <div id="mr-out"></div></div>`;
    document.body.appendChild(bg);
    const $ = (s) => bg.querySelector(s);
    const close = () => bg.remove();
    bg.onclick = (e) => { if (e.target === bg) close(); }; $('[data-x]').onclick = close;
    const fillFrom = () => { const P = places(); $('#mr-f').innerHTML = `<option value="here">📍 지금 위치</option>${P.map((p, i) => `<option value="${i}">⭐ ${esc(p.n)}</option>`).join('')}<option value="q">🔎 다른 곳 직접 찾기…</option>`;
      const last = LS.get('from', 'here'); if ([...$('#mr-f').options].some((x) => x.value === String(last))) $('#mr-f').value = String(last); };
    const fillTo = () => { const P = places(); $('#mr-tp').innerHTML = P.map((p, i) => `<button data-tp="${i}">⭐ ${esc(p.n)}</button>`).join('') + (S.to && !P.some((p) => p.la === S.to.la) ? `<button data-save>☆ 이 도착지를 자주 가는 곳으로</button>` : '');
      bg.querySelectorAll('[data-tp]').forEach((b) => b.onclick = () => { S.to = places()[+b.dataset.tp]; $('#mr-t').value = S.to.n; $('#mr-tc').innerHTML = ''; calc(); });
      const sv = $('[data-save]'); if (sv) sv.onclick = () => { const n = (prompt('어떤 이름으로 저장할까요? (예: 집 · 병원 · 센터)', S.to.n) || '').trim().slice(0, 20); if (!n) return; const P = places(); P.unshift({ n, la: S.to.la, lo: S.to.lo, a: S.to.a || '' }); LS.set('places', P.slice(0, 12)); fillFrom(); fillTo(); toast('자주 가는 곳에 저장했어요 — 이 기기에만 저장돼요'); }; };
    const cands = (box, list, pick) => { box.innerHTML = list.length ? list.map((x, i) => `<button data-c="${i}"><b>${esc(x.n)}</b><br><small style="color:#777">${esc(x.a || '')}</small></button>`).join('') : '<p class="note">찾지 못했어요. 동 이름이나 건물 이름을 넣어 보세요.</p>';
      box.querySelectorAll('[data-c]').forEach((b) => b.onclick = () => { box.innerHTML = ''; pick(list[+b.dataset.c]); }); };
    async function findTo() { const q = $('#mr-t').value.trim(); if (!q) return toast('도착할 곳을 적어 주세요'); $('#mr-tc').innerHTML = '<p class="note">찾는 중…</p>';
      try { const L = await geocode(q); if (L.length === 1) { $('#mr-tc').innerHTML = ''; S.to = L[0]; fillTo(); calc(); } else cands($('#mr-tc'), L, (x) => { S.to = x; $('#mr-t').value = x.n; fillTo(); calc(); }); }
      catch (e) { $('#mr-tc').innerHTML = '<p class="note">주소를 찾지 못했어요 — 인터넷 연결을 확인하거나, 아래 지도 앱 버튼으로 바로 찾아보세요.</p>'; calc(); } }
    async function setFrom() { const v = $('#mr-f').value; LS.set('from', v);
      if (v === 'here') { $('#mr-fc').innerHTML = '<p class="note">지금 위치를 찾는 중…</p>'; try { S.from = await here(); $('#mr-fc').innerHTML = ''; } catch (e) { S.from = null; $('#mr-fc').innerHTML = '<p class="note">위치를 가져오지 못했어요. 위치 권한을 켜거나 ⭐ 자주 가는 곳 · 직접 찾기를 골라 주세요. (지도 앱 버튼은 지금 위치에서 바로 길찾기를 해요)</p>'; } calc(); return; }
      if (v === 'q') { const q = (prompt('출발할 곳 (동 이름 · 역 · 건물)', '') || '').trim(); if (!q) { $('#mr-f').value = 'here'; return setFrom(); }
        try { const L = await geocode(q); cands($('#mr-fc'), L, (x) => { S.from = x; calc(); }); } catch (e) { $('#mr-fc').innerHTML = '<p class="note">찾지 못했어요</p>'; } return; }
      S.from = places()[+v] || null; $('#mr-fc').innerHTML = ''; calc(); }
    function links() { const t = S.to, f = S.from, tn = encodeURIComponent((t && t.n) || $('#mr-t').value.trim()), fn = f && f.n !== '지금 위치' ? encodeURIComponent(f.n) : '';
      const kakao = t ? (f && f.n !== '지금 위치' ? `https://map.kakao.com/link/from/${fn},${f.la},${f.lo}/to/${tn},${t.la},${t.lo}` : `https://map.kakao.com/link/to/${tn},${t.la},${t.lo}`) : `https://map.kakao.com/?q=${tn}`;
      const naver = `https://map.naver.com/p/search/${tn}`;
      const google = `https://www.google.com/maps/dir/?api=1${f ? `&origin=${f.la},${f.lo}` : ''}&destination=${t ? `${t.la},${t.lo}` : tn}&travelmode=transit`;
      return `<div class="apps"><a href="${kakao}" target="_blank" rel="noopener" style="background:#FEE500;color:#191919">카카오맵<br><small style="font-weight:400">실시간 길찾기</small></a><a href="${naver}" target="_blank" rel="noopener" style="background:#03C75A">네이버지도</a><a href="${google}" target="_blank" rel="noopener" style="background:#1a73e8">구글지도</a></div>`; }
    function calc() {
      const out = $('#mr-out'); if (!out) return; const f = S.from, t = S.to;
      if (!t) { out.innerHTML = $('#mr-t').value.trim() ? links() + '<p class="note">‘찾기’를 누르면 지도와 걸리는 시간을 보여 드려요.</p>' : ''; return; }
      const mapBox = (() => { const pts = [t].concat(f ? [f] : []), la1 = Math.min(...pts.map((p) => p.la)), la2 = Math.max(...pts.map((p) => p.la)), lo1 = Math.min(...pts.map((p) => p.lo)), lo2 = Math.max(...pts.map((p) => p.lo)), m = Math.max(0.006, (la2 - la1) * 0.25, (lo2 - lo1) * 0.25);
        return `<iframe class="map" title="지도" loading="lazy" src="https://www.openstreetmap.org/export/embed.html?bbox=${lo1 - m},${la1 - m},${lo2 + m},${la2 + m}&layer=mapnik&marker=${t.la},${t.lo}"></iframe>`; })();
      if (!f) { out.innerHTML = mapBox + links() + '<p class="note">출발지를 정하면 걸리는 시간과 나갈 시각을 계산해 드려요.</p>'; return; }
      const d = km(f, t), E = estimate(d), at = new Date($('#mr-at').value || Date.now()), sel = E.find((x) => x.k === S.mode) || E.find((x) => x.k === 'sub') || E[0];
      const leave = new Date(at.getTime() - (sel.m + S.pad) * 6e4), late = leave < new Date();
      out.innerHTML = mapBox + `<div class="res">${E.map((x) => `<div data-m="${x.k}" style="cursor:pointer;${x.k === sel.k ? 'outline:2.5px solid var(--mr,#2F6B5E)' : ''}">${x.e} ${x.t}<b>약 ${x.m >= 60 ? `${Math.floor(x.m / 60)}시간 ${x.m % 60}분` : `${x.m}분`}</b><small>${hm(new Date(at.getTime() - (x.m + S.pad) * 6e4))} 출발${o.fare && x.k !== 'walk' ? `<br>💳 약 ${fare(x.k, d).toLocaleString()}원${x.k === 'car' ? ' (택시)' : ''}` : ''}</small></div>`).join('')}</div>${o.fare ? '<p class="note">💳 교통비는 교통카드 · 성인 · 수도권 기준 어림값이에요 (택시는 막힘 · 심야 할증 빼고). 실제 요금은 바뀔 수 있어요.</p>' : ''}
        <div class="lv">${sel.e} <b>${sel.t}</b>(으)로 ${hm(at)}까지 가려면 <b style="font-size:17px">${hm(leave)}</b>에 나가세요${S.pad ? ` (여유 ${S.pad}분 포함)` : ''}.${late ? '<br>⚠️ 이미 지났어요 — 택시를 타거나 도착 시각을 미리 알려 주세요.' : ''}<br><small style="color:#666">직선 ${d < 1 ? Math.round(d * 1000) + 'm' : d.toFixed(1) + 'km'} · 평균 속도로 어림한 시간이에요. 배차 · 막힘은 지도 앱에서 확인하세요.</small></div>`
        + links() + `<p class="note">지도 © OpenStreetMap · 주소 찾기 Nominatim · 내 위치와 자주 가는 곳은 서버에 저장하지 않아요.</p>`;
      out.querySelectorAll('[data-m]').forEach((b) => b.onclick = () => { S.mode = b.dataset.m; LS.set('mode', S.mode); calc(); });
    }
    $('#mr-f').onchange = setFrom; $('#mr-tg').onclick = findTo; $('#mr-t').onkeydown = (e) => { if (e.key === 'Enter') findTo(); };
    $('#mr-at').onchange = calc;
    bg.querySelectorAll('[data-pad]').forEach((b) => b.onclick = () => { S.pad = +b.dataset.pad; LS.set('pad', S.pad); bg.querySelectorAll('[data-pad]').forEach((x) => x.classList.toggle('on', x === b)); calc(); });
    fillFrom(); fillTo(); setFrom();
    if (!o.to && o.prefer) { const P = places().find((p) => o.prefer.some((k) => p.n.indexOf(k) >= 0)); if (P) { S.to = P; $('#mr-t').value = P.n; fillTo(); calc(); } }
    if (o.to) { const P = places().find((p) => p.n === o.to); if (P) { S.to = P; fillTo(); calc(); } else findTo(); }
  }
  const button = (label, opts) => `<button type="button" data-mroute='${esc(JSON.stringify(opts || {}))}' style="border:0;border-radius:12px;min-height:40px;padding:0 12px;font:inherit;font-size:14px;font-weight:700;cursor:pointer;background:rgba(0,0,0,.06);color:inherit">${esc(label || '🚌 길찾기 · 시간 계산')}</button>`;
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-mroute]'); if (!b) return; e.preventDefault(); let o = {}; try { o = JSON.parse(b.dataset.mroute || '{}'); } catch (x) { } open(o); });
  window.MRoute = { open, button, estimate, km, fare };
})();
