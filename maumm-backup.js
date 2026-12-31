/* 마음엠 공통 — 🛟 내 데이터 백업
   - 로그인한 사람이 볼 수 있는 이 앱의 서버 기록을 JSON 파일 하나로 받아요 (Firestore REST + 내 로그인 토큰).
   - 받은 파일은 공유하기로 Google Drive에 바로 저장할 수 있어요.
   - 하루 한 번, 앱을 열면 이 기기에 자동으로 보관해요 (최근 14개). 서버로 보내지 않아요.
   - 내 정보(👤) 창의 '🛟 내 데이터 백업' 버튼에서 열어요.
   © 비영리법인 마음엠(maumm.org) · 문의 maumwelfare@gmail.com · 상업적 이용 금지 */
(function () {
  if (window.MBackup) return;
  const DB = 'maumm-backup', KEEP = 14;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const auth = () => window.MAuthInst || null;
  const user = () => { const a = auth(); return a && a.currentUser; };
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const toast = (m, ms) => { if (window.MFindId && window.MFindId.toast) return window.MFindId.toast(m, ms); let t = document.getElementById('mbk-toast'); if (!t) { t = document.createElement('div'); t.id = 'mbk-toast'; t.style.cssText = 'position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:#2B2A28;color:#fff;padding:10px 16px;border-radius:12px;z-index:2147483646;font:14px/1.5 sans-serif;max-width:88vw'; document.body.appendChild(t); } t.textContent = m; t.style.display = 'block'; clearTimeout(t._h); t._h = setTimeout(() => { t.style.display = 'none'; }, ms || 2600); };

  // ---------- Firestore REST ----------
  function fv(v) {
    if (!v || typeof v !== 'object') return null;
    if ('nullValue' in v) return null; if ('booleanValue' in v) return v.booleanValue; if ('integerValue' in v) return Number(v.integerValue);
    if ('doubleValue' in v) return v.doubleValue; if ('timestampValue' in v) return v.timestampValue; if ('stringValue' in v) return v.stringValue;
    if ('bytesValue' in v) return { $bytes: v.bytesValue }; if ('referenceValue' in v) return { $ref: v.referenceValue.replace(/^.*?\/documents\//, '') };
    if ('geoPointValue' in v) return v.geoPointValue; if ('arrayValue' in v) return (v.arrayValue.values || []).map(fv);
    if ('mapValue' in v) return fields(v.mapValue.fields || {}); return null;
  }
  const fields = (f) => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, fv(v)]));
  function client(pid, token) {
    const base = `https://firestore.googleapis.com/v1/projects/${pid}/databases/(default)/documents/`;
    const enc = (p) => p.split('/').map(encodeURIComponent).join('/');
    const H = { Authorization: 'Bearer ' + token };
    return {
      async get(path) { const r = await fetch(base + enc(path), { headers: H }); if (r.status === 404) return null; if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { status: r.status }); return fields((await r.json()).fields); },
      async list(col) { const out = []; let tok = ''; for (let i = 0; i < 200; i++) { const r = await fetch(base + enc(col) + '?pageSize=300' + (tok ? '&pageToken=' + encodeURIComponent(tok) : ''), { headers: H }); if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { status: r.status }); const j = await r.json(); (j.documents || []).forEach((d) => out.push([d.name.replace(/^.*?\/documents\//, ''), fields(d.fields)])); if (!j.nextPageToken) break; tok = j.nextPageToken; } return out; },
    };
  }

  // ---------- 앱마다 무엇을 받을지 ----------
  const app = () => { const seg = (location.pathname.split('/').filter(Boolean)[0] || '').toLowerCase(); return seg; };
  const NAMES = { purchase: '마음 살림', diary: '나의 마음 다이어리', pingpong: '마음비타민 탁구', budget: '마음 가계부', maummd: '마음엠디', exam: '마음 패스', 'nurse-united': '너윤아' };
  const PLANS = {
    async purchase(c, uid, put, sub) { const me = await put(`users/${uid}`); if (me && me.orgId) await sub(`orgs/${me.orgId}`, ['members', 'lunch', 'surveys', 'requests', 'orders', 'leaves', 'chat', 'posts', 'tests', 'testLinks', 'testResults', 'secret'], ['chatFiles']); },
    async diary(c, uid, put, sub) { await put(`diaries/${uid}`); let rooms = []; try { rooms = JSON.parse(localStorage.getItem('dy-rooms') || '[]'); } catch (e) { rooms = []; } for (const r of rooms) { const code = typeof r === 'string' ? r : (r && (r.code || r.id)); if (code) await sub(`dyRooms/${code}`, ['members', 'chat'], ['chatFiles']); } },
    async pingpong(c, uid, put, sub) { const me = await put(`ppUsers/${uid}`); if (me && me.club) await sub(`ppClubs/${me.club}`, ['members', 'tests', 'testLinks', 'testResults', 'chat', 'posts', 'attendance', 'scores', 'league', 'settings', 'stats', 'private'], ['chatFiles']); },
    async budget(c, uid, put, sub) { const me = await put(`users/${uid}`); if (me && me.hid) await sub(`homes/${me.hid}`, ['members', 'tx', 'chat', 'assets', 'secret', 'inbox'], ['chatFiles']); },
    async maummd(c, uid, put, sub, listAll) {
      const me = await put(`users/${uid}`); let fids = [];
      if (me && me.familyId) fids = [me.familyId];
      else { const L = await listAll('families'); fids = L.map(([p]) => p.split('/')[1]); await listAll('testResults'); }
      for (const f of fids) await sub(`families/${f}`, ['sessions', 'chat', 'posts', 'notes', 'homework', 'evals'], ['chatFiles']);
    },
    async exam(c, uid, put, sub) { await sub(`users/${uid}`, ['data', 'aiq', 'materials'], []); },
  };
  function planFor(pid) {
    const a = app();
    if (PLANS[a]) return { key: a, run: PLANS[a] };
    const byPid = { maumbudget: 'budget', 'maummd-fbd7b': 'maummd', maumexam: 'exam' }[pid];
    if (byPid) return { key: byPid, run: PLANS[byPid] };
    if (pid === 'maumpurchase') return { key: 'maumpurchase', run: async (...x) => { await PLANS.purchase(...x); await PLANS.diary(...x); await PLANS.pingpong(...x); } };
    return null;
  }

  async function collect(opt = {}) {
    const u = user(); if (!u) throw new Error('먼저 로그인해 주세요');
    const a = auth(), pid = a && a.app && a.app.options && a.app.options.projectId; if (!pid) throw new Error('이 앱에서는 백업할 수 없어요');
    const plan = planFor(pid); if (!plan) throw new Error('이 앱은 아직 백업을 지원하지 않아요');
    const c = client(pid, await u.getIdToken());
    const docs = {}, skipped = []; let n = 0;
    const put = async (path) => { try { const d = await c.get(path); if (d) { docs[path] = d; n++; } return d; } catch (e) { skipped.push(path + ' (' + (e.status || e.message) + ')'); return null; } };
    const listAll = async (col) => { try { const L = await c.list(col); L.forEach(([p, d]) => { docs[p] = d; n++; }); if (opt.onProgress) opt.onProgress(n); return L; } catch (e) { skipped.push(col + ' (' + (e.status || e.message) + ')'); return []; } };
    const sub = async (path, cols, heavy) => { await put(path); for (const s of cols.concat(opt.files ? heavy : [])) await listAll(`${path}/${s}`); };
    await plan.run(c, u.uid, put, sub, listAll);
    return { kind: 'maumm-backup', v: 1, app: plan.key, appName: NAMES[plan.key] || plan.key, project: pid, uid: u.uid, email: u.email || '', exportedAt: new Date().toISOString(), withFiles: !!opt.files, count: n, skipped, docs };
  }

  // ---------- 기기 안 보관 (IndexedDB) ----------
  const idb = () => new Promise((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('snap', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  async function tx(mode, fn) { const d = await idb(); return new Promise((ok, no) => { const t = d.transaction('snap', mode), s = t.objectStore('snap'); const out = fn(s); t.oncomplete = () => ok(out && out.result !== undefined ? out.result : out); t.onerror = () => no(t.error); }); }
  const snaps = async () => { const all = await tx('readonly', (s) => s.getAll()); return (all || []).filter((x) => x.uid === (user() || {}).uid).sort((a, b) => b.id.localeCompare(a.id)); };
  async function keepSnap(data) {
    const id = `${data.project}:${data.app}:${data.uid}:${data.exportedAt}`;
    await tx('readwrite', (s) => s.put({ id, uid: data.uid, app: data.app, at: data.exportedAt, count: data.count, data }));
    const mine = (await snaps()).filter((x) => x.app === data.app); for (const old of mine.slice(KEEP)) await tx('readwrite', (s) => s.delete(old.id));
  }
  async function autoDaily() {
    const u = user(); if (!u) return; const k = `mbk-last:${location.pathname}:${u.uid}`;
    try { if (localStorage.getItem(k) === today()) return; } catch (e) { return; }
    try { const d = await collect({}); if (d.count) { await keepSnap(d); localStorage.setItem(k, today()); } } catch (e) { /* 다음에 다시 */ }
  }

  // ---------- 파일로 받기 · 드라이브로 보내기 ----------
  function fileOf(data) {
    const d0 = new Date(data.exportedAt), ymd = `${d0.getFullYear()}-${String(d0.getMonth() + 1).padStart(2, '0')}-${String(d0.getDate()).padStart(2, '0')}`;
    const name = `마음엠-${(data.appName || data.app).replace(/\s+/g, '')}-백업-${ymd}.json`;
    return new File([JSON.stringify(data, null, 1)], name, { type: 'application/json' });
  }
  async function deliver(file, how) {
    if (how === 'share' && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: file.name }); return true; } catch (e) { if (e && e.name === 'AbortError') return false; } }
    if (window.NativeDoc && typeof NativeDoc.saveFile === 'function') { try { const r = new FileReader(); r.onload = () => NativeDoc.saveFile(file.name, String(r.result).split(',')[1], file.type); r.readAsDataURL(file); return true; } catch (e) { /* */ } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); return true;
  }

  // ---------- 화면 ----------
  const CSS = `.mbk-bg{position:fixed;inset:0;background:rgba(30,28,24,.42);z-index:2147483640;display:flex;align-items:flex-end;justify-content:center}
.mbk{background:#FBFAF6;color:#2B2A28;width:100%;max-width:520px;max-height:90vh;overflow:auto;border-radius:20px 20px 0 0;padding:18px 18px 24px;font:15px/1.6 'Pretendard','Apple SD Gothic Neo','Noto Sans KR',sans-serif;box-sizing:border-box}
.mbk h2{font-size:18px;margin:0 0 6px;display:flex;justify-content:space-between;align-items:center}.mbk h2 button{border:0;background:none;font-size:22px;cursor:pointer;min-width:44px;min-height:44px}
.mbk p{margin:4px 0;color:#5C5850}.mbk .b{display:block;width:100%;text-align:left;border:1px solid #E3DED3;background:#fff;border-radius:14px;padding:11px 14px;margin:8px 0;font:inherit;cursor:pointer;min-height:48px}
.mbk .b small{display:block;color:#7A746A;font-size:12.5px}.mbk .p{background:#2F6B5E;color:#fff;border-color:#2F6B5E}.mbk .p small{color:#DCEBE6}
.mbk .li{display:flex;justify-content:space-between;align-items:center;gap:8px;border-top:1px solid #EDE9E0;padding:8px 0;font-size:14px}.mbk .li button{border:1px solid #E3DED3;background:#fff;border-radius:10px;padding:6px 10px;font:inherit;cursor:pointer;min-height:40px}
.mbk label{display:flex;gap:8px;align-items:center;margin:6px 0;font-size:14px}.mbk .note{background:#F3EFE6;border-radius:12px;padding:9px 12px;font-size:13px;color:#5C5850;margin-top:10px}`;
  function sheet() {
    if (!user()) { toast('먼저 로그인해 주세요'); return; }
    if (!document.getElementById('mbk-css')) { const st = document.createElement('style'); st.id = 'mbk-css'; st.textContent = CSS; document.head.appendChild(st); }
    const bg = document.createElement('div'); bg.className = 'mbk-bg';
    bg.innerHTML = `<div class="mbk" role="dialog" aria-modal="true" aria-label="내 데이터 백업"><h2>🛟 내 데이터 백업 <button type="button" data-k="x" aria-label="닫기">×</button></h2>
<p>이 계정으로 볼 수 있는 이 앱의 기록을 파일 하나로 받아요. 공유하기에서 <b>Google Drive</b>를 고르면 드라이브에 바로 저장돼요.</p>
<label><input type="checkbox" id="mbk-f" style="width:auto"> 채팅 첨부 파일까지 (오래 걸리고 파일이 커져요)</label>
<button type="button" class="b p" data-k="share">☁️ 지금 백업해서 드라이브로 보내기<small>휴대폰 공유하기 → Google Drive · PC는 파일로 받아요</small></button>
<button type="button" class="b" data-k="dl">⬇️ 지금 백업 파일로 받기<small>JSON 파일 — 나중에 되살리기나 다른 앱 옮기기에 써요</small></button>
<p style="margin-top:12px"><b>이 기기에 자동 보관된 백업</b> (하루 한 번 · 최근 ${KEEP}개)</p><div id="mbk-l"><p>불러오는 중…</p></div>
<div class="note">🔒 상담 · 평가 · 연락처 같은 민감한 기록이 들어 있어요. 내 드라이브에만 두고, 다른 사람과 공유하지 마세요. 기관 기록은 기관의 개인정보 지침을 따라 주세요.</div></div>`;
    document.body.appendChild(bg);
    const close = () => bg.remove();
    bg.addEventListener('click', async (e) => {
      if (e.target === bg) return close(); const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k;
      if (k === 'x') return close();
      if (k === 'share' || k === 'dl') {
        b.disabled = true; const s = b.querySelector('small'), s0 = s.textContent; s.textContent = '기록을 모으는 중…';
        try { const d = await collect({ files: bg.querySelector('#mbk-f').checked, onProgress: (n) => { s.textContent = `기록 ${n}개 모음…`; } }); await keepSnap(d).catch(() => {});
          await deliver(fileOf(d), k); toast(`🛟 기록 ${d.count}개를 백업했어요${d.skipped.length ? ` · 권한이 없어 건너뛴 곳 ${d.skipped.length}` : ''}`, 3600); drawList(); }
        catch (er) { toast('백업하지 못했어요 — ' + (er.message || er), 3800); }
        b.disabled = false; s.textContent = s0;
      }
      if (b.dataset.snap) { const L = await snaps(); const x = L.find((y) => y.id === b.dataset.snap); if (x) deliver(fileOf(x.data), b.dataset.how); }
    });
    async function drawList() {
      const box = bg.querySelector('#mbk-l'); let L = []; try { L = (await snaps()).filter((x) => x.app === (planFor((auth().app.options || {}).projectId) || {}).key); } catch (e) { L = []; }
      box.innerHTML = L.length ? L.map((x) => `<div class="li"><span>${esc(new Date(x.at).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }))} · 기록 ${x.count}개</span><span><button type="button" data-snap="${esc(x.id)}" data-how="share">☁️</button> <button type="button" data-snap="${esc(x.id)}" data-how="dl">⬇️</button></span></div>`).join('') : '<p>아직 없어요 — 앱을 열어 둔 날 자동으로 생겨요.</p>';
    }
    drawList();
  }

  const ok = () => { try { const a = auth(); return !!(user() && planFor(a.app.options.projectId)); } catch (e) { return false; } };
  window.MBackup = { sheet, collect, snaps, ok };
  // 로그인 뒤 조금 기다렸다가 하루 한 번 자동 보관
  let tries = 0; const wait = setInterval(() => { tries++; if (user()) { clearInterval(wait); const go = () => autoDaily(); if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 20000 }); else setTimeout(go, 8000); } else if (tries > 120) clearInterval(wait); }, 2000);
})();
