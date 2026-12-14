/* features.js — 마음 패스 확장: 학습자료 · AI 문제 · 예상 문제 · AI 선생님 · 스터디방 · 달력 · 알림 · 집중 타이머 · 로그인 동기화
 * 지켜요
 * - AI 문제는 근거 문장(자료나 조문 원문)을 그대로 옮겨 오게 하고, 그 문장이 실제로 자료 · 조문에 있을 때만 문제로 받아요.
 * - AI가 없어도 자료 · 조문에서 기계적으로 문제를 만들어요 (원문 그대로 = O, 한 곳 바꿈 = X).
 * - 학습자료는 이 기기(IndexedDB)에 두고, 로그인하면 내 공간(users/{나})에만 올려요. 다른 사람은 못 봐요. */
'use strict';
(function () {
  const COLOR = '#2F4B7A';
  window.TABS = [['home', '🏠', '홈'], ['study', '📚', '과목'], ['ai', '✨', 'AI · 자료'], ['room', '👥', '스터디'], ['my', '👤', '내 공부']];
  window.TABOF = { review: 'my', note: 'my', set: 'my', quiz: null, read: 'study', mat: 'ai', pred: 'ai', tutor: 'ai', roomv: 'room' };
  const XV = window.XVIEWS = {};
  const ACT = window.ACT = {};
  const nowISO = () => new Date().toISOString();
  const norm = (t) => String(t || '').replace(/\s+/g, ' ').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").trim();

  /* ---------- 💾 IndexedDB (학습자료 · AI 문제 세트) ---------- */
  const IDB = {
    db: null,
    open() { if (this.db) return Promise.resolve(this.db); return new Promise((ok, no) => { const r = indexedDB.open('mexam', 1); r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('mat', { keyPath: 'id' }); d.createObjectStore('aiq', { keyPath: 'id' }); }; r.onsuccess = () => { this.db = r.result; ok(this.db); }; r.onerror = () => no(r.error); }); },
    async tx(st, mode, fn) { const d = await this.open(); return new Promise((ok, no) => { const t = d.transaction(st, mode), s = t.objectStore(st), r = fn(s); t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); }); },
    put(st, o) { return this.tx(st, 'readwrite', (s) => s.put(o)); },
    del(st, id) { return this.tx(st, 'readwrite', (s) => s.delete(id)); },
    async all(st) { const d = await this.open(); return new Promise((ok, no) => { const r = d.transaction(st).objectStore(st).getAll(); r.onsuccess = () => ok(r.result || []); r.onerror = () => no(r.error); }); },
  };

  /* ---------- ☁️ 로그인 · 동기화 ---------- */
  let MX = null, loading = null; const SYNC_KEYS = ['rec', 'bm', 'day', 'lawst', 'cfg', 'focus', 'rooms', 'answers', 'cards', 'copy'];
  const cloud = () => loading || (loading = new Promise((ok, no) => { if (window.MXC) return MXC.ready.then(() => ok(MX = MXC)); const sc = document.createElement('script'); sc.src = 'lib/mexam-cloud.js'; sc.onload = () => MXC.ready.then(() => { MX = MXC; MXC.onAuth(() => { syncAll(); render(); }); ok(MXC); }); sc.onerror = () => { loading = null; no(new Error('서버 연결 도구를 불러오지 못했어요')); }; document.head.appendChild(sc); }));
  const me = () => (MX && MX.me()) || null;
  if (localStorage.getItem('mexam:signed')) cloud().catch(() => { });
  const dirty = new Set(); let pushT = null;
  window.onLS = (k) => { if (!SYNC_KEYS.includes(k) || !me()) return; dirty.add(k); clearTimeout(pushT); pushT = setTimeout(pushDirty, 2500); };
  async function pushDirty() { const ks = [...dirty]; dirty.clear(); for (const k of ks) { try { await MX.put(k, LS.get(k, null)); } catch (e) { } } }
  let syncing = false;
  async function syncAll() {
    if (!me() || syncing) return; syncing = true;
    try {
      for (const k of SYNC_KEYS) {
        const r = await MX.get(k).catch(() => null), la = +localStorage.getItem('mexam:at:' + k) || 0, lv = LS.get(k, null);
        if (r && r.at > la) { localStorage.setItem('mexam:' + k, JSON.stringify(r.v)); localStorage.setItem('mexam:at:' + k, String(r.at)); if (k === 'cfg') Object.assign(CFG, r.v || {}); }
        else if (lv != null) await MX.put(k, lv).catch(() => { });
      }
      const [rm, lm] = [await MX.list('materials').catch(() => []), await IDB.all('mat')];
      for (const m of rm) if (!lm.find((x) => x.id === m.id)) await IDB.put('mat', m);
      for (const m of lm) if (!rm.find((x) => x.id === m.id) && m.text.length < 900000) await MX.save('materials', m.id, m).catch(() => { });
      const [rq, lq] = [await MX.list('aiq').catch(() => []), await IDB.all('aiq')];
      for (const q of rq) if (!lq.find((x) => x.id === q.id)) await IDB.put('aiq', q);
      for (const q of lq) if (!rq.find((x) => x.id === q.id)) await MX.save('aiq', q.id, q).catch(() => { });
    } finally { syncing = false; }
  }
  function loginCard(why) {
    const u = me();
    if (u) return `<div class="card"><div class="row"><span class="grow"><b>☁️ ${esc(u.name)}</b><br><span class="muted">${esc(u.email)} · 기록 · 자료가 모든 기기에 맞춰져요</span></span><button class="btn ghost sm" data-act="logout">로그아웃</button></div></div>`;
    return `<div class="card"><h2>☁️ 로그인 ${why ? '· ' + esc(why) : ''}</h2><p class="muted" style="margin:0 0 8px">로그인하면 휴대폰 · PC 어디서나 기록 · 학습자료 · AI 문제가 이어지고, 스터디방을 쓸 수 있어요. 로그인 없이도 이 기기에서는 다 돼요.</p>
      <label class="f">이메일</label><input id="lgE" type="email" autocomplete="email"><label class="f">비밀번호 (6자 이상)</label><input id="lgP" type="password" autocomplete="current-password">
      <label class="f">이름 (처음 가입할 때 · 스터디방에 보여요)</label><input id="lgN" maxlength="20" placeholder="예: 윤아">
      <div class="row" style="margin-top:10px"><button class="btn grow" data-act="login">로그인</button><button class="btn ghost grow" data-act="signup">처음 가입</button></div>
      <button class="muted" style="border:0;background:none;margin-top:8px;font:inherit;text-decoration:underline" data-act="pwreset">비밀번호를 잊었어요</button></div>`;
  }
  const authErr = (e) => { const c = (e && e.code) || ''; return /invalid-credential|wrong-password|user-not-found/.test(c) ? '이메일 또는 비밀번호가 맞지 않아요' : /email-already/.test(c) ? '이미 가입한 이메일이에요. 로그인해 주세요' : /weak-password/.test(c) ? '비밀번호는 6자 이상이에요' : /invalid-email/.test(c) ? '이메일 형식을 확인해 주세요' : /network/.test(c) ? '인터넷 연결을 확인해 주세요' : (e && e.message) || '잠시 뒤 다시 해 주세요'; };
  ACT.login = async () => { try { const m = await cloud(); await m.signIn($('#lgE').value.trim(), $('#lgP').value); localStorage.setItem('mexam:signed', '1'); toast('로그인했어요 · 기록을 맞추는 중'); await syncAll(); render(); } catch (e) { toast(authErr(e)); } };
  ACT.signup = async () => { try { const m = await cloud(); await m.signUp($('#lgE').value.trim(), $('#lgP').value, ($('#lgN').value || '').trim()); localStorage.setItem('mexam:signed', '1'); toast('가입했어요'); await syncAll(); render(); } catch (e) { toast(authErr(e)); } };
  ACT.pwreset = async () => { const e = ($('#lgE') || {}).value; if (!e) { toast('이메일을 먼저 적어 주세요'); return; } try { const m = await cloud(); await m.reset(e.trim()); toast('비밀번호 재설정 메일을 보냈어요'); } catch (er) { toast(authErr(er)); } };
  ACT.logout = async () => { if (!confirm('로그아웃할까요? 이 기기의 기록은 그대로 남아요.')) return; await MX.signOut(); localStorage.removeItem('mexam:signed'); render(); };

  /* ---------- 📂 학습자료 ---------- */
  const chunk = (t, n) => { const out = []; const ps = String(t).split(/\n{1,}/); let cur = ''; for (const p of ps) { if ((cur + '\n' + p).length > n && cur) { out.push(cur); cur = p; } else cur = cur ? cur + '\n' + p : p; } if (cur) out.push(cur); return out; };
  const sentencesOf = (t) => norm(t).split(/(?<=[다요음함됨임.!?])\s+(?=\S)/).map((x) => x.trim()).filter((x) => x.length >= 18 && x.length <= 240);
  async function addMaterial(name, text, kind) {
    text = String(text || '').replace(/\r/g, '').replace(/[ \t]+\n/g, '\n').trim(); if (text.length < 30) { toast('글자가 너무 적어요 (30자 이상)'); return null; }
    if (text.length > 2000000) { text = text.slice(0, 2000000); toast('자료가 너무 길어 앞부분 200만 자만 넣었어요'); }
    const m = { id: 'm' + Date.now().toString(36), name: String(name || '내 자료').slice(0, 60), kind: kind || 'txt', at: Date.now(), size: text.length, text };
    await IDB.put('mat', m); if (me() && text.length < 900000) MX.save('materials', m.id, m).catch(() => { }); return m;
  }
  ACT.matFile = async () => {
    if (!window.MReader) { toast('파일 읽기 도구를 불러오지 못했어요'); return; }
    const f = await MReader.pickFile('.pdf,.docx,.hwpx,.hwp,.xlsx,.txt,.csv,image/*'); if (!f) return;
    const box = $('#matMsg'); if (box) box.textContent = '읽는 중… (사진 · 스캔 PDF는 글자 인식이라 1~2분 걸려요)';
    try { const r = await MReader.read(f, (p) => { if (box) box.textContent = '읽는 중… ' + (typeof p === 'number' ? Math.round(p * 100) + '%' : (p || '')); });
      const t = r.text || (r.pages || []).map((p) => (p.items || []).map((i) => i.s).join(' ')).join('\n') || (r.tables || []).map((tb) => tb.map((row) => row.join(' ')).join('\n')).join('\n');
      const m = await addMaterial(f.name.replace(/\.[^.]+$/, ''), t, r.kind); if (m) { toast(`“${m.name}” ${m.size.toLocaleString()}자를 넣었어요`); render(); }
    } catch (e) { if (box) box.textContent = '⚠️ ' + (e.message || e); }
  };
  ACT.matPaste = async () => { const t = ($('#matTxt') || {}).value || '', n = ($('#matName') || {}).value || ''; const m = await addMaterial(n || t.slice(0, 20), t, 'txt'); if (m) { toast('넣었어요'); render(); } };
  ACT.matDel = async (b, d) => { if (!confirm('이 자료를 지울까요? (이 자료로 만든 문제는 남아요)')) return; await IDB.del('mat', d.id); if (me()) MX.del('materials', d.id).catch(() => { }); render(); };

  /* ---------- 🤖 AI 문제 (근거 문장 확인) ---------- */
  const hasAI = () => !!(window.MAI && MAI.has());
  const SYS = '당신은 한국 변호사시험 출제 · 해설 경험이 많은 법학 교수예요. 반드시 주어진 원문(자료 · 조문)에 있는 내용으로만 문제를 만들고, 원문에 없는 사실 · 판례 · 사건번호를 지어내지 않아요. 각 문제의 quote에는 정답 근거가 되는 원문 문장을 한 글자도 바꾸지 않고 그대로 옮겨요. JSON만 답해요.';
  function parseJSON(t) { const a = t.indexOf('{'), b = t.lastIndexOf('}'), c = t.indexOf('['), e = t.lastIndexOf(']'); try { return JSON.parse(c >= 0 && (a < 0 || c < a) ? t.slice(c, e + 1) : t.slice(a, b + 1)); } catch (er) { return null; } }
  function checkQ(x, src) {
    const S = norm(src), qt = norm(x.quote || ''); if (qt.length < 12) return null;
    const ok = S.includes(qt) || (qt.length > 40 && S.includes(qt.slice(0, 40)) && S.includes(qt.slice(-25))); if (!ok) return null;
    const stem = String(x.stem || '').slice(0, 600).trim(); if (!stem) return null;
    if (x.type === 'ox') { const a = String(x.answer || '').toUpperCase().replace(/[^OX]/g, ''); if (!/^[OX]$/.test(a)) return null; return { k: 'ox', stem, ans: a, orig: qt, exp: String(x.explain || '').slice(0, 800) }; }
    const ch = (x.choices || []).map((c) => String(c).replace(/^[①-④1-4][.)]?\s*/, '').trim().slice(0, 200)).filter(Boolean).slice(0, 5); const ai = +x.answer;
    let ans = Number.isInteger(ai) && ai >= 1 && ai <= ch.length ? ch[ai - 1] : ch.find((c) => norm(c) === norm(x.answer)); if (ch.length < 3 || !ans) return null;
    return { k: 'mc', stem, choices: ch, ans, orig: qt, exp: String(x.explain || '').slice(0, 800), ask: x.type === 'case' ? '사례를 읽고 알맞은 것을 고르세요' : '' };
  }
  async function aiFromText(src, label, n, kind, extra, sys) {
    const want = { ox: 'OX 문제', mc: '4지선다 객관식', case: '짧은 사례형 4지선다(사례 2~4문장)', mix: 'OX와 4지선다 · 사례형을 섞어서' }[kind] || 'OX와 4지선다를 섞어서';
    const prompt = `아래 [원문]만 근거로 ${want} ${n}개를 만들어 주세요. 변호사시험 선택형처럼 헷갈리기 쉬운 지점(기간 · 요건 · 효과 · 예외 · 주체)을 노려 주세요.${extra ? '\n' + extra : ''}
형식: {"qs":[{"type":"ox|mc|case","stem":"문제","choices":["보기1","보기2","보기3","보기4"],"answer":"O 또는 X, 객관식은 정답 번호(1~4)","quote":"근거가 되는 원문 문장 그대로","explain":"해설 2~3문장"}]}
OX는 choices를 빼요. quote는 반드시 원문에서 그대로 복사해요.

[원문: ${label}]
${src}`;
    const t = await MAI.ask(prompt, { system: sys || SYS }); const j = parseJSON(t) || {}; const L = Array.isArray(j) ? j : (j.qs || []);
    return L.map((x) => checkQ(x, src)).filter(Boolean);
  }
  function offlineFrom(text, label, n) {
    const S = sentencesOf(text); if (!S.length) return [];
    const art = { n: '자료', t: '', p: '', x: S };
    return QGen.make('mix', label, [art, art, art], n * 2).filter((q) => q.k !== 'title').slice(0, n).map((q) => ({ ...q, law: label, n: '학습자료' }));
  }
  async function saveSet(title, qs, from) { const s = { id: 'q' + Date.now().toString(36), title: String(title).slice(0, 60), from: from || '', at: Date.now(), qs }; await IDB.put('aiq', s); if (me()) MX.save('aiq', s.id, s).catch(() => { }); return s; }
  ACT.matQuiz = async (b, d) => {
    const m = (await IDB.all('mat')).find((x) => x.id === d.id); if (!m) return; const n = +($('#qN') || { value: 10 }).value || 10, kind = ($('#qK') || { value: 'mix' }).value, focus = (($('#qF') || {}).value || '').trim();
    let qs = [];
    if (hasAI()) {
      const parts = chunk(m.text, 6000); let pool = parts; if (focus) { const hit = parts.filter((p) => p.includes(focus)); if (hit.length) pool = hit; }
      const pick = pool.sort(() => Math.random() - 0.5).slice(0, Math.min(3, Math.ceil(n / 5)));
      b.disabled = true; b.textContent = '🤖 만드는 중… (20~60초)';
      for (const p of pick) { try { qs.push(...(await aiFromText(p, m.name, Math.ceil(n / pick.length) + 1, kind, focus ? `특히 “${focus}”에 관한 문제를 우선해 주세요.` : ''))); } catch (e) { toast(e.message || 'AI가 바빠요'); break; } }
      qs = qs.slice(0, n).map((q, i) => ({ ...q, law: m.name, n: '학습자료', title: '', src: 'ai', id: 'aq|' + m.id + '|' + Date.now().toString(36) + i }));
    }
    if (qs.length < n) { const off = offlineFrom(m.text, m.name, n - qs.length); qs.push(...off); if (!hasAI()) toast('AI 없이 자료 문장으로 문제를 만들었어요'); else if (off.length) toast(`AI 문제 중 근거가 확인된 ${n - off.length}개 + 자료 문장 문제 ${off.length}개`); }
    if (!qs.length) { toast('이 자료에서는 문제를 만들 수 없어요'); render(); return; }
    await saveSet(`${m.name} · ${qs.length}문제`, qs, m.id); startQuiz('mix', null, '', qs);
  };
  ACT.setPlay = async (b, d) => { const s = (await IDB.all('aiq')).find((x) => x.id === d.id); if (s) startQuiz('mix', null, '', s.qs.slice()); };
  ACT.setDel = async (b, d) => { if (!confirm('이 문제 세트를 지울까요?')) return; await IDB.del('aiq', d.id); if (me()) MX.del('aiq', d.id).catch(() => { }); render(); };

  /* ---------- 🔮 예상 문제: 최근 개정 조문 + 내 약점 조문 ---------- */
  async function hotArticles() {
    const I = await loadIdx(), yr = new Date().getFullYear(), out = [];
    const W = wrongList(), weak = {}; W.forEach((x) => { const k = x.q.law + '|' + x.q.n; weak[k] = (weak[k] || 0) + x.ng; });
    for (const l of I.laws) { const d = await loadLaw(l.k); d.arts.forEach((a) => { const k = d.law + '|' + a.n, w = weak[k] || 0, rec = (a.y || 0) >= yr - 2; if (w || rec) out.push({ law: d.law, lawk: l.k, a, w, rec, score: w * 3 + (rec ? (a.y - (yr - 3)) * 2 : 0) }); }); }
    return out.sort((x, y) => y.score - x.score);
  }
  ACT.predOffline = async () => { const H = await hotArticles(); if (!H.length) { toast('아직 예상 문제를 만들 조문이 없어요'); return; } const qs = [], seen = {};
    for (const h of H.slice(0, 60)) { const q = [QGen.ox(h.law, h.a), QGen.cloze(h.law, h.a)][Math.random() < 0.6 ? 0 : 1] || QGen.ox(h.law, h.a); if (q && !seen[q.id]) { seen[q.id] = 1; qs.push({ ...q, title: q.title + (h.rec ? ` · ${h.a.y} 개정` : '') }); } if (qs.length >= 20) break; }
    startQuiz('mix', null, '', qs.sort(() => Math.random() - 0.5)); };
  ACT.predAI = async (b) => {
    if (!hasAI()) { MAI.setup(); return; } const H = (await hotArticles()).slice(0, 8); if (!H.length) { toast('아직 예상 문제를 만들 조문이 없어요'); return; }
    b.disabled = true; b.textContent = '🤖 예상 문제를 만드는 중… (30~60초)';
    const src = H.map((h) => `[${h.law} ${h.a.n}${h.a.t ? ' (' + h.a.t + ')' : ''}${h.rec ? ' · ' + h.a.y + '년 개정' : ''}]\n${h.a.x.join('\n')}`).join('\n\n');
    let qs = []; try { qs = await aiFromText(src, '최근 개정 · 내가 자주 틀린 조문', 10, 'mix', '최근 개정된 조문은 개정 내용 자체를 묻는 문제를 꼭 넣어 주세요. 사례형은 변호사시험 선택형 수준으로.'); } catch (e) { toast(e.message || 'AI가 바빠요'); }
    qs = qs.map((q, i) => { const h = H.find((x) => norm(x.a.x.join(' ')).includes(norm(q.orig))) || H[0]; return { ...q, law: h.law, n: h.a.n, title: h.a.t, src: 'ai', id: 'pq|' + h.law + '|' + h.a.n + '|' + Date.now().toString(36) + i }; });
    if (!qs.length) { toast('근거가 확인된 AI 문제가 없어서 조문 예상 문제로 풀게요'); return ACT.predOffline(); }
    await saveSet(`🔮 예상 문제 ${qs.length}개 · ${new Date().toLocaleDateString('ko-KR')}`, qs, 'pred'); startQuiz('mix', null, '', qs);
  };
  ACT.recentRead = async (b, d) => { const I = await loadIdx(), L = I.laws.find((l) => l.law === d.law); if (!L) return; sel = { law: L.k, part: '', goto: d.n }; view = 'read'; render(); };

  /* ---------- 🧑‍🏫 AI 선생님 (조문을 찾아 근거와 함께 답해요) ---------- */
  async function findArticles(q, n) {
    const I = await loadIdx(), words = [...new Set(String(q).replace(/[^\w가-힣\s]/g, ' ').split(/\s+/).filter((w) => w.length >= 2))].slice(0, 12), hits = [];
    const no = String(q).match(/(제\d+조(?:의\d+)?)/); const lawHint = I.laws.find((l) => q.includes(l.law));
    for (const l of I.laws) { if (lawHint && l.k !== lawHint.k && no) continue; const d = await loadLaw(l.k); d.arts.forEach((a) => { const t = a.n + ' ' + a.t + ' ' + a.x.join(' '); let s = 0; words.forEach((w) => { if (t.includes(w)) s += a.t.includes(w) ? 3 : 1; }); if (no && a.n === no[1]) s += 20; if (lawHint && l.k === lawHint.k) s += 2; if (s > 1) hits.push({ law: d.law, a, s }); }); }
    return hits.sort((x, y) => y.s - x.s).slice(0, n || 6);
  }
  ACT.tutor = async () => {
    if (!window.MAI) return; const q = (($('#tuQ') || {}).value || '').trim();
    MAI.panel({ title: '🧑‍🏫 AI 선생님 · 변호사시험', color: COLOR, intro: '관련 조문을 찾아 근거와 함께 설명해요. 사진(교재 · 필기)도 붙여서 물어볼 수 있어요. AI 설명은 틀릴 수 있으니 조문 원문과 최신 판례로 확인하세요.',
      build: async () => { if (!q) return { empty: '질문을 적어 주세요' }; const A = await findArticles(q, 6), mats = (await IDB.all('mat')).slice(0, 3); const mh = [];
        mats.forEach((m) => { const p = chunk(m.text, 2500).find((c) => q.split(/\s+/).some((w) => w.length >= 2 && c.includes(w))); if (p) mh.push(`[내 자료: ${m.name}]\n${p}`); });
        return { system: '당신은 한국 변호사시험 수험생을 돕는 법학 교수예요. 아래 조문 · 자료를 근거로 쉽게 설명하고, 근거 조문 번호를 꼭 밝혀요. 판례 사건번호는 지어내지 말고, 필요하면 “관련 판례 확인 필요”라고 써요. 법률 자문이 아니라 공부 설명이에요.',
          prompt: `질문: ${q}\n\n[관련 조문]\n${A.map((h) => `${h.law} ${h.a.n}${h.a.t ? ' (' + h.a.t + ')' : ''}\n${h.a.x.join('\n')}`).join('\n\n') || '(찾은 조문 없음)'}\n\n${mh.join('\n\n')}\n\n형식: 1) 한 줄 답 2) 근거 조문과 설명 3) 헷갈리기 쉬운 점 4) 확인 OX 2문제(정답 포함)` }; } });
  };

  /* ---------- 👥 스터디방 ---------- */
  const ROOMS = () => LS.get('rooms', []);
  ACT.roomMake = async () => { const n = (($('#rmN') || {}).value || '').trim(); if (!n) { toast('방 이름을 적어 주세요'); return; } try { const c = await MX.roomMake(n); LS.set('rooms', [{ code: c, name: n }, ...ROOMS()].slice(0, 20)); toast('스터디방을 만들었어요 · 코드 ' + c); render(); } catch (e) { toast('만들지 못했어요: ' + (e.message || e)); } };
  ACT.roomJoin = async () => { const c = (($('#rmC') || {}).value || '').trim().toUpperCase(); if (!/^[A-Z0-9]{6}$/.test(c)) { toast('참여 코드 6자리를 적어 주세요'); return; } try { await MX.roomJoin(c); const i = await MX.roomInfo(c); LS.set('rooms', [{ code: c, name: (i && i.name) || c }, ...ROOMS().filter((r) => r.code !== c)].slice(0, 20)); toast('들어왔어요'); render(); } catch (e) { toast('들어가지 못했어요 — 코드를 확인해 주세요'); } };
  ACT.roomOpen = async (b, d) => openRoom(d.code);
  ACT.roomShare = async (b, d) => { const t = `[마음 패스] 스터디방 ‘${d.name}’에 초대해요.\nhttps://maummd.github.io/exam/ → 👥 스터디 → 참여 코드 ${d.code}`; try { if (navigator.share) await navigator.share({ text: t }); else { await navigator.clipboard.writeText(t); toast('초대 글을 복사했어요'); } } catch (e) { } };
  ACT.roomLeave = async (b, d) => { if (!confirm('이 스터디방에서 나갈까요?')) return; try { await MX.roomLeave(d.code); } catch (e) { } LS.set('rooms', ROOMS().filter((r) => r.code !== d.code)); render(); };
  async function openRoom(code) {
    if (!window.MChat || !me()) { toast('로그인한 뒤에 쓸 수 있어요'); return; } const info = await MX.roomInfo(code).catch(() => null), mem = await MX.roomMembers(code).catch(() => []), A = MX.roomChat(code), u = me();
    const tools = [
      { icon: '📝', label: '내 문제 세트 공유', run: async (c) => { const S = await IDB.all('aiq'); const W = wrongList().slice(0, 20).map((x) => x.q); const list = [...(W.length ? [{ id: '_w', title: `❌ 내 오답 ${W.length}문제`, qs: W }] : []), ...S.sort((a, b) => b.at - a.at).slice(0, 15)];
          if (!list.length) return c.alert('공유할 문제가 아직 없어요');
          const sh = c.sheet(`<h3>📝 공유할 문제 세트</h3>${list.map((s, i) => `<button class="it" data-k="${i}" style="text-align:left">${esc(s.title)} (${s.qs.length})</button>`).join('')}`);
          sh.querySelectorAll('[data-k]').forEach((bt) => bt.onclick = async () => { const s = list[+bt.dataset.k]; sh.remove(); try { const id = await MX.setShare(code, s.title, s.qs); c.post(`📝 문제 세트를 공유했어요: ${s.title} (${s.qs.length}문제)\n👥 스터디 → 이 방 → ‘함께 푸는 문제’에서 풀어요 · #${id}`); } catch (e) { c.alert('공유하지 못했어요'); } }); } },
      { icon: '🔥', label: '오늘 공부 인증', run: (c) => { const t = DAY()[today()] || { n: 0, ok: 0 }, f = (LS.get('focus', {})[today()] || 0); c.post(`🔥 오늘 공부 인증\n문제 ${t.n}개${t.n ? ` · 정답률 ${Math.round(t.ok / t.n * 100)}%` : ''}${f ? ` · 집중 ${f}분` : ''} · 연속 ${streak()}일\n${EX().round} ${EX().name} D-${Math.max(0, Math.ceil((new Date((CFG.date || EX().date) + 'T00:00') - new Date(today() + 'T00:00')) / 864e5))}`); } },
      { icon: '⏱️', label: '같이 집중 50분 시작', run: (c) => { c.post('⏱️ 지금부터 50분 같이 집중해요! 끝나면 🔥 오늘 공부 인증으로 알려 주세요.'); startTimer(50); } },
      { icon: '🗓️', label: '모의고사 · 스터디 날짜 투표', run: (c) => { const L = [1, 2, 3, 4, 5, 6].map((i) => { const x = new Date(Date.now() + i * 864e5); return `${x.getMonth() + 1}/${x.getDate()}(${'일월화수목금토'[x.getDay()]})`; }); c.poll('🗓️ 언제 같이 풀까요? (여러 개 골라요)', L, true); } },
    ];
    MChat.open({ key: 'mxc-' + code, title: `👥 ${(info && info.name) || code}`, sub: `참여 코드 ${code} · 회원 ${mem.length}명`, color: COLOR, me: { uid: u.uid, name: u.name }, admin: !!(info && info.owner === u.uid),
      note: '변호사시험 스터디방 — 회원끼리만 보여요. 영상 · 음성 통화 · 투표 · 문제 공유를 할 수 있어요.', members: mem.map((m) => ({ uid: m.uid, name: m.name })),
      listen: A.listen, put: A.put, add: (m) => A.put('m' + Date.now().toString(36), m), del: A.del, fput: A.fput, fget: A.fget, fdel: A.fdel, tools });
  }
  window.MChatOpen = (k) => { if (String(k).indexOf('mxc-') === 0) openRoom(String(k).slice(4)); };
  ACT.setsLoad = async (b, d) => { const box = $('#sets-' + d.code); if (!box) return; box.innerHTML = '<p class="muted">불러오는 중…</p>';
    try { const m = await cloud(); const L = await m.roomSets(d.code); box.innerHTML = L.length ? L.map((s) => `<div class="li"><span class="grow"><span class="t">${esc(s.title)}</span><div class="d">${s.qs.length}문제 · ${new Date(s.at).toLocaleDateString('ko-KR')}</div></span><button class="btn sm" data-act="setRoomPlay" data-code="${esc(d.code)}" data-id="${esc(s.id)}">풀기</button></div>`).join('') : '<p class="muted">아직 공유된 문제가 없어요. 채팅방 ＋ → 📝 내 문제 세트 공유</p>'; } catch (e) { box.innerHTML = '<p class="muted">불러오지 못했어요</p>'; } };
  ACT.setRoomPlay = async (b, d) => { const s = await MX.setGet(d.code, d.id); if (s && s.qs) startQuiz('mix', null, '', s.qs.slice()); };

  /* ---------- ⏱️ 집중 타이머 ---------- */
  let TM = null;
  function startTimer(min) { clearInterval(TM && TM.iv); TM = { end: Date.now() + min * 60000, min, iv: setInterval(tick, 1000) }; LS.set('timer', { end: TM.end, min }); tick(); }
  function tick() { const e = document.getElementById('tmr'); if (!TM) return; const left = Math.max(0, TM.end - Date.now()); if (e) e.textContent = `${String(Math.floor(left / 60000)).padStart(2, '0')}:${String(Math.floor(left / 1000) % 60).padStart(2, '0')}`;
    if (!left) { clearInterval(TM.iv); const F = LS.get('focus', {}); F[today()] = (F[today()] || 0) + TM.min; LS.set('focus', F); localStorage.removeItem('mexam:timer'); TM = null; try { const a = new AudioContext(); [660, 880, 990].forEach((f, i) => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.2, a.currentTime + i * .25); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + i * .25 + .4); o.connect(g); g.connect(a.destination); o.start(a.currentTime + i * .25); o.stop(a.currentTime + i * .25 + .5); }); } catch (er) { } toast('집중 끝! 잠깐 쉬어요 ☕'); if (view === 'home') render(); } }
  { const t = LS.get('timer', null); if (t && t.end > Date.now()) { TM = { end: t.end, min: t.min, iv: setInterval(tick, 1000) }; } }
  ACT.tmStart = (b, d) => { startTimer(+d.min || 25); render(); };
  ACT.tmStop = () => { if (TM) clearInterval(TM.iv); TM = null; localStorage.removeItem('mexam:timer'); render(); };

  /* ---------- 🔔 알림 ---------- */
  function remindInit() { if (!window.MRemind || remindInit.done) return; remindInit.done = 1;
    MRemind.init({ app: 'exam', name: '마음 패스', color: COLOR,
      presets: [{ id: 'daily', title: '📚 오늘 공부할 시간', body: '오늘 목표 문제를 풀고 오답을 복습해요', rep: 'daily', time: '20:00' }, { id: 'morning', title: '🔁 아침 복습', body: '어제 틀린 문제가 기다려요 (10분)', rep: 'daily', time: '07:30' }],
      sources: [{ key: 'dday', label: '시험 D-day', hint: 'D-100 · 30 · 7 · 1 그리고 시험 전날 준비물', leads: [0], lead: 0, on: true,
        get: () => { if (!(CFG.date || EX().date)) return []; const dd = new Date((CFG.date || EX().date) + 'T09:00'); return [100, 30, 7, 1].map((n) => ({ id: 'd' + n, at: dd.getTime() - n * 864e5, title: `⚖️ ${EX().name} D-${n}`, body: n === 1 ? '수험표 · 신분증 · 필기구를 챙기고 일찍 자요' : '오답노트 · 최근 개정 조문을 다시 봐요' })); } }] }); }
  ACT.remind = () => { remindInit(); MRemind.open(); };

  /* ---------- 화면 ---------- */
  XV.ai = async (el) => {
    const M = (await IDB.all('mat')).sort((a, b) => b.at - a.at), S = (await IDB.all('aiq')).sort((a, b) => b.at - a.at);
    el.innerHTML = `<div class="card"><h2>🔮 예상 문제</h2><p class="muted" style="margin:0 0 8px">최근 2~3년 사이 개정된 조문과 내가 자주 틀린 조문을 모아 풀어요.${hasAI() ? ' AI 예상 문제는 근거 조문 문장이 확인된 것만 나와요.' : ''}</p>
      <div class="row"><button class="btn grow" data-act="predOffline">조문 예상 문제 20</button><button class="btn ghost grow" data-act="predAI">🤖 AI 예상 문제</button></div><button class="btn ghost w" style="margin-top:8px" data-view="pred">📌 최근 개정 조문 보기</button></div>
     <div class="card"><h2>🧑‍🏫 AI 선생님</h2><textarea id="tuQ" rows="2" placeholder="예: 민법 제5조 미성년자 법률행위 취소 요건, 형사소송법 전문법칙 예외" style="width:100%;font:inherit;padding:11px;border:1.5px solid var(--line);border-radius:12px"></textarea><button class="btn w" style="margin-top:8px" data-act="tutor">물어보기</button><p class="muted" style="font-size:12.5px;margin-top:6px">관련 조문을 찾아 근거로 설명해요 · 교재 사진도 붙일 수 있어요</p></div>
     <div class="card"><h2>📂 내 학습자료 ${M.length}</h2><p class="muted" style="margin:0 0 8px">교재 · 강의 필기 · 판례 정리 · 요약본을 넣으면 그 자료로 문제를 만들어요. PDF · 워드 · 한글(HWPX) · 엑셀 · 사진(글자 인식) · 직접 붙여넣기.</p>
      <div class="row"><button class="btn grow" data-act="matFile">📎 파일 · 사진 넣기</button></div><p class="muted" id="matMsg" style="font-size:13px"></p>
      <details><summary class="muted" style="cursor:pointer">✍️ 글을 붙여 넣기</summary><input id="matName" placeholder="자료 이름 (예: 민법 총칙 요약)" style="margin-top:8px"><textarea id="matTxt" rows="5" style="width:100%;margin-top:6px;font:inherit;padding:11px;border:1.5px solid var(--line);border-radius:12px" placeholder="여기에 붙여 넣어요"></textarea><button class="btn ghost w" style="margin-top:6px" data-act="matPaste">넣기</button></details>
      ${M.length ? `<div class="row" style="margin-top:10px;flex-wrap:wrap;gap:6px"><label class="muted" style="font-size:13px">문제 수</label><select id="qN" style="width:auto"><option>5</option><option selected>10</option><option>20</option></select><select id="qK" style="width:auto"><option value="mix">섞어서</option><option value="ox">OX</option><option value="mc">객관식</option><option value="case">사례형</option></select><input id="qF" placeholder="집중할 낱말 (선택)" style="flex:1;min-width:120px"></div>` : ''}
      ${M.map((m) => `<div class="li"><span class="grow"><span class="t">${esc(m.name)}</span><div class="d">${m.size.toLocaleString()}자 · ${new Date(m.at).toLocaleDateString('ko-KR')}</div></span><button class="btn sm" data-act="matQuiz" data-id="${m.id}">${hasAI() ? '🤖 문제 만들기' : '문제 만들기'}</button><button class="btn ghost sm" data-act="matDel" data-id="${m.id}" aria-label="지우기">✕</button></div>`).join('')}</div>
     <div class="card"><h2>📚 만든 문제 세트 ${S.length}</h2>${S.length ? S.slice(0, 30).map((s) => `<div class="li"><span class="grow"><span class="t">${esc(s.title)}</span><div class="d">${s.qs.length}문제 · ${new Date(s.at).toLocaleDateString('ko-KR')}</div></span><button class="btn sm" data-act="setPlay" data-id="${s.id}">풀기</button><button class="btn ghost sm" data-act="setDel" data-id="${s.id}" aria-label="지우기">✕</button></div>`).join('') : '<p class="muted">자료로 문제를 만들거나 예상 문제를 풀면 여기에 모여요.</p>'}</div>
     ${hasAI() ? '' : `<div class="card"><h2>🤖 AI 연결 (선택)</h2><p class="muted">AI를 연결하면 자료 · 조문으로 객관식 · 사례형 문제와 예상 문제를 만들고, 선생님처럼 설명해 줘요. 키는 이 기기에만 저장돼요.</p><button class="btn ghost" data-act="aiKey">AI 연결하기</button></div>`}`;
  };
  XV.pred = async (el) => {
    const I = await loadIdx(), yr = new Date().getFullYear(), rows = [];
    for (const l of I.laws) { const d = await loadLaw(l.k); d.arts.filter((a) => (a.y || 0) >= yr - 2).forEach((a) => rows.push({ law: d.law, a })); }
    rows.sort((x, y) => (y.a.y - x.a.y) || x.law.localeCompare(y.law));
    el.innerHTML = `<div class="card"><div class="row"><h2 class="grow" style="margin:0">📌 최근 개정 조문 ${rows.length}</h2><button class="btn ghost sm" data-view="ai">‹ 뒤로</button></div><p class="muted">${yr - 2}년 이후 개정 · 신설된 조문이에요. 새로 바뀐 내용은 출제되기 쉬워요.</p></div>
      ${rows.slice(0, 150).map((r) => `<div class="card"><div class="row"><b class="grow">${esc(r.law)} ${esc(r.a.n)}${r.a.t ? ' (' + esc(r.a.t) + ')' : ''}</b><span class="tag">${r.a.y} 개정</span><button class="btn ghost sm" data-act="recentRead" data-law="${esc(r.law)}" data-n="${esc(r.a.n)}">조문</button></div><div class="art" style="max-height:7.5em;overflow:hidden">${esc(r.a.x.join('\n'))}</div></div>`).join('')}`;
  };
  XV.room = async (el) => {
    const u = me(), R = ROOMS();
    el.innerHTML = (u ? '' : loginCard('스터디방은 로그인해야 써요')) + (u ? `<div class="card"><h2>👥 스터디방</h2><p class="muted" style="margin:0 0 8px">같이 준비하는 사람끼리 채팅 · 영상 · 음성 통화 · 투표 · 문제 세트 공유 · 공부 인증을 해요. 참여 코드를 아는 회원만 들어와요.</p>
      <div class="row"><input id="rmN" placeholder="새 방 이름 (예: 16회 민사법 스터디)" class="grow"><button class="btn" data-act="roomMake">만들기</button></div>
      <div class="row" style="margin-top:8px"><input id="rmC" placeholder="참여 코드 6자리" maxlength="6" class="grow" style="text-transform:uppercase"><button class="btn ghost" data-act="roomJoin">들어가기</button></div></div>
      ${R.map((r) => `<div class="card"><div class="row"><b class="grow">${esc(r.name)}</b><span class="tag">${esc(r.code)}</span></div><div class="row" style="margin-top:10px;flex-wrap:wrap"><button class="btn sm" data-act="roomOpen" data-code="${esc(r.code)}">💬 채팅 · 통화</button><button class="btn ghost sm" data-act="setsLoad" data-code="${esc(r.code)}">📝 함께 푸는 문제</button><button class="btn ghost sm" data-act="roomShare" data-code="${esc(r.code)}" data-name="${esc(r.name)}">초대</button><button class="btn ghost sm" data-act="roomLeave" data-code="${esc(r.code)}">나가기</button></div><div id="sets-${esc(r.code)}" style="margin-top:8px"></div></div>`).join('')}` : '');
  };
  XV.my = (el) => {
    const W = wrongList().length, B = Object.keys(BM()).length, due = dueList().length, F = LS.get('focus', {}), fw = [0, 1, 2, 3, 4, 5, 6].reduce((a, i) => a + (F[addDays(today(), -i)] || 0), 0);
    el.innerHTML = loginCard() + `<div class="card"><h2>내 공부</h2><div class="stats"><div><b>${due}</b><span>오늘 복습</span></div><div><b>${W}</b><span>오답</span></div><div><b>${fw}분</b><span>이번 주 집중</span></div></div>
      <div class="modes"><button class="mode" data-view="review"><b>🔁 복습 · 최근 7일</b><small>간격 복습 · 기록</small></button><button class="mode" data-view="note"><b>⭐ 오답 · 북마크</b><small>오답 ${W} · 북마크 ${B}</small></button>
      <button class="mode" data-act="remind"><b>🔔 알림</b><small>공부 시간 · 아침 복습 · D-day</small></button><button class="mode" data-view="set"><b>⚙️ 설정</b><small>시험일 · 목표 · AI · 기록</small></button>
      <button class="mode" data-act="printWrong" style="grid-column:1/-1"><b>🖨️ 오답노트 인쇄 · PDF</b><small>틀린 문제와 근거 조문을 한 장에 모아요</small></button></div></div>`;
  };
  ACT.printWrong = () => { const W = wrongList().slice(0, 200); if (!W.length) { toast('오답이 아직 없어요'); return; } const w = window.open('', '_blank'); if (!w) { toast('팝업을 허용해 주세요'); return; }
    w.document.write(`<!doctype html><meta charset="utf-8"><title>오답노트</title><style>body{font:13px/1.6 "Pretendard Variable",sans-serif;margin:24px;color:#111}h1{font-size:18px}.q{border-top:1px solid #ccc;padding:10px 0;break-inside:avoid}.a{color:#2F4B7A}.o{white-space:pre-wrap;background:#f6f6f6;padding:6px 8px;border-radius:6px}</style><h1>⚖️ 마음 패스 · 오답노트 (${today()})</h1>${W.map((x, i) => `<div class="q"><b>${i + 1}. ${esc(x.q.law)} ${esc(x.q.n)}${x.q.title ? ' · ' + esc(x.q.title) : ''}</b><div>${esc(x.q.stem)}</div><div class="a">정답: ${esc(x.q.ans)} · 틀림 ${x.ng}번</div><div class="o">${esc(x.q.orig || '')}</div></div>`).join('')}<script>setTimeout(()=>print(),400)<\/script>`); w.document.close(); };

  /* 홈에 달력 · 타이머 · 예상 문제 넣기 */
  window.afterRender = (v) => {
    if (v !== 'home') return; const box = $('#v'); if (!box) return;
    const tm = document.createElement('div'); tm.className = 'card';
    tm.innerHTML = TM ? `<div class="row"><span class="grow"><b>⏱️ 집중 중</b><br><span class="muted">${TM.min}분 · 끝나면 알려 드려요</span></span><b id="tmr" style="font-size:30px;font-variant-numeric:tabular-nums;color:var(--acc)"></b><button class="btn ghost sm" data-act="tmStop">그만</button></div>`
      : `<div class="row"><span class="grow"><b>⏱️ 집중 타이머</b><br><span class="muted">오늘 집중 ${(LS.get('focus', {})[today()] || 0)}분</span></span><button class="btn sm" data-act="tmStart" data-min="25">25분</button><button class="btn ghost sm" data-act="tmStart" data-min="50">50분</button></div>`;
    const cal = document.createElement('div'); cal.id = 'mtoday';
    const first = box.firstElementChild; if (first) { first.after(tm); tm.after(cal); } tick();
    if (window.MToday) MToday.mount(cal, { app: 'exam', color: COLOR, soft: '#E9EEF6', fold: true, weather: false, route: { title: '시험장 · 스터디 장소 가는 길', prefer: ['시험장', '학교', '스터디카페'] },
      note: '달력: 공부한 날 · 복습 예정 · 시험일', events: (y, m) => { const ym = `${y}-${String(m + 1).padStart(2, '0')}`, r = {}, D = DAY(), F = LS.get('focus', {}), add = (k, x) => (r[k] = r[k] || []).push(x);
        Object.keys(D).forEach((k) => { if (k.startsWith(ym) && D[k].n) add(k, { t: `${D[k].n}문제`, e: '✏️', c: COLOR }); }); Object.keys(F).forEach((k) => { if (k.startsWith(ym) && F[k]) add(k, { t: `집중 ${F[k]}분`, c: '#C98A2B' }); });
        const due = {}; Object.values(REC()).forEach((x) => { if (x.box < 5 && x.due && x.due.startsWith(ym) && x.due > today()) due[x.due] = (due[x.due] || 0) + 1; }); Object.keys(due).forEach((k) => add(k, { t: `복습 ${due[k]}`, e: '🔁', c: '#6C8EAD' }));
        const s = CFG.date || EX().date; if (s.startsWith(ym)) add(s, { t: EX().name, e: '⚖️', c: '#B5452F', bg: '#FBEAE6' }); return r; },
      onDay: (ds) => { const x = DAY()[ds]; toast(x && x.n ? `${ds.slice(5).replace('-', '/')} · ${x.n}문제 · 정답 ${Math.round(x.ok / x.n * 100)}%` : `${ds.slice(5).replace('-', '/')} · 공부 기록이 없어요`); } });
    const quick = CFG.exam === 'bar' && box.querySelector('.modes'); if (quick && !quick.querySelector('[data-act="predOffline"]')) { quick.insertAdjacentHTML('beforeend', `<button class="mode" data-act="predOffline"><b>🔮 예상 문제</b><small>최근 개정 · 내 약점 조문 20문제</small></button><button class="mode" data-view="ai"><b>✨ 내 자료로 문제</b><small>교재 · 필기를 넣으면 AI가 출제</small></button>`); }
  };
  window.MXF = { findArticles, IDB, hasAI, parseJSON, chunk, sentencesOf, me, cloud, addMaterial, aiFromText, saveSet, offlineFrom, checkQ };
  remindInit();
  if (window.MRemind) setTimeout(() => { try { MRemind.sync(); } catch (e) { } }, 1500);
})();
