/* maumm-findid.js — 🔎 아이디(이메일) 찾기 (maumm.org 모든 앱 공통)
   · 로그인 화면(이메일 칸 + 비밀번호 칸)을 스스로 찾아 '아이디가 기억나지 않아요' 링크를 붙여요.
   · 로그인에 성공한 이메일을 이 기기에만 기억해 두었다가 보여 줘요 (서버로 보내지 않아요 · maumm.org 앱끼리 함께 봐요).
   · "이 메일이 아이디가 맞나요?" — 앱의 비밀번호 찾기로 그 주소에 메일을 보내요. 가입된 주소면 메일이 도착해요.
     (가입 여부를 화면에 바로 보여 주지 않아요 — 남이 다른 사람 이메일을 알아내지 못하게)
   · 서버에서 다른 사람 계정을 찾아 주지 않아요. 기기 기록 · 메일 확인 · 관리자 문의로만 찾아요. */
(function () {
  'use strict';
  if (window.MFindId) return;
  const KEY = 'maumm-ids';
  const APP = (location.pathname.split('/').filter(Boolean)[0] || 'hub').slice(0, 30);
  const NAMES = { purchase: '마음 살림', 'nurse-united': '너윤아', maummd: '맘디', pingpong: '마비탁', diary: '나마다', ieum: '마음 이음', budget: '마음 가계부', exam: '마음 패스', selflaw: '셀프로', marin: '마린', work: '마음 일터', hub: 'maumm.org' };
  const okMail = (v) => /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(String(v || '').trim());
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const load = () => { try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } };
  const save = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* */ } };
  function remember(mail) {
    mail = String(mail || '').trim().toLowerCase(); if (!okMail(mail)) return;
    const o = load(), L = (o[APP] || []).filter((x) => x.m !== mail);
    L.unshift({ m: mail, at: Date.now() }); o[APP] = L.slice(0, 3); save(o);
  }
  function forget(app, mail) { const o = load(); o[app] = (o[app] || []).filter((x) => x.m !== mail); if (!o[app].length) delete o[app]; save(o); }
  const mask = (m) => { const [u, d] = m.split('@'); const uu = u.length <= 2 ? u[0] + '*' : u.slice(0, 2) + '*'.repeat(Math.min(6, u.length - 2)) + (u.length > 5 ? u.slice(-1) : ''); const dd = d.replace(/^([^.]{1,2})[^.]*/, (x, a) => a + '***'); return uu + '@' + (/(gmail|naver|daum|hanmail|kakao|nate|icloud|outlook|hotmail|yahoo)\./.test(d) ? d : dd); };

  // ---- 로그인 화면 찾기 ----
  const vis = (el) => !!(el && el.offsetParent !== null && el.getClientRects().length);
  function findForm() {
    const pws = [...document.querySelectorAll('input[type=password]')].filter(vis);
    if (!pws.length) return null;
    const pw = pws[0];
    const box = pw.closest('form,.card,.box,section,.login,.auth,[role=dialog],.modal,.sheet') || pw.parentElement && pw.parentElement.parentElement || document.body;
    let em = [...box.querySelectorAll('input')].filter(vis).find((i) => i.type === 'email' || /email|username/i.test(i.autocomplete || '') || /이메일|아이디|e-?mail/i.test((i.placeholder || '') + ' ' + (i.name || '') + ' ' + (i.id || '') + ' ' + (i.getAttribute('aria-label') || '')));
    if (!em) em = [...document.querySelectorAll('input[type=email]')].filter(vis)[0];
    if (!em) return null;
    // 가입 화면(비밀번호 확인 칸이 둘 이상)이면 링크를 붙이지 않아요
    if (pws.length > 1) return null;
    return { pw, em, box };
  }
  const resetBtn = (box) => [...(box || document).querySelectorAll('button,a,[role=button],span[data-act],small[data-act]')].filter(vis).find((b) => /비밀번호.{0,6}(찾기|잊|재설정|분실)|forgot|reset/i.test(b.textContent || ''));
  const googleBtn = () => [...document.querySelectorAll('button,a,[role=button]')].filter(vis).find((b) => /google|구글/i.test(b.textContent || ''));

  // ---- 로그인 성공 기억: 버튼 · Enter 뒤 20초 안에 비밀번호 칸이 사라지면 성공으로 봐요 ----
  let pending = null, timer = null;
  function arm() {
    const f = findForm(); if (!f || !okMail(f.em.value)) return;
    pending = f.em.value; clearInterval(timer); let n = 0;
    timer = setInterval(() => { n++; const still = [...document.querySelectorAll('input[type=password]')].some(vis);
      if (!still) { remember(pending); pending = null; clearInterval(timer); } else if (n > 40) { pending = null; clearInterval(timer); } }, 500);
  }
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('button,[type=submit],[role=button]'); if (b && !b.closest('.mfid')) setTimeout(arm, 0); }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target && e.target.type === 'password') setTimeout(arm, 0); }, true);

  // ---- 화면 ----
  function css() {
    if (document.getElementById('mfid-css')) return;
    const s = document.createElement('style'); s.id = 'mfid-css';
    s.textContent = `.mfid-link{display:inline-block;margin:6px 0 2px;font-size:13px;color:#4F46E5;text-decoration:underline;cursor:pointer;background:none;border:0;padding:0;font-family:inherit}
.mfid{position:fixed;inset:0;z-index:2147483000;background:rgba(15,23,42,.45);display:flex;align-items:flex-end;justify-content:center;font-family:'Noto Sans KR','Apple SD Gothic Neo',system-ui,sans-serif}
.mfid .bx{background:#fff;color:#1B2623;width:100%;max-width:460px;max-height:88vh;overflow:auto;border-radius:18px 18px 0 0;padding:18px 18px 22px;box-shadow:0 -8px 30px rgba(0,0,0,.18)}
@media(min-width:600px){.mfid{align-items:center}.mfid .bx{border-radius:18px}}
.mfid h3{margin:0 0 6px;font-size:18px}.mfid h4{margin:16px 0 6px;font-size:14.5px}.mfid p{margin:4px 0;font-size:13.5px;line-height:1.55;color:#475569}
.mfid .it{display:flex;align-items:center;gap:8px;border:1px solid #E2E8F0;border-radius:12px;padding:8px 10px;margin:6px 0}
.mfid .it b{flex:1;font-size:14.5px;word-break:break-all}.mfid .it small{color:#94A3B8;font-size:11.5px;display:block;font-weight:400}
.mfid button.b{border:0;border-radius:10px;padding:8px 12px;font:600 13.5px inherit;font-family:inherit;cursor:pointer;background:#4F46E5;color:#fff}
.mfid button.g{background:#F1F5F9;color:#334155}.mfid button.x{background:none;color:#94A3B8;padding:4px 6px}
.mfid input{width:100%;box-sizing:border-box;border:1px solid #CBD5E1;border-radius:10px;padding:10px;font:15px inherit;font-family:inherit;margin:4px 0}
.mfid .row{display:flex;gap:6px;justify-content:flex-end;margin-top:8px}
.mfid-g{margin:2px 0 10px}.mfid-gb{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;min-height:46px;border:1px solid #DADCE0;border-radius:12px;background:#fff;color:#3C4043;font:600 15px 'Noto Sans KR',system-ui,sans-serif;cursor:pointer}.mfid-gb:active{background:#F1F3F4}
.mfid-or{display:flex;align-items:center;gap:8px;margin:10px 0 2px;color:#94A3B8;font-size:12px}.mfid-or:before,.mfid-or:after{content:'';flex:1;height:1px;background:#E2E8F0}`;
    document.head.appendChild(s);
  }
  function close() { const m = document.querySelector('.mfid'); if (m) m.remove(); }
  function open() {
    css(); close();
    const f = findForm(), o = load();
    const mine = (o[APP] || []), others = Object.entries(o).filter(([a]) => a !== APP).flatMap(([a, L]) => L.map((x) => ({ ...x, a })));
    const seen = new Set(mine.map((x) => x.m)), oth = others.filter((x) => !seen.has(x.m) && (seen.add(x.m), true)).slice(0, 4);
    const row = (x, a) => `<div class="it"><b data-full="${esc(x.m)}">${esc(mask(x.m))}<small>${a ? esc(NAMES[a] || a) + '에서 씀 · ' : ''}${new Date(x.at).toLocaleDateString('ko-KR')} 로그인</small></b><button class="b g" data-show>보기</button><button class="b" data-use="${esc(x.m)}">넣기</button><button class="b x" data-del="${esc(a || APP)}|${esc(x.m)}" title="이 기기 기록에서 지우기">✕</button></div>`;
    const g = googleBtn();
    const m = document.createElement('div'); m.className = 'mfid';
    m.innerHTML = `<div class="bx" role="dialog" aria-label="아이디 찾기"><h3>🔎 아이디(이메일) 찾기</h3>
<p>${esc(NAMES[APP] || '')} 아이디는 <b>가입할 때 쓴 이메일 주소</b>예요.</p>
<h4>① 이 기기에서 로그인했던 아이디</h4>
${mine.length ? mine.map((x) => row(x)).join('') : '<p>이 앱에서 로그인한 기록이 이 기기에 없어요.</p>'}
${oth.length ? `<p style="margin-top:8px">다른 마음엠 앱에서 쓴 아이디 — 같은 메일로 가입했을 수 있어요.</p>${oth.map((x) => row(x, x.a)).join('')}` : ''}
<p style="font-size:12px;color:#94A3B8">이 목록은 이 기기에만 있어요 (서버로 보내지 않아요). 다른 사람과 같이 쓰는 기기면 ✕로 지워 주세요.</p>
<h4>② 이 메일이 아이디가 맞는지 확인</h4>
<p>떠오르는 메일 주소를 넣으면 <b>비밀번호 재설정 메일</b>을 보내요. 메일이 도착하면 그 주소가 아이디예요. (스팸함도 봐 주세요 · 가입 여부는 화면에 바로 보여 주지 않아요)</p>
<input type="email" id="mfidMail" placeholder="예: myname@naver.com" autocomplete="email" inputmode="email">
<div class="row"><button class="b" data-try>📧 이 주소로 확인 메일 보내기</button></div>
${g ? `<h4>③ Google로 가입했나요?</h4><p>이메일 · 비밀번호 대신 <b>‘${esc((g.textContent || 'Google').trim().slice(0, 24))}’</b> 버튼으로 가입했다면 그 버튼으로 로그인하면 돼요.</p>` : ''}
<h4>${g ? '④' : '③'} 그래도 모르겠다면</h4>
<p>· 함께 쓰는 <b>관리자 · 수간호사 · 가족(부모님)</b>에게 내가 가입한 메일 주소를 물어보세요. 초대해 준 사람이 알고 있을 때가 많아요.<br>· 자주 쓰는 메일함(네이버 · 구글 · 다음 · 카카오)에서 <b>‘maumm’</b>이나 앱 이름을 검색하면 가입 · 인증 메일이 나올 수 있어요.<br>· 화면 아래 <b>문의</b> 메일로 앱 이름 · 가입한 때를 적어 보내 주세요.</p>
<div class="row"><button class="b g" data-close>닫기</button></div></div>`;
    document.body.appendChild(m);
    m.addEventListener('click', (e) => {
      const t = e.target;
      if (t === m || t.closest('[data-close]')) return close();
      const sh = t.closest('[data-show]'); if (sh) { const b = sh.parentElement.querySelector('b[data-full]'); const sm = b.querySelector('small'); b.firstChild.nodeValue = b.firstChild.nodeValue.includes('*') ? b.dataset.full : mask(b.dataset.full); sh.textContent = sh.textContent === '보기' ? '가리기' : '보기'; void sm; return; }
      const u = t.closest('[data-use]'); if (u) { fill(u.dataset.use); close(); return; }
      const d = t.closest('[data-del]'); if (d) { const [a, ml] = d.dataset.del.split('|'); forget(a, ml); open(); return; }
      if (t.closest('[data-try]')) {
        const v = (m.querySelector('#mfidMail').value || '').trim();
        if (!okMail(v)) { toast('메일 주소를 정확히 넣어 주세요'); return; }
        const ff = findForm(); fill(v); const rb = resetBtn(ff && ff.box) || resetBtn(document);
        if (typeof window.MFindIdReset === 'function') { close(); Promise.resolve(window.MFindIdReset(v)).then(() => toast('📧 가입된 주소라면 곧 메일이 도착해요')).catch(() => toast('📧 가입된 주소라면 곧 메일이 도착해요')); return; }
        if (rb) { close(); rb.click(); setTimeout(() => toast('가입된 주소라면 비밀번호 재설정 메일이 도착해요 — 그 주소가 아이디예요', 4200), 400); return; }
        toast('이 앱에는 비밀번호 찾기 버튼이 없어요 — ③ · ④를 봐 주세요'); return;
      }
    });
  }
  function fill(v) {
    const f = findForm(); if (!f) return;
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(f.em, v);
    f.em.dispatchEvent(new Event('input', { bubbles: true })); f.em.dispatchEvent(new Event('change', { bubbles: true }));
    try { f.pw.focus(); } catch (e) { /* */ }
  }
  function toast(t, ms) {
    const d = document.createElement('div'); d.textContent = t;
    d.style.cssText = 'position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#1E293B;color:#fff;padding:10px 16px;border-radius:12px;font:14px "Noto Sans KR",system-ui,sans-serif;z-index:2147483001;max-width:90vw;text-align:center;box-shadow:0 6px 20px rgba(0,0,0,.2)';
    document.body.appendChild(d); setTimeout(() => d.remove(), ms || 2600);
  }
  // ---- 🟢 Google로 계속하기: 앱이 window.MGoogleLogin을 주면 로그인 화면 맨 위에 붙여요 (웹 브라우저에서만) ----
  const inApp = () => !!(window.NativeDoc || window.Android || /; wv\)|\bwv\b/.test(navigator.userAgent));
  const GERR = { 'auth/operation-not-allowed': 'Google 로그인이 아직 켜지지 않았어요 — 관리자가 켜면 쓸 수 있어요. 지금은 이메일로 로그인해 주세요.', 'auth/unauthorized-domain': '이 주소에서는 아직 Google 로그인을 쓸 수 없어요 — maumm.org에서 열어 주세요.', 'auth/popup-blocked': '팝업이 막혔어요 — 브라우저에서 팝업을 허용하고 다시 눌러 주세요.', 'auth/account-exists-with-different-credential': '이 메일은 다른 방법으로 가입돼 있어요 — 이메일 · 비밀번호로 로그인해 주세요.', 'auth/network-request-failed': '인터넷 연결을 확인해 주세요.' };
  async function google() {
    if (inApp()) { toast('설치한 앱에서는 아직 Google 로그인이 안 돼요 — maumm.org 웹에서 써 주세요', 3800); return; }
    try { const r = await window.MGoogleLogin(); const m = r && r.user && r.user.email; if (m) remember(m); }
    catch (e) { const c = (e && e.code) || ''; if (/popup-closed|cancelled-popup/.test(c)) return; toast(GERR[c] || ('Google 로그인을 못 했어요' + (c ? ' (' + c.replace('auth/', '') + ')' : '')), 4200); }
  }
  function attachG(f) {
    if (typeof window.MGoogleLogin !== 'function' || f.box.querySelector('.mfid-g')) return;
    const g = document.createElement('div'); g.className = 'mfid-g';
    g.innerHTML = `<button type="button" class="mfid-gb"><svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.2l7.8 6.1C12.3 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.4 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.7l-7.8-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.8-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.7-4.1-13.6-9.8l-7.8 6.1C6.6 42.6 14.6 48 24 48z"/></svg><span>Google로 계속하기</span></button><div class="mfid-or"><span>또는 이메일로</span></div>`;
    g.querySelector('button').addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); google(); });
    const first = [...f.box.querySelectorAll('input,label')].filter(vis)[0];
    const anchor = first && (first.closest('label') || first);
    if (anchor && anchor.parentElement) anchor.parentElement.insertBefore(g, anchor); else f.box.prepend(g);
  }

  // ---- 중복 가입 막기: 가입 화면에서 이미 쓰던 이메일이면 알려 줘요 (이 기기 기록만 써요) ----
  function signupBox() {
    const pws = [...document.querySelectorAll('input[type=password]')].filter(vis);
    const btn = [...document.querySelectorAll('button,[role=button]')].filter(vis).find((b) => /가입하기|회원\s*가입|계정\s*만들|가입\s*완료|sign\s*up|create/i.test(b.textContent || '') && !/처음\s*가입$/.test((b.textContent || '').trim()));
    if (!pws.length || (!btn && pws.length < 2)) return null;
    const box = pws[0].closest('form,.card,.box,section,.login,.auth,[role=dialog],.modal,.sheet') || document.body;
    const em = [...box.querySelectorAll('input')].filter(vis).find((i) => i.type === 'email' || /이메일|e-?mail/i.test((i.placeholder || '') + ' ' + (i.name || '') + ' ' + (i.id || '') + ' ' + (i.getAttribute('aria-label') || '')));
    return em ? { em, box } : null;
  }
  function dupCheck(em) {
    const v = String(em.value || '').trim().toLowerCase(); let tip = em.parentElement && em.parentElement.querySelector('.mfid-dup');
    const o = load(); const here = (o[APP] || []).some((x) => x.m === v);
    const other = Object.keys(o).filter((k) => k !== APP && (o[k] || []).some((x) => x.m === v)).map((k) => NAMES[k] || k);
    if (!okMail(v) || (!here && !other.length)) { if (tip) tip.remove(); return; }
    if (!tip) { tip = document.createElement('div'); tip.className = 'mfid-dup'; tip.setAttribute('role', 'note'); em.insertAdjacentElement('afterend', tip); }
    tip.style.cssText = 'margin:6px 0 4px;padding:9px 12px;border-radius:10px;font-size:13.5px;line-height:1.5;' + (here ? 'background:#FEF3C7;color:#78350F' : 'background:#E0F2FE;color:#0C4A6E');
    tip.textContent = here ? '이 기기에서 이미 이 이메일로 가입했어요 — 새로 가입하지 말고 로그인해 주세요. 비밀번호가 기억나지 않으면 \'비밀번호를 잊었어요\'를 눌러요.'
      : other.join(' · ') + '에서 쓰는 이메일이에요. 같은 이메일로 가입하면 앱마다 아이디가 하나로 맞춰져서 헷갈리지 않아요.';
  }
  document.addEventListener('input', (e) => { const sb = e.target && e.target.tagName === 'INPUT' && signupBox(); if (sb && sb.em === e.target) dupCheck(e.target); }, true);
  // ---- 로그인 화면에 링크 붙이기 ----
  function attach() {
    const f = findForm(); if (!f) return;
    attachG(f);
    if (f.box.querySelector('.mfid-link')) return;
    const a = document.createElement('button'); a.type = 'button'; a.className = 'mfid-link'; a.textContent = '🔎 아이디(이메일)가 기억나지 않아요';
    a.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); open(); });
    const rb = resetBtn(f.box);
    if (rb && rb.parentElement && f.box.contains(rb)) rb.insertAdjacentElement('afterend', a), a.style.marginLeft = '10px';
    else (f.pw.closest('label') || f.pw).insertAdjacentElement('afterend', a);
    css();
  }
  let q = 0; const mo = new MutationObserver(() => { if (q) return; q = requestAnimationFrame(() => { q = 0; attach(); }); });
  const start = () => { attach(); mo.observe(document.body, { childList: true, subtree: true }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.MFindId = { open, remember, list: load, google, forget: (m) => forget(APP, String(m || '').trim().toLowerCase()) };
  // 로그인한 뒤 '내 정보'(계정 확인 · 로그아웃 · 탈퇴)를 함께 불러와요
  try { const me = document.currentScript || [...document.scripts].find((x) => /maumm-findid\.js/.test(x.src)); const s2 = document.createElement('script'); const dir = (me && me.src ? me.src.replace(/maumm-findid\.js.*$/, '') : '../'); s2.src = dir + 'maumm-account.js'; s2.defer = true; document.head.appendChild(s2); const s3 = document.createElement('script'); s3.src = dir + 'maumm-update.js'; s3.defer = true; document.head.appendChild(s3); const s4 = document.createElement('script'); s4.src = dir + 'maumm-backup.js'; s4.defer = true; document.head.appendChild(s4);  // 알림 도우미: 이 앱에 자기 알림 도우미(sw.js)가 없으면 공통 도우미를 붙여요 (아이폰 홈 화면 앱 알림용)
    if ('serviceWorker' in navigator) navigator.serviceWorker.getRegistration().then((r) => { if (!r) navigator.serviceWorker.register(dir + 'maumm-sw.js', { scope: dir }).catch(() => { }); }).catch(() => { }); } catch (e) { /* */ }
})();
