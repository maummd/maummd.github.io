/* maumm-chat.js — maumm.org 앱 공용 채팅방 (MChat)
   앱은 저장 방법만 넘겨줘요 (게시판 MBoard와 같은 방식):
   MChat.open({ key, title, sub, color, me:{uid,name}, anon:false, admin:false,
                listen(cb, err)→끊기함수,  add({uid,name,body,at,tag?})→Promise,  del(id)→Promise (선택),  report(id)→Promise (선택),
                crisis:true, note:'안내 한 줄' })
   메시지: { id, uid, name, body, at(ISO), tag? (익명방: 별명 표시용) }
   MChat.unread(list, key, uid) → 안 읽은 수 ·  MChat.local(key) → 이 기기 저장(시험 · 오프라인용) 어댑터 */
(function () {
  'use strict';
  if (window.MChat) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  const RISK = /죽고\s*싶|자살|자해|극단적\s*선택|살고\s*싶지\s*않|사라지고\s*싶|목숨을|손목을|뛰어내리/;
  const PII = /\d{6}\s*-\s*[1-4]\d{6}|01[016789][-\s]?\d{3,4}[-\s]?\d{4}|\d{4}[-\s]\d{4}[-\s]\d{4}[-\s]\d{4}/;
  const linkify = (t) => esc(t).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>').replace(/\n/g, '<br>');
  const day = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : `${d.getMonth() + 1}월 ${d.getDate()}일 ${'일월화수목금토'[d.getDay()]}요일`; };
  const hm = (iso) => { const d = new Date(iso); if (isNaN(d)) return ''; const h = d.getHours(); return `${h < 12 ? '오전' : '오후'} ${(h % 12) || 12}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const CSS = `.mc-bg{position:fixed;inset:0;z-index:2147482900;background:#EEF1F0;display:flex;flex-direction:column;font:15px/1.55 'Noto Sans KR','Apple SD Gothic Neo',system-ui,sans-serif;color:#222}
.mc-top{display:flex;align-items:center;gap:8px;padding:10px 12px;padding-top:max(10px,env(safe-area-inset-top));background:#fff;border-bottom:1px solid #E2E5E3}
.mc-top b{display:block;font-size:17px;line-height:1.25}.mc-top small{display:block;color:#888;font-size:12px}
.mc-x{border:0;background:#F0F2F1;border-radius:12px;min-width:44px;min-height:44px;font-size:18px;cursor:pointer}
.mc-list{flex:1;overflow:auto;padding:10px 12px 12px;-webkit-overflow-scrolling:touch}
.mc-day{text-align:center;margin:12px 0 8px}.mc-day span{background:rgba(0,0,0,.08);color:#555;font-size:12px;padding:3px 10px;border-radius:99px}
.mc-row{display:flex;gap:6px;margin:3px 0;align-items:flex-end}.mc-row.me{justify-content:flex-end}
.mc-who{font-size:12.5px;color:#666;margin:8px 0 2px 2px}
.mc-b{max-width:76%;padding:8px 12px;border-radius:16px;background:#fff;box-shadow:0 1px 1px rgba(0,0,0,.05);word-break:break-word;white-space:normal}
.mc-row.me .mc-b{background:var(--mc);color:#fff;border-bottom-right-radius:5px}.mc-row:not(.me) .mc-b{border-bottom-left-radius:5px}
.mc-row.me .mc-b a{color:#fff}
.mc-t{font-size:11px;color:#999;flex:none;margin-bottom:2px}
.mc-del{font-size:11px;color:#bbb;border:0;background:none;cursor:pointer;padding:2px}
.mc-in{display:flex;gap:8px;padding:8px 10px calc(8px + env(safe-area-inset-bottom));background:#fff;border-top:1px solid #E2E5E3;align-items:flex-end}
.mc-in textarea{flex:1;resize:none;max-height:120px;min-height:44px;font:inherit;padding:10px 12px;border:1.5px solid #D7DCD9;border-radius:22px;box-sizing:border-box;outline:none}
.mc-in textarea:focus{border-color:var(--mc)}
.mc-send{border:0;border-radius:22px;min-width:64px;min-height:44px;background:var(--mc);color:#fff;font-weight:700;font-size:15px;cursor:pointer}
.mc-send:disabled{opacity:.45}
.mc-note{font-size:12.5px;color:#666;background:#FFF8E6;border-radius:12px;padding:8px 11px;margin:4px 0 8px}
.mc-crisis{font-size:13px;background:#FFECEC;color:#8A1C1C;border-radius:12px;padding:9px 12px;margin:6px 0}
.mc-empty{text-align:center;color:#888;padding:46px 10px}
.mc-btn-badge{display:inline-block;min-width:18px;padding:0 6px;border-radius:99px;background:#E5484D;color:#fff;font-size:12px;line-height:18px;text-align:center;margin-left:4px}`;
  let st = null;
  function css() { if (st) return; st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); }

  function open(o) {
    css(); close();
    const me = o.me || {}, color = o.color || '#2F6B5E';
    const bg = document.createElement('div'); bg.className = 'mc-bg'; bg.id = 'mc-bg'; bg.style.setProperty('--mc', color);
    bg.innerHTML = `<div class="mc-top"><div style="flex:1;min-width:0"><b>💬 ${esc(o.title || '채팅방')}</b><small>${esc(o.sub || '')}</small></div><button class="mc-x" aria-label="닫기">✕</button></div>
      <div class="mc-list" id="mc-list"><div class="mc-empty">불러오는 중…</div></div>
      <div class="mc-in"><textarea id="mc-tx" rows="1" placeholder="${o.anon ? '익명으로 보내요 · 실명 · 연락처 · 환자 정보는 쓰지 마세요' : '메시지 보내기'}" maxlength="1000"></textarea><button class="mc-send" id="mc-go" disabled>보내기</button></div>`;
    document.body.appendChild(bg);
    try { history.pushState({ mc: 1 }, ''); bg._pushed = true; } catch (e) { }
    bg._pop = () => close(true); window.addEventListener('popstate', bg._pop);
    bg.querySelector('.mc-x').onclick = () => close();
    const list = bg.querySelector('#mc-list'), tx = bg.querySelector('#mc-tx'), go = bg.querySelector('#mc-go');
    let msgs = [], atBottom = true, first = true;
    list.addEventListener('scroll', () => { atBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 80; });
    const draw = () => {
      const notes = (o.note ? `<div class="mc-note">${esc(o.note)}</div>` : '');
      if (!msgs.length) { list.innerHTML = notes + `<div class="mc-empty">아직 대화가 없어요.<br>첫 인사를 남겨 보세요 👋</div>`; return; }
      let html = notes, lastDay = '', lastWho = '';
      msgs.forEach((m) => {
        const d = day(m.at); if (d !== lastDay) { html += `<div class="mc-day"><span>${d}</span></div>`; lastDay = d; lastWho = ''; }
        const mine = m.uid ? m.uid === me.uid : (o.isMine && o.isMine(m));
        const who = o.anon ? (m.tag || '익명') : (m.name || '');
        if (!mine && who !== lastWho) html += `<div class="mc-who">${esc(who)}</div>`;
        lastWho = mine ? '' : who;
        const tools = (mine && o.del) || (o.admin && o.del) ? `<button class="mc-del" data-mcdel="${esc(m.id)}" aria-label="지우기">지우기</button>` : (!mine && o.report ? `<button class="mc-del" data-mcrep="${esc(m.id)}" aria-label="신고">신고</button>` : '');
        html += `<div class="mc-row ${mine ? 'me' : ''}">${mine ? `${tools}<span class="mc-t">${hm(m.at)}</span>` : ''}<div class="mc-b">${linkify(m.body)}</div>${mine ? '' : `<span class="mc-t">${hm(m.at)}</span>${tools}`}</div>`;
        if (o.crisis && RISK.test(m.body || '')) html += `<div class="mc-crisis">💛 힘든 마음이 느껴져요. 혼자 견디지 마세요 — 자살예방상담 <a href="tel:109">109</a> · 정신건강위기상담 <a href="tel:15770199">1577-0199</a> · 위급하면 <a href="tel:119">119</a></div>`;
      });
      list.innerHTML = html;
      if (atBottom || first) { list.scrollTop = list.scrollHeight; first = false; }
      if (msgs.length) LS('mc-seen-' + o.key, msgs[msgs.length - 1].at || '');
      list.querySelectorAll('[data-mcdel]').forEach((b) => b.onclick = async () => { if (!confirmLike('이 메시지를 지울까요?')) return; try { await o.del(b.dataset.mcdel); } catch (e) { alertLike('지우지 못했어요'); } });
      list.querySelectorAll('[data-mcrep]').forEach((b) => b.onclick = async () => { if (!confirmLike('이 메시지를 신고할까요? 여러 번 신고되면 가려져요.')) return; try { await o.report(b.dataset.mcrep); b.textContent = '신고함'; b.disabled = true; } catch (e) { alertLike('이미 신고했거나 신고하지 못했어요'); } });
    };
    const unsub = o.listen((l) => { msgs = (l || []).filter((m) => m && m.body && !(m.nrep >= 3)).sort((a, b) => String(a.at).localeCompare(String(b.at))).slice(-300); draw(); },
      (e) => { list.innerHTML = `<div class="mc-empty">채팅방을 열지 못했어요.<br><small>${esc((e && (e.code || e.message)) || '')}</small></div>`; });
    bg._unsub = unsub;
    const fit = () => { tx.style.height = 'auto'; tx.style.height = Math.min(120, tx.scrollHeight) + 'px'; go.disabled = !tx.value.trim(); };
    tx.addEventListener('input', fit);
    tx.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !/Android|iPhone|iPad/.test(navigator.userAgent)) { e.preventDefault(); send(); } });
    go.onclick = () => send();
    let busy = false;
    async function send() {
      const body = tx.value.trim(); if (!body || busy) return;
      if (PII.test(body) && !confirmLike('주민번호 · 전화번호 · 카드번호처럼 보이는 숫자가 있어요. 그대로 보낼까요?')) return;
      busy = true; go.disabled = true;
      const m = { uid: me.uid || '', name: me.name || '', body: body.slice(0, 1000), at: new Date().toISOString() };
      if (o.anon) { delete m.uid; delete m.name; }
      try { await o.add(m); tx.value = ''; fit(); atBottom = true; } catch (e) { alertLike('보내지 못했어요 — 연결이나 권한을 확인해 주세요' + (e && e.code ? ` (${e.code})` : '')); }
      busy = false; go.disabled = !tx.value.trim(); tx.focus();
    }
    setTimeout(() => tx.focus(), 200);
    return bg;
  }
  function close(fromPop) {
    const b = document.getElementById('mc-bg'); if (!b) return;
    try { b._unsub && b._unsub(); } catch (e) { }
    window.removeEventListener('popstate', b._pop); b.remove();
    if (!fromPop && b._pushed) try { history.back(); } catch (e) { }
    if (typeof window.MChatOnClose === 'function') try { window.MChatOnClose(); } catch (e) { }
  }
  const confirmLike = (q) => window.confirm(q);
  const alertLike = (q) => window.alert(q);
  function unread(list, key, uid) {
    const seen = LS('mc-seen-' + key) || '';
    return (list || []).filter((m) => m && String(m.at) > seen && (!uid || m.uid !== uid)).length;
  }
  const LOC = {};
  function local(key) { // 이 기기 저장 (로그인 없이 시험해 볼 때) — 같은 key는 같은 어댑터
    if (LOC[key]) return LOC[key];
    const K = 'mc-local-' + key, get = () => { try { return JSON.parse(LS(K) || '[]'); } catch (e) { return []; } }, subs = new Set();
    const emit = () => subs.forEach((f) => f(get()));
    const A = { listen: (cb) => { subs.add(cb); setTimeout(() => cb(get()), 0); return () => subs.delete(cb); }, add: async (m) => { const l = get(), id = rid(); l.push({ id, ...m }); LS(K, JSON.stringify(l.slice(-300))); emit(); return id; }, del: async (id) => { LS(K, JSON.stringify(get().filter((m) => m.id !== id))); emit(); } };
    window.addEventListener('storage', (e) => { if (e.key === K) emit(); });
    return (LOC[key] = A);
  }
  window.MChat = { open, close, unread, local };
})();
