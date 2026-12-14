/* tracks.js — 마음 패스(Maum Pass · 마패): 시험 고르기 · 미국 변호사시험 · NCLEX-RN · 실무(나홀로소송 · 법령 · 판례 찾기 · 실무수습 · 채용)
 * 학습자료 AI 강화(강의 녹음 · 사진 읽기 · 쉬운 요약 노트 · 핵심 카드 · 자료에게 묻기)도 여기서 붙여요.
 * 개인정보: 소장의 이름 · 주소 · 연락처와 지원서 프로필은 이 기기에만 저장하고, AI에는 이름 대신 ‘원고 · 피고’로만 보내요. */
'use strict';
(function () {
  const XV = window.XVIEWS, ACT = window.ACT, DATA = window.MPDATA, F = () => window.MXF, W = () => window.MXW;
  const COLOR = '#2F4B7A', R = Math.random;
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (a) => a[Math.floor(R() * a.length)], uniq = (a) => [...new Set(a)], won = (n) => Math.round(n).toLocaleString('ko-KR');
  const TD = () => DATA[CFG.exam], isBar = () => CFG.exam === 'bar';
  const TRACKS = [['bar', '⚖️', '한국 변호사시험'], ['usbar', '🇺🇸', '미국 변호사시험'], ['nclex', '🩺', '미국 간호사 NCLEX']];

  if (window.MI18N) MI18N.add([['홈', 'Home', 'ホーム'], ['선택형', 'Multiple choice', '選択式'], ['서술', 'Writing', '論述'], ['AI · 자료', 'AI · Materials', 'AI・資料'], ['스터디', 'Study group', 'スタディ'], ['실무', 'Practice', '実務'], ['문제', 'Questions', '問題'], ['PT · 에세이', 'PT · Essay', 'PT・エッセイ'], ['NGN 사례', 'NGN cases', 'NGN事例'], ['커리어', 'Career', 'キャリア'], ['내 공부', 'My study', '私の学習'], ['어떤 시험을 준비하나요?', 'Which exam are you preparing for?', 'どの試験を準備していますか？'], ['한국 변호사시험', 'Korean Bar Exam', '韓国弁護士試験'], ['미국 변호사시험', 'US Bar Exam', '米国司法試験'], ['미국 간호사 NCLEX', 'US Nurse NCLEX', '米国看護師NCLEX'], ['바로 하기', 'Quick start', 'すぐに始める'], ['섞어 풀기', 'Mixed practice', 'ミックス演習'], ['시간 재고 모의', 'Timed mock exam', '時間計測模試'], ['규칙 따라쓰기', 'Rule copying', 'ルール書き写し'], ['마패 소개하기', 'Share Maum Pass', 'マペを紹介']]);
  /* ---------- 탭 · 시험 바꾸기 ---------- */
  const TAB = {
    bar: [['home', '🏠', '홈'], ['study', '📚', '선택형'], ['write', '✍️', '서술'], ['ai', '✨', 'AI · 자료'], ['room', '👥', '스터디'], ['pro', '⚖️', '실무']],
    usbar: [['home', '🏠', '홈'], ['tq', '📚', '문제'], ['tw', '✍️', 'PT · 에세이'], ['ai', '✨', 'AI · 자료'], ['room', '👥', '스터디'], ['pro', '🧭', '커리어']],
    nclex: [['home', '🏠', '홈'], ['tq', '📚', '문제'], ['tcase', '🩺', 'NGN 사례'], ['ai', '✨', 'AI · 자료'], ['room', '👥', '스터디'], ['pro', '🧭', '커리어']],
  };
  Object.defineProperty(window, 'TABS', { configurable: true, get: () => TAB[CFG.exam] || TAB.bar, set() { } });
  const BASEOF = window.TABOF || {};
  Object.assign(BASEOF, { suit: 'pro', search: 'pro', job: 'pro', mat: 'ai' });
  Object.defineProperty(window, 'TABOF', { configurable: true, get: () => isBar() ? BASEOF : Object.assign({}, BASEOF, { cards: 'tq', copy: 'tq', case: 'tw' }), set() { } });
  ACT.track = (b, d) => {
    if (!EXAMS[d.t] || d.t === CFG.exam) return; CFG.dates = CFG.dates || {}; CFG.dates[CFG.exam] = CFG.date || '';
    CFG.exam = d.t; CFG.date = CFG.dates[d.t] || ''; LS.set('cfg', CFG); sess = null; view = 'home'; render(); scrollTo(0, 0); toast(`${EX().name}로 바꿨어요`);
  };
  ACT.tDate = () => { const v = ($('#tDate') || {}).value || ''; CFG.date = v; CFG.dates = CFG.dates || {}; CFG.dates[CFG.exam] = v; LS.set('cfg', CFG); toast('시험일을 저장했어요'); render(); };
  const switcher = () => `<div class="card" id="trk" style="padding:12px 14px"><div class="muted" style="font-size:13px;margin-bottom:6px">어떤 시험을 준비하나요?</div><div class="chips">${TRACKS.map(([k, i, l]) => `<button data-act="track" data-t="${k}" class="${CFG.exam === k ? 'on' : ''}">${i} ${l}</button>`).join('')}</div></div>`;

  /* ---------- 문제 만들기 (미국 시험) ---------- */
  function clozeQ(rule, all) {
    const keys = rule.k.filter((k) => rule.r.includes(k)); if (!keys.length) return null; const key = pick(keys);
    const pool = uniq(all.filter((x) => x.s === rule.s && x !== rule).flatMap((x) => x.k)).filter((k) => k !== key && !rule.r.includes(k) && Math.abs(k.length - key.length) < 30);
    if (pool.length < 3) return null;
    return { k: 'mc', tr: CFG.exam, ask: 'Fill in the blank · 빈칸에 알맞은 말은?', law: rule.s, lawKo: TD().ko[rule.s], n: '', title: rule.t, stem: rule.r.replace(key, '______'), choices: shuffle([key, ...shuffle(pool).slice(0, 3)]), ans: key, orig: `${rule.r}\n— ${rule.ko}`, id: `${CFG.exam}|cz|${rule.t}|${key}` };
  }
  function mcqQ(m) {
    const ix = Array.isArray(m.a) ? m.a : [m.a], base = { tr: CFG.exam, law: m.s, lawKo: TD().ko[m.s], n: '연습문제', title: '', stem: m.q, choices: m.o.slice(), orig: m.why, id: `${CFG.exam}|mq|${m.q.slice(0, 50)}` };
    if (m.type === 'sata') { const set = ix.map((i) => m.o[i]); return { ...base, k: 'sata', ansSet: set, ans: set.join(' · ') }; }
    return { ...base, k: 'mc', ask: 'Choose the best answer · 가장 알맞은 답은?', ans: m.o[ix[0]] };
  }
  function trackQs(subj, n, mode) {
    const D = TD(), rules = D.rules.filter((r) => !subj || r.s === subj), mq = D.mcq.filter((m) => !subj || m.s === subj).map(mcqQ);
    const cz = shuffle(rules).map((r) => clozeQ(r, D.rules)).filter(Boolean);
    const m1 = shuffle(mq).slice(0, Math.ceil(n / 2)), L = mode === 'mcq' ? shuffle(mq) : mode === 'cloze' ? cz : shuffle([...m1, ...cz.slice(0, n - m1.length)]);
    return L.slice(0, n);
  }
  ACT.tQuiz = (b, d) => { const Q = trackQs(d.s || '', +d.n || 10, d.m || 'mix'); if (!Q.length) { toast('문제가 아직 없어요'); return; } startQuiz('mix', null, '', Q); };
  ACT.sataGo = () => { const q = sess.Q[sess.i]; const P = q.choices.filter((c) => (sess.pick || []).includes(c)); if (!P.length) return; sess.ans = P.join(' · '); const ok = sess.ans === q.ans; if (ok) sess.ok++; record(q, ok); render(); };
  ACT.tMock = () => {
    const us = CFG.exam === 'usbar', n = us ? 20 : 30, min = us ? 36 : 45; if (!confirm(`${us ? 'MBE 속도(문항당 1.8분)' : 'NCLEX 연습'} 모의: ${n}문제 · ${min}분\n시작할까요?`)) return;
    const Q = trackQs('', n, 'mix'); startQuiz('mix', null, '', Q).then(() => { sess.mock = { end: Date.now() + min * 60000, pts: 100, label: us ? 'MBE식 모의' : 'NCLEX 모의', min }; render(); });
  };
  const toCards = (rules) => rules.map((r) => ({ id: `${CFG.exam}|rc|${r.t}`, tr: CFG.exam, title: `${r.t} · ${TD().ko[r.s]}`, text: r.r, ctx: r.ko, keys: r.k.filter((k) => r.r.includes(k)) }));
  ACT.tCards = (b, d) => { const L = toCards(shuffle(TD().rules.filter((r) => !d.s || r.s === d.s)).slice(0, 20)); W().cards(L, d.s ? 'tq' : 'home'); };
  ACT.tCopy = (b, d) => { const rs = TD().rules.filter((r) => !d.s || r.s === d.s), r = d.t ? rs.find((x) => x.t === d.t) : pick(rs); if (!r) return; W().copy({ src: `${r.t} · ${TD().ko[r.s]}`, text: r.r, ctx: r.ko, keys: r.k.filter((k) => r.r.includes(k)), back: 'tq' }); };
  ACT.tAIQ = async (b, d) => {
    if (!F().hasAI()) { toast('AI를 연결하면 규칙으로 새 문제를 만들어요'); if (window.MAI) MAI.setup(); return; }
    const us = CFG.exam === 'usbar', rs = TD().rules.filter((r) => !d.s || r.s === d.s), src = shuffle(rs).slice(0, 12).map((r) => r.r).join('\n');
    b.disabled = true; b.textContent = '🤖 만드는 중… (20~40초)';
    try {
      const qs = await F().aiFromText(src, d.s || EX().name, 8, 'case', `문제(stem) · 보기(choices)는 ${us ? 'MBE처럼 영어 사례형 4지선다' : 'NCLEX처럼 영어 임상 상황 4지선다(우선순위 · 안전)'}로, explain은 한국어로 써요.`, `You write ${us ? 'US bar exam (MBE/NextGen) style' : 'NCLEX-RN style'} practice questions using only the rules given in [원문]. Never invent case names or statistics. Quote the supporting rule sentence exactly in "quote". Answer only in JSON.`);
      if (!qs.length) throw new Error('근거가 확인된 문제가 없었어요. 한 번 더 눌러 주세요');
      const Q = qs.map((q, i) => ({ ...q, tr: CFG.exam, law: d.s || 'Mixed', lawKo: d.s ? TD().ko[d.s] : '여러 과목', n: 'AI 문제', title: '', src: 'ai', id: `${CFG.exam}|ai|${Date.now().toString(36)}${i}` }));
      await F().saveSet(`${EX().name} · ${d.s ? TD().ko[d.s] : '여러 과목'} AI ${Q.length}문제`, Q, CFG.exam); startQuiz('mix', null, '', Q);
    } catch (e) { toast(e.message || 'AI가 바빠요'); render(); }
  };

  /* ---------- 🏠 홈 (미국 시험) ---------- */
  const INFO = {
    usbar: ['NextGen UBE: 1.5일 · 약 9시간, 3시간 묶음마다 객관식 · 통합문항 세트 · 수행과제가 섞여 나와요', '점수 비중: 단독 객관식 49% · 통합문항 세트 21% · 수행과제 30%', '기초 개념 8과목: 민사소송 · 헌법 · 계약 · 불법행위 · 형사 · 증거 · 부동산 · 회사/대리', '가족법 · 신탁상속은 2028. 2.까지 수행과제 속에 나와요', '기존 UBE(MBE 200문 · MEE · MPT)는 2028. 2.이 마지막 — 내 응시 주가 어느 시험인지 꼭 확인'],
    nclex: ['75~145문항 · 최대 5시간 · 실력에 맞춰 난이도가 바뀌는 CAT 방식', '2026 Test Plan(2026. 4. 1.~2029. 3. 31.) — 8개 영역 비중은 2023년과 같고 ‘Safety and Infection Prevention and Control’로 이름만 바뀌었어요', 'NGN 사례형: 한 환자 사례에 6문항(단서 알아차리기 → 결과 평가) · 보타이 · 매트릭스 · SATA', '주마다 영어 점수(OET 등) · 학력평가 요건이 달라요 — 🧭 커리어 탭의 체크리스트를 보세요'],
  };
  XV.home = async (el) => {
    if (isBar()) { await vHome(el); return; }
    const ex = EX(), dd = CFG.date || ex.date, dn = dd ? Math.ceil((new Date(dd + 'T00:00') - new Date(today() + 'T00:00')) / 864e5) : null, Dy = DAY(), td = Dy[today()] || { n: 0, ok: 0 }, due = dueList().length, D = TD(), us = CFG.exam === 'usbar';
    const st = LAWST(), tot = D.subjects.reduce((a, s) => a + ((st[s] || {}).n || 0), 0), okn = D.subjects.reduce((a, s) => a + ((st[s] || {}).ok || 0), 0);
    el.innerHTML = `<div class="card"><div class="dday"><div><div class="muted">${esc(ex.round)} · ${esc(ex.name)}</div><b>${dn == null ? '날짜를 정해요' : dn > 0 ? 'D-' + dn : dn === 0 ? 'D-DAY' : '시험 끝'}</b></div><div class="muted" style="text-align:right">${dd ? esc(dd.replace(/-/g, '. ')) + '.' : ''}<br>${CFG.date ? '내가 정한 날' : us ? 'NCBE 공고' : ''}</div></div>
      <div class="row" style="margin-top:10px"><input type="date" id="tDate" value="${esc(CFG.date || '')}" style="flex:1"><button class="btn ghost sm" data-act="tDate">시험일 저장</button></div>
      <div style="margin-top:12px" class="row"><span class="grow muted">오늘 ${td.n} / ${CFG.goal}문제</span><span class="muted">${td.n ? Math.round(td.ok / td.n * 100) + '% 정답' : ''}</span></div><div class="bar" style="margin-top:6px"><i style="width:${Math.min(100, td.n / CFG.goal * 100)}%"></i></div>
      <div class="stats"><div><b>${streak()}일</b><span>연속 공부</span></div><div><b>${tot}</b><span>푼 문제</span></div><div><b>${tot ? Math.round(okn / tot * 100) + '%' : '-'}</b><span>정답률</span></div></div></div>
     ${due ? `<button class="card" data-act="review" style="width:100%;text-align:left;border:0;background:#FBF5E9;cursor:pointer"><b>🔁 오늘 복습 ${due}문제</b><br><span class="muted">틀린 문제를 1 · 3 · 7 · 14일 간격으로 다시 풀어요</span></button>` : ''}
     <div class="card"><h2>바로 하기</h2><div class="modes" id="tquick">
      <button class="mode" data-act="tQuiz" data-n="10"><b>🎲 섞어 풀기</b><small>${us ? 'MBE식 문제 + 규칙 빈칸' : 'NCLEX식 문제 + 핵심 빈칸'} 10문제</small></button>
      <button class="mode" data-act="tMock"><b>⏱️ 시간 재고 모의</b><small>${us ? '20문 36분 (MBE 속도)' : '30문 45분'}</small></button>
      <button class="mode" data-act="tCards"><b>🧠 ${us ? 'Black-letter 규칙' : '핵심 수치 · 원칙'} 카드</b><small>${D.rules.length}장 · 영어 핵심어 가리기</small></button>
      <button class="mode" data-act="tCopy"><b>⌨️ 규칙 따라쓰기</b><small>${us ? '에세이 · PT에 그대로 쓰는 문장' : '영어 원칙 문장 외우기'}</small></button>
      <button class="mode" data-view="${us ? 'tw' : 'tcase'}"><b>${us ? '✍️ PT · 에세이' : '🩺 NGN 사례'}</b><small>${us ? 'AI가 과제를 내고 채점' : '보타이 · 매트릭스 연습'}</small></button>
      <button class="mode" data-view="ai"><b>✨ 내 자료로 공부</b><small>교재 · 강의 녹음 · 사진</small></button></div></div>
     <div class="card"><h2>${us ? '🇺🇸 시험 한눈에' : '🩺 시험 한눈에'}</h2><ul style="margin:0;padding-left:18px;line-height:1.7">${INFO[CFG.exam].map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      <div class="row" style="margin-top:8px;flex-wrap:wrap">${D.links.map(([t, u]) => `<a class="btn ghost sm" style="text-decoration:none" href="${u}" target="_blank" rel="noopener">${esc(t)}</a>`).join('')}</div></div>
     <p class="src">규칙 · 문제 · 사례는 이 앱이 직접 쓴 학습용 요약이에요(공식 문제 · 시판 교재 문구가 아니에요). 시험 구성은 ${us ? 'NCBE' : 'NCSBN'} 공개 자료 기준이고, 최신 공고를 꼭 확인하세요.</p>`;
  };

  /* ---------- 📚 과목별 (미국 시험) ---------- */
  let openS = null;
  XV.tq = (el) => {
    const D = TD(), st = LAWST(), us = CFG.exam === 'usbar';
    el.innerHTML = `<div class="card"><h2>${us ? '📚 NextGen 8과목' : '📚 Client Needs 8영역'}</h2><p class="muted" style="margin:0">과목을 누르면 규칙을 보고, 문제 · 카드 · 따라쓰기를 할 수 있어요.${F().hasAI() ? ' 🤖 AI 문제는 이 규칙 문장에서 근거가 확인된 것만 나와요.' : ''}</p></div>
      ${D.subjects.map((s) => { const x = st[s] || { n: 0, ok: 0 }, rs = D.rules.filter((r) => r.s === s), mq = D.mcq.filter((m) => m.s === s).length, on = openS === s; return `<div class="card"><button class="row" data-act="tOpen" data-s="${esc(s)}" style="all:unset;display:flex;width:100%;cursor:pointer;gap:8px;align-items:center"><span class="grow"><b>${esc(D.ko[s])}</b><div class="muted" style="font-size:12.5px">${esc(s)} · 규칙 ${rs.length} · 문제 ${mq}${x.n ? ` · ${x.n}문제 ${Math.round(x.ok / x.n * 100)}%` : ''}</div></span><span class="muted">${on ? '▲' : '▼'}</span></button>
        <div class="row" style="margin-top:8px;flex-wrap:wrap;gap:6px"><button class="btn sm" data-act="tQuiz" data-s="${esc(s)}" data-n="10">문제 10</button><button class="btn ghost sm" data-act="tCards" data-s="${esc(s)}">🧠 카드</button><button class="btn ghost sm" data-act="tCopy" data-s="${esc(s)}">⌨️ 따라쓰기</button><button class="btn ghost sm" data-act="tAIQ" data-s="${esc(s)}">🤖 AI 문제</button></div>
        ${on ? rs.map((r) => `<div class="li" style="align-items:flex-start"><span class="grow"><span class="t">${esc(r.t)}</span><div class="d" style="white-space:normal">${esc(r.r)}</div><div class="d" style="white-space:normal;color:var(--acc)">${esc(r.ko)}</div></span><button class="btn ghost sm" data-act="tCopy" data-s="${esc(s)}" data-t="${esc(r.t)}">쓰기</button></div>`).join('') : ''}</div>`; }).join('')}`;
  };
  ACT.tOpen = (b, d) => { openS = openS === d.s ? null : d.s; render(); };

  /* ---------- ✍️ PT · 에세이 (미국 변호사시험) ---------- */
  let TW = LS.get('twDraft', null), twIv = null;
  XV.tw = (el) => {
    clearInterval(twIv);
    if (!TW) {
      el.innerHTML = `<div class="card"><h2>✍️ 서술 연습</h2><p class="muted" style="margin:0 0 8px">AI가 가상의 의뢰인 사건과 법률 자료를 만들어 과제를 내고, 내가 쓴 답을 채점해요. 자료 속 판례 · 법조문은 연습용 가상 자료예요.</p>
        ${DATA.usbar.tasks.map((t, i) => `<button class="mode" style="width:100%;margin-top:8px" data-act="twNew" data-i="${i}"><b>${esc(t.t)}</b><small>${esc(t.d)}</small></button>`).join('')}</div>
        <div class="card"><h2>📋 내 과제 붙여넣기</h2><textarea id="twTxt" rows="5" placeholder="NCBE 예시 문제 · 교재 과제 글을 붙여 넣어요" style="width:100%;font:inherit;padding:11px;border:1.5px solid var(--line);border-radius:12px"></textarea>
        <div class="row" style="margin-top:8px"><select id="twMin" style="width:auto"><option value="30">30분</option><option value="60" selected>60분</option><option value="90">90분</option><option value="0">시간 재지 않기</option></select><button class="btn grow" data-act="twPaste">이 과제로 쓰기</button></div></div>
        <div class="card"><h2>🧱 IRAC 틀</h2><p class="muted" style="margin:0">Issue → Rule → Application → Conclusion. 규칙(Rule)은 📚 문제 탭의 ⌨️ 따라쓰기로 문장째 외워 두면 시험에서 그대로 쓸 수 있어요.</p></div>`;
      return;
    }
    el.innerHTML = `<div class="card"><div class="row"><b class="grow">${esc(TW.title)}</b>${TW.end ? '<b id="twT" style="font-variant-numeric:tabular-nums;font-size:20px;color:var(--acc)"></b>' : ''}</div><div class="art" style="background:var(--bg);border-radius:12px;padding:12px;margin-top:8px;max-height:45vh;overflow:auto">${esc(TW.q)}</div></div>
      <div class="card"><div class="row"><b class="grow">My answer</b><button class="btn ghost sm" data-act="twIrac">IRAC 틀</button><span class="muted" id="twLen">0 words</span></div>
      <textarea id="twAns" rows="16" style="width:100%;margin-top:8px;font:inherit;line-height:1.7;padding:12px;border:1.5px solid var(--line);border-radius:12px" placeholder="Write in English.">${esc(TW.ans || '')}</textarea>
      <div class="row" style="margin-top:10px"><button class="btn grow" data-act="twGrade">${F().hasAI() ? '🤖 제출하고 AI 채점' : '제출'}</button><button class="btn ghost" data-act="twQuit">그만</button></div><div id="twOut"></div></div>`;
    const ta = $('#twAns'), wc = () => { $('#twLen').textContent = (ta.value.trim().match(/\S+/g) || []).length + ' words'; }; ta.addEventListener('input', () => { TW.ans = ta.value; LS.set('twDraft', TW); wc(); }); wc();
    if (TW.end) { const tk = () => { const l = Math.max(0, TW.end - Date.now()), e = $('#twT'); if (e) e.textContent = `${Math.floor(l / 60000)}:${String(Math.floor(l / 1000) % 60).padStart(2, '0')}`; if (!l) { clearInterval(twIv); toast('Time! 지금까지 쓴 답으로 채점해요'); ACT.twGrade(); } }; tk(); twIv = setInterval(tk, 1000); }
  };
  const twStart = (title, q, min, rubric) => { TW = { title, q, rubric: rubric || '', start: Date.now(), end: min ? Date.now() + min * 60000 : 0, ans: '' }; LS.set('twDraft', TW); render(); scrollTo(0, 0); };
  ACT.twPaste = () => { const t = (($('#twTxt') || {}).value || '').trim(); if (t.length < 40) { toast('과제 글을 붙여 넣어 주세요'); return; } twStart('내 과제', t, +($('#twMin') || { value: 60 }).value); };
  ACT.twNew = async (b, d) => {
    if (!F().hasAI()) { toast('AI를 연결하면 과제를 만들어요. 지금은 내 과제를 붙여 넣어 주세요'); if (window.MAI) MAI.setup(); return; }
    const task = DATA.usbar.tasks[+d.i], subj = shuffle(DATA.usbar.subjects).slice(0, 2), rules = DATA.usbar.rules.filter((r) => subj.includes(r.s)).map((r) => r.r).join('\n');
    b.disabled = true; b.querySelector('b').textContent = '🤖 과제를 만드는 중… (30~60초)';
    const spec = ['a NextGen-style performance task: a short client FILE (interview notes, one key document) and a LIBRARY (one fictional statute and two short fictional case summaries, clearly labeled fictional), then an assignment to write an objective memo to a supervising attorney (about 60 minutes)',
      'a NextGen-style integrated question set: one fact pattern, then 4 questions (2 multiple-choice with 4 options, 1 short answer, 1 short written analysis)',
      'a legacy MEE-style essay question with a fact pattern and 2-3 calls of the question (30 minutes)'][+d.i];
    try {
      const t = await MAI.ask(`Create ${spec} on ${subj.join(' and ')}. Base the law on these rules (do not cite real case names or citations):\n${rules}\n\nReturn JSON: {"title":"","task":"full text the examinee sees","rubric":"grader points: issues, rules, key facts to apply, expected conclusion"}`, { system: 'You are an experienced US bar exam drafter. JSON only.' });
      const j = F().parseJSON(t); if (!j || !j.task) throw new Error('과제를 만들지 못했어요');
      twStart(`${task.t} · ${String(j.title || subj.join(' / ')).slice(0, 50)}`, String(j.task).slice(0, 9000), [60, 45, 30][+d.i], String(j.rubric || '').slice(0, 4000));
    } catch (e) { toast(e.message || 'AI가 바빠요'); render(); }
  };
  ACT.twIrac = () => { const ta = $('#twAns'); if (!ta) return; ta.value += (ta.value ? '\n\n' : '') + 'Issue:\n\nRule:\n\nApplication:\n\nConclusion:\n'; ta.dispatchEvent(new Event('input')); ta.focus(); };
  ACT.twQuit = () => { if (!confirm('그만 쓸까요? (쓴 내용은 사라져요)')) return; TW = null; localStorage.removeItem('mexam:twDraft'); render(); };
  ACT.twGrade = async () => {
    if (!TW) return; clearInterval(twIv); const ans = (($('#twAns') || {}).value || TW.ans || '').trim(), out = $('#twOut'); if (ans.length < 60) { toast('답을 조금 더 써 주세요'); return; }
    const rec = { tr: 'usbar', title: TW.title, q: TW.q, ans, at: new Date().toISOString(), len: ans.split(/\s+/).length, min: Math.round((Date.now() - TW.start) / 60000) };
    if (F().hasAI()) {
      if (out) out.innerHTML = '<div class="ai">🤖 채점 중… (20~40초)</div>';
      try { const t = await MAI.ask(`[Task]\n${TW.q}\n\n${TW.rubric ? '[Grader notes]\n' + TW.rubric + '\n\n' : ''}[Examinee answer]\n${ans}\n\nGrade like a US bar grader (scale 1-6). Reply JSON: {"score":1-6,"issues":[{"name":"","got":true,"comment":"Korean one line"}],"good":["Korean"],"improve":["Korean"],"model":"short model outline in English (8-12 lines)","phrases":["useful English legal phrases"]}`, { system: 'You are a US bar exam grader. Do not invent case citations. JSON only.' });
        const j = F().parseJSON(t) || {}; rec.score = Math.max(1, Math.min(6, +j.score || 1)); rec.fb = j;
        if (out) out.innerHTML = `<div class="res"><div class="v ok">AI 채점 ${rec.score} / 6</div>${(j.issues || []).map((x) => `<div>${x.got ? '✅' : '❌'} <b>${esc(x.name)}</b> — ${esc(x.comment || '')}</div>`).join('')}${(j.good || []).length ? `<div style="margin-top:6px">👍 ${j.good.map(esc).join(' / ')}</div>` : ''}${(j.improve || []).length ? `<div style="margin-top:4px">✍️ ${j.improve.map(esc).join(' / ')}</div>` : ''}${j.model ? `<div class="ai" style="margin-top:8px"><b>Model outline</b>\n${esc(j.model)}</div>` : ''}${(j.phrases || []).length ? `<div class="muted" style="margin-top:6px">쓸 만한 표현: ${j.phrases.map(esc).join(' · ')}</div>` : ''}<p class="muted" style="font-size:12.5px">AI 채점은 참고용이에요.</p></div>`;
      } catch (e) { if (out) out.innerHTML = `<div class="ai">${esc(e.message || 'AI가 바빠요')}</div>`; }
    } else if (out) out.innerHTML = `<div class="res"><div class="v">${rec.len} words · ${rec.min}분</div><div>${['Issue', 'Rule', 'Application', 'Conclusion'].map((k) => `${new RegExp(k, 'i').test(ans) ? '✅' : '⬜'} ${k}`).join(' · ')}</div><p class="muted" style="font-size:12.5px">AI를 연결하면 쟁점별로 채점하고 모범 개요를 보여 줘요.</p></div>`;
    LS.set('answers', [rec, ...LS.get('answers', [])].slice(0, 40)); localStorage.removeItem('mexam:twDraft');
  };

  /* ---------- 🩺 NGN 사례 (NCLEX) ---------- */
  let NC = null;
  XV.tcase = (el) => {
    const D = DATA.nclex, done = LS.get('ngn', {});
    if (!NC) {
      el.innerHTML = `<div class="card"><h2>🩺 NGN 사례 연습</h2><p class="muted" style="margin:0 0 6px">실제 NCLEX 사례형은 한 환자 이야기에 6문항이 이어지며, 임상 판단 6단계를 차례로 물어요.</p><ol style="margin:0;padding-left:20px;line-height:1.7">${D.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol></div>
        ${D.cases.map((c) => `<div class="li card" style="display:flex"><span class="grow"><span class="t">${esc(c.t)}</span><div class="d">${c.kind === 'bowtie' ? '보타이(Bow-tie)' : '매트릭스(Matrix)'}${done[c.id] ? ` · 최고 ${done[c.id]}%` : ''}</div></span><button class="btn sm" data-act="ncGo" data-id="${c.id}">풀기</button></div>`).join('')}
        <div class="card"><h2>🤖 AI 새 사례</h2><p class="muted" style="margin:0 0 8px">AI가 영어 차트(간호 기록 · 활력징후 · 검사)를 만들어 보타이 문제를 내요. 해설은 한국어로 나와요.</p><div class="row"><input id="ncTopic" placeholder="주제 (예: sepsis, stroke, preeclampsia)" style="flex:1"><button class="btn" data-act="ncAI">만들기</button></div></div>`;
      return;
    }
    const c = NC.c, a = NC.done, sel = NC.sel;
    const grp = (key, label, multi) => { const g = c[key], picked = sel[key] || []; return `<div style="margin-top:12px"><b>${label}</b> <span class="muted" style="font-size:12.5px">${multi ? '2개 고르기' : '1개 고르기'}</span><div class="ch" style="margin-top:6px">${g.o.map((o, i) => { const cor = Array.isArray(g.a) ? g.a.includes(i) : g.a === i, pk = picked.includes(i); return `<button data-nc="${key}|${i}" class="${a ? (cor ? 'ok' : pk ? 'no' : '') : (pk ? 'pk' : '')}">${pk ? '☑' : '☐'} ${esc(o)}</button>`; }).join('')}</div></div>`; };
    const body = c.kind === 'bowtie' ? grp('cond', 'The client is most likely experiencing', false) + grp('act', 'Actions to take', true) + grp('mon', 'Parameters to monitor', true)
      : `<table style="width:100%;border-collapse:collapse;margin-top:10px;font-size:14px"><tr><th style="text-align:left;padding:6px">Finding</th>${c.cols.map((x) => `<th style="padding:6px">${esc(x)}</th>`).join('')}</tr>${c.rows.map(([f, ans], ri) => `<tr style="border-top:1px solid var(--line)"><td style="padding:8px 6px">${esc(f)}</td>${c.cols.map((x, ci) => { const pk = sel['r' + ri] === ci; return `<td style="text-align:center"><button data-nc="r${ri}|${ci}" aria-label="${esc(x)}" style="min-width:44px;min-height:40px;border-radius:10px;border:1.5px solid ${a ? (ans === ci ? 'var(--o)' : pk ? 'var(--x)' : 'var(--line)') : pk ? 'var(--acc)' : 'var(--line)'};background:${a && ans === ci ? '#E8F4EE' : a && pk ? '#FBEAE6' : pk ? 'var(--soft)' : 'var(--card)'}">${pk ? '●' : '○'}</button></td>`; }).join('')}</tr>`).join('')}</table>`;
    el.innerHTML = `<div class="card"><div class="row"><b class="grow">${esc(c.t)}</b><button class="btn ghost sm" data-act="ncBack">‹ 목록</button></div><div class="art" style="background:var(--bg);border-radius:12px;padding:12px;margin-top:8px">${esc(c.chart)}</div>${body}
      ${a ? `<div class="res"><div class="v ${NC.score >= 80 ? 'ok' : ''}">${NC.score}% (${NC.got} / ${NC.max})</div><div class="ai" style="margin-top:6px">${esc(c.why)}</div>${c.src === 'ai' ? '<p class="muted" style="font-size:12.5px">AI가 만든 사례예요. 임상 지침으로 확인하세요.</p>' : ''}</div>` : `<button class="btn w" style="margin-top:12px" data-act="ncCheck">제출</button>`}</div>`;
  };
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-nc]'); if (!b || !NC || NC.done) return; const [k, v] = b.dataset.nc.split('|'), i = +v, c = NC.c;
    if (k[0] === 'r') NC.sel[k] = i; else { const multi = Array.isArray(c[k].a), L = NC.sel[k] = NC.sel[k] || []; const j = L.indexOf(i); if (j >= 0) L.splice(j, 1); else { if (!multi) L.length = 0; L.push(i); if (multi && L.length > c[k].a.length) L.shift(); } }
    render(); });
  ACT.ncGo = (b, d) => { const c = DATA.nclex.cases.find((x) => x.id === d.id); if (c) { NC = { c, sel: {}, done: false }; render(); scrollTo(0, 0); } };
  ACT.ncBack = () => { NC = null; render(); };
  ACT.ncCheck = () => {
    const c = NC.c; let got = 0, max = 0;
    if (c.kind === 'bowtie') ['cond', 'act', 'mon'].forEach((k) => { const A = Array.isArray(c[k].a) ? c[k].a : [c[k].a], P = NC.sel[k] || []; max += A.length; got += P.filter((i) => A.includes(i)).length; });
    else c.rows.forEach(([, ans], ri) => { max++; if (NC.sel['r' + ri] === ans) got++; });
    NC.done = true; NC.got = got; NC.max = max; NC.score = Math.round(got / max * 100);
    const Dn = LS.get('ngn', {}); Dn[c.id] = Math.max(Dn[c.id] || 0, NC.score); LS.set('ngn', Dn);
    const Dy = DAY(), t = today(); Dy[t] = Dy[t] || { n: 0, ok: 0 }; Dy[t].n++; if (NC.score >= 80) Dy[t].ok++; setDAY(Dy); render();
  };
  ACT.ncAI = async (b) => {
    if (!F().hasAI()) { toast('AI를 연결하면 새 사례를 만들어요'); if (window.MAI) MAI.setup(); return; }
    const topic = (($('#ncTopic') || {}).value || '').trim() || pick(['sepsis', 'acute ischemic stroke', 'preeclampsia', 'hypovolemic shock after GI bleed', 'COPD exacerbation', 'acute kidney injury with hyperkalemia']);
    b.disabled = true; b.textContent = '만드는 중…';
    try {
      const t = await MAI.ask(`Create an NCLEX-RN Next Generation bow-tie item about "${topic}" for an adult client. JSON only: {"t":"short Korean title","chart":"English nurses' notes, vital signs, labs (6-10 lines)","cond":{"o":[4 English options],"a":index},"act":{"o":[5 English options],"a":[2 indexes]},"mon":{"o":[5 English options],"a":[2 indexes]},"why":"Korean rationale 3-5 lines including why distractors are wrong"}`, { system: 'You are an NCLEX item writer. Follow current evidence-based nursing practice. JSON only.' });
      const j = F().parseJSON(t) || {}; const okIdx = (g, n, multi) => g && Array.isArray(g.o) && g.o.length === n && (multi ? Array.isArray(g.a) && g.a.length === 2 && g.a.every((i) => Number.isInteger(i) && i >= 0 && i < n) && g.a[0] !== g.a[1] : Number.isInteger(g.a) && g.a >= 0 && g.a < n);
      if (!j.chart || !okIdx(j.cond, 4, false) || !okIdx(j.act, 5, true) || !okIdx(j.mon, 5, true)) throw new Error('사례 형식이 맞지 않아요. 한 번 더 눌러 주세요');
      NC = { c: { id: 'ai' + Date.now().toString(36), t: String(j.t || topic).slice(0, 60), kind: 'bowtie', chart: String(j.chart).slice(0, 3000), cond: j.cond, act: j.act, mon: j.mon, why: String(j.why || '').slice(0, 2000), src: 'ai' }, sel: {}, done: false }; render(); scrollTo(0, 0);
    } catch (e) { toast(e.message || 'AI가 바빠요'); render(); }
  };

  /* ---------- 실무 · 커리어 ---------- */
  const link = (t, u, sub) => `<a class="li" href="${u}" target="_blank" rel="noopener" style="text-decoration:none;color:inherit"><span class="grow"><span class="t">${esc(t)}</span>${sub ? `<div class="d">${esc(sub)}</div>` : ''}</span><span class="muted">↗</span></a>`;
  const PATH = {
    usbar: ['내 응시 주 고르기 — 외국(한국) 법학 학위로 응시를 허용하는 주인지, LL.M. 등 추가 학위가 필요한지 확인', '학력 심사 신청 (주마다 다름 · 몇 달 걸릴 수 있어요)', 'MPRE(직업윤리 시험) — 대부분의 주가 요구해요', '그 주가 NextGen UBE인지 기존 UBE인지 확인 → 시험 형식에 맞춰 공부', '응시 원서 · 인성 심사(Character & Fitness)', '시험 → 합격 후 선서 · 등록'],
    nclex: ['일할 주(State) 고르기 — 주 간호위원회(BON)마다 서류 · 영어 점수 요건이 달라요', '학력 · 면허 평가: TruMerit(구 CGFNS) 등 그 주가 인정하는 기관', '영어 시험: OET · IELTS · TOEFL 등 — 주마다 과목별 최저 점수가 달라요', '주 간호위원회에 시험 응시 신청 → 응시 허가(ATT) 받기', 'Pearson VUE에서 NCLEX 등록 · 시험(한국 등 해외 시험장도 있어요)', 'VisaScreen(이민 서류용) · 고용주 스폰서(대부분 EB-3)', '면허 발급 → 근무'],
  };
  XV.pro = (el) => {
    const ck = LS.get('path', {}), cur = CFG.exam;
    if (isBar()) {
      el.innerHTML = `<div class="card"><h2>⚖️ 실무</h2><div class="modes">
        <button class="mode" data-view="suit"><b>📝 나홀로소송 소장 만들기</b><small>대여금 · 대금 · 보증금 · 손해배상 · 인지대 · 송달료 계산</small></button>
        <button class="mode" data-view="search"><b>🔎 법령 · 판례 찾기</b><small>앱 속 조문 + 국가법령정보센터 판례 검색</small></button>
        <button class="mode" data-view="job"><b>💼 채용 · 지원서</b><small>공고 붙여넣기 → 맞춤 자기소개서 · 면접 질문</small></button></div></div>
        <div class="card"><h2>🎓 합격 후 실무수습</h2><p class="muted" style="margin:0 0 8px">변호사시험 합격 변호사는 통산 6개월 이상 법률사무종사기관에서 법률사무에 종사하거나 대한변호사협회 연수를 마쳐야 단독 개업이나 법무법인 구성원이 될 수 있어요(변호사법 제21조의2).</p>
        ${['수습 기관 찾기 — 법무법인 · 공공기관 · 기업 법무팀(5년 이상 경력 변호사가 있어야 해요)', '근로조건 · 보수 · 지도 변호사 확인(변협 수습 지도 가이드 참고)', '수습 일지 · 작성한 서면 목록 남기기', '기관을 못 구하면 대한변협 연수로 대신할 수 있어요', '수습 끝 → 변협 등록 · 개업 준비'].map((x, i) => `<label class="li" style="cursor:pointer"><input type="checkbox" data-path="bar${i}" ${ck['bar' + i] ? 'checked' : ''} style="width:auto;margin-right:8px"><span class="grow">${esc(x)}</span></label>`).join('')}
        ${link('대한변호사협회', 'https://www.koreanbar.or.kr', '실무수습 · 연수 · 등록 안내')}${link('법무부 변호사시험', 'https://www.moj.go.kr/moj/441/subview.do', '합격자 발표 · 공고')}${link('나라일터', 'https://www.gojobs.go.kr', '공공기관 · 공무원 변호사 채용')}</div>
        <div class="card"><h2>🤝 무료 법률 도움</h2>${link('대한법률구조공단 (전화 132)', 'https://www.klac.or.kr', '상담 · 소송 지원 · 서류 작성')}${link('대법원 나홀로소송', 'https://pro-se.scourt.go.kr', '사건 유형별 소장 작성 도움')}${link('대법원 전자소송', 'https://ecfs.scourt.go.kr', '소장 제출 · 인지대 10% 감액')}</div>`;
      return;
    }
    const us = cur === 'usbar';
    el.innerHTML = `<div class="card"><h2>🧭 ${us ? '미국 변호사가 되는 길' : '미국 간호사가 되는 길'}</h2><p class="muted" style="margin:0 0 8px">체크하면 이 기기에 남아요. 요건은 주마다 다르니 그 주 공식 사이트를 꼭 확인하세요.</p>
      ${PATH[cur].map((x, i) => `<label class="li" style="cursor:pointer"><input type="checkbox" data-path="${cur}${i}" ${ck[cur + i] ? 'checked' : ''} style="width:auto;margin-right:8px"><span class="grow">${esc(x)}</span></label>`).join('')}
      ${TD().links.map(([t, u]) => link(t, u)).join('')}</div>
      <div class="card"><div class="modes"><button class="mode" data-view="search"><b>🔎 ${us ? '법 · 판례 찾기' : '약 · 원칙 찾기'}</b><small>${us ? 'Cornell LII · CourtListener' : 'DailyMed 약품 설명서 · 앱 속 원칙'}</small></button>
      <button class="mode" data-view="job"><b>💼 영문 이력서 · 면접</b><small>${us ? 'law firm · in-house' : 'hospital RN 공고'}에 맞춰 AI가 다듬어요</small></button></div></div>`;
  };
  document.addEventListener('change', (e) => { const c = e.target.closest('[data-path]'); if (!c) return; const P = LS.get('path', {}); P[c.dataset.path] = c.checked; LS.set('path', P); });

  /* ---------- 🔎 찾기 ---------- */
  let SQ = '';
  XV.search = async (el) => {
    const cur = CFG.exam, q = SQ.trim(), enc = encodeURIComponent(q);
    let hits = '';
    if (q) {
      if (isBar()) { const H = await F().findArticles(q, 8); hits = H.length ? H.map((h) => `<div class="li" style="align-items:flex-start"><span class="grow"><span class="t">${esc(h.law)} ${esc(h.a.n)}${h.a.t ? ' (' + esc(h.a.t) + ')' : ''}</span><div class="d" style="white-space:normal">${esc(h.a.x.map(QGen.clean).join(' ').slice(0, 160))}…</div></span><button class="btn ghost sm" data-goart="${esc(h.law + '|' + h.a.n)}">읽기</button></div>`).join('') : '<p class="muted">앱 속 조문에서 찾지 못했어요.</p>'; }
      else { const ws = q.toLowerCase().split(/\s+/).filter((w) => w.length > 1); const H = TD().rules.map((r) => ({ r, s: ws.filter((w) => (r.t + ' ' + r.r + ' ' + r.ko).toLowerCase().includes(w)).length })).filter((x) => x.s).sort((a, b) => b.s - a.s).slice(0, 8); hits = H.length ? H.map(({ r }) => `<div class="li" style="align-items:flex-start"><span class="grow"><span class="t">${esc(r.t)} · ${esc(TD().ko[r.s])}</span><div class="d" style="white-space:normal">${esc(r.r)}</div></span><button class="btn ghost sm" data-act="tCopy" data-s="${esc(r.s)}" data-t="${esc(r.t)}">쓰기</button></div>`).join('') : '<p class="muted">앱 속 규칙에서 찾지 못했어요.</p>'; }
    }
    const ext = isBar() ? [['국가법령정보센터 · 판례', `https://www.law.go.kr/LSW/precSc.do?menuId=7&subMenuId=47&tabMenuId=213&query=${enc}`], ['국가법령정보센터 · 법령', `https://www.law.go.kr/LSW/lsSc.do?menuId=1&subMenuId=15&tabMenuId=81&query=${enc}`], ['대법원 종합법률정보', 'https://glaw.scourt.go.kr'], ['헌법재판소', 'https://www.ccourt.go.kr']]
      : cur === 'usbar' ? [['Cornell LII', `https://www.law.cornell.edu/search/site/${enc}`], ['CourtListener (판결문)', `https://www.courtlistener.com/?q=${enc}`]]
        : [['DailyMed (약품 설명서)', `https://dailymed.nlm.nih.gov/dailymed/search.cfm?labeltype=all&query=${enc}`], ['MedlinePlus', 'https://medlineplus.gov']];
    el.innerHTML = `<div class="card"><div class="row"><h2 class="grow" style="margin:0">🔎 ${isBar() ? '법령 · 판례 찾기' : cur === 'usbar' ? 'Law search' : 'Drug · principle search'}</h2><button class="btn ghost sm" data-view="pro">‹ 뒤로</button></div>
      <div class="row" style="margin-top:8px"><input id="sq" value="${esc(SQ)}" placeholder="${isBar() ? '예: 임대차 보증금 반환, 부당해고, 소멸시효' : cur === 'usbar' ? 'e.g. hearsay, adverse possession' : 'e.g. digoxin, isolation, potassium'}" style="flex:1"><button class="btn" data-act="sGo">찾기</button></div>
      ${q ? `<h3 style="margin:14px 0 4px;font-size:15px">앱 속 ${isBar() ? '조문' : '규칙'}</h3>${hits}<h3 style="margin:14px 0 4px;font-size:15px">밖에서 더 찾기</h3>${ext.map(([t, u]) => link(t, u)).join('')}
        ${F().hasAI() ? `<button class="btn ghost w" style="margin-top:10px" data-act="sAI">🤖 찾은 ${isBar() ? '조문' : '규칙'}으로 쟁점 정리</button>` : ''}` : `<p class="muted" style="margin-top:10px">${isBar() ? '판례는 앱에 담지 않고 국가법령정보센터 · 대법원 검색으로 바로 열어요. AI는 판례 번호를 지어내지 않도록 조문만 근거로 써요.' : '공식 · 공공 자료로 바로 열어요.'}</p>`}</div>`;
  };
  ACT.sGo = () => { SQ = ($('#sq') || {}).value || ''; render(); };
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'sq') { SQ = e.target.value; render(); } });
  ACT.sAI = async () => {
    const q = SQ.trim(); if (!q) return; let ctx = '';
    if (isBar()) ctx = (await F().findArticles(q, 6)).map((h) => `[${h.law} ${h.a.n}${h.a.t ? '(' + h.a.t + ')' : ''}]\n${h.a.x.join('\n')}`).join('\n\n');
    else ctx = TD().rules.filter((r) => q.toLowerCase().split(/\s+/).some((w) => w.length > 2 && (r.t + r.r).toLowerCase().includes(w))).slice(0, 8).map((r) => `[${r.t}] ${r.r}`).join('\n');
    MAI.panel({ title: isBar() ? '쟁점 정리' : 'Issue outline', color: COLOR, intro: '찾은 자료만 근거로 정리해요. 판례 번호는 지어내지 않아요.', build: async () => ({ prompt: `[질문] ${q}\n\n[근거 자료]\n${ctx || '(앱 속 자료 없음 — 일반 원칙만, 확인 필요 표시)'}\n\n1) 핵심 쟁점 2) 관련 ${isBar() ? '조문' : '규칙'}과 요건 · 효과 3) 실무에서 확인할 점 4) 더 찾아볼 검색어 3개. 판례는 사건번호 없이 ‘판례 확인 필요’로만.`, system: '정확한 법률 · 임상 정보를 쉬운 한국어로 정리하는 전문가예요. 근거 자료 밖 사실은 지어내지 않아요.' }) });
  };

  /* ---------- 📝 나홀로소송 소장 만들기 ---------- */
  const SUITS = {
    loan: { n: '대여금', k: '대여금 청구의 소', d1: '빌려준 날', d2: '갚기로 한 날(변제기)', proof: ['차용증', '계좌이체 내역', '문자 · 카카오톡 대화'] },
    goods: { n: '물품 · 용역 대금', k: '물품대금 청구의 소', d1: '계약(공급)한 날', d2: '지급하기로 한 날', proof: ['계약서 · 견적서', '거래명세서 · 세금계산서', '납품 · 작업 완료 확인 자료'] },
    deposit: { n: '임대차보증금 반환', k: '임대차보증금 반환 청구의 소', d1: '임대차 계약한 날', d2: '집을 비워 준 날(인도일)', proof: ['임대차계약서', '보증금 입금 내역', '이사 · 열쇠 반환 확인 자료', '내용증명'] },
    tort: { n: '손해배상(불법행위)', k: '손해배상(기) 청구의 소', d1: '사고 · 피해가 난 날', d2: '', proof: ['사진 · 영상', '진단서 · 영수증', '견적서 · 수리비 영수증'] },
    etc: { n: '기타 금전 청구', k: '청구의 소', d1: '관련 날짜', d2: '지급하기로 한 날', proof: ['관련 계약서 · 영수증'] },
  };
  const SDEF = { type: 'loan', p: '', pa: '', pt: '', d: '', da: '', amt: '', d1: '', d2: '', rate: '', late: 'serve', fact: '', proof: '', court: '', cause: '' };
  let SU = Object.assign({}, SDEF, LS.get('suit', {}));
  const ymd = (s) => s ? s.replace(/-0?/g, '. ').replace(/^(\d+)\. /, '$1. ') + '.' : '○○○○. ○. ○.';
  const nextDay = (s) => s ? addDays(s, 1) : '';
  function stamp(v) { // 민사소송 등 인지법 제2조
    if (!(v > 0)) return 0; let x = v < 1e7 ? v * 50 / 1e4 : v < 1e8 ? v * 45 / 1e4 + 5000 : v < 1e9 ? v * 40 / 1e4 + 55000 : v * 35 / 1e4 + 555000;
    x = x < 1000 ? 1000 : Math.floor(x / 100) * 100; return x;
  }
  function suitText() {
    const S = SUITS[SU.type], A = +String(SU.amt).replace(/[^\d]/g, '') || 0, amt = A ? won(A) : '○○○', P = SU.p || '○○○', Dn = SU.d || '○○○';
    const late = SU.late === 'serve' ? '이 사건 소장 부본 송달 다음 날부터 다 갚는 날까지 연 12%의 비율로 계산한 돈' : `${ymd(nextDay(SU.late === 'due' ? SU.d2 : SU.d1))}부터 이 사건 소장 부본 송달일까지는 연 ${SU.late === 'biz' ? '6' : '5'}%의, 그 다음 날부터 다 갚는 날까지는 연 12%의 각 비율로 계산한 돈`;
    const claim = `1. 피고는 원고에게 ${amt}원 및 이에 대하여 ${late}을 지급하라.\n2. 소송비용은 피고가 부담한다.\n3. 제1항은 가집행할 수 있다.\n라는 판결을 구합니다.`;
    const cause = SU.cause || ({
      loan: `1. 원고는 ${ymd(SU.d1)} 피고에게 ${amt}원을 변제기 ${ymd(SU.d2)}${SU.rate ? ', 이자 연 ' + SU.rate + '%' : ''}로 정하여 빌려주었습니다(갑 제1호증).\n2. 그런데 피고는 변제기가 지났는데도 위 돈을 갚지 않고 있습니다.\n3. 따라서 피고는 원고에게 대여금 ${amt}원과 이에 대한 지연손해금을 지급할 의무가 있으므로, 이 사건 청구에 이르렀습니다.`,
      goods: `1. 원고는 ${ymd(SU.d1)} 피고와 물품(용역) 공급 계약을 맺고, 약정대로 공급을 마쳤습니다(갑 제1호증).\n2. 피고는 대금 ${amt}원을 ${ymd(SU.d2)}까지 지급하기로 하였으나 지금까지 지급하지 않고 있습니다.\n3. 따라서 피고는 원고에게 위 대금과 이에 대한 지연손해금을 지급할 의무가 있습니다.`,
      deposit: `1. 원고는 ${ymd(SU.d1)} 피고와 임대차계약을 맺고 보증금 ${amt}원을 지급하였습니다(갑 제1호증).\n2. 임대차가 끝나 원고는 ${ymd(SU.d2)} 피고에게 집을 비워 주었으나(갑 제3호증), 피고는 보증금을 돌려주지 않고 있습니다.\n3. 따라서 피고는 원고에게 임대차보증금 ${amt}원과 이에 대한 지연손해금을 지급할 의무가 있습니다.`,
      tort: `1. 피고는 ${ymd(SU.d1)} [사고 · 행위 내용]으로 원고에게 손해를 입혔습니다.\n2. 이로 인한 원고의 손해는 [항목별 금액] 합계 ${amt}원입니다(갑 제1호증 이하).\n3. 따라서 피고는 불법행위자로서 원고에게 위 손해를 배상할 의무가 있습니다(민법 제750조).`,
      etc: `1. [원고와 피고의 관계]\n2. [청구하는 돈이 생긴 이유와 날짜]\n3. 따라서 피고는 원고에게 ${amt}원을 지급할 의무가 있습니다.`,
    })[SU.type];
    const proofs = (SU.proof || S.proof.join('\n')).split('\n').map((x) => x.trim()).filter(Boolean);
    return `소      장\n\n원  고   ${P}\n         ${SU.pa || '(주소)'}${SU.pt ? '\n         연락처 ' + SU.pt : ''}\n피  고   ${Dn}\n         ${SU.da || '(주소)'}\n\n${S.k.replace('청구의 소', '') ? S.k : '○○ 청구의 소'}\n\n청 구 취 지\n\n${claim}\n\n청 구 원 인\n\n${cause}${SU.fact ? '\n\n[추가 사실]\n' + SU.fact : ''}\n\n입 증 방 법\n\n${proofs.map((x, i) => `1. 갑 제${i + 1}호증  ${x}`).join('\n')}\n\n첨 부 서 류\n\n1. 위 입증방법          각 1통\n1. 소장 부본            1통\n1. 송달료 납부서         1통\n\n${ymd(today())}\n\n위 원고  ${P}  (서명 또는 날인)\n\n${SU.court || '○○지방법원'}  귀중`;
  }
  XV.suit = (el) => {
    const S = SUITS[SU.type], A = +String(SU.amt).replace(/[^\d]/g, '') || 0, small = A > 0 && A <= 3e7, st = stamp(A), stE = Math.floor(st * 0.9 / 100) * 100, fee = 2 * (small ? 10 : 15) * 5640;
    const inp = (k, ph, type) => `<input data-su="${k}" value="${esc(SU[k])}" placeholder="${esc(ph)}" ${type ? `type="${type}"` : ''} style="margin-top:6px">`;
    el.innerHTML = `<div class="card"><div class="row"><h2 class="grow" style="margin:0">📝 나홀로소송 소장 만들기</h2><button class="btn ghost sm" data-view="pro">‹ 뒤로</button></div>
      <p class="muted" style="margin:6px 0 0;font-size:13px">적은 내용(이름 · 주소 · 연락처)은 이 기기에만 저장돼요. 법률 자문이 아니라 초안 도우미예요 — 제출 전 대한법률구조공단(132) 상담을 권해요.</p>
      <label class="f">어떤 돈을 받으려나요?</label><div class="chips">${Object.entries(SUITS).map(([k, v]) => `<button data-sut="${k}" class="${SU.type === k ? 'on' : ''}">${v.n}</button>`).join('')}</div>
      <label class="f">원고(나)</label>${inp('p', '이름')}${inp('pa', '주소')}${inp('pt', '연락처 (선택)')}
      <label class="f">피고(상대방)</label>${inp('d', '이름 · 상호')}${inp('da', '주소')}
      <label class="f">청구 금액 (원)</label>${inp('amt', '예: 15000000', 'number')}
      <label class="f">${esc(S.d1)}</label>${inp('d1', '', 'date')}${S.d2 ? `<label class="f">${esc(S.d2)}</label>${inp('d2', '', 'date')}` : ''}${SU.type === 'loan' ? `<label class="f">약정 이자 (연 %, 없으면 비워 둬요)</label>${inp('rate', '예: 5')}` : ''}
      <label class="f">지연손해금</label><select data-su="late"><option value="serve" ${SU.late === 'serve' ? 'selected' : ''}>소장 송달 다음 날부터 연 12% (가장 간단)</option><option value="due" ${SU.late === 'due' ? 'selected' : ''}>${esc(S.d2 || S.d1)} 다음 날부터 송달일까지 연 5%, 그 뒤 연 12%</option><option value="biz" ${SU.late === 'biz' ? 'selected' : ''}>상거래 채권: 위 기간 연 6%, 그 뒤 연 12%</option></select>
      <label class="f">더 적을 사실 (선택)</label><textarea data-su="fact" rows="3" style="width:100%;font:inherit;padding:11px;border:1.5px solid var(--line);border-radius:12px;margin-top:6px" placeholder="예: 2025. 10. 1. 내용증명을 보냈으나 답이 없었음">${esc(SU.fact)}</textarea>
      <label class="f">증거 (한 줄에 하나)</label><textarea data-su="proof" rows="3" style="width:100%;font:inherit;padding:11px;border:1.5px solid var(--line);border-radius:12px;margin-top:6px" placeholder="${esc(S.proof.join('\n'))}">${esc(SU.proof)}</textarea>
      <label class="f">관할 법원</label>${inp('court', '예: 서울중앙지방법원')}<p class="muted" style="font-size:12.5px;margin:4px 0 0">보통 피고 주소지 법원이에요. 돈을 갚을 곳(의무이행지)이 원고 주소지인 금전 청구는 원고 주소지 법원에도 낼 수 있어요(민사소송법 제2조 · 제8조, 민법 제467조).</p></div>
     <div class="card"><h2>💰 비용 미리 보기</h2>${A ? `<div class="li"><span class="grow">소송목적의 값(원금)</span><b>${won(A)}원</b></div><div class="li"><span class="grow">인지액 (종이) · 민사소송 등 인지법 제2조</span><b>${won(st)}원</b></div><div class="li"><span class="grow">인지액 (전자소송 10% 감액)</span><b>${won(stE)}원</b></div><div class="li"><span class="grow">송달료 예납 (2명 × ${small ? 10 : 15}회 × 5,640원)</span><b>${won(fee)}원</b></div>
      <p class="muted" style="font-size:12.5px;margin:6px 0 0">${small ? '3천만 원 이하라 소액사건이에요 — 이행권고결정으로 빨리 끝날 수 있어요. ' : ''}상대가 다투지 않을 것 같으면 지급명령(독촉절차)도 있어요. 금액 · 회수는 접수일 기준 대법원 예규로 바뀔 수 있어 전자소송 화면에서 최종 확인하세요.</p>` : '<p class="muted">청구 금액을 적으면 계산해요.</p>'}</div>
     <div class="card"><div class="row"><h2 class="grow" style="margin:0">📄 소장 초안</h2>${F().hasAI() ? '<button class="btn ghost sm" data-act="suAI">🤖 청구원인 다듬기</button>' : ''}</div>
      <label class="f">청구원인 (고쳐 써도 돼요)</label><textarea data-su="cause" rows="7" style="width:100%;font:inherit;line-height:1.7;padding:11px;border:1.5px solid var(--line);border-radius:12px;margin-top:6px" placeholder="비워 두면 기본 문장으로 채워요">${esc(SU.cause)}</textarea>
      <pre id="suOut" style="white-space:pre-wrap;font:inherit;line-height:1.8;background:var(--bg);border-radius:12px;padding:14px;margin-top:10px">${esc(suitText())}</pre>
      <div class="row" style="flex-wrap:wrap;gap:6px"><button class="btn grow" data-act="suPrint">🖨️ 인쇄 · PDF</button><button class="btn ghost grow" data-act="suCopy">복사</button><button class="btn ghost" data-act="suReset">새로</button></div>
      ${link('대법원 전자소송에 제출하기', 'https://ecfs.scourt.go.kr', '회원가입 → 서류제출 → 민사 소장 (처음 제출은 PC에서)')}${link('대법원 나홀로소송', 'https://pro-se.scourt.go.kr', '유형별 작성 예시')}${link('대한법률구조공단 132', 'https://www.klac.or.kr', '무료 상담')}${link('§ 셀프로 Self Law 에서 더 깊게', '../selflaw/', '사건 관리 · 답변서 · 고소장 · 미국 · 일본 · 중국 · EU 소장 · 국제소송')}</div>`;
  };
  const suSave = () => { LS.set('suit', SU); const o = $('#suOut'); if (o) o.textContent = suitText(); };
  document.addEventListener('input', (e) => { const k = e.target.dataset && e.target.dataset.su; if (!k) return; SU[k] = e.target.value; suSave(); });
  document.addEventListener('change', (e) => { const k = e.target.dataset && e.target.dataset.su; if (!k) return; SU[k] = e.target.value; suSave(); if (k === 'amt' || k === 'late') render(); });
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-sut]'); if (!b) return; SU.type = b.dataset.sut; SU.cause = ''; suSave(); render(); });
  ACT.suCopy = async () => { try { await navigator.clipboard.writeText(suitText()); toast('복사했어요'); } catch (e) { toast('복사하지 못했어요'); } };
  ACT.suReset = () => { if (!confirm('적은 내용을 모두 지울까요?')) return; SU = Object.assign({}, SDEF); LS.set('suit', SU); render(); };
  ACT.suPrint = () => { const w = window.open('', '_blank'); if (!w) { toast('팝업을 허용해 주세요'); return; } w.document.write(`<!doctype html><meta charset="utf-8"><title>소장</title><style>@page{size:A4;margin:25mm 20mm}body{font:12pt/2 "Batang","바탕",serif;white-space:pre-wrap;margin:0}</style>${esc(suitText())}<script>onload=()=>print()<\/script>`); w.document.close(); };
  ACT.suAI = async () => {
    const S = SUITS[SU.type], names = [SU.p, SU.d].filter((x) => x && x.length > 1); let fact = SU.fact || ''; names.forEach((n, i) => { fact = fact.split(n).join(i ? '피고' : '원고'); });
    MAI.panel({ title: '청구원인 다듬기', color: COLOR, intro: '이름 · 주소 · 연락처는 보내지 않고 ‘원고 · 피고’로만 보내요.', build: async () => ({ prompt: `민사 소장의 청구원인을 법원 서식 문체(번호 매긴 문단, “~하였습니다”)로 써 주세요. 사건: ${S.n}. 금액 ${SU.amt || '[금액]'}원. ${S.d1}: ${SU.d1 || '[날짜]'}. ${S.d2 ? S.d2 + ': ' + (SU.d2 || '[날짜]') + '.' : ''}\n사실: ${fact || '(추가 사실 없음)'}\n\n규칙: 주어진 사실만 쓰고, 모르는 것은 [확인 필요]로 남겨요. 판례 번호를 쓰지 않아요. 요건사실(청구원인 사실)이 빠지면 맨 끝에 ‘보충할 사실’로 짚어요. 증거는 ‘갑 제○호증’으로 표시해요.`, system: '한국 민사소송 서면 작성을 돕는 법률 실무가예요. 사실을 지어내지 않아요.' }) });
  };

  /* ---------- 💼 채용 · 지원서 ---------- */
  let JB = Object.assign({ post: '', me: '' }, LS.get('job', {}));
  XV.job = (el) => {
    const kr = isBar();
    el.innerHTML = `<div class="card"><div class="row"><h2 class="grow" style="margin:0">💼 ${kr ? '채용 · 지원서' : 'Resume · Interview'}</h2><button class="btn ghost sm" data-view="pro">‹ 뒤로</button></div>
      <label class="f">채용 공고 붙여넣기</label><textarea id="jbPost" rows="5" style="width:100%;font:inherit;padding:11px;border:1.5px solid var(--line);border-radius:12px;margin-top:6px" placeholder="${kr ? '법무법인 · 기업 법무팀 · 공공기관 공고' : 'Job posting (hospital RN / law firm)'}">${esc(JB.post)}</textarea>
      <label class="f">내 경력 · 강점 메모 (이 기기에만 저장)</label><textarea id="jbMe" rows="5" style="width:100%;font:inherit;padding:11px;border:1.5px solid var(--line);border-radius:12px;margin-top:6px" placeholder="${kr ? '예: 로스쿨 클리닉 · 실무수습 · 관심 분야 · 자격' : 'e.g. years of ER/ICU experience, certifications, skills'}">${esc(JB.me)}</textarea>
      <p class="muted" style="font-size:12.5px">주민번호 · 연락처 · 주소는 적지 마세요. AI에는 이름을 보내지 않아요.</p>
      <div class="modes" style="margin-top:8px"><button class="mode" data-act="jbAI" data-k="fit"><b>📋 공고 분석</b><small>요건 체크 · 내 강점 연결</small></button><button class="mode" data-act="jbAI" data-k="cover"><b>✍️ ${kr ? '자기소개서' : 'Cover letter'}</b><small>공고 맞춤 초안</small></button>
      <button class="mode" data-act="jbAI" data-k="cv"><b>📄 ${kr ? '이력서 문장' : 'Resume bullets'}</b><small>${kr ? '성과 중심으로' : 'US style, action verbs'}</small></button><button class="mode" data-act="jbAI" data-k="iv"><b>🎤 예상 면접</b><small>${kr ? '질문 10개 + 답변 틀' : 'STAR answers in English'}</small></button></div></div>`;
    ['jbPost', 'jbMe'].forEach((id) => { const t = $('#' + id); t.addEventListener('input', () => { JB[id === 'jbPost' ? 'post' : 'me'] = t.value; LS.set('job', JB); }); });
  };
  ACT.jbAI = (b, d) => {
    if (!F().hasAI()) { toast('AI를 연결해 주세요'); if (window.MAI) MAI.setup(); return; }
    if (!JB.post.trim()) { toast('채용 공고를 붙여 넣어 주세요'); return; }
    const kr = isBar(), role = kr ? '한국 변호사(신입 · 실무수습)' : CFG.exam === 'usbar' ? 'US attorney / foreign-educated lawyer' : 'US registered nurse (internationally educated, Korean clinical experience)';
    const task = { fit: `공고의 필수 · 우대 요건을 표로 정리하고, 내 메모의 어느 경험이 맞는지 연결해 주세요. 부족한 것은 준비 방법과 함께.`, cover: kr ? '공고에 맞춘 자기소개서 초안(4문단, 900자 안팎).' : 'A tailored cover letter in English (about 250 words), then 3 Korean tips.', cv: kr ? '이력서 경력 문장 6~8개(성과 · 숫자 중심).' : '6-8 US-style resume bullet points in English (action verbs, measurable results).', iv: kr ? '예상 면접 질문 10개와 각 답변의 뼈대(내 경험 연결).' : '10 likely interview questions in English with STAR answer outlines using my experience, plus Korean notes on cultural tips.' }[d.k];
    MAI.panel({ title: '채용 · 지원서', color: COLOR, intro: '사실이 아닌 경력은 지어내지 않아요. 초안이니 꼭 내 말로 고쳐 쓰세요.', build: async () => ({ prompt: `[지원 분야] ${role}\n[채용 공고]\n${JB.post.slice(0, 6000)}\n\n[내 메모]\n${(JB.me || '(없음)').slice(0, 3000)}\n\n${task}\n내 메모에 없는 경력 · 자격을 지어내지 말고, 필요하면 [보충]으로 표시해요.`, system: '채용 · 커리어 코치예요. 정직하고 구체적으로 써요.' }) });
  };

  /* ---------- ✨ AI · 자료 강화 ---------- */
  const prevAfter = window.afterRender;
  window.afterRender = (v) => {
    if (prevAfter) prevAfter(v);
    if (v === 'home') { const box = $('#v'); if (box && !box.querySelector('#trk')) box.insertAdjacentHTML('afterbegin', switcher()); }
    if (v === 'ai') [0, 150, 450, 1200].forEach((t) => setTimeout(enhanceAI, t));
    if (v === 'my' || v === 'home') { const box = $('#v'); if (box && !box.querySelector('#mpShare')) box.insertAdjacentHTML('beforeend', `<div class="card" id="mpShare"><h2>📣 마패 소개하기</h2><p class="muted" style="margin:0 0 8px">같이 공부할 사람에게 링크 · QR · 카톡으로 앱을 알려요. 내 기록은 담기지 않아요.</p>${window.MShare ? MShare.button('exam', COLOR, '📣 마패 소개하기') : ''}${v === 'my' ? '<div data-mi18n style="margin-top:12px"></div><button class="btn ghost w" style="margin-top:10px" data-act="mpInstall">📲 홈 화면에 설치하기</button>' : ''}</div>`); }
  };
  async function enhanceAI() {
    if (view !== 'ai') return; const box = $('#v'); if (!box || box.querySelector('#aiPlus') || !box.querySelector('[data-act="matFile"]')) return;
    const cards = box.querySelectorAll(':scope > .card');
    if (!isBar() && cards.length >= 2) { cards[0].remove(); cards[1].outerHTML = `<div class="card"><h2>🧑‍🏫 AI 선생님</h2><textarea id="ttQ" rows="2" placeholder="${CFG.exam === 'usbar' ? '예: hearsay exceptions 차이, adverse possession 요건' : '예: DKA와 HHS 차이, 위임 가능한 업무'}" style="width:100%;font:inherit;padding:11px;border:1.5px solid var(--line);border-radius:12px"></textarea><button class="btn w" style="margin-top:8px" data-act="tTutor">물어보기</button><p class="muted" style="font-size:12.5px;margin-top:6px">앱 속 규칙과 내 자료를 근거로 설명해요.</p></div>`; }
    const matBtn = box.querySelector('[data-act="matFile"]'); if (matBtn) matBtn.parentElement.insertAdjacentHTML('afterend', `<div class="row" id="aiPlus" style="margin-top:6px;gap:6px"><button class="btn ghost grow" data-act="matAudio">🎙️ 강의 녹음 → 자료</button><button class="btn ghost grow" data-act="matSnap">📷 AI로 사진 · 손글씨 읽기</button></div>`);
    box.querySelectorAll('[data-act="matQuiz"]').forEach((b) => b.insertAdjacentHTML('beforebegin', `<button class="btn ghost sm" data-act="matOpen" data-id="${b.dataset.id}">📖 공부</button>`));
  }
  const trackName = () => isBar() ? '한국 변호사시험' : CFG.exam === 'usbar' ? '미국 변호사시험(NextGen UBE)' : '미국 간호사시험(NCLEX-RN)';
  ACT.mpInstall = () => { if (window.MInstall) MInstall.open(); else toast('브라우저 메뉴에서 ‘홈 화면에 추가’를 눌러 주세요'); };
  ACT.tTutor = () => {
    const q = (($('#ttQ') || {}).value || '').trim(); if (!q) { toast('질문을 적어 주세요'); return; }
    const ws = q.toLowerCase().split(/\s+/).filter((w) => w.length > 2), rs = TD().rules.map((r) => ({ r, s: ws.filter((w) => (r.t + ' ' + r.r + ' ' + r.ko).toLowerCase().includes(w)).length })).sort((a, b) => b.s - a.s).slice(0, 8).map((x) => `[${x.r.t}] ${x.r.r}`).join('\n');
    MAI.panel({ title: `AI 선생님 · ${EX().name}`, color: COLOR, intro: '앱 속 규칙 · 내 자료를 근거로 설명해요.', build: async () => { const mats = (await F().IDB.all('mat')).slice(0, 3), mh = []; mats.forEach((m) => { const p = F().chunk(m.text, 2500).find((c) => ws.some((w) => c.toLowerCase().includes(w))); if (p) mh.push(`[내 자료: ${m.name}]\n${p}`); }); return { prompt: `[질문] ${q}\n\n[앱 속 규칙]\n${rs}\n\n${mh.join('\n\n')}\n\n${trackName()} 수험생인 한국인에게 쉬운 한국어로 설명하고, 시험에 나오는 영어 표현은 영어 그대로 함께 적어 주세요. 1) 핵심 2) 헷갈리는 점 3) 예시 문제 1개(정답 · 해설은 맨 아래).`, system: '미국 시험을 준비하는 한국 수험생을 돕는 강사예요. 근거 없는 판례 · 통계를 지어내지 않아요.' }; } });
  };
  ACT.matAudio = () => {
    if (!F().hasAI()) { toast('강의 받아쓰기는 AI 연결이 필요해요'); if (window.MAI) MAI.setup(); return; }
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'audio/*,video/mp4,.m4a,.mp3,.wav,.aac,.webm'; i.onchange = async () => {
      const f = i.files[0]; if (!f) return; const msg = $('#matMsg'), say = (t) => { if (msg) msg.textContent = t; };
      try { say('준비 중…'); const tx = await MAI.transcribe(f, { kind: '강의', speakers: '강사, 학생', onStep: say }); const m = await F().addMaterial('강의 · ' + f.name.replace(/\.[^.]+$/, ''), tx, 'audio'); if (m) { toast(`강의 받아쓰기 ${m.size.toLocaleString()}자를 넣었어요`); render(); } }
      catch (e) { say('⚠️ ' + (e.message || e)); }
    }; i.click();
  };
  ACT.matSnap = () => {
    if (!F().hasAI()) { toast('AI로 사진 읽기는 AI 연결이 필요해요 (📎 파일 · 사진 넣기는 AI 없이도 돼요)'); if (window.MAI) MAI.setup(); return; }
    const list = []; MAI.pickImages(list, 6, async () => {
      if (!list.length) return; const msg = $('#matMsg'); if (msg) msg.textContent = `사진 ${list.length}장 읽는 중… (20~60초)`;
      try { const t = await MAI.ask('사진 속 글(교재 · 판서 · 손글씨 필기)을 빠짐없이 그대로 옮겨 적어 주세요. 표는 줄 단위로, 도식은 [도식: 설명]으로. 읽기 어려운 곳은 [불명확]. 옮긴 글 말고 다른 말은 쓰지 마세요.', { extra: { parts: MAI.toParts(list), maxTokens: 16000 } });
        const m = await F().addMaterial('사진 필기 ' + new Date().toLocaleDateString('ko-KR'), t, 'photo'); if (m) { toast(`사진에서 ${m.size.toLocaleString()}자를 읽었어요`); render(); } }
      catch (e) { if (msg) msg.textContent = '⚠️ ' + (e.message || e); }
    });
  };

  /* ---------- 📖 자료 하나 깊게 공부 ---------- */
  let MAT = null;
  ACT.matOpen = async (b, d) => { MAT = (await F().IDB.all('mat')).find((x) => x.id === d.id) || null; if (MAT) { view = 'mat'; render(); scrollTo(0, 0); } };
  XV.mat = (el) => {
    if (!MAT) { view = 'ai'; render(); return; } const ai = F().hasAI();
    el.innerHTML = `<div class="card"><div class="row"><h2 class="grow" style="margin:0">📖 ${esc(MAT.name)}</h2><button class="btn ghost sm" data-view="ai">‹ 뒤로</button></div><div class="muted" style="font-size:13px">${MAT.size.toLocaleString()}자</div>
      <div class="modes" style="margin-top:10px"><button class="mode" data-act="mtNote"><b>📝 쉬운 요약 노트</b><small>${ai ? '핵심 3줄 · 실수 포인트 · 연습문제 · 15분 루틴' : '자주 나오는 낱말 중심 핵심 문장'}</small></button>
      <button class="mode" data-act="mtCards"><b>🧠 핵심 카드</b><small>${ai ? 'AI가 용어 · 정의 카드 (원문 확인)' : '자료 문장으로 카드'}</small></button>
      <button class="mode" data-act="matQuiz" data-id="${MAT.id}"><b>❓ 문제 만들기</b><small>근거 문장이 확인된 문제만</small></button>
      <button class="mode" data-act="copyMat" data-id="${MAT.id}"><b>⌨️ 따라쓰기</b><small>문단 하나씩 3단계</small></button></div>
      <label class="f">💬 이 자료에게 묻기</label><div class="row"><input id="mtQ" placeholder="예: 이 장에서 시험에 꼭 나올 것은?" style="flex:1"><button class="btn" data-act="mtAsk">묻기</button></div></div>
      ${MAT.note ? `<div class="card"><h2>📝 요약 노트</h2><div class="ai" style="white-space:pre-wrap">${esc(MAT.note)}</div><p class="muted" style="font-size:12.5px">AI 요약은 틀릴 수 있어요. 원문으로 확인하세요.</p></div>` : ''}
      <div class="card"><h2>원문 미리 보기</h2><div class="art" style="max-height:40vh;overflow:auto">${esc(MAT.text.slice(0, 4000))}${MAT.size > 4000 ? '\n…' : ''}</div></div>`;
  };
  const freqSents = (text, n) => { const S = F().sentencesOf(text), cnt = {}; S.forEach((s) => (s.match(/[가-힣A-Za-z]{2,}/g) || []).forEach((w) => { cnt[w] = (cnt[w] || 0) + 1; })); return S.map((s) => ({ s, v: (s.match(/[가-힣A-Za-z]{2,}/g) || []).reduce((a, w) => a + (cnt[w] > 2 ? cnt[w] : 0), 0) / Math.sqrt(s.length) })).sort((a, b) => b.v - a.v).slice(0, n).map((x) => x.s); };
  ACT.mtNote = async (b) => {
    if (!F().hasAI()) { MAT.note = '핵심 문장 (자주 나오는 낱말 기준)\n\n' + freqSents(MAT.text, 8).map((s, i) => `${i + 1}. ${s}`).join('\n'); render(); return; }
    b.disabled = true; b.querySelector('b').textContent = '📝 만드는 중… (20~40초)';
    try { const src = F().chunk(MAT.text, 12000).slice(0, 2).join('\n');
      MAT.note = await MAI.ask(`[자료: ${MAT.name}]\n${src}\n\n이 자료를 ${trackName()} 수험생이 이해하기 쉽게 정리해 주세요. 형식: 1) 핵심 3줄 2) 자주 하는 실수 · 헷갈리는 점 3) 새로 만든 연습 문제 3개(정답 · 해설은 맨 아래 따로) 4) 오늘 15분 공부 루틴. 자료에 없는 사실 · 판례 번호는 지어내지 마세요.`, { system: '시험 강사예요. 쉬운 한국어로, 자료에 근거해서만 써요.' });
      await F().IDB.put('mat', MAT); render();
    } catch (e) { toast(e.message || 'AI가 바빠요'); render(); }
  };
  ACT.mtCards = async (b) => {
    let L = [];
    if (F().hasAI()) {
      b.disabled = true; b.querySelector('b').textContent = '🧠 만드는 중…';
      try { const src = F().chunk(MAT.text, 10000)[0]; const t = await MAI.ask(`[원문]\n${src}\n\n시험에 나올 핵심 용어 · 개념 카드 12개를 만들어 주세요. JSON: {"cards":[{"term":"용어","quote":"원문에서 그 용어를 설명하는 문장을 한 글자도 바꾸지 않고 그대로"}]}`, { system: '원문 문장만 그대로 인용해요. JSON만.' });
        const j = F().parseJSON(t) || {}, N = (x) => String(x || '').replace(/\s+/g, ' ').trim(), S = N(src);
        L = (j.cards || []).filter((c) => c.term && c.quote && S.includes(N(c.quote)) && N(c.quote).includes(N(c.term))).map((c, i) => ({ id: `${CFG.exam}|mt|${MAT.id}|${i}`, tr: CFG.exam, title: `${MAT.name} · ${String(c.term).slice(0, 40)}`, text: N(c.quote), keys: [N(c.term)] }));
      } catch (e) { toast(e.message || 'AI가 바빠요'); }
    }
    if (L.length < 4) L = L.concat(freqSents(MAT.text, 12).map((s, i) => ({ id: `${CFG.exam}|ms|${MAT.id}|${i}`, tr: CFG.exam, title: MAT.name, text: s, keys: W().keysOf(s).length ? W().keysOf(s) : (s.match(/[A-Za-z][A-Za-z-]{5,}|[가-힣]{3,}/g) || []).slice(0, 2) })).filter((c) => c.keys.length));
    if (!L.length) { toast('카드로 만들 문장이 없어요'); render(); return; } W().cards(L.slice(0, 20), 'mat');
  };
  ACT.mtAsk = () => {
    const q = (($('#mtQ') || {}).value || '').trim(); if (!q) return; if (!F().hasAI()) { toast('AI 연결이 필요해요'); if (window.MAI) MAI.setup(); return; }
    const ws = q.split(/\s+/).filter((w) => w.length >= 2), parts = F().chunk(MAT.text, 3000), top = parts.map((p) => ({ p, s: ws.filter((w) => p.includes(w)).length })).sort((a, b) => b.s - a.s).slice(0, 3).map((x) => x.p);
    MAI.panel({ title: `자료에게 묻기 · ${MAT.name}`, color: COLOR, intro: '이 자료 안에서 찾아 답해요.', build: async () => ({ prompt: `[자료 발췌]\n${top.join('\n---\n')}\n\n[질문] ${q}\n\n자료에 근거해 쉬운 한국어로 답하고, 근거가 된 문장을 “ ”로 짧게 인용해 주세요. 자료에 없으면 없다고 말해요.`, system: '자료에 근거해서만 답하는 튜터예요.' }) });
  };

})();
