/* maumm-i18n.js — 🌐 한국어 · English · 日本語 전환 (maumm.org 앱 공통)
   - 화면 문구를 앱 안의 번역표로 바꿔요. 기록 내용은 밖으로 보내지 않아요.
   - 한 칸(글 조각)의 한글이 모두 번역표에 있을 때만 바꿔요 → 사용자가 쓴 기록 · 이름은 그대로 둬요.
   - 번역표: MI18N.add([[ko, en, ja], ...]) — 여러 번 불러도 돼요.
   - 언어: localStorage 'maumm-lang' (ko | en | ja). 처음엔 휴대폰 언어를 따라가요.
   - AI 답도 고른 언어로 (maumm-ai.js가 MI18N.lang()을 읽어요). */
(function () {
  'use strict';
  const LS = 'maumm-lang', LANGS = { ko: '한국어', en: 'English', ja: '日本語' };
  const SEG = /[가-힣][가-힣 ·,.?!~%\-]*[가-힣.?!]|[가-힣]/g, HAS = /[가-힣]/;
  const D = { en: Object.create(null), ja: Object.create(null) };
  const get = () => { try { return localStorage.getItem(LS); } catch (e) { return null; } };
  let lang = get();
  if (!LANGS[lang]) { const n = (navigator.language || 'ko').slice(0, 2); lang = n === 'ja' ? 'ja' : (n === 'ko' ? 'ko' : (n ? 'en' : 'ko')); }
  const ORIG = new WeakMap(), DONE = new WeakMap(), AORIG = new WeakMap();
  const ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  const SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, NOSCRIPT: 1, CODE: 1, PRE: 1 };

  function add(rows) {
    (rows || []).forEach((r) => { if (!r || !r[0]) return; const k = String(r[0]).trim(); if (r[1] != null) D.en[k] = r[1]; if (r[2] != null) D.ja[k] = r[2]; });
    if (lang !== 'ko' && started) schedule(document.body);
  }
  // 한 줄 번역: 한글 조각이 모두 번역표에 있으면 바꾼 글, 아니면 null
  function tr(s, L) {
    L = L || lang; if (L === 'ko' || !s || !HAS.test(s)) return null;
    s = s.replace(/(^|[\s(])예\s?:/g, (m, b) => b + (L === 'ja' ? '例：' : 'e.g.:'));
    s = dates(s, L);
    if (!HAS.test(s)) return s;
    const T = D[L]; const whole = s.trim(); if (T[whole] != null) return s.replace(whole, T[whole]);
    let ok = true;
    const out = s.replace(SEG, (m, off) => {
      const k = m.trim(); let v = T[k];
      if (v == null && /[.?!]\s/.test(k)) { // 여러 문장이 붙은 조각은 문장별로
        const ps = k.split(/(?<=[.?!])\s+/); const vs = ps.map((x) => T[x] != null ? T[x] : T[x.replace(/[.?!]$/, '')]);
        if (vs.every((x) => x != null)) v = vs.join(L === 'ja' ? '' : ' ');
      }
      if (v == null) { ok = false; return m; }
      if (L === 'en' && v) { const pc = s[off - 1] || '', nc = s[off + m.length] || '';
        if (/[A-Za-z0-9)\]%]/.test(pc) && /^[A-Za-z0-9(]/.test(v)) v = ' ' + v;
        if (/[A-Za-z0-9(]/.test(nc) && /[A-Za-z0-9)%.,]$/.test(v)) v = v + ' '; }
      return m.replace(k, v);
    });
    if (!ok) return null;
    return L === 'en' ? tidyEn(out) : out.replace(/\s+([、。])/g, '$1');
  }
  // 날짜 · 요일 (화면에서 만들어지는 글이라 번역표 대신 규칙으로)
  const WD = '일월화수목금토', WEN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], WJA = ['日', '月', '火', '水', '木', '金', '土'];
  const WFULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MEN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function dates(s, L) {
    const t = s.trim();
    if (t.length === 1 && WD.includes(t)) return s.replace(t, L === 'ja' ? WJA[WD.indexOf(t)] : WEN[WD.indexOf(t)]);
    const wd = (c, full) => L === 'ja' ? WJA[WD.indexOf(c)] + (full ? '曜日' : '') : (full ? WFULL : WEN)[WD.indexOf(c)];
    s = s.replace(/(\d{4})\s*년\s*(\d{1,2})\s*월(?:\s*(\d{1,2})\s*일)?/g, (m, y, mo, d) => L === 'ja' ? `${y}年${+mo}月${d ? +d + '日' : ''}` : `${d ? MEN[mo - 1] + ' ' + +d + ', ' : MEN[mo - 1] + ' '}${y}`);
    s = s.replace(/(\d{1,2})\s*월\s*(\d{1,2})\s*일(?:\s*\(?\s*([일월화수목금토])(요일)?\s*\)?)?/g, (m, mo, d, w, full) => L === 'ja' ? `${+mo}月${+d}日${w ? (full ? ' ' + wd(w, 1) : `(${wd(w)})`) : ''}` : `${MEN[mo - 1]} ${+d}${w ? (full ? ', ' + wd(w, 1) : ` (${wd(w)})`) : ''}`);
    s = s.replace(/([일월화수목금토])요일/g, (m, w) => wd(w, 1));
    s = s.replace(/\(([일월화수목금토])\)/g, (m, w) => `(${wd(w)})`);
    return s;
  }
  function tidyEn(s) { // 숫자 · 영문 사이 띄어쓰기 정리
    return s.replace(/(\d)([A-Za-z])/g, (m, a, b) => a + ' ' + b).replace(/([a-z])(\d)/g, '$1 $2').replace(/ {2,}/g, ' ').replace(/ ([,.!?)])/g, '$1');
  }
  function skip(el) {
    for (let e = el; e && e !== document.body; e = e.parentElement) {
      if (SKIP[e.tagName] || e.isContentEditable || (e.hasAttribute && (e.hasAttribute('data-noi18n') || e.getAttribute('translate') === 'no'))) return true;
    }
    return false;
  }
  function doText(n) {
    const cur = n.nodeValue, mine = DONE.has(n) && DONE.get(n) === cur;
    if (lang === 'ko') { if (mine) n.nodeValue = ORIG.get(n); ORIG.delete(n); DONE.delete(n); return; }
    const base = mine ? ORIG.get(n) : cur; if (!base || !HAS.test(base)) return;
    const t = tr(base);
    if (t == null) { if (mine) n.nodeValue = base; ORIG.delete(n); DONE.delete(n); return; }
    ORIG.set(n, base); DONE.set(n, t); if (cur !== t) n.nodeValue = t;
  }
  function doAttrs(el) {
    let o = AORIG.get(el);
    ATTRS.forEach((a) => {
      if (!el.hasAttribute(a)) return; const v = el.getAttribute(a);
      if (o && o[a] && o[a].t === v) { if (lang === 'ko') { el.setAttribute(a, o[a].k); delete o[a]; } return; }
      if (lang === 'ko' || !HAS.test(v)) return; const t = tr(v); if (t == null) return;
      if (!o) { o = {}; AORIG.set(el, o); } o[a] = { k: v, t }; el.setAttribute(a, t);
    });
    if (el.tagName === 'INPUT' && /^(button|submit)$/i.test(el.type) && el.value && HAS.test(el.value) && lang !== 'ko') { const t = tr(el.value); if (t != null) el.value = t; }
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { if (!skip(root.parentElement)) doText(root); return; }
    if (root.nodeType === 1 && root.tagName === 'TEXTAREA') { doAttrs(root); return; }
    if (root.nodeType !== 1 || skip(root)) return;
    doAttrs(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, { acceptNode: (n) => { if (n.nodeType === 1 && n.tagName === 'TEXTAREA') { doAttrs(n); return NodeFilter.FILTER_REJECT; } return (n.nodeType === 1 && (SKIP[n.tagName] || n.isContentEditable || n.hasAttribute('data-noi18n'))) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; } });
    let n; while ((n = w.nextNode())) { if (n.nodeType === 3) doText(n); else doAttrs(n); }
  }
  let started = false, mo = null, pend = new Set(), raf = 0;
  function schedule(n) { pend.add(n); if (!raf) raf = requestAnimationFrame(flush); }
  function flush() { raf = 0; const l = [...pend]; pend.clear(); if (mo) mo.disconnect(); try { l.forEach(walk); doTitle(); } finally { if (mo) observe(); } }
  function observe() { mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS }); }
  let tKo = null;
  function doTitle() { const t = document.title; if (lang === 'ko') { if (tKo != null) { document.title = tKo; tKo = null; } return; } if (tKo == null) tKo = t; const x = tr(tKo); if (x != null && x !== t) document.title = x; }
  function start() {
    if (started || !document.body) return; started = true;
    mo = new MutationObserver((ms) => { ms.forEach((m) => { if (m.type === 'childList') m.addedNodes.forEach(schedule); else schedule(m.target); }); });
    observe(); schedule(document.body);
  }
  // 알림 · 확인 창도 번역
  const A = window.alert, C = window.confirm, P = window.prompt;
  window.alert = (m) => A.call(window, (lang !== 'ko' && tr(String(m))) || m);
  window.confirm = (m) => C.call(window, (lang !== 'ko' && tr(String(m))) || m);
  window.prompt = (m, d) => P.call(window, (lang !== 'ko' && tr(String(m))) || m, d);

  function set(L) {
    if (!LANGS[L]) return; lang = L; try { localStorage.setItem(LS, L); } catch (e) { }
    document.documentElement.lang = L;
    if (!started) start(); else schedule(document.body);
    (window.MI18N._on || []).forEach((f) => { try { f(L); } catch (e) { } });
    const b = document.getElementById('mi18n-btn'); if (b) b.textContent = '🌐 ' + ({ ko: '한', en: 'EN', ja: '日' })[L];
    document.querySelectorAll('[data-mi18n]').forEach(fillPick);
  }
  // 설정 화면용 언어 고르기 — 앱 설정 화면에 <div data-mi18n></div> 를 두면 채워져요
  function fillPick(el) {
    el.setAttribute('translate', 'no'); el.setAttribute('data-noi18n', '');
    const note = lang === 'ja' ? '一部は韓国語のまま表示されます' : lang === 'en' ? 'Some text may stay in Korean' : '일부 문구는 한국어로 남을 수 있어요';
    const ttl = lang === 'ja' ? '言語' : lang === 'en' ? 'Language' : '언어';
    el.innerHTML = `<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><b style="font-size:15px;min-width:64px">🌐 ${ttl}</b><div role="radiogroup" aria-label="Language · 언어 · 言語" style="display:flex;gap:6px;flex-wrap:wrap">` +
      Object.entries(LANGS).map(([k, n]) => `<button type="button" role="radio" aria-checked="${k === lang}" data-ml="${k}" style="min-height:44px;padding:8px 14px;border-radius:12px;border:1.5px solid ${k === lang ? '#2F6B5E' : 'rgba(0,0,0,.15)'};background:${k === lang ? '#2F6B5E' : '#fff'};color:${k === lang ? '#fff' : '#333'};font:600 14px system-ui,sans-serif;cursor:pointer">${n}</button>`).join('') +
      `</div></div><div style="font-size:12px;color:#888;margin-top:4px">${note}</div>`;
    el.querySelectorAll('[data-ml]').forEach((x) => x.onclick = (e) => { e.preventDefault(); e.stopPropagation(); set(x.dataset.ml); });
    el._ml = lang;
  }
  let pr = 0;
  function picks() { pr = 0; document.querySelectorAll('[data-mi18n]').forEach((el) => { if (el._ml !== lang || !el.firstChild) fillPick(el); }); }
  function pickWatch() { picks(); new MutationObserver(() => { if (!pr) pr = requestAnimationFrame(picks); }).observe(document.body, { childList: true, subtree: true }); }
  // 🌐 언어 고르기 버튼 (오른쪽 아래 작게) — <script ... data-pos="tl|tr|bl|br" data-bottom="70">
  function button() {
    if (document.getElementById('mi18n-btn')) return;
    const sc = document.currentScript || document.querySelector('script[src*="maumm-i18n"]') || { dataset: {} };
    const pos = (sc.dataset && sc.dataset.pos) || 'bl', off = (sc.dataset && sc.dataset.bottom) || '78';
    const b = document.createElement('button'); b.id = 'mi18n-btn'; b.type = 'button'; b.setAttribute('translate', 'no');
    b.setAttribute('aria-label', 'Language · 언어 · 言語'); b.textContent = '🌐 ' + ({ ko: '한', en: 'EN', ja: '日' })[lang];
    const v = pos[0] === 't' ? 'top:max(8px,env(safe-area-inset-top))' : `bottom:calc(${off}px + env(safe-area-inset-bottom))`, h = pos[1] === 'l' ? 'left:8px' : 'right:8px';
    b.style.cssText = `position:fixed;${v};${h};z-index:2147483000;border:1px solid rgba(0,0,0,.12);background:rgba(255,255,255,.92);color:#333;border-radius:16px;padding:4px 10px;min-height:32px;font:600 13px/1 system-ui,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.12);cursor:pointer`;
    b.onclick = () => {
      let m = document.getElementById('mi18n-menu'); if (m) { m.remove(); return; }
      m = document.createElement('div'); m.id = 'mi18n-menu'; m.setAttribute('translate', 'no'); m.setAttribute('role', 'menu');
      const r = b.getBoundingClientRect();
      m.style.cssText = `position:fixed;${pos[0] === 't' ? `top:${r.bottom + 6}px` : `bottom:${innerHeight - r.top + 6}px`};${pos[1] === 'l' ? `left:${r.left}px` : `right:${innerWidth - r.right}px`};z-index:2147483001;background:#fff;border-radius:12px;box-shadow:0 6px 24px rgba(0,0,0,.18);padding:6px;min-width:150px`;
      m.innerHTML = Object.entries(LANGS).map(([k, n]) => `<button type="button" role="menuitemradio" aria-checked="${k === lang}" data-l="${k}" style="display:block;width:100%;text-align:left;border:0;background:${k === lang ? '#EEF3F1' : '#fff'};padding:10px 12px;border-radius:8px;font:15px system-ui,sans-serif;cursor:pointer;min-height:44px">${k === lang ? '✓ ' : ''}${n}</button>`).join('') + `<div style="font:12px system-ui;color:#777;padding:4px 10px 6px">${lang === 'ja' ? '一部は韓国語のまま表示されます' : lang === 'en' ? 'Some text may stay in Korean' : '일부 문구는 한국어로 남을 수 있어요'}</div>`;
      m.querySelectorAll('[data-l]').forEach((x) => x.onclick = () => { m.remove(); set(x.dataset.l); });
      document.body.appendChild(m);
      setTimeout(() => document.addEventListener('click', function f(e) { if (!m.contains(e.target) && e.target !== b) { m.remove(); document.removeEventListener('click', f); } }), 0);
    };
    document.body.appendChild(b);
  }
  window.MI18N = { add, pick: fillPick, tr: (s, L) => tr(s, L) || s, lang: () => lang, set, langs: LANGS, onChange: (f) => { (window.MI18N._on = window.MI18N._on || []).push(f); }, _on: [] };
  const boot = () => { document.documentElement.lang = lang; const sc = document.querySelector('script[src*="maumm-i18n"]'); if (sc && sc.dataset.btn === '1') button(); pickWatch(); if (lang !== 'ko') start(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
