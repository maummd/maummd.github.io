/* write.js — 마음 패스: 선택형 · 사례형 · 기록형을 다 대비해요
 * - 선택형: 5지선다(옳지 않은 것) · 조합형(ㄱㄴㄷㄹ) — 조문 원문에서 기계적으로 만들어 정답이 틀릴 일이 없어요. 실전 시간 모의(공법 · 형사법 40문 70분, 민사법 70문 120분)
 * - 사례형: 답안지(목차 틀) · 시간 재기 · AI 채점(쟁점 · 키워드) · AI 없으면 관련 조문 키워드 점검
 * - 기록형: 문서별 양식과 기재사항 체크 · 청구취지 · 주문 쓰기 훈련 · AI 미니 기록
 * - 따라쓰기: 조문 · 기재례 · 내 자료 — 보며 쓰기 → 키워드 가리고 → 안 보고, 틀린 글자 표시
 * - 키워드 암기: 조문 카드(핵심어 가리기) · 기재례 카드 · 두문자 — 간격 복습
 * 시험 시간은 법무부 · 법전협 모의시험 공고 기준이에요. 기출 · 모의시험 문제지는 저작권이 있어 넣지 않고, 갖고 있는 자료를 ‘자료 넣기’로 넣어 쓰게 해요. */
'use strict';
(function () {
  const COLOR = '#2F4B7A', XV = window.XVIEWS, ACT = window.ACT, F = () => window.MXF;
  window.TABS = [['home', '🏠', '홈'], ['study', '📚', '선택형'], ['write', '✍️', '사례 · 기록'], ['ai', '✨', 'AI · 자료'], ['room', '👥', '스터디']];
  Object.assign(window.TABOF, { case: 'write', record: 'write', copy: 'write', cards: 'write', mock: 'study', my: null });
  const R = Math.random, pick = (a) => a[Math.floor(R() * a.length)], shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const norm = (t) => String(t || '').replace(/\s+/g, ' ').trim();
  const GROUPS = { 공법: ['헌법', '행정기본법', '행정절차법', '행정소송법'], 형사법: ['형법', '형사소송법'], 민사법: ['민법', '상법', '민사소송법', '민사집행법'] };
  // 실전 시간 · 배점 (2026년 제15회 변호사시험 공고 · 법전협 모의시험 공고 기준)
  const EXAMT = { 공법: { sel: [40, 70, 100], case: [2, 120, 200], rec: [1, 120, 100] }, 형사법: { sel: [40, 70, 100], case: [2, 120, 200], rec: [1, 120, 100] }, 민사법: { sel: [70, 120, 175], case: [3, 210, 350], rec: [1, 180, 175] } };
  const LAB = ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ'];

  /* ================= 선택형: 5지선다 · 조합형 ================= */
  async function artsOf(group) { const I = await loadIdx(), out = []; for (const l of I.laws.filter((x) => GROUPS[group].includes(x.law))) { const d = await loadLaw(l.k); d.arts.forEach((a) => out.push({ law: d.law, a })); } return out; }
  function oxPair(law, a, want) { for (let t = 0; t < 6; t++) { const q = QGen.ox(law, a); if (q && !/^(전항|전\s?\d+항|제\d+조의|같은 조|이 경우|위의|다만|그러나|제1항|제2항|제3항)/.test(q.stem) && (want == null || (q.ans === 'O') === want)) { q.stem = `[${law}] ` + q.stem; return q; } } return null; }
  function five(pool) { // 옳지 않은 것은? (X 1개 + O 4개)
    for (let t = 0; t < 40; t++) {
      const arts = shuffle(pool).slice(0, 5), x = oxPair(arts[0].law, arts[0].a, false); if (!x) continue;
      const os = arts.slice(1).map((p) => oxPair(p.law, p.a, true)).filter(Boolean); if (os.length < 4) continue;
      const items = shuffle([x, ...os]), lab = ['①', '②', '③', '④', '⑤'];
      return { k: 'mc', ask: '다음 설명 중 옳지 않은 것은?', law: x.law, n: x.n, title: x.title, stem: '아래 보기에서 고르세요.', choices: items.map((q, i) => lab[i] + ' ' + q.stem), ans: lab[items.indexOf(x)] + ' ' + x.stem,
        orig: `틀린 보기 근거 — ${x.law} ${x.n}${x.title ? '(' + x.title + ')' : ''}\n${x.orig}`, changed: x.changed, id: 'f5|' + x.id };
    }
    return null;
  }
  function combo(pool) { // 옳은 것만을 모두 고른 것은? (ㄱ~ㄹ)
    for (let t = 0; t < 40; t++) {
      const arts = shuffle(pool).slice(0, 4), qs = arts.map((p) => oxPair(p.law, p.a, null)).filter(Boolean); if (qs.length < 4) continue;
      const T = LAB.filter((_, i) => qs[i].ans === 'O'); if (!T.length || T.length === 4) continue;
      const all = []; for (let m = 1; m < 16; m++) { const s = LAB.filter((_, i) => m & (1 << i)); if (s.length >= 1 && s.length <= 3) all.push(s.join(', ')); }
      const right = T.join(', '), ch = shuffle([right, ...shuffle(all.filter((x) => x !== right)).slice(0, 4)]).sort();
      return { k: 'mc', ask: '옳은 것만을 모두 고른 것은? (조합형)', law: qs[0].law, n: '조합형', title: '', stem: qs.map((q, i) => `${LAB[i]}. ${q.stem}`).join('\n'), choices: ch, ans: right,
        orig: qs.map((q, i) => `${LAB[i]} (${q.ans}) ${q.law} ${q.n}: ${q.orig}`).join('\n'), id: 'cb|' + qs.map((q) => q.id).join('#') };
    }
    return null;
  }
  async function selSet(group, n) { const pool = await artsOf(group), out = []; let t = 0; while (out.length < n && t++ < n * 4) { const q = R() < 0.6 ? five(pool) : combo(pool); if (q && !out.find((x) => x.id === q.id)) out.push(q); } return out; }
  ACT.sel5 = async (b, d) => { b.disabled = true; b.textContent = '만드는 중…'; const Q = await selSet(d.g, 10); startQuiz('mix', null, '', Q); };
  ACT.mockSel = async (b, d) => {
    const [n, min, pts] = EXAMT[d.g].sel; if (!confirm(`${d.g} 선택형 실전 모의: ${n}문제 · ${min}분 · ${pts}점 만점\n시작할까요?`)) return; b.disabled = true; b.textContent = '문제를 만드는 중…';
    const Q = await selSet(d.g, n); await startQuiz('mix', null, '', Q); sess.mock = { end: Date.now() + min * 60000, pts, label: `${d.g} 선택형`, min }; render();
  };
  // 실전 모의 타이머 · 점수
  let mockIv = null;
  const prevAfter = window.afterRender;
  window.afterRender = (v) => {
    if (prevAfter) prevAfter(v); clearInterval(mockIv);
    if (v === 'quiz' && typeof sess !== 'undefined' && sess && sess.mock) {
      const box = $('#v'), m = sess.mock, n = sess.Q.length;
      if (sess.i >= n) { const card = box.querySelector('.card'); if (card) card.insertAdjacentHTML('beforeend', `<div class="res" style="text-align:center"><b style="font-size:22px">${m.label} ${Math.round(sess.ok / n * m.pts * 10) / 10} / ${m.pts}점</b><div class="muted">${CFG.exam === 'bar' ? `과락 기준 40% = ${m.pts * 0.4}점 · ${sess.ok / n >= 0.4 ? '과락 넘었어요' : '과락 아래예요 — 오답노트로 다시 봐요'}` : `정답률 ${Math.round(sess.ok / n * 100)}% · 틀린 문제는 복습에 들어갔어요`}</div></div>`); return; }
      box.insertAdjacentHTML('afterbegin', `<div class="card" style="padding:10px 14px;display:flex;align-items:center;gap:10px"><b>⏱️ ${esc(m.label)} 실전</b><span class="grow"></span><b id="mockT" style="font-variant-numeric:tabular-nums;font-size:20px"></b></div>`);
      const tk = () => { const left = Math.max(0, m.end - Date.now()), e = $('#mockT'); if (e) e.textContent = `${Math.floor(left / 60000)}:${String(Math.floor(left / 1000) % 60).padStart(2, '0')}`; if (!left) { clearInterval(mockIv); toast('시간 끝! 채점할게요'); for (let i = sess.i; i < n; i++) record(sess.Q[i], false); sess.i = n; render(); } };
      tk(); mockIv = setInterval(tk, 1000);
    }
    if (v === 'study') { const add = () => { const box = $('#v'); if (view === 'study' && box && box.children.length && !box.querySelector('#selCard')) box.insertAdjacentHTML('afterbegin', `<div class="card" id="selCard"><h2>📝 선택형 실전</h2><p class="muted" style="margin:0 0 8px">변호사시험처럼 5지선다(옳지 않은 것) · 조합형(ㄱㄴㄷㄹ)으로 풀어요. 보기는 모두 조문 원문에서 만들어 정답이 틀리지 않아요.</p>
      ${Object.keys(GROUPS).map((g) => `<div class="row" style="margin-top:8px"><b class="grow">${g}</b><button class="btn ghost sm" data-act="sel5" data-g="${g}">10문제</button><button class="btn sm" data-act="mockSel" data-g="${g}">실전 ${EXAMT[g].sel[0]}문 ${EXAMT[g].sel[1]}분</button></div>`).join('')}</div>`); }; [30, 250, 700, 1500].forEach((t) => setTimeout(add, t)); }
  };

  /* ================= 기재례 · 양식 (실무에서 쓰는 표준 형식) ================= */
  const FORMS = [
    { id: 'm-money', g: '민사법', doc: '소장', t: '금전 지급 (원금 + 지연손해금)', s: '대여금 1억 원을 2025. 3. 1.까지 갚기로 했는데 갚지 않음', f: '피고는 원고에게 100,000,000원 및 이에 대하여 2025. 3. 2.부터 이 사건 소장 부본 송달일까지는 연 5%의, 그 다음 날부터 다 갚는 날까지는 연 12%의 각 비율로 계산한 돈을 지급하라.', k: ['2025. 3. 2.부터', '소장 부본 송달일', '연 5%', '연 12%', '다 갚는 날까지', '지급하라'], note: '상행위로 인한 채무면 송달일까지 상법 연 6%.' },
    { id: 'm-own', g: '민사법', doc: '소장', t: '소유권이전등기', s: '2025. 5. 10. 아파트를 샀는데 매도인이 등기를 넘겨주지 않음', f: '피고는 원고에게 별지 목록 기재 부동산에 관하여 2025. 5. 10. 매매를 원인으로 한 소유권이전등기절차를 이행하라.', k: ['별지 목록 기재 부동산', '매매를 원인으로 한', '소유권이전등기절차', '이행하라'] },
    { id: 'm-del', g: '민사법', doc: '소장', t: '소유권이전등기 말소', s: '위조 서류로 남의 이름으로 넘어간 등기를 지우고 싶음', f: '피고는 원고에게 별지 목록 기재 부동산에 관하여 ○○지방법원 ○○등기소 2025. 6. 1. 접수 제○○○○호로 마친 소유권이전등기의 말소등기절차를 이행하라.', k: ['등기소', '접수 제○○○○호', '마친 소유권이전등기', '말소등기절차'] },
    { id: 'm-give', g: '민사법', doc: '소장', t: '건물 인도', s: '임대차가 끝났는데 임차인이 나가지 않음', f: '피고는 원고에게 별지 목록 기재 건물을 인도하라.', k: ['별지 목록 기재 건물', '인도하라'] },
    { id: 'm-tear', g: '민사법', doc: '소장', t: '건물 철거 · 토지 인도', s: '남의 땅에 무단으로 지은 건물', f: '피고는 원고에게 별지 목록 제2항 기재 건물을 철거하고, 같은 목록 제1항 기재 토지를 인도하라.', k: ['제2항 기재 건물', '철거하고', '제1항 기재 토지', '인도하라'] },
    { id: 'm-cost', g: '민사법', doc: '소장', t: '소송비용 · 가집행', s: '청구취지 끝에 붙이는 부수적 신청', f: '2. 소송비용은 피고가 부담한다.\n3. 제1항은 가집행할 수 있다.\n라는 판결을 구합니다.', k: ['피고가 부담한다', '가집행할 수 있다', '판결을 구합니다'] },
    { id: 'm-ans', g: '민사법', doc: '답변서', t: '답변서 청구취지에 대한 답변', s: '원고 청구를 다투는 피고 측', f: '1. 원고의 청구를 기각한다.\n2. 소송비용은 원고가 부담한다.\n라는 판결을 구합니다.', k: ['기각한다', '원고가 부담한다', '판결을 구합니다'] },
    { id: 'a-cancel', g: '공법', doc: '소장(행정소송)', t: '처분 취소', s: '구청장이 영업정지 처분을 함', f: '피고가 2025. 7. 1. 원고에 대하여 한 영업정지 3개월 처분을 취소한다.', k: ['피고가', '원고에 대하여 한', '영업정지 3개월 처분', '취소한다'], note: '제소기간: 처분이 있음을 안 날부터 90일, 처분이 있은 날부터 1년(행정소송법 제20조).' },
    { id: 'a-void', g: '공법', doc: '소장(행정소송)', t: '처분 무효 확인', s: '중대 · 명백한 하자가 있는 처분', f: '피고가 2025. 7. 1. 원고에 대하여 한 ○○처분은 무효임을 확인한다.', k: ['무효임을 확인한다'] },
    { id: 'c-law', g: '공법', doc: '헌법소원 심판청구서', t: '법령 헌법소원 청구취지', s: '법률 조항이 기본권을 직접 침해', f: '○○법(2024. 1. 9. 법률 제○○○○○호로 개정된 것) 제○조 제○항은 헌법에 위반된다.', k: ['개정된 것', '법률 제○○○○○호', '헌법에 위반된다'] },
    { id: 'c-req', g: '공법', doc: '위헌법률심판제청신청서', t: '제청신청 취지', s: '재판 중 적용 법률의 위헌 의심', f: '○○법 제○조 제○항의 위헌 여부에 관한 심판을 제청한다.', k: ['위헌 여부', '심판을 제청한다'] },
    { id: 'k-acq', g: '형사법', doc: '검토의견서 · 변론요지서', t: '무죄 (형사소송법 제325조)', s: '범죄로 되지 않거나 범죄사실의 증명이 없는 때', f: '피고 사건이 범죄로 되지 아니하거나 범죄사실의 증명이 없는 때에는 판결로써 무죄를 선고하여야 한다.', k: ['범죄로 되지 아니하거나', '범죄사실의 증명이 없는 때', '무죄'] },
    { id: 'k-dis', g: '형사법', doc: '검토의견서 · 변론요지서', t: '공소기각 판결 사유 (제327조)', s: '반의사불벌죄에서 처벌불원 의사표시 등', f: '공소기각 판결 — 제327조: 피고인에 대하여 재판권이 없는 때 / 공소제기의 절차가 법률의 규정을 위반하여 무효인 때 / 이중기소 / 공소취소 후 재기소 위반 / 고소 취소 / 처벌불원 의사표시 또는 처벌희망 의사표시 철회', k: ['재판권 없음', '공소제기 절차 위반', '이중기소', '재기소 위반', '고소 취소', '처벌불원'] },
    { id: 'k-acqt', g: '형사법', doc: '검토의견서 · 변론요지서', t: '면소 판결 사유 (제326조)', s: '공소시효 완성 등', f: '면소 — 제326조: 확정판결이 있은 때 / 사면이 있은 때 / 공소의 시효가 완성되었을 때 / 범죄 후의 법령개폐로 형이 폐지되었을 때', k: ['확정판결', '사면', '공소시효 완성', '형의 폐지'] },
  ];
  const DOCS = {
    소장: { g: '민사법', parts: ['원고 · 피고 표시(당사자, 주소)', '사건명', '청구취지(주문형)', '청구원인(요건사실 — 청구원인 → 예상 항변에 대한 재항변)', '입증방법 · 첨부서류', '날짜 · 원고(대리인) 기명날인', '관할 법원 귀중'] },
    답변서: { g: '민사법', parts: ['사건번호 · 당사자', '청구취지에 대한 답변', '청구원인에 대한 답변(인정 · 부인 · 부지)', '항변(변제 · 상계 · 시효 등 요건사실)', '입증방법', '날짜 · 기명날인 · 법원 귀중'] },
    '소장(행정소송)': { g: '공법', parts: ['원고 · 피고(처분청)', '사건명(○○처분취소)', '청구취지', '청구원인: 처분 경위 → 소송요건(대상적격 · 원고적격 · 협의의 소익 · 제소기간 · 피고적격) → 본안(절차 · 실체 하자, 재량권 일탈 · 남용)', '입증방법', '날짜 · 기명날인 · 법원 귀중'] },
    '헌법소원 심판청구서': { g: '공법', parts: ['청구인 · 대리인', '청구취지', '침해된 권리', '침해의 원인', '청구이유: 적법요건(대상성 · 자기관련성 · 직접성 · 현재성 · 보충성 · 청구기간 · 권리보호이익) → 본안(과잉금지원칙 등 심사)', '첨부서류', '날짜 · 헌법재판소 귀중'] },
    '검토의견서 · 변론요지서': { g: '형사법', parts: ['사건 · 피고인 · 죄명', '공소사실 요지', '공소사실별 검토: 증거능력(위법수집 · 전문법칙 · 자백보강) → 증명력 → 법리(구성요건 · 위법성 · 책임)', '결론(유죄 · 무죄 · 공소기각 · 면소 등)', '변론요지서면 피고인에게 유리한 사정 중심'] },
  };

  /* ================= ✍️ 사례 · 기록 탭 ================= */
  XV.write = (el) => {
    const A = LS.get('answers', []), C = LS.get('cards', {}), due = Object.values(C).filter((c) => (c.due || '') <= today()).length;
    el.innerHTML = `<div class="card"><h2>✍️ 서술형 훈련</h2><p class="muted" style="margin:0 0 4px">실전 시간: 공법 · 형사법 사례형 2문 120분, 기록형 120분 / 민사법 사례형 3문 210분, 기록형 180분.</p>
      <div class="modes"><button class="mode" data-view="case"><b>📄 사례형 답안 쓰기</b><small>목차 틀 · 시간 재기 · AI 채점</small></button><button class="mode" data-view="record"><b>📂 기록형 · 서면 쓰기</b><small>양식 · 청구취지 · 주문 · AI 미니 기록</small></button>
      <button class="mode" data-view="copy"><b>⌨️ 따라쓰기</b><small>조문 · 기재례 · 내 자료 — 3단계</small></button><button class="mode" data-view="cards"><b>🧠 키워드 암기</b><small>${due ? `오늘 복습 ${due}장` : '조문 · 기재례 카드 · 두문자'}</small></button></div></div>
      ${A.length ? `<div class="card"><h2>내 답안 ${A.length}</h2>${A.slice(0, 8).map((a, i) => `<div class="li"><span class="grow"><span class="t">${esc(a.title)}</span><div class="d">${a.at.slice(0, 10)} · ${a.len}자${a.score != null ? ` · AI 채점 ${a.score}점` : ''}</div></span><button class="btn ghost sm" data-act="ansView" data-i="${i}">보기</button></div>`).join('')}</div>` : ''}
      <div class="card"><h2>📥 기출 · 모의시험 자료</h2><p class="muted" style="margin:0">법무부가 변호사시험 기출문제(선택형 · 사례형 · 기록형)를 공개해요. 내려받은 파일(한글이면 PDF나 HWPX로 저장)을 ✨ AI · 자료 → 자료 넣기로 넣으면 그 자료로 문제를 만들고 답안을 써 볼 수 있어요. 법전협 모의시험 · 학원 교재는 저작권이 있어 앱에 넣지 않았어요 — 내가 가진 것만 내 기기에 넣어 쓰세요.</p>
      <a class="btn ghost sm" style="display:inline-block;margin-top:8px;text-decoration:none" href="https://www.moj.go.kr/moj/441/subview.do" target="_blank" rel="noopener">법무부 변호사시험 안내</a></div>`;
  };

  /* ---------- 📄 사례형 ---------- */
  let CASE = null, caseIv = null;
  XV.case = async (el) => {
    clearInterval(caseIv);
    if (!CASE) {
      el.innerHTML = `<div class="card"><div class="row"><h2 class="grow" style="margin:0">📄 사례형 답안 쓰기</h2><button class="btn ghost sm" data-view="write">‹ 뒤로</button></div>
        <label class="f">과목</label><div class="chips">${Object.keys(GROUPS).map((g, i) => `<button data-cg="${g}" class="${i ? '' : 'on'}">${g}</button>`).join('')}</div>
        <label class="f">문제</label><div class="modes" style="margin-top:4px"><button class="mode" data-act="caseAI"><b>🤖 AI 사례 문제</b><small>최근 개정 · 약점 · 무작위 조문으로</small></button><button class="mode" data-act="casePaste"><b>📋 내 문제 붙여넣기</b><small>기출 · 모의 · 교재 문제</small></button></div>
        <textarea id="caseTxt" rows="5" placeholder="(내 문제 붙여넣기) 문제 글을 여기에 붙여 넣어요" style="width:100%;margin-top:8px;font:inherit;padding:11px;border:1.5px solid var(--line);border-radius:12px"></textarea>
        <label class="f">시간</label><select id="caseMin"><option value="30">30분 (1문 연습)</option><option value="60" selected>60분 (실전 1문)</option><option value="120">120분 (공법 · 형사법 2문)</option><option value="210">210분 (민사법 3문)</option><option value="0">시간 재지 않기</option></select></div>`;
      return;
    }
    const left = CASE.end ? Math.max(0, CASE.end - Date.now()) : 0;
    el.innerHTML = `<div class="card"><div class="row"><b class="grow">${esc(CASE.title)}</b>${CASE.end ? `<b id="caseT" style="font-variant-numeric:tabular-nums;font-size:20px;color:var(--acc)"></b>` : ''}</div>
      <div class="art" style="background:var(--bg);border-radius:12px;padding:12px;margin-top:8px;max-height:40vh;overflow:auto">${esc(CASE.q)}</div></div>
      <div class="card"><div class="row"><b class="grow">답안지</b><button class="btn ghost sm" data-act="caseTpl">목차 틀 넣기</button><span class="muted" id="caseLen">0자</span></div>
      <textarea id="caseAns" rows="16" style="width:100%;margin-top:8px;font:inherit;line-height:1.8;padding:12px;border:1.5px solid var(--line);border-radius:12px" placeholder="Ⅰ. 문제의 소재 → Ⅱ. 관련 법리(조문 · 판례 키워드) → Ⅲ. 사안의 해결(포섭) → Ⅳ. 결론">${esc(CASE.ans || '')}</textarea>
      <div class="row" style="margin-top:10px"><button class="btn grow" data-act="caseGrade">${F().hasAI() ? '🤖 제출하고 AI 채점' : '제출하고 답안 점검'}</button><button class="btn ghost" data-act="caseQuit">그만</button></div><div id="caseOut"></div></div>`;
    const ta = $('#caseAns'); ta.addEventListener('input', () => { CASE.ans = ta.value; $('#caseLen').textContent = ta.value.replace(/\s/g, '').length + '자'; LS.set('caseDraft', CASE); }); $('#caseLen').textContent = (CASE.ans || '').replace(/\s/g, '').length + '자';
    if (CASE.end) { const tk = () => { const l = Math.max(0, CASE.end - Date.now()), e = $('#caseT'); if (e) e.textContent = `${Math.floor(l / 60000)}:${String(Math.floor(l / 1000) % 60).padStart(2, '0')}`; if (!l) { clearInterval(caseIv); toast('시간 끝! 지금까지 쓴 답안으로 채점해요'); ACT.caseGrade(); } }; tk(); caseIv = setInterval(tk, 1000); }
  };
  { const dr = LS.get('caseDraft', null); if (dr && dr.q) CASE = dr; }
  let caseG = '공법';
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-cg]'); if (!b) return; caseG = b.dataset.cg; document.querySelectorAll('[data-cg]').forEach((x) => x.classList.toggle('on', x === b)); });
  const caseStart = (title, q, arts) => { const m = +($('#caseMin') || { value: 60 }).value; CASE = { title, q, arts: arts || [], g: caseG, start: Date.now(), end: m ? Date.now() + m * 60000 : 0, ans: '' }; LS.set('caseDraft', CASE); render(); scrollTo(0, 0); };
  ACT.casePaste = () => { const t = (($('#caseTxt') || {}).value || '').trim(); if (t.length < 30) { toast('문제 글을 붙여 넣어 주세요'); return; } caseStart('내 문제 · ' + caseG, t, []); };
  ACT.caseAI = async (b) => {
    if (!F().hasAI()) { toast('AI를 연결하면 사례 문제를 만들어요. 지금은 내 문제를 붙여 넣어 주세요'); if (window.MAI) MAI.setup(); return; }
    b.disabled = true; b.querySelector('b').textContent = '🤖 만드는 중… (20~40초)';
    const pool = shuffle((await artsOf(caseG)).filter((p) => p.a.x.join('').length > 60)), yr = new Date().getFullYear(), hot = pool.filter((p) => (p.a.y || 0) >= yr - 2).slice(0, 2), pickA = [...hot, ...pool.slice(0, 4 - hot.length)];
    const src = pickA.map((p) => `[${p.law} ${p.a.n}${p.a.t ? '(' + p.a.t + ')' : ''}]\n${p.a.x.join('\n')}`).join('\n\n');
    try { const t = await MAI.ask(`아래 조문으로 변호사시험 ${caseG} 사례형 문제 1문(설문 2~3개)을 만들어 주세요. 사실관계는 6~10문장, 설문마다 배점을 붙여요. 실제 판례 사건번호는 쓰지 말고, 조문 해석과 기본 법리로 풀 수 있게 해요.
형식: {"title":"제목","q":"사실관계와 설문 전체","issues":[{"name":"쟁점","law":"근거 조문","keywords":["채점 키워드"]}]}\n\n${src}`, { system: '당신은 변호사시험 출제위원 경험이 있는 법학 교수예요. JSON만 답해요.' });
      const j = F().parseJSON(t); if (!j || !j.q) throw new Error('문제를 만들지 못했어요'); caseStart(String(j.title || caseG + ' 사례').slice(0, 60), String(j.q).slice(0, 4000), pickA.map((p) => ({ law: p.law, n: p.a.n, t: p.a.t, x: p.a.x }))); CASE.issues = j.issues || []; LS.set('caseDraft', CASE);
    } catch (e) { toast(e.message || 'AI가 바빠요'); render(); }
  };
  ACT.caseTpl = () => { const ta = $('#caseAns'); if (!ta) return; ta.value = (ta.value ? ta.value + '\n\n' : '') + '[설문 1]\nⅠ. 문제의 소재\n\nⅡ. 관련 법리\n 1. (조문)\n 2. (판례 키워드)\n\nⅢ. 사안의 해결\n\nⅣ. 결론\n'; ta.dispatchEvent(new Event('input')); ta.focus(); };
  ACT.caseQuit = () => { if (!confirm('이 답안을 그만 쓸까요? (쓴 내용은 사라져요)')) return; CASE = null; localStorage.removeItem('mexam:caseDraft'); render(); };
  async function selfCheck(ans, g) { // AI 없이: 답안 구조 · 인용 조문 확인
    const A = norm(ans), I = await loadIdx(), names = I.laws.map((l) => l.law), cites = [], seen = {};
    const re = /(헌법|행정기본법|행정절차법|행정소송법|민법|상법|민사소송법|민사집행법|형법|형사소송법)?\s*제(\d+)조(의\d+)?/g; let m, last = (GROUPS[g] || [])[0];
    while ((m = re.exec(A))) { if (m[1]) last = m[1]; const n = `제${m[2]}조${m[3] || ''}`, key = last + n; if (seen[key]) continue; seen[key] = 1; const L = I.laws.find((l) => l.law === last); let t = '찾지 못함'; if (L) { const D = await loadLaw(L.k), x = D.arts.find((y) => y.n === n); t = x ? (x.t || '(제목 없음)') : '없는 조문'; } cites.push({ law: last, n, t }); if (cites.length >= 12) break; }
    const parts = [['쟁점(문제의 소재)', /문제의\s?소재|쟁점/], ['관련 법리', /법리|요건|판례/], ['사안의 해결(포섭)', /사안의\s?(해결|적용|검토)|포섭|사안에서|이 사건/], ['결론', /결론/]];
    return { parts: parts.map(([k, r]) => [k, r.test(A)]), cites, len: A.replace(/\s/g, '').length, names };
  }
  ACT.caseGrade = async () => {
    if (!CASE) return; clearInterval(caseIv); const ans = (($('#caseAns') || {}).value || CASE.ans || '').trim(); const out = $('#caseOut'); if (ans.length < 50) { toast('답안을 조금 더 써 주세요 (50자 이상)'); return; }
    let arts = CASE.arts || []; if (!arts.length && F().hasAI()) { const H = await F().findArticles(CASE.q + '\n' + ans, 6); arts = H.map((h) => ({ law: h.law, n: h.a.n, t: h.a.t, x: h.a.x })); }
    const rec = { title: CASE.title, q: CASE.q, ans, at: new Date().toISOString(), len: ans.replace(/\s/g, '').length, min: Math.round((Date.now() - CASE.start) / 60000) };
    if (F().hasAI()) {
      if (out) out.innerHTML = '<div class="ai">🤖 채점 중… (20~40초)</div>';
      try { const t = await MAI.ask(`[문제]\n${CASE.q}\n\n[참고 조문]\n${arts.map((a) => `${a.law} ${a.n}${a.t ? '(' + a.t + ')' : ''}\n${(a.x || []).join('\n')}`).join('\n\n')}\n\n${CASE.issues ? '[출제 쟁점]\n' + JSON.stringify(CASE.issues) + '\n\n' : ''}[수험생 답안]\n${ans}\n\n변호사시험 채점위원처럼 채점해 주세요. 100점 만점. 형식: {"score":0,"issues":[{"name":"쟁점","got":true,"comment":"한 줄"}],"missing":["빠진 키워드"],"good":["잘한 점"],"improve":["고칠 점"],"outline":"모범 답안 목차(Ⅰ~Ⅳ, 6~10줄)"}`,
        { system: '당신은 변호사시험 채점 경험이 많은 법학 교수예요. 쟁점 · 법리(조문 · 판례 키워드) · 포섭 · 결론과 목차 구성을 봐요. 판례 사건번호를 지어내지 말고, 근거는 주어진 조문으로 들어요. JSON만 답해요.' });
        const j = F().parseJSON(t) || {}; rec.score = Math.max(0, Math.min(100, +j.score || 0)); rec.fb = j;
        if (out) out.innerHTML = `<div class="res"><div class="v ok">AI 채점 ${rec.score}점</div>${(j.issues || []).map((x) => `<div>${x.got ? '✅' : '❌'} <b>${esc(x.name)}</b> — ${esc(x.comment || '')}</div>`).join('')}
          ${j.missing && j.missing.length ? `<div class="muted" style="margin-top:6px">빠진 키워드: ${j.missing.map(esc).join(' · ')}</div>` : ''}${(j.good || []).length ? `<div style="margin-top:6px">👍 ${j.good.map(esc).join(' / ')}</div>` : ''}${(j.improve || []).length ? `<div style="margin-top:4px">✍️ ${j.improve.map(esc).join(' / ')}</div>` : ''}
          ${j.outline ? `<div class="ai" style="margin-top:8px"><b>모범 목차</b>\n${esc(j.outline)}</div>` : ''}<p class="muted" style="font-size:12.5px">AI 채점은 참고용이에요. 판례는 최신 판례집으로 확인하세요.</p></div>`;
      } catch (e) { if (out) out.innerHTML = `<div class="ai">${esc(e.message || 'AI가 바빠요')}</div>`; }
    } else {
      const k = await selfCheck(ans, CASE.g); rec.kw = { parts: k.parts, cites: k.cites };
      if (out) out.innerHTML = `<div class="res"><div class="v">답안 점검 · ${k.len}자</div>${k.parts.map(([n, ok]) => `<div>${ok ? '✅' : '⬜'} ${esc(n)}</div>`).join('')}
        <div style="margin-top:8px"><b>인용한 조문</b> ${k.cites.length ? '' : '<span class="muted">— 조문 번호를 적으면 제목을 대조해 줘요</span>'}</div>${k.cites.map((c) => `<div class="muted">${esc(c.law)} ${esc(c.n)} → ${esc(c.t)}</div>`).join('')}
        ${CASE.issues && CASE.issues.length ? `<div style="margin-top:8px"><b>출제 쟁점 키워드</b></div>${CASE.issues.map((x) => `<div class="muted">· ${esc(x.name)}: ${(x.keywords || []).map(esc).join(', ')}</div>`).join('')}` : ''}
        <p class="muted" style="font-size:12.5px">인용한 조문 제목이 내가 생각한 내용과 맞는지 확인하세요. AI를 연결하면 쟁점별 점수와 모범 목차를 보여 줘요.</p></div>`;
    }
    LS.set('answers', [rec, ...LS.get('answers', [])].slice(0, 40)); localStorage.removeItem('mexam:caseDraft'); CASE.done = true;
  };
  ACT.ansView = (b, d) => { const a = LS.get('answers', [])[+d.i]; if (!a) return; const w = window.open('', '_blank'); if (!w) return; w.document.write(`<!doctype html><meta charset="utf-8"><title>${esc(a.title)}</title><style>body{font:14px/1.8 sans-serif;margin:24px;white-space:pre-wrap}h1{font-size:18px}.q{background:#f4f4f4;padding:10px;border-radius:8px}</style><h1>${esc(a.title)}</h1><div class="q">${esc(a.q)}</div><h2>내 답안 (${a.len}자${a.min ? ' · ' + a.min + '분' : ''})</h2>${esc(a.ans)}${a.fb ? `<h2>AI 채점 ${a.score}점</h2>${esc(a.fb.outline || '')}` : ''}`); w.document.close(); };
  ACT.caseNew = () => { CASE = null; render(); };

  /* ---------- 📂 기록형 ---------- */
  XV.record = (el) => {
    el.innerHTML = `<div class="card"><div class="row"><h2 class="grow" style="margin:0">📂 기록형 · 서면 쓰기</h2><button class="btn ghost sm" data-view="write">‹ 뒤로</button></div><p class="muted">기록형은 ‘기록형 고유 지식’(청구취지 형식, 요건사실, 기재례)을 먼저 확실히 외우는 게 기본이에요.</p></div>
      ${Object.entries(DOCS).map(([name, D]) => `<div class="card"><div class="row"><b class="grow">${esc(name)}</b><span class="tag">${D.g}</span></div><ol style="margin:8px 0 0;padding-left:20px">${D.parts.map((p) => `<li>${esc(p)}</li>`).join('')}</ol>
        <div class="row" style="margin-top:10px;flex-wrap:wrap">${FORMS.filter((f) => f.doc === name).map((f) => `<button class="btn ghost sm" data-act="formDrill" data-id="${f.id}">✍️ ${esc(f.t)}</button>`).join('')}<button class="btn sm" data-act="recAI" data-doc="${esc(name)}">🤖 AI 미니 기록</button></div></div>`).join('')}`;
  };
  ACT.formDrill = (b, d) => { const f = FORMS.find((x) => x.id === d.id); if (!f) return; COPY = { src: `${f.doc} · ${f.t}`, text: f.f, stage: 0, ctx: `상황: ${f.s}${f.note ? '\n※ ' + f.note : ''}`, keys: f.k, fid: f.id }; view = 'copy'; render(); };
  ACT.recAI = async (b, d) => {
    if (!F().hasAI()) { toast('AI를 연결하면 미니 기록을 만들어요'); if (window.MAI) MAI.setup(); return; }
    const D = DOCS[d.doc]; b.disabled = true; b.textContent = '🤖 기록을 만드는 중…';
    try { const t = await MAI.ask(`변호사시험 ${D.g} 기록형 연습용 ‘미니 기록’을 만들어 주세요. 작성할 서면: ${d.doc}. 상담일지 · 관련 서류 요지(계약서 · 내용증명 · 처분서 · 진술 등) 3~5개로 구성하고, 쟁점 2~3개를 숨겨 두세요. 실제 판례 사건번호는 쓰지 마세요.
형식: {"title":"","record":"기록 전체(문서별로 [상담일지] 처럼 머리말)","task":"작성 과제와 유의사항","issues":[{"name":"쟁점","law":"근거 조문","keywords":["채점 키워드"]}]}`, { system: '당신은 변호사시험 기록형 출제 경험이 있는 실무가 교수예요. JSON만 답해요.' });
      const j = F().parseJSON(t); if (!j || !j.record) throw new Error('기록을 만들지 못했어요');
      const m = +((EXAMT[D.g] || EXAMT.공법).rec[1]); CASE = { title: `기록형 · ${d.doc} · ${String(j.title || '').slice(0, 40)}`, q: `${j.record}\n\n[작성 과제]\n${j.task || d.doc + '를 작성하세요'}`, issues: j.issues || [], arts: [], g: D.g, start: Date.now(), end: Date.now() + m * 60000, ans: '' };
      LS.set('caseDraft', CASE); view = 'case'; render(); scrollTo(0, 0);
    } catch (e) { toast(e.message || 'AI가 바빠요'); render(); }
  };

  /* ---------- ⌨️ 따라쓰기 ---------- */
  let COPY = null;
  function diff(a, b) { // a 정답, b 입력 → 글자별 맞음/틀림/빠짐
    a = norm(a); b = norm(b); const n = a.length, m = b.length; if (n * m > 400000) return { acc: a === b ? 1 : 0, html: esc(b) };
    const D = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1)); for (let i = 0; i <= n; i++) D[i][0] = i; for (let j = 0; j <= m; j++) D[0][j] = j;
    for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    let i = n, j = m; const out = []; while (i > 0 || j > 0) { if (i > 0 && j > 0 && a[i - 1] === b[j - 1] && D[i][j] === D[i - 1][j - 1]) { out.push(['ok', a[i - 1]]); i--; j--; } else if (i > 0 && j > 0 && D[i][j] === D[i - 1][j - 1] + 1) { out.push(['bad', a[i - 1]]); i--; j--; } else if (i > 0 && D[i][j] === D[i - 1][j] + 1) { out.push(['miss', a[i - 1]]); i--; } else { j--; } }
    out.reverse(); const acc = Math.max(0, 1 - D[n][m] / Math.max(n, 1));
    return { acc, html: out.map(([k, c]) => k === 'ok' ? esc(c) : k === 'bad' ? `<mark style="background:#FBEAE6;color:#B5452F">${esc(c)}</mark>` : `<u style="color:#B5452F;text-decoration-style:wavy">${esc(c)}</u>`).join('') };
  }
  function keysOf(text) { const t = norm(text), set = new Set(); (t.match(/\d[\d,]*\s?(년|개월|월|일|시간|원|%|분의\s?\d+)/g) || []).forEach((w) => set.add(w)); ['선의', '악의', '무과실', '과실', '무효', '취소', '추인', '대항', '소멸시효', '제척기간', '고의', '이행하라', '지급하라', '인도하라', '확인한다', '취소한다', '헌법에 위반된다', '별지 목록 기재', '소장 부본 송달일', '다 갚는 날까지', '말소등기절차', '소유권이전등기절차', '가집행', '공소기각', '면소', '무죄', '증거능력', '재판권', '공소시효', '과반수', '재적의원', '출석의원', '지체 없이', '서면으로', '하여야 한다', '할 수 있다', '하지 못한다'].forEach((w) => { if (w.length > 2 ? t.includes(w) : new RegExp('(^|[^가-힣])' + w).test(t)) set.add(w); }); return [...set].sort((x, y) => y.length - x.length).slice(0, 12); }
  function maskKeys(text, keys) { let t = text; keys.forEach((k) => { t = t.split(k).join('【' + '　'.repeat(Math.min(4, k.length)) + '】'); }); return t; }
  XV.copy = async (el) => {
    if (!COPY) {
      const B = Object.values(BM()).slice(0, 8), M = (await F().IDB.all('mat')).slice(0, 5);
      el.innerHTML = `<div class="card"><div class="row"><h2 class="grow" style="margin:0">⌨️ 따라쓰기</h2><button class="btn ghost sm" data-view="write">‹ 뒤로</button></div><p class="muted">1단계 보며 쓰기 → 2단계 키워드 가리고 쓰기 → 3단계 안 보고 쓰기. 틀린 글자 · 빠진 글자를 표시해 줘요.</p>
        <div class="modes"><button class="mode" data-act="copyRand"><b>📜 조문 무작위</b><small>최근 개정 · 오답 조문 우선</small></button><button class="mode" data-act="copyForm"><b>📑 기재례</b><small>청구취지 · 주문 · 판결 사유</small></button></div></div>
        ${B.length ? `<div class="card"><h2>⭐ 북마크한 조문</h2>${B.map((x) => `<div class="li"><span class="grow">${esc(x.law)} ${esc(x.n)}${x.t ? ' · ' + esc(x.t) : ''}</span><button class="btn ghost sm" data-act="copyArt" data-law="${esc(x.law)}" data-n="${esc(x.n)}">쓰기</button></div>`).join('')}</div>` : ''}
        ${M.length ? `<div class="card"><h2>📂 내 자료에서</h2>${M.map((m) => `<div class="li"><span class="grow">${esc(m.name)}</span><button class="btn ghost sm" data-act="copyMat" data-id="${m.id}">문단 쓰기</button></div>`).join('')}</div>` : ''}`;
      return;
    }
    const st = COPY.stage, fk = (COPY.keys || []).filter((k) => COPY.text.includes(k)), keys = fk.length ? fk : keysOf(COPY.text), shown = st === 0 ? COPY.text : st === 1 ? maskKeys(COPY.text, keys) : '';
    el.innerHTML = `<div class="card"><div class="row"><b class="grow">${esc(COPY.src)}</b><button class="btn ghost sm" data-act="copyQuit">‹ 목록</button></div>
      ${COPY.ctx ? `<div class="muted" style="white-space:pre-wrap;margin-top:6px">${esc(COPY.ctx)}</div>` : ''}
      <div class="chips" style="margin-top:10px">${['1 보며 쓰기', '2 키워드 가리고', '3 안 보고'].map((t, i) => `<button class="${st === i ? 'on' : ''}" data-cstage="${i}">${t}</button>`).join('')}</div>
      ${st < 2 ? `<div class="art" style="background:var(--bg);border-radius:12px;padding:12px;margin-top:10px">${esc(shown)}</div>` : `<div class="muted" style="margin-top:10px">${COPY.keys ? '외울 핵심: ' + COPY.keys.map(esc).join(' · ') : '기억나는 대로 써 보세요.'}</div>`}
      <textarea id="cpIn" rows="6" style="width:100%;margin-top:10px;font:inherit;line-height:1.8;padding:12px;border:1.5px solid var(--line);border-radius:12px" placeholder="여기에 써요"></textarea>
      <button class="btn w" style="margin-top:8px" data-act="copyCheck">확인</button><div id="cpOut"></div></div>`;
  };
  ACT.copyCheck = () => { const v = ($('#cpIn') || {}).value || ''; if (!v.trim()) return; const r = diff(COPY.text, v), pct = Math.round(r.acc * 100);
    const C = LS.get('copy', {}), k = COPY.src; C[k] = { best: Math.max(pct, (C[k] || {}).best || 0), n: ((C[k] || {}).n || 0) + 1, at: today() }; LS.set('copy', C);
    $('#cpOut').innerHTML = `<div class="res"><div class="v ${pct >= 95 ? 'ok' : pct >= 80 ? '' : 'no'}">${pct}% 일치 ${pct >= 95 ? '— 완벽해요' : pct >= 80 ? '— 거의 다 왔어요' : '— 한 번 더!'}</div><div class="art" style="margin-top:6px">${r.html}</div><div class="muted" style="font-size:12.5px;margin-top:6px"><mark style="background:#FBEAE6;color:#B5452F">틀린 글자</mark> · <u style="color:#B5452F;text-decoration-style:wavy">빠진 글자</u></div>
      ${COPY.stage < 2 && pct >= 90 ? `<button class="btn ghost w" style="margin-top:8px" data-cstage="${COPY.stage + 1}">다음 단계로 →</button>` : ''}</div>`; };
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-cstage]'); if (!b || !COPY) return; COPY.stage = +b.dataset.cstage; render(); });
  ACT.copyQuit = () => { const bk = COPY && COPY.back; COPY = null; if (bk) view = bk; render(); };
  ACT.copyForm = () => { const f = pick(FORMS); ACT.formDrill(null, { id: f.id }); };
  ACT.copyArt = async (b, d) => { const I = await loadIdx(), L = I.laws.find((l) => l.law === d.law); if (!L) return; const D = await loadLaw(L.k), a = D.arts.find((x) => x.n === d.n); if (!a) return; COPY = { src: `${D.law} ${a.n}${a.t ? '(' + a.t + ')' : ''}`, text: a.x.map(QGen.clean).join(' '), stage: 0 }; view = 'copy'; render(); };
  ACT.copyRand = async () => { const W = wrongList().map((x) => x.q).filter((q) => q.law && /^제\d/.test(q.n || '')); if (W.length && R() < 0.6) { const q = pick(W); return ACT.copyArt(null, { law: q.law, n: q.n }); }
    const I = await loadIdx(), l = pick(I.laws), D = await loadLaw(l.k), yr = new Date().getFullYear(), hot = D.arts.filter((a) => (a.y || 0) >= yr - 2 && a.x.join('').length < 500), a = pick(hot.length && R() < 0.5 ? hot : D.arts.filter((x) => x.x.join('').length < 400));
    COPY = { src: `${D.law} ${a.n}${a.t ? '(' + a.t + ')' : ''}`, text: a.x.map(QGen.clean).join(' '), stage: 0 }; view = 'copy'; render(); };
  ACT.copyMat = async (b, d) => { const m = (await F().IDB.all('mat')).find((x) => x.id === d.id); if (!m) return; const P = m.text.split(/\n{1,}/).map((x) => x.trim()).filter((x) => x.length > 60 && x.length < 500); if (!P.length) { toast('따라 쓸 문단이 없어요'); return; } COPY = { src: m.name, text: pick(P), stage: 0 }; view = 'copy'; render(); };

  window.MXW = { cards: (list, back) => { CARD = { list, i: 0, flip: false, back }; view = 'cards'; render(); scrollTo(0, 0); }, copy: (o) => { COPY = Object.assign({ stage: 0 }, o); view = 'copy'; render(); scrollTo(0, 0); }, keysOf, diff };
  /* ---------- 🧠 키워드 암기 ---------- */
  let CARD = null;
  const BOXD = [0, 1, 3, 7, 14, 30];
  XV.cards = async (el) => {
    const C = LS.get('cards', {}), due = Object.values(C).filter((c) => (c.due || '') <= today() && (c.tr || 'bar') === CFG.exam);
    if (!CARD) {
      el.innerHTML = `<div class="card"><div class="row"><h2 class="grow" style="margin:0">🧠 키워드 암기</h2><button class="btn ghost sm" data-view="write">‹ 뒤로</button></div><p class="muted">핵심어를 가린 카드를 보고 떠올린 뒤 넘겨 확인해요. ‘몰라요’는 내일, ‘알아요’는 1 · 3 · 7 · 14 · 30일 뒤에 다시 나와요.</p>
        <div class="stats"><div><b>${due.length}</b><span>오늘 복습</span></div><div><b>${Object.keys(C).length}</b><span>내 카드</span></div><div><b>${Object.values(C).filter((c) => c.box >= 5).length}</b><span>외운 카드</span></div></div>
        ${due.length ? `<button class="btn w" style="margin-top:10px" data-act="cardGo" data-src="due">오늘 복습 ${due.length}장</button>` : ''}</div>
        <div class="card"><h2>새 카드 덱</h2><div class="modes"><button class="mode" data-act="cardGo" data-src="form"><b>📑 기재례 ${FORMS.length}장</b><small>청구취지 · 주문 · 판결 사유</small></button><button class="mode" data-act="cardGo" data-src="wrong"><b>❌ 내 오답 조문</b><small>${wrongList().length}개에서</small></button>
        <button class="mode" data-act="cardGo" data-src="hot"><b>📌 최근 개정 조문</b><small>출제 1순위</small></button><button class="mode" data-act="cardGo" data-src="bm"><b>⭐ 북마크 조문</b><small>${Object.keys(BM()).length}개</small></button></div></div>`;
      return;
    }
    const c = CARD.list[CARD.i]; if (!c) { el.innerHTML = `<div class="card" style="text-align:center"><div style="font-size:40px">🎉</div><h2>${CARD.list.length}장 끝!</h2><button class="btn" data-act="cardQuit">카드 목록</button></div>`; return; }
    const keys = c.keys && c.keys.length ? c.keys : keysOf(c.text);
    el.innerHTML = `<div class="prog"><span>${CARD.i + 1} / ${CARD.list.length}</span><div class="bar"><i style="width:${CARD.i / CARD.list.length * 100}%"></i></div><button class="btn ghost sm" data-act="cardQuit">그만</button></div>
      <div class="card"><b>${esc(c.title)}</b>${c.ctx ? `<div class="muted" style="margin-top:4px">${esc(c.ctx)}</div>` : ''}
      <div class="art" style="background:var(--bg);border-radius:12px;padding:12px;margin-top:10px">${CARD.flip ? hlKeys(c.text, keys) : esc(maskKeys(c.text, keys))}</div>
      ${CARD.flip ? `<div class="muted" style="margin-top:8px">🔑 ${keys.map(esc).join(' · ')}</div><div class="muted" style="margin-top:4px">두문자: <b>${keys.map((k) => k.replace(/^[\d,\s]+/, '')[0] || k[0]).join('')}</b></div>
        <div class="row" style="margin-top:12px"><button class="btn ghost grow" data-act="cardRate" data-r="0">😵 몰라요</button><button class="btn ghost grow" data-act="cardRate" data-r="1">🤔 헷갈려요</button><button class="btn grow" data-act="cardRate" data-r="2">😊 알아요</button></div>`
        : `<button class="btn w" style="margin-top:12px" data-act="cardFlip">떠올렸어요 · 뒤집기</button>`}</div>`;
  };
  function hlKeys(text, keys) { let h = esc(text); keys.forEach((k) => { h = h.split(esc(k)).join(`<mark>${esc(k)}</mark>`); }); return h; }
  ACT.cardFlip = () => { CARD.flip = true; render(); };
  ACT.cardQuit = () => { const bk = CARD && CARD.back; CARD = null; if (bk) view = bk; render(); };
  ACT.cardRate = (b, d) => { const c = CARD.list[CARD.i], C = LS.get('cards', {}), x = C[c.id] || { ...c, box: 0 }; const r = +d.r; x.box = r === 0 ? 1 : r === 1 ? Math.max(1, x.box || 1) : Math.min(5, (x.box || 0) + 1); x.due = addDays(today(), BOXD[x.box]); x.last = today(); Object.assign(x, { title: c.title, text: c.text, ctx: c.ctx, keys: c.keys, tr: c.tr || CFG.exam }); C[c.id] = x;
    const ids = Object.keys(C); if (ids.length > 1500) ids.sort((a, b2) => (C[a].last || '').localeCompare(C[b2].last || '')).slice(0, ids.length - 1500).forEach((k) => delete C[k]); LS.set('cards', C); CARD.i++; CARD.flip = false; render(); };
  ACT.cardGo = async (b, d) => {
    let L = [];
    const artCard = (law, a) => ({ id: 'ac|' + law + '|' + a.n, title: `${law} ${a.n}${a.t ? '(' + a.t + ')' : ''}`, text: a.x.map(QGen.clean).join(' ').slice(0, 600) });
    if (d.src === 'due') L = Object.values(LS.get('cards', {})).filter((c) => (c.due || '') <= today() && (c.tr || 'bar') === CFG.exam);
    else if (d.src === 'form') L = FORMS.map((f) => ({ id: 'fm|' + f.id, title: `${f.doc} · ${f.t}`, text: f.f, ctx: f.s, keys: f.k.filter((k) => f.f.includes(k)) }));
    else { const I = await loadIdx(), yr = new Date().getFullYear(), want = [];
      if (d.src === 'wrong') wrongList().forEach((x) => { if (/^제\d/.test(x.q.n || '')) want.push([x.q.law, x.q.n]); });
      if (d.src === 'bm') Object.values(BM()).forEach((x) => want.push([x.law, x.n]));
      for (const l of I.laws) { const D = await loadLaw(l.k); D.arts.forEach((a) => { if (d.src === 'hot' ? (a.y || 0) >= yr - 2 : want.some(([lw, n]) => lw === D.law && n === a.n)) L.push(artCard(D.law, a)); }); } }
    L = shuffle(L).slice(0, 20).filter((c) => keysOf(c.text).length || (c.keys && c.keys.length)); if (!L.length) { toast('카드로 만들 조문이 아직 없어요'); return; }
    CARD = { list: L, i: 0, flip: false }; render(); scrollTo(0, 0);
  };
})();
