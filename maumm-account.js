/* maumm-account.js — 모든 maumm.org 앱 공통 '내 정보'
   - 로그인한 계정(이메일)과 가입 방법(이메일 · Google), 가입한 날을 보여 줘요.
   - 비밀번호 바꾸기 메일, 계정 추가 · 바꾸기, 로그아웃, 회원 탈퇴.
   - 앱이 window.MAuthInst(Firebase Auth)를 줄 때만 나타나요. 비밀번호 · 카드 번호는 다루지 않아요. */
(function () {
  if (window.__maummAccount) return; window.__maummAccount = 1;
  const F = '"Pretendard","Noto Sans KR",system-ui,sans-serif';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const PROV = { password: '이메일 · 비밀번호', 'google.com': 'Google', phone: '휴대폰', 'apple.com': 'Apple' };
  const auth = () => window.MAuthInst || null;
  const user = () => { const a = auth(); return a && a.currentUser; };
  const day = (t) => { if (!t) return ''; const d = new Date(t); return isNaN(d) ? '' : d.getFullYear() + '. ' + (d.getMonth() + 1) + '. ' + d.getDate() + '.'; };

  function toast(t, ms) {
    const d = document.createElement('div'); d.textContent = t; d.setAttribute('role', 'status');
    d.style.cssText = 'position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#1E293B;color:#fff;padding:10px 16px;border-radius:12px;font:14px ' + F + ';z-index:2147483003;max-width:90vw;text-align:center;box-shadow:0 6px 20px rgba(0,0,0,.2)';
    document.body.appendChild(d); setTimeout(() => d.remove(), ms || 2800);
  }
  function css() {
    if (document.getElementById('macc-css')) return;
    const s = document.createElement('style'); s.id = 'macc-css';
    s.textContent = `
.macc-tab{position:fixed;right:0;top:42%;z-index:2147483000;border:0;border-radius:12px 0 0 12px;background:rgba(30,41,59,.82);color:#fff;width:30px;height:46px;font:16px/1 ${F};cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.18);padding:0}
.macc-tab:focus-visible,.macc button:focus-visible{outline:3px solid #60A5FA;outline-offset:2px}
.macc-bg{position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:2147483001;display:flex;align-items:flex-end;justify-content:center}
.macc{background:#fff;color:#1E293B;width:min(460px,100%);max-height:88vh;overflow:auto;border-radius:20px 20px 0 0;padding:22px 20px calc(20px + env(safe-area-inset-bottom));font:15px/1.55 ${F};box-shadow:0 -8px 30px rgba(0,0,0,.2)}
@media(min-width:700px){.macc-bg{align-items:center}.macc{border-radius:20px}}
.macc h2{font-size:19px;margin:0 0 14px;display:flex;justify-content:space-between;align-items:center}
.macc h2 button{border:0;background:#F1F5F9;border-radius:99px;width:34px;height:34px;font-size:18px;cursor:pointer;color:#334155}
.macc .card{background:#F8FAFC;border:1px solid #E2E8F0;border-radius:14px;padding:14px 16px;margin-bottom:14px}
.macc .lab{font-size:12.5px;color:#64748B;margin:0}
.macc .mail{font-size:17px;font-weight:700;word-break:break-all;margin:2px 0 10px}
.macc .row{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 6px}
.macc .chip{font-size:12.5px;background:#E0F2FE;color:#075985;border-radius:99px;padding:3px 10px}
.macc .chip.g{background:#FEF3C7;color:#92400E}
.macc .meta{font-size:13px;color:#64748B;margin:4px 0 0}
.macc .acts{display:grid;gap:8px}
.macc .acts button{display:flex;align-items:center;gap:10px;width:100%;text-align:left;border:1px solid #E2E8F0;background:#fff;border-radius:12px;padding:12px 14px;font:inherit;color:inherit;cursor:pointer}
.macc .acts button small{display:block;color:#64748B;font-size:12.5px}
.macc .acts .danger{color:#B91C1C;border-color:#FECACA;background:#FFF7F7}
.macc input{width:100%;box-sizing:border-box;border:1px solid #CBD5E1;border-radius:10px;padding:11px 12px;font:inherit;margin:8px 0 12px}
.macc .warn{background:#FEF2F2;color:#7F1D1D;border-radius:12px;padding:12px 14px;font-size:14px;margin:0 0 12px}
.macc .warn ul{margin:6px 0 0;padding-left:18px}
.macc .two{display:flex;gap:8px}.macc .two button{flex:1;border-radius:12px;padding:12px;font:inherit;font-weight:700;cursor:pointer;border:1px solid #CBD5E1;background:#fff}
.macc .two .red{background:#B91C1C;border-color:#B91C1C;color:#fff}.macc .two .red:disabled{opacity:.45;cursor:not-allowed}
@media(prefers-reduced-motion:no-preference){.macc{animation:maccUp .18s ease-out}@keyframes maccUp{from{transform:translateY(16px);opacity:.6}}}
@media print{.macc-tab{display:none}}`;
    document.head.appendChild(s);
  }

  let bg = null;
  function close() { if (bg) { bg.remove(); bg = null; } if (tab) try { tab.focus(); } catch (e) { /* */ } }
  function sheet(html) {
    css(); if (bg) bg.remove();
    bg = document.createElement('div'); bg.className = 'macc-bg';
    bg.innerHTML = `<div class="macc" role="dialog" aria-modal="true" aria-label="내 정보">${html}</div>`;
    bg.addEventListener('click', (e) => { if (e.target === bg) close(); });
    bg.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    document.body.appendChild(bg);
    const f = bg.querySelector('button,input'); if (f) setTimeout(() => f.focus(), 30);
    return bg.querySelector('.macc');
  }

  function info() {
    const u = user(); if (!u) return;
    const provs = (u.providerData || []).map((p) => p.providerId);
    const chips = provs.length ? provs.map((p) => `<span class="chip${p === 'google.com' ? ' g' : ''}">${esc(PROV[p] || p)}</span>`).join('') : '<span class="chip">이메일 · 비밀번호</span>';
    const hasPw = provs.includes('password');
    const m = u.metadata || {};
    const el = sheet(`<h2>내 정보 <button type="button" data-a="x" aria-label="닫기">×</button></h2>
<div class="card"><p class="lab">가입한 이메일</p><p class="mail">${esc(u.email || '(이메일 없음)')}</p>
<p class="lab">가입 방법</p><div class="row">${chips}</div>
${u.displayName ? `<p class="meta">이름 · ${esc(u.displayName)}</p>` : ''}
<p class="meta">${m.creationTime ? '가입한 날 · ' + day(m.creationTime) : ''}${m.lastSignInTime ? ' &nbsp;·&nbsp; 마지막 로그인 · ' + day(m.lastSignInTime) : ''}</p></div>
<div class="acts">
<button type="button" data-a="copy">📋 <span>이메일 복사하기</span></button>
${hasPw ? '<button type="button" data-a="pw">🔑 <span>비밀번호 바꾸기<small>이 이메일로 비밀번호 바꾸는 링크를 보내 드려요</small></span></button>' : ''}
${window.MBackup && window.MBackup.ok() ? '<button type="button" data-a="bak">🛟 <span>내 데이터 백업<small>이 앱 기록을 파일로 받거나 Google Drive로 보내요 · 하루 한 번 기기에 자동 보관</small></span></button>' : ''}
<button type="button" data-a="switch">👥 <span>계정 추가 · 바꾸기<small>로그아웃한 뒤 다른 이메일이나 Google로 들어가요</small></span></button>
<button type="button" data-a="out">🚪 <span>로그아웃</span></button>
<button type="button" data-a="del" class="danger">⚠️ <span>회원 탈퇴<small>이 앱의 내 계정을 지워요</small></span></button>
</div>`);
    el.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
      if (a === 'x') close();
      else if (a === 'copy') { try { await navigator.clipboard.writeText(u.email || ''); toast('이메일을 복사했어요'); } catch (er) { toast(u.email || ''); } }
      else if (a === 'pw') resetMail(u.email);
      else if (a === 'switch' || a === 'out') {
        try { if (window.MFindId && u.email) window.MFindId.remember(u.email); } catch (er) { /* */ }
        try { await auth().signOut(); } catch (er) { /* */ }
        close(); toast(a === 'switch' ? '로그아웃했어요 — 다른 계정으로 들어가 주세요' : '로그아웃했어요');
        if (a === 'switch') setTimeout(() => location.reload(), 600);
      } else if (a === 'bak') { close(); window.MBackup.sheet(); } else if (a === 'del') delSheet();
    });
  }

  async function resetMail(email) {
    const a = auth(); const key = a && ((a.config && a.config.apiKey) || (a.app && a.app.options && a.app.options.apiKey));
    if (!email || !key) { toast('지금은 보낼 수 없어요 — 로그인 화면의 \'비밀번호를 잊었어요\'를 눌러 주세요', 3800); return; }
    try {
      const r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=' + encodeURIComponent(key), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ requestType: 'PASSWORD_RESET', email }) });
      if (!r.ok) throw new Error(r.status);
      toast(email + ' 로 비밀번호 바꾸기 메일을 보냈어요 — 메일함(스팸함도)을 확인해 주세요', 4500);
    } catch (er) { toast('메일을 보내지 못했어요 — 잠시 뒤 다시 해 주세요', 3500); }
  }

  function delSheet() {
    const u = user(); if (!u) return;
    const el = sheet(`<h2>회원 탈퇴 <button type="button" data-a="x" aria-label="닫기">×</button></h2>
<div class="warn"><b>${esc(u.email || '')}</b> 계정을 지워요. 되돌릴 수 없어요.<ul>
<li>이 계정으로는 더 이상 로그인할 수 없어요.</li>
<li>가족 · 팀과 함께 쓰던 기록은 다른 구성원에게 그대로 남아요.</li>
<li>다시 쓰려면 새로 가입해야 해요.</li></ul></div>
<label for="macc-ok">확인을 위해 <b>탈퇴</b>라고 적어 주세요</label>
<input id="macc-ok" autocomplete="off" inputmode="text" placeholder="탈퇴">
<div class="two"><button type="button" data-a="x">취소</button><button type="button" class="red" data-a="go" disabled>계정 지우기</button></div>`);
    const inp = el.querySelector('#macc-ok'), go = el.querySelector('[data-a="go"]');
    inp.addEventListener('input', () => { go.disabled = inp.value.trim() !== '탈퇴'; });
    el.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      if (b.dataset.a === 'x') return close();
      if (b.dataset.a !== 'go' || go.disabled) return;
      go.disabled = true; go.textContent = '지우는 중…';
      const email = u.email;
      try {
        if (typeof window.MAccountCleanup === 'function') { try { await window.MAccountCleanup(u); } catch (er) { /* 앱 데이터 정리는 할 수 있는 만큼 */ } }
        await u.delete();
        try { sessionStorage.removeItem('maumm-del'); if (window.MFindId && window.MFindId.forget) window.MFindId.forget(email); } catch (er) { /* */ }
        close(); toast('탈퇴했어요. 그동안 고마웠어요.', 3500); setTimeout(() => location.reload(), 1200);
      } catch (er) {
        const c = (er && er.code) || '';
        if (/requires-recent-login/.test(c)) {
          const el2 = sheet(`<h2>한 번 더 로그인해 주세요 <button type="button" data-a="x" aria-label="닫기">×</button></h2>
<p>계정을 지키려고, 로그인한 지 오래되면 탈퇴 전에 다시 로그인해야 해요. 다시 로그인하면 바로 탈퇴 화면이 열려요.</p>
<div class="two"><button type="button" data-a="x">취소</button><button type="button" class="red" data-a="re">다시 로그인하기</button></div>`);
          el2.addEventListener('click', async (ev) => {
            const bb = ev.target.closest('[data-a]'); if (!bb) return;
            if (bb.dataset.a === 'x') return close();
            try { sessionStorage.setItem('maumm-del', email || '1'); if (window.MFindId && email) window.MFindId.remember(email); } catch (x) { /* */ }
            try { await auth().signOut(); } catch (x) { /* */ }
            close(); setTimeout(() => location.reload(), 300);
          });
        } else { go.disabled = false; go.textContent = '계정 지우기'; toast('탈퇴하지 못했어요' + (c ? ' (' + c.replace('auth/', '') + ')' : '') + ' — 잠시 뒤 다시 해 주세요', 4000); }
      }
    });
  }

  // ---- 로그인했을 때만 오른쪽 가장자리에 '내 정보' 탭 ----
  let tab = null, hooked = false;
  function sync() {
    const u = user();
    if (u && !tab) {
      css(); tab = document.createElement('button'); tab.type = 'button'; tab.className = 'macc-tab'; tab.textContent = '👤';
      tab.title = '내 정보'; tab.setAttribute('aria-label', '내 정보 (' + (u.email || '') + ')');
      tab.addEventListener('click', info); document.body.appendChild(tab);
      try { if (window.MFindId && u.email) window.MFindId.remember(u.email); } catch (e) { /* */ }
      let want = null; try { want = sessionStorage.getItem('maumm-del'); } catch (e) { /* */ }
      if (want && (want === '1' || want === u.email)) setTimeout(delSheet, 400);
    } else if (!u && tab) { tab.remove(); tab = null; close(); }
    else if (u && tab) tab.setAttribute('aria-label', '내 정보 (' + (u.email || '') + ')');
  }
  function hook() {
    const a = auth(); if (!a || hooked) return !!a; hooked = true;
    try { a.onAuthStateChanged(() => sync()); } catch (e) { setInterval(sync, 2000); }
    sync(); return true;
  }
  let n = 0; const t = setInterval(() => { if (hook() || ++n > 60) clearInterval(t); }, 500);
  window.MAccount = { open: info, del: delSheet };
})();
