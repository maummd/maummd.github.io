/* 💼 마음 일터 — 직업재활 · 토큰 경제 · 쿠폰 (마음엠 공용: 나마다 · 마음엠디 · 마음 일터)
   MWork.open({ app, color, title, full })   full=true면 닫기 없이 화면 전체(마음 일터 앱)
   - 혼자 쓰기: 작업일지 · 출근 체크 · 직업 준비도 · 직업 탐색 · 면접/이력서/직장 대화 연습 · 내가 정한 보상(토큰)
   - 기관 그룹: 선생님(방장)이 그룹을 만들고 참여 코드를 알려 줘요. 토큰 · 쿠폰은 선생님 기록만 인정(서버 규칙: 글쓴이 = 로그인한 사람).
       회원: 잔액 · 쿠폰 보기, 출근 · 일지 '인정 요청', 보상 교환 신청, 카페 · 매점 쿠폰 보여 주기(코드)
       선생님: 토큰 주기(한 명 · 모두), 요청 일괄 승인, 카페 · 매점 쿠폰 발행 · 사용 처리, 보상 가게 · 규칙 정하기, 기록 내보내기
   작업일지 · 준비도 · 컨디션은 이 기기에만 저장해요(그룹에 올리지 않아요). 그룹에는 별명 · 토큰 · 쿠폰 기록만 가요. */
(function () {
  'use strict';
  const BASE = (document.currentScript && document.currentScript.src) ? document.currentScript.src.replace(/[^/]*$/, '') : new URL('lib/', location.href).href;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = () => ymd(new Date());
  const hm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const wk = (s) => { const d = new Date((s || today()) + 'T00:00'); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return ymd(d); };
  const uid6 = () => { const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; crypto.getRandomValues(new Uint8Array(6)).forEach((x) => { s += c[x % c.length]; }); return s; };
  let APP = 'app';
  const LS = { get(k, d) { try { const v = localStorage.getItem('mwork:' + APP + ':' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('mwork:' + APP + ':' + k, JSON.stringify(v)); } catch (e) { toast('저장 공간이 부족해요'); } } };
  function toast(t, ms) { const e = document.createElement('div'); e.className = 'mw-toast'; e.textContent = t; document.body.appendChild(e); setTimeout(() => e.remove(), ms || 2300); }

  /* ---------- 내용 ---------- */
  const STEPS = [
    ['🌱', '생활 리듬 만들기', '정해진 시간에 일어나고, 씻고, 약 챙기고, 외출하기'],
    ['🤝', '사회 기술 · 프로그램 참여', '센터 · 주간재활 프로그램에 꾸준히 나오기, 인사 · 부탁 · 거절 연습'],
    ['🧩', '직업 전 훈련', '작업 체험, 집중 시간 늘리기, 지시 듣고 따라 하기'],
    ['🏭', '보호 작업 · 직업재활시설', '직업재활시설 · 보호작업장에서 짧은 시간 일하기'],
    ['🚌', '전환 · 지원 고용', '일반 사업장에서 직무지도원 도움을 받으며 일하기'],
    ['💼', '취업 · 일 유지', '혼자 출퇴근 · 근무, 어려움은 센터 · 동료지원가와 나누기'],
    ['🌟', '동료지원가 · 경력 쌓기', '내 경험으로 다른 사람을 돕거나 더 오래 · 더 다양한 일 하기'],
  ];
  const READY = [
    ['생활 관리', ['아침에 정한 시간에 일어나요', '약을 스스로 챙겨 먹어요', '씻고 옷차림을 깔끔히 해요', '대중교통으로 혼자 다닐 수 있어요']],
    ['작업 태도', ['약속 시간에 늦지 않아요', '모르면 물어봐요', '한 가지 일에 30분 이상 집중해요', '끝까지 마무리해요']],
    ['대인 관계', ['먼저 인사해요', '도움을 부탁할 수 있어요', '싫은 건 정중히 거절해요', '지적을 받아도 감정을 다스려요']],
    ['작업 기술', ['지시를 듣고 순서대로 해요', '물건을 제자리에 정리해요', '간단한 계산 · 기록을 해요', '실수하면 다시 확인해요']],
  ];
  const JOBS = [
    ['☕', '바리스타 · 카페 보조', '음료 만들기, 손님 응대, 설거지', '반복 연습, 친절한 말투, 위생', '바리스타 자격, 사회적기업 카페'],
    ['🍞', '제과 · 제빵 보조', '반죽 · 포장 · 진열', '정확한 계량, 위생, 오래 서 있기', '제과제빵 기능사, 보호작업장'],
    ['🗂️', '사무 보조', '복사 · 스캔 · 문서 정리 · 자료 입력', '컴퓨터 기초, 꼼꼼함', '컴퓨터활용능력, ITQ'],
    ['📦', '물류 · 포장', '상품 분류 · 포장 · 라벨 붙이기', '정확성, 체력, 안전 수칙', '지게차는 별도 자격'],
    ['🧹', '환경 · 미화', '건물 · 공원 청소, 분리수거', '성실함, 체력, 정해진 순서', '공공일자리 · 자활'],
    ['👕', '세탁 · 리넨', '세탁물 분류 · 접기 · 배달', '반복 작업, 위생', '병원 · 호텔 리넨'],
    ['🌿', '원예 · 텃밭 · 조경 보조', '모종 · 물 주기 · 화분 관리', '꾸준함, 바깥 활동', '도시농업 · 치유농업'],
    ['📚', '도서관 · 사서 보조', '책 정리 · 대출 반납 정리', '정리 · 분류, 조용한 환경', '공공기관 장애인 일자리'],
    ['🔧', '조립 · 임가공', '부품 조립 · 검수', '손 기술, 집중력', '직업재활시설 대표 작업'],
    ['🤝', '동료지원가', '같은 경험이 있는 사람을 돕기', '회복 경험, 경청, 교육 이수', '동료지원가 양성과정'],
  ];
  const INTERVIEW = ['간단히 자기소개를 해 주세요.', '왜 이 일을 하고 싶나요?', '전에 어떤 일이나 활동을 해 봤나요?', '내 장점과 단점은 무엇인가요?', '일하다 실수하면 어떻게 하실 건가요?', '동료와 의견이 다르면 어떻게 하나요?', '몇 시간 · 무슨 요일에 일할 수 있나요?', '힘들 때 어떻게 쉬고 회복하나요?', '마지막으로 하고 싶은 말이 있나요?'];
  const TALK = [
    ['모를 때', '죄송한데 이 부분을 한 번만 더 알려 주시겠어요?'],
    ['늦을 때', '팀장님, 버스가 늦어서 10분쯤 늦을 것 같아요. 죄송합니다.'],
    ['아플 때', '오늘 몸이 좋지 않아서 쉬어야 할 것 같아요. 내일 다시 연락드릴게요.'],
    ['쉬고 싶을 때', '잠깐 5분만 쉬고 와도 될까요?'],
    ['지적을 받았을 때', '알려 주셔서 감사합니다. 다음에는 확인하고 할게요.'],
    ['거절할 때', '지금 하던 일을 먼저 끝내고 도와드려도 될까요?'],
    ['칭찬을 받았을 때', '감사합니다. 더 열심히 할게요!'],
    ['퇴근할 때', '오늘 수고하셨습니다. 내일 뵙겠습니다.'],
  ];
  const LINKS = [['장애인 고용포털 워크투게더', 'https://www.worktogether.or.kr'], ['한국장애인고용공단', 'https://www.kead.or.kr'], ['고용24 (일자리 · 국민취업지원제도)', 'https://www.work24.go.kr'], ['국립정신건강센터', 'https://www.ncmh.go.kr']];
  const MOOD = ['😣', '😕', '😐', '🙂', '😄'];
  const DEF_SHOP = [['☕', '아메리카노 1잔', 10, 'cafe'], ['🧃', '음료 1개', 6, 'cafe'], ['🍪', '간식 1개', 5, 'cafe'], ['🎬', '영화 관람 프로그램 우선 신청', 20, 'perk'], ['🎁', '생활용품 1개', 15, 'perk'], ['🏅', '이달의 성실상 추천', 30, 'perk']];
  const DEF_RULES = { in: 1, log: 1, goal: 2 };

  /* ---------- 상태 ---------- */
  let root = null, OPT = {}, tab = 'home', G = null, msgs = [], unsub = null, me = null, sub = null;
  const role = () => LS.get('role', 'member');
  const group = () => LS.get('group', null);
  const CLOUD = () => window.MXC;
  function loadCloud() {
    return new Promise((ok, no) => {
      if (window.MXC) return MXC.ready.then(ok);
      const need = []; if (!window.MEXAM_FB) need.push('mexam-config.js'); need.push('mexam-cloud.js');
      const next = () => { const f = need.shift(); if (!f) return window.MXC ? MXC.ready.then(ok) : no(new Error('연결 도구 없음')); const s = document.createElement('script'); s.src = BASE + f; s.onload = next; s.onerror = () => no(new Error('서버 연결 도구를 불러오지 못했어요')); document.head.appendChild(s); };
      next();
    });
  }

  /* ---------- 그룹 장부 (선생님 글만 인정) ---------- */
  const TAG = /⟦mw:(\{.*\})⟧\s*$/s;
  const parse = (m) => { const x = TAG.exec(m.body || ''); if (!x) return null; try { return { ...JSON.parse(x[1]), _id: m.id, _uid: m.uid, _at: m.at, _name: m.name }; } catch (e) { return null; } };
  function ledger() {
    const owner = G && G.owner, all = msgs.map(parse).filter(Boolean).sort((a, b) => String(a._at).localeCompare(String(b._at)));
    const O = all.filter((x) => x._uid === owner), M = all.filter((x) => x._uid !== owner);
    const shopMsg = O.filter((x) => x.t === 'shop').pop();
    const shop = (shopMsg && shopMsg.items) || DEF_SHOP, rules = (shopMsg && shopMsg.rules) || DEF_RULES;
    const decided = new Map(O.filter((x) => x.t === 'ok' || x.t === 'no').map((x) => [x.req, x]));
    const used = new Map(O.filter((x) => x.t === 'use').map((x) => [x.id, x]));
    const bal = {}, cpns = {}, hist = {};
    const add = (u, n, why, at) => { bal[u] = (bal[u] || 0) + n; (hist[u] = hist[u] || []).push({ n, why, at }); };
    O.forEach((x) => {
      if (x.t === 'give') add(x.to, +x.n || 0, x.why || '선생님', x._at);
      if (x.t === 'ok') { if (x.cost) add(x.to, -(+x.cost), (x.item || '교환') + ' 교환', x._at); else if (x.n) add(x.to, +x.n, x.why || '인정', x._at); if (x.cpn) (cpns[x.to] = cpns[x.to] || []).push({ id: x.cpn, item: x.item, e: x.e || '🎟️', at: x._at, used: used.has(x.cpn) ? used.get(x.cpn)._at : '' }); }
      if (x.t === 'cpn') (cpns[x.to] = cpns[x.to] || []).push({ id: x.id, item: x.item, e: x.e || '🎟️', at: x._at, why: x.why, used: used.has(x.id) ? used.get(x.id)._at : '' });
    });
    const pend = M.filter((x) => (x.t === 'req' || x.t === 'claim') && !decided.has(x.id));
    const mine = (u) => M.filter((x) => x._uid === u && (x.t === 'req' || x.t === 'claim')).map((x) => ({ ...x, st: decided.has(x.id) ? decided.get(x.id).t : 'wait' }));
    return { shop, rules, bal, cpns, hist, pend, mine };
  }
  async function post(o, text) {
    const u = CLOUD().me(), id = Date.now().toString(36) + uid6().toLowerCase();
    await CLOUD().roomChat(G.code).put(id, { uid: u.uid, name: (LS.get('nick', '') || u.name || '').slice(0, 30), body: `${text}\n⟦mw:${JSON.stringify(o)}⟧`.slice(0, 3900), at: new Date().toISOString(), kind: 'msg' });
  }
  async function connect() {
    const g = group(); if (!g || !g.code || g.join) { render(); return; }
    try { await loadCloud(); } catch (e) { toast(e.message); return; }
    me = CLOUD().me(); if (!me) { render(); return; }
    try { const info = await CLOUD().roomInfo(g.code); if (!info) throw new Error('그룹을 찾지 못했어요'); G = { code: g.code, name: info.name, owner: info.owner }; G.members = await CLOUD().roomMembers(g.code).catch(() => []); } catch (e) { G = null; toast('그룹에 연결하지 못했어요: ' + (e.message || e)); render(); return; }
    if (unsub) try { unsub(); } catch (e) { }
    unsub = CLOUD().roomChat(g.code).listen((L) => { msgs = L; if (root) render(); }, () => toast('그룹 기록을 읽지 못했어요'));
    render();
  }

  /* ---------- 화면 ---------- */
  const card = (h, x) => `<div class="mw-card"${x || ''}>${h}</div>`;
  const btn = (act, t, cls, data) => `<button class="mw-b ${cls || ''}" data-mw="${act}" ${data || ''}>${t}</button>`;
  function vHome() {
    const L = LS.get('log', []), t = today(), td = L.find((x) => x.d === t), st = LS.get('step', 0), wkH = L.filter((x) => wk(x.d) === wk(t)).reduce((a, x) => a + (+x.h || 0), 0);
    const R = LS.get('ready', []), last = R[0];
    let tok = ''; if (G && me) { const l = ledger(); tok = card(`<div class="mw-row"><div class="grow"><small>🎟️ ${esc(G.name)}</small><b class="mw-big">${role() === 'staff' ? '선생님 모드' : (l.bal[me.uid] || 0) + ' 토큰'}</b></div>${btn('tab', '쿠폰 · 토큰 ›', 'ghost', 'data-t="coupon"')}</div>`); }
    else { const s = LS.get('selfTok', 0); tok = card(`<div class="mw-row"><div class="grow"><small>🎟️ 내 토큰 (혼자 쓰기)</small><b class="mw-big">${s} 토큰</b></div>${btn('tab', '보상 · 그룹 ›', 'ghost', 'data-t="coupon"')}</div>`); }
    return `${tok}
      ${card(`<h3>⏰ 오늘 ${t.slice(5)}</h3>${td && td.in ? `<p>출근 ${td.in}${td.out ? ` · 퇴근 ${td.out} · ${td.h}시간` : ''} ${td.mood != null ? MOOD[td.mood] : ''}</p>` : '<p class="mw-mut">아직 출근 체크 전이에요.</p>'}
        <div class="mw-row">${!td || !td.in ? btn('in', '🟢 출근했어요') : !td.out ? btn('out', '🔵 퇴근했어요') : btn('tab', '📒 일지 보기', 'ghost', 'data-t="log"')}${btn('logNew', '✏️ 작업일지', 'ghost')}</div><p class="mw-mut">이번 주 ${Math.round(wkH * 10) / 10}시간 일했어요.</p>`)}
      ${card(`<h3>🧭 나의 직업재활 단계</h3><div class="mw-steps">${STEPS.map((s, i) => `<button data-mw="step" data-i="${i}" class="${i === st ? 'on' : i < st ? 'done' : ''}"><span>${s[0]}</span><small>${s[1]}</small></button>`).join('')}</div><p class="mw-mut"><b>${STEPS[st][1]}</b> — ${STEPS[st][2]}</p>`)}
      ${card(`<h3>✅ 직업 준비도</h3>${last ? READY.map((r, i) => { const v = last.v.slice(i * 4, i * 4 + 4).reduce((a, x) => a + x, 0); return `<div class="mw-bar"><span>${r[0]}</span><i><b style="width:${v / 16 * 100}%"></b></i><small>${v}/16</small></div>`; }).join('') + `<p class="mw-mut">${last.d} 체크</p>` : '<p class="mw-mut">16가지 질문으로 내가 얼마나 준비됐는지 봐요.</p>'}${btn('tab', last ? '다시 체크하기' : '체크 시작', 'ghost', 'data-t="ready"')}`)}`;
  }
  function vLog() {
    const L = LS.get('log', []);
    return card(`<div class="mw-row"><h3 class="grow">📒 작업일지</h3>${btn('logNew', '＋ 오늘 쓰기')}${btn('logExport', '📤', 'ghost')}</div><p class="mw-mut">이 기기에만 저장돼요. 상담 때 보여 드리거나 내보낼 수 있어요.</p>`) +
      (L.length ? L.slice(0, 60).map((x, i) => card(`<div class="mw-row"><b class="grow">${x.d} ${x.mood != null ? MOOD[x.mood] : ''}</b><small class="mw-mut">${x.in || ''}${x.out ? '–' + x.out : ''}${x.h ? ' · ' + x.h + '시간' : ''}</small>${btn('logEdit', '✏️', 'ghost sm', `data-i="${i}"`)}</div>${x.what ? `<p>🛠️ ${esc(x.what)}</p>` : ''}${x.good ? `<p>👍 ${esc(x.good)}</p>` : ''}${x.hard ? `<p>😓 ${esc(x.hard)}</p>` : ''}${x.goal ? `<p>🎯 ${esc(x.goal)}</p>` : ''}`)).join('') : card('<p class="mw-mut">아직 기록이 없어요.</p>'));
  }
  function vReady() {
    const cur = sub || Array(16).fill(0), H = LS.get('ready', []);
    return card(`<h3>✅ 직업 준비도 체크</h3><p class="mw-mut">요즘 나는 어떤가요? 0 아직 · 1 가끔 · 2 자주 · 3 거의 항상 · 4 늘</p>${READY.map((r, i) => `<h4>${r[0]}</h4>${r[1].map((q, j) => { const k = i * 4 + j; return `<div class="mw-q"><span>${esc(q)}</span><div>${[0, 1, 2, 3, 4].map((v) => `<button data-mw="rd" data-k="${k}" data-v="${v}" class="${cur[k] === v ? 'on' : ''}">${v}</button>`).join('')}</div></div>`; }).join('')}`).join('')}${btn('rdSave', '저장하기', 'wide')}`) +
      (H.length > 1 ? card(`<h3>📈 지난 체크</h3>${H.slice(0, 8).map((x) => `<div class="mw-row"><span class="grow">${x.d}</span>${READY.map((r, i) => `<small>${r[0].slice(0, 2)} ${x.v.slice(i * 4, i * 4 + 4).reduce((a, y) => a + y, 0)}</small>`).join(' · ')}</div>`).join('')}`) : '');
  }
  function vJobs() {
    const ai = !!(window.MAI && MAI.has && MAI.has());
    return card(`<h3>💼 어떤 일이 있을까?</h3>${JOBS.map((j, i) => `<details class="mw-job"><summary>${j[0]} <b>${esc(j[1])}</b></summary><p>🛠️ ${esc(j[2])}</p><p>💪 필요한 힘: ${esc(j[3])}</p><p>📎 ${esc(j[4])}</p>${btn('jobGoal', '🎯 목표로 정하기', 'ghost sm', `data-i="${i}"`)}</details>`).join('')}${LS.get('jobGoal', '') ? `<p>🎯 지금 목표: <b>${esc(LS.get('jobGoal', ''))}</b></p>` : ''}`) +
      card(`<h3>🎤 면접 연습</h3>${ai ? btn('aiInterview', '🤖 AI 면접관과 연습하기', 'wide') : ''}${INTERVIEW.map((q, i) => `<details class="mw-job"><summary>${i + 1}. ${esc(q)}</summary><textarea data-iv="${i}" rows="3" placeholder="내 대답을 적어 보고 소리 내어 읽어 봐요">${esc((LS.get('iv', {}))[i] || '')}</textarea></details>`).join('')}${btn('ivSave', '대답 저장', 'ghost')}`) +
      card(`<h3>📝 이력서 도우미</h3><p class="mw-mut">칸을 채우면 이력서 · 자기소개 글로 정리해요(이 기기에만 저장).</p>${[['name', '이름'], ['want', '하고 싶은 일'], ['exp', '해 본 일 · 활동 (센터 · 봉사 · 아르바이트)'], ['cert', '자격증 · 교육'], ['good', '나의 장점'], ['time', '일할 수 있는 요일 · 시간']].map(([k, l]) => `<label class="mw-f">${l}</label><input class="mw-in" data-cv="${k}" value="${esc((LS.get('cv', {}))[k] || '')}">`).join('')}<div class="mw-row">${btn('cvMake', '📄 정리하기')}${ai ? btn('cvAI', '🤖 자기소개 다듬기', 'ghost') : ''}</div><div id="mwCv" class="mw-out"></div>`) +
      card(`<h3>💬 직장에서 이렇게 말해요</h3>${TALK.map(([s, t]) => `<div class="mw-talk"><small>${esc(s)}</small><p>“${esc(t)}”</p></div>`).join('')}`) +
      card(`<h3>🔗 도움 받을 곳</h3>${LINKS.map(([n, u]) => `<a class="mw-link" href="${u}" target="_blank" rel="noopener noreferrer">${esc(n)} ›</a>`).join('')}<p class="mw-mut">가까운 정신건강복지센터 · 직업재활시설 선생님과 같이 찾아보면 더 좋아요.</p>`);
  }
  function vCoupon() {
    const g = group();
    if (!g) {
      const S = LS.get('selfShop', [['☕', '좋아하는 음료 사 먹기', 10], ['🎬', '보고 싶던 영화 보기', 20], ['🛍️', '갖고 싶던 물건 사기', 40]]), t = LS.get('selfTok', 0);
      return card(`<h3>🎟️ 혼자 쓰는 토큰</h3><p class="mw-mut">출근 체크 +1 · 작업일지 +1 · 준비도 체크 +2. 모은 토큰으로 나에게 보상을 줘요.</p><b class="mw-big">${t} 토큰</b>${S.map((x, i) => `<div class="mw-row mw-li"><span>${x[0]}</span><b class="grow">${esc(x[1])}</b><small>${x[2]}</small>${btn('selfBuy', '바꾸기', 'sm', `data-i="${i}" ${t < x[2] ? 'disabled' : ''}`)}</div>`).join('')}${btn('selfShop', '✏️ 보상 목록 고치기', 'ghost sm')}`) +
        card(`<h3>🏢 기관 그룹 (센터 · 직업재활시설 · 카페)</h3><p class="mw-mut">선생님이 토큰과 카페 · 매점 쿠폰을 주고, 회원은 잔액 · 쿠폰을 보고 교환을 신청해요. 로그인(이메일)이 필요해요. 별명을 쓰는 걸 권해요.</p>
          <div class="mw-row">${btn('gJoin', '🔑 참여 코드로 들어가기')}${btn('gMake', '👩‍🏫 선생님: 그룹 만들기', 'ghost')}</div>`);
    }
    if (!me) return card(`<h3>🔐 로그인</h3><p class="mw-mut">${esc(g.name || g.code)} 그룹을 쓰려면 로그인해요.</p><input class="mw-in" id="mwE" placeholder="이메일" autocomplete="username"><input class="mw-in" id="mwP" type="password" placeholder="비밀번호 (6자 이상)" autocomplete="current-password"><input class="mw-in" id="mwN" placeholder="별명 (가입할 때)"><div class="mw-row">${btn('login', '로그인')}${btn('signup', '처음이에요 · 가입', 'ghost')}</div>${btn('gLeave', '그룹 빼기', 'ghost sm')}`);
    if (!G) return card(`<p>그룹에 연결하는 중… </p>${btn('gRetry', '다시 연결', 'ghost')}${btn('gLeave', '그룹 빼기', 'ghost sm')}`);
    const l = ledger(), staff = G.owner === me.uid;
    if (staff) return vStaff(l);
    const my = l.cpns[me.uid] || [], b = l.bal[me.uid] || 0, mine = l.mine(me.uid);
    return card(`<div class="mw-row"><div class="grow"><small>${esc(G.name)} · 코드 ${G.code}</small><b class="mw-big">${b} 토큰</b></div></div><div class="mw-row">${btn('claim', '🙋 출근 인정 요청', 'ghost', 'data-w="in"')}${btn('claim', '📒 일지 인정 요청', 'ghost', 'data-w="log"')}${btn('claim', '🎯 목표 달성 요청', 'ghost', 'data-w="goal"')}</div><p class="mw-mut">선생님이 확인하면 토큰이 들어와요. (출근 ${l.rules.in} · 일지 ${l.rules.log} · 목표 ${l.rules.goal})</p>`) +
      (my.filter((c) => !c.used).length ? card(`<h3>🎫 내 쿠폰</h3>${my.filter((c) => !c.used).map((c) => `<div class="mw-cpn"><span>${c.e}</span><div class="grow"><b>${esc(c.item)}</b><small>코드 <b>${esc(c.id)}</b> · 카페 · 매점에서 보여 주세요</small></div>${btn('showCpn', '보여 주기', 'sm', `data-id="${esc(c.id)}" data-n="${esc(c.item)}" data-e="${c.e}"`)}</div>`).join('')}`) : '') +
      card(`<h3>🛍️ 보상 가게</h3>${l.shop.map((x, i) => `<div class="mw-row mw-li"><span>${x[0]}</span><b class="grow">${esc(x[1])}${x[3] === 'cafe' ? ' <small class="mw-tag">쿠폰</small>' : ''}</b><small>${x[2]}</small>${btn('req', '신청', 'sm', `data-i="${i}" ${b < x[2] ? 'disabled' : ''}`)}</div>`).join('')}`) +
      card(`<h3>🧾 내 기록</h3>${mine.slice(-10).reverse().map((x) => `<p class="mw-mut">${x.t === 'req' ? '🛍️ ' + esc(x.item) : '🙋 ' + esc(x.what)} · ${x.st === 'wait' ? '⏳ 확인 중' : x.st === 'ok' ? '✅' : '↩ 반려'}</p>`).join('')}${(l.hist[me.uid] || []).slice(-15).reverse().map((h) => `<p class="mw-mut">${h.n > 0 ? '+' : ''}${h.n} · ${esc(h.why)} · ${String(h.at).slice(5, 10)}</p>`).join('') || '<p class="mw-mut">아직 기록이 없어요.</p>'}${btn('gLeave', '그룹에서 나가기', 'ghost sm')}`);
  }
  function vStaff(l) {
    const mem = (G.members || []).filter((m) => m.uid !== G.owner), nm = (u) => ((G.members || []).find((m) => m.uid === u) || {}).name || '회원';
    const open = Object.entries(l.cpns).flatMap(([u, L]) => L.filter((c) => !c.used).map((c) => ({ ...c, u })));
    return card(`<div class="mw-row"><div class="grow"><small>👩‍🏫 선생님 · ${esc(G.name)}</small><b class="mw-big">참여 코드 ${G.code}</b></div>${btn('gShare', '📤 코드 알리기', 'ghost sm')}</div><p class="mw-mut">회원 ${mem.length}명 · ${btn('gRefresh', '새로고침', 'ghost sm')}</p>`) +
      card(`<h3>🙋 확인할 요청 ${l.pend.length}</h3>${l.pend.map((x) => `<div class="mw-row mw-li"><b class="grow">${esc(nm(x._uid))}</b><span>${x.t === 'req' ? '🛍️ ' + esc(x.item) + ` (${x.cost})` : '🙋 ' + esc(x.what)}</span>${btn('ok', '👍', 'sm', `data-id="${esc(x.id)}"`)}${btn('no', '↩', 'ghost sm', `data-id="${esc(x.id)}"`)}</div>`).join('') || '<p class="mw-mut">기다리는 요청이 없어요.</p>'}${l.pend.length > 1 ? btn('okAll', '모두 승인', 'ghost sm') : ''}`) +
      card(`<h3>🎟️ 회원 토큰</h3>${mem.map((m) => `<div class="mw-row mw-li"><b class="grow">${esc(m.name || '회원')}</b><span>${l.bal[m.uid] || 0}</span>${btn('give', '+토큰', 'sm', `data-u="${esc(m.uid)}"`)}${btn('cpn', '☕쿠폰', 'ghost sm', `data-u="${esc(m.uid)}"`)}</div>`).join('') || '<p class="mw-mut">아직 들어온 회원이 없어요. 참여 코드를 알려 주세요.</p>'}${mem.length ? btn('giveAll', '🎉 모두에게 토큰 주기', 'ghost sm') : ''}`) +
      card(`<h3>☕ 카페 · 매점 쿠폰 사용 처리</h3><div class="mw-row"><input class="mw-in grow" id="mwCode" placeholder="쿠폰 코드 6자리" maxlength="6" style="text-transform:uppercase">${btn('use', '사용 처리')}</div>${open.slice(0, 30).map((c) => `<div class="mw-row mw-li"><span>${c.e}</span><span class="grow">${esc(nm(c.u))} · ${esc(c.item)}</span><small>${esc(c.id)}</small>${btn('use', '사용', 'ghost sm', `data-id="${esc(c.id)}"`)}</div>`).join('')}`) +
      card(`<h3>🛍️ 보상 가게 · 규칙</h3>${l.shop.map((x) => `<p>${x[0]} ${esc(x[1])} · ${x[2]} 토큰${x[3] === 'cafe' ? ' · 쿠폰 발행' : ''}</p>`).join('')}<p class="mw-mut">출근 ${l.rules.in} · 일지 ${l.rules.log} · 목표 ${l.rules.goal} 토큰</p><div class="mw-row">${btn('shopEdit', '✏️ 가게 고치기', 'ghost sm')}${btn('rulesEdit', '⚖️ 규칙', 'ghost sm')}${btn('export', '📤 기록 내보내기', 'ghost sm')}</div>`);
  }

  const TABS = [['home', '🏠', '홈'], ['log', '📒', '일지'], ['ready', '✅', '준비도'], ['jobs', '💼', '일 찾기'], ['coupon', '🎟️', '쿠폰']];
  function render() {
    if (!root) return; const V = { home: vHome, log: vLog, ready: vReady, jobs: vJobs, coupon: vCoupon }[tab] || vHome;
    root.querySelector('.mw-body').innerHTML = V();
    root.querySelectorAll('.mw-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.t === tab));
  }
  function earnSelf(n, why) { if (group()) return; LS.set('selfTok', LS.get('selfTok', 0) + n); toast(`🎟️ +${n} 토큰 · ${why}`); }
  function logForm(i) {
    const L = LS.get('log', []), x = i != null ? L[i] : (L.find((y) => y.d === today()) || { d: today() });
    const o = document.createElement('div'); o.className = 'mw-ov';
    o.innerHTML = `<div class="mw-sheet"><h3>✏️ 작업일지 · ${x.d}</h3><label class="mw-f">오늘 기분</label><div class="mw-moods">${MOOD.map((m, k) => `<button data-k="${k}" class="${x.mood === k ? 'on' : ''}">${m}</button>`).join('')}</div>
      <div class="mw-two"><div><label class="mw-f">출근</label><input class="mw-in" id="lIn" type="time" value="${x.in || ''}"></div><div><label class="mw-f">퇴근</label><input class="mw-in" id="lOut" type="time" value="${x.out || ''}"></div></div>
      <label class="mw-f">오늘 한 일</label><input class="mw-in" id="lW" value="${esc(x.what || '')}" placeholder="예: 포장 200개, 설거지"><label class="mw-f">잘한 점</label><input class="mw-in" id="lG" value="${esc(x.good || '')}"><label class="mw-f">어려웠던 점</label><input class="mw-in" id="lH" value="${esc(x.hard || '')}"><label class="mw-f">내일 목표</label><input class="mw-in" id="lT" value="${esc(x.goal || '')}">
      <div class="mw-row">${btn('x', '닫기', 'ghost')}<button class="mw-b grow" id="lSave">저장</button></div></div>`;
    let mood = x.mood; o.querySelectorAll('.mw-moods button').forEach((b) => { b.onclick = () => { mood = +b.dataset.k; o.querySelectorAll('.mw-moods button').forEach((c) => c.classList.toggle('on', c === b)); }; });
    o.querySelector('[data-mw=x]').onclick = () => o.remove();
    o.querySelector('#lSave').onclick = () => { const v = (id) => o.querySelector(id).value.trim().slice(0, 120); const rec = { ...x, mood, in: v('#lIn'), out: v('#lOut'), what: v('#lW'), good: v('#lG'), hard: v('#lH'), goal: v('#lT') };
      if (rec.in && rec.out) { const [a, b] = [rec.in, rec.out].map((s) => +s.slice(0, 2) * 60 + +s.slice(3, 5)); rec.h = Math.max(0, Math.round((b - a) / 6) / 10); }
      const first = !L.some((y) => y.d === rec.d && (y.what || y.good)), k = L.findIndex((y) => y.d === rec.d); if (k >= 0) L[k] = rec; else L.unshift(rec); L.sort((a, b) => b.d.localeCompare(a.d)); LS.set('log', L.slice(0, 400));
      o.remove(); if (first && (rec.what || rec.good)) earnSelf(1, '작업일지'); else toast('저장했어요'); render(); };
    root.appendChild(o);
  }
  function showCode(id, n, e) {
    const o = document.createElement('div'); o.className = 'mw-ov'; o.innerHTML = `<div class="mw-sheet" style="text-align:center"><div style="font-size:60px">${e}</div><h3>${esc(n)}</h3><div class="mw-code">${esc(id)}</div><p class="mw-mut">${esc(G.name)} · 카페 · 매점 선생님께 이 화면을 보여 주세요. 사용 처리는 선생님이 해요.</p>${btn('x', '닫기', 'wide')}</div>`;
    o.querySelector('[data-mw=x]').onclick = () => o.remove(); root.appendChild(o);
  }
  async function act(a, d, b) {
    const t = today(), L = LS.get('log', []);
    switch (a) {
      case 'tab': tab = d.t; render(); root.querySelector('.mw-body').scrollTop = 0; break;
      case 'close': close(); break;
      case 'in': { const k = L.findIndex((x) => x.d === t); const rec = { ...(L[k] || { d: t }), in: hm(new Date()) }; if (k >= 0) L[k] = rec; else L.unshift(rec); LS.set('log', L); earnSelf(1, '출근'); render(); break; }
      case 'out': { const k = L.findIndex((x) => x.d === t); if (k < 0) break; const r = L[k]; r.out = hm(new Date()); const [x1, x2] = [r.in, r.out].map((s) => +s.slice(0, 2) * 60 + +s.slice(3, 5)); r.h = Math.max(0, Math.round((x2 - x1) / 6) / 10); LS.set('log', L); toast(`수고했어요! ${r.h}시간 일했어요`); render(); setTimeout(() => logForm(k), 400); break; }
      case 'logNew': logForm(); break;
      case 'logEdit': logForm(+d.i); break;
      case 'logExport': { const txt = L.map((x) => `${x.d} ${x.in || ''}-${x.out || ''} ${x.h ? x.h + '시간' : ''} 기분${x.mood != null ? MOOD[x.mood] : '-'}\n 한 일: ${x.what || ''}\n 잘한 점: ${x.good || ''}\n 어려움: ${x.hard || ''}\n 목표: ${x.goal || ''}`).join('\n\n');
        if (window.MExport) MExport.open(`<h1>작업일지</h1><pre style="white-space:pre-wrap;font-family:inherit">${esc(txt)}</pre>`, '작업일지-' + t, { color: OPT.color, title: '작업일지' }); else { try { await navigator.clipboard.writeText(txt); toast('복사했어요'); } catch (e) { } } break; }
      case 'step': LS.set('step', +d.i); render(); break;
      case 'rd': sub = sub || Array(16).fill(0); sub[+d.k] = +d.v; b.parentElement.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); break;
      case 'rdSave': { const v = sub || Array(16).fill(0); LS.set('ready', [{ d: t, v }, ...LS.get('ready', []).filter((x) => x.d !== t)].slice(0, 30)); sub = null; earnSelf(2, '준비도 체크'); tab = 'home'; render(); break; }
      case 'jobGoal': LS.set('jobGoal', JOBS[+d.i][1]); toast('🎯 목표로 정했어요'); render(); break;
      case 'ivSave': { const o = {}; root.querySelectorAll('[data-iv]').forEach((x) => { o[x.dataset.iv] = x.value.slice(0, 600); }); LS.set('iv', o); toast('저장했어요'); break; }
      case 'aiInterview': MAI.panel({ title: '🎤 AI 면접 연습', color: OPT.color, intro: '하고 싶은 일을 적으면 면접관처럼 질문하고, 대답에 부드럽게 조언해 줘요. 진단 · 병명 이야기는 안 해도 돼요.', build: async (q) => ({ prompt: `나는 ${LS.get('jobGoal', '') || q || '일반 사무 보조'} 일자리 면접을 연습하고 싶어요. 면접관처럼 질문 3개를 하나씩 번호로 하고, 각 질문마다 좋은 대답 예시와 말하기 팁을 쉬운 말로 짧게 알려 주세요. 정신건강 회복 중인 사람에게 따뜻하고 부담 없게.${q ? '\n내 상황: ' + q : ''}`, system: '직업재활 면접 코치예요. 쉬운 말, 짧게, 격려하며. 병력 공개를 강요하지 않아요.' }) }); break;
      case 'cvMake': case 'cvAI': { const o = {}; root.querySelectorAll('[data-cv]').forEach((x) => { o[x.dataset.cv] = x.value.trim().slice(0, 200); }); LS.set('cv', o);
        const txt = `이름: ${o.name || ''}\n희망 직무: ${o.want || ''}\n경험: ${o.exp || ''}\n자격 · 교육: ${o.cert || ''}\n장점: ${o.good || ''}\n가능 시간: ${o.time || ''}\n\n[자기소개]\n안녕하세요, ${o.name || '저'}입니다. ${o.want ? o.want + ' 일을 하고 싶습니다. ' : ''}${o.exp ? o.exp + '을(를) 해 보며 ' : ''}꾸준함과 성실함을 배웠습니다. ${o.good ? '제 장점은 ' + o.good + '입니다. ' : ''}${o.time ? o.time + ' 근무가 가능합니다. ' : ''}맡은 일을 끝까지 책임감 있게 하겠습니다.`;
        const out = root.querySelector('#mwCv'); out.textContent = txt;
        if (a === 'cvAI' && window.MAI) { out.textContent = '🤖 다듬는 중…'; try { out.textContent = await MAI.ask(`다음 정보로 5~6문장 자기소개서를 쉬운 말로 써 주세요. 병명 · 진단은 쓰지 말고, 성실함과 회복 경험을 긍정적으로.\n${txt.split('[자기소개]')[0]}`, { system: '직업재활 취업 지원 선생님이에요. 짧고 진솔하게.' }); } catch (e) { out.textContent = txt; } }
        try { await navigator.clipboard.writeText(out.textContent); toast('정리하고 복사했어요'); } catch (e) { } break; }
      case 'selfBuy': { const S = LS.get('selfShop', [['☕', '좋아하는 음료 사 먹기', 10], ['🎬', '보고 싶던 영화 보기', 20], ['🛍️', '갖고 싶던 물건 사기', 40]]), x = S[+d.i]; if (!x || LS.get('selfTok', 0) < x[2]) break; if (!confirm(`${x[2]} 토큰으로 「${x[1]}」 보상을 줄까요?`)) break; LS.set('selfTok', LS.get('selfTok', 0) - x[2]); toast(`🎉 ${x[1]} — 스스로에게 선물해요!`); render(); break; }
      case 'selfShop': { const S = LS.get('selfShop', []), v = prompt('보상 목록 (한 줄에 하나: 이모지 이름 토큰)', (S.length ? S : [['☕', '좋아하는 음료 사 먹기', 10]]).map((x) => x.join(' ')).join('\n')); if (v == null) break; const N = v.split(/\n+/).map((l) => { const m = l.trim().match(/^(\S+)\s+(.+?)\s+(\d+)$/); return m ? [m[1], m[2].slice(0, 30), +m[3]] : null; }).filter(Boolean); if (N.length) LS.set('selfShop', N.slice(0, 20)); render(); break; }
      case 'gJoin': { const c = (prompt('선생님께 받은 참여 코드 6자리') || '').trim().toUpperCase(); if (!/^[A-Z0-9]{6}$/.test(c)) { if (c) toast('코드 6자리를 확인해 주세요'); break; } LS.set('group', { code: c, join: true }); LS.set('role', 'member'); try { await loadCloud(); me = CLOUD().me(); if (me) { await CLOUD().roomJoin(c, LS.get('nick', '') || me.name); LS.set('group', { code: c }); await connect(); toast('들어왔어요!'); } } catch (e) { toast('들어가지 못했어요 — 코드를 확인해 주세요'); } render(); break; }
      case 'gMake': { const n = prompt('그룹 이름 (예: ○○센터 직업재활반, ○○카페)'); if (!n) break; LS.set('group', { code: '', make: n.slice(0, 30) }); LS.set('role', 'staff'); try { await loadCloud(); me = CLOUD().me(); if (me) { const code = await CLOUD().roomMake('💼 ' + n.slice(0, 30)); LS.set('group', { code }); await connect(); await post({ t: 'shop', items: DEF_SHOP, rules: DEF_RULES }, '🛍️ 보상 가게를 열었어요'); toast('그룹을 만들었어요 · 코드 ' + code, 3500); } } catch (e) { toast('만들지 못했어요: ' + (e.message || e)); } render(); break; }
      case 'gRetry': case 'gRefresh': await connect(); break;
      case 'gLeave': if (!confirm('이 기기에서 그룹 연결을 뺄까요? (기록은 그룹에 남아요)')) break; if (unsub) try { unsub(); } catch (e) { } G = null; msgs = []; LS.set('group', null); render(); break;
      case 'gShare': { const txt = `💼 ${G.name} 마음 일터 그룹\n참여 코드: ${G.code}\n앱: https://maummd.github.io/work/ → 쿠폰 → 참여 코드로 들어가기`; try { if (navigator.share) await navigator.share({ title: G.name, text: txt }); else { await navigator.clipboard.writeText(txt); toast('복사했어요'); } } catch (e) { } break; }
      case 'login': case 'signup': { const e = root.querySelector('#mwE').value.trim(), p = root.querySelector('#mwP').value, n = root.querySelector('#mwN').value.trim().slice(0, 20); if (!e || !p) { toast('이메일 · 비밀번호를 적어 주세요'); break; }
        try { await loadCloud(); if (a === 'signup') await CLOUD().signUp(e, p, n || e.split('@')[0]); else await CLOUD().signIn(e, p); if (n) LS.set('nick', n); me = CLOUD().me();
          const g = group(); if (g && g.make && !g.code) { const code = await CLOUD().roomMake('💼 ' + g.make); LS.set('group', { code }); await connect(); await post({ t: 'shop', items: DEF_SHOP, rules: DEF_RULES }, '🛍️ 보상 가게를 열었어요'); toast('그룹을 만들었어요 · 코드 ' + code, 3500); }
          else if (g && g.join) { await CLOUD().roomJoin(g.code, n || LS.get('nick', '') || me.name); LS.set('group', { code: g.code }); await connect(); toast('들어왔어요!'); } else await connect(); }
        catch (x) { toast((a === 'signup' ? '가입' : '로그인') + '하지 못했어요: ' + String(x.code || x.message || x).replace('auth/', ''), 3500); } render(); break; }
      case 'claim': { const w = { in: '출근', log: '작업일지', goal: '목표 달성' }[d.w], note = (prompt(`${w} 인정 요청 · 한 줄 메모 (선택)`, '') || '').slice(0, 60); try { await post({ t: 'claim', id: uid6(), w: d.w, what: w + (note ? ' · ' + note : '') }, `🙋 ${w} 인정 요청${note ? ' · ' + note : ''}`); toast('선생님께 요청했어요'); } catch (e) { toast('보내지 못했어요'); } break; }
      case 'req': { const l = ledger(), x = l.shop[+d.i]; if (!x || !confirm(`${x[2]} 토큰으로 「${x[1]}」 교환을 신청할까요?`)) break; try { await post({ t: 'req', id: uid6(), item: x[1], e: x[0], cost: x[2], kind: x[3] }, `🛍️ ${x[1]} 교환 신청 (${x[2]} 토큰)`); toast('신청했어요! 선생님이 확인해요'); } catch (e) { toast('보내지 못했어요'); } break; }
      case 'showCpn': showCode(d.id, d.n, d.e); break;
      case 'ok': case 'no': case 'okAll': { const l = ledger(), list = a === 'okAll' ? l.pend : l.pend.filter((x) => x.id === d.id), nm = (u) => ((G.members || []).find((m) => m.uid === u) || {}).name || '회원';
        for (const x of list) { const ok = a !== 'no';
          if (x.t === 'req') { if (ok && (l.bal[x._uid] || 0) < x.cost) { toast(`${nm(x._uid)} 토큰이 모자라요`); continue; } const cpn = ok && x.kind === 'cafe' ? uid6() : ''; await post({ t: ok ? 'ok' : 'no', req: x.id, to: x._uid, cost: ok ? x.cost : 0, item: x.item, e: x.e, cpn }, `${ok ? '✅' : '↩'} ${nm(x._uid)} · ${x.item}${cpn ? ' · 쿠폰 ' + cpn : ''}`); }
          else { const n = ok ? (l.rules[x.w] || 1) : 0; await post({ t: ok ? 'ok' : 'no', req: x.id, to: x._uid, n, why: x.what }, `${ok ? '✅' : '↩'} ${nm(x._uid)} · ${x.what}${ok ? ' +' + n : ''}`); } }
        toast('처리했어요'); break; }
      case 'give': case 'giveAll': { const n = parseInt(prompt('몇 토큰을 줄까요?', '1') || '', 10); if (!n) break; const why = (prompt('어떤 일로? (예: 성실 근무, 동료 도움)', '') || '칭찬').slice(0, 40), us = a === 'give' ? [d.u] : (G.members || []).filter((m) => m.uid !== G.owner).map((m) => m.uid);
        for (const u of us) await post({ t: 'give', to: u, n, why }, `🎟️ +${n} · ${why}`); toast('토큰을 줬어요'); break; }
      case 'cpn': { const item = prompt('쿠폰 이름 (예: 아메리카노 1잔, 매점 1,000원)', '아메리카노 1잔'); if (!item) break; const id = uid6(); await post({ t: 'cpn', to: d.u, id, item: item.slice(0, 30), e: /빵|과자|간식/.test(item) ? '🍪' : /매점|원/.test(item) ? '🛒' : '☕', why: '선생님 발행' }, `☕ 쿠폰 발행 · ${item} · ${id}`); toast('쿠폰 ' + id + ' 발행'); break; }
      case 'use': { const id = (d.id || (root.querySelector('#mwCode') || {}).value || '').trim().toUpperCase(), l = ledger(), c = Object.values(l.cpns).flat().find((x) => x.id === id); if (!c) { toast('그 코드의 쿠폰이 없어요'); break; } if (c.used) { toast('이미 쓴 쿠폰이에요 (' + String(c.used).slice(0, 10) + ')'); break; } if (!confirm(`${c.item} 쿠폰(${id})을 사용 처리할까요?`)) break; await post({ t: 'use', id }, `☑️ 쿠폰 사용 · ${c.item} · ${id}`); toast('사용 처리했어요'); break; }
      case 'shopEdit': { const l = ledger(), v = prompt('보상 가게 (한 줄에 하나: 이모지 이름 토큰 [쿠폰])\n끝에 "쿠폰"을 쓰면 교환할 때 카페 · 매점 쿠폰이 나와요', l.shop.map((x) => `${x[0]} ${x[1]} ${x[2]}${x[3] === 'cafe' ? ' 쿠폰' : ''}`).join('\n')); if (v == null) break;
        const N = v.split(/\n+/).map((s) => { const m = s.trim().match(/^(\S+)\s+(.+?)\s+(\d+)(\s+쿠폰)?$/); return m ? [m[1], m[2].slice(0, 30), Math.min(999, +m[3]), m[4] ? 'cafe' : 'perk'] : null; }).filter(Boolean); if (N.length) await post({ t: 'shop', items: N.slice(0, 20), rules: l.rules }, '🛍️ 보상 가게를 바꿨어요'); break; }
      case 'rulesEdit': { const l = ledger(), r = { ...l.rules }; for (const [k, n] of [['in', '출근'], ['log', '작업일지'], ['goal', '목표 달성']]) { const v = parseInt(prompt(`${n} 인정 1번에 몇 토큰?`, r[k]) || '', 10); if (!isNaN(v)) r[k] = Math.max(0, Math.min(50, v)); } await post({ t: 'shop', items: l.shop, rules: r }, '⚖️ 토큰 규칙을 바꿨어요'); break; }
      case 'export': { const l = ledger(), nm = (u) => ((G.members || []).find((m) => m.uid === u) || {}).name || '회원', rows = Object.entries(l.hist).flatMap(([u, H]) => H.map((h) => `<tr><td>${String(h.at).slice(0, 10)}</td><td>${esc(nm(u))}</td><td>${h.n}</td><td>${esc(h.why)}</td></tr>`));
        const html = `<h1>${esc(G.name)} 토큰 · 쿠폰 기록</h1><h2>잔액</h2><table border="1" cellpadding="4">${(G.members || []).filter((m) => m.uid !== G.owner).map((m) => `<tr><td>${esc(m.name)}</td><td>${l.bal[m.uid] || 0}</td></tr>`).join('')}</table><h2>내역</h2><table border="1" cellpadding="4"><tr><th>날짜</th><th>회원</th><th>토큰</th><th>사유</th></tr>${rows.join('')}</table>`;
        if (window.MExport) MExport.open(html, '토큰기록-' + t, { color: OPT.color, title: '토큰 · 쿠폰 기록' }); break; }
    }
  }

  const CSS = `.mw-root{position:fixed;inset:0;z-index:9000;background:#F5F7F4;display:flex;flex-direction:column;font-family:inherit;color:#23302B}.mw-root.full{position:static;min-height:100vh}
  .mw-head{display:flex;align-items:center;gap:8px;padding:12px 14px;background:var(--mwc);color:#fff}.mw-head b{flex:1;font-size:18px}.mw-head button{border:0;background:#ffffff33;color:#fff;border-radius:10px;padding:6px 10px;font-size:15px}
  .mw-body{flex:1;overflow:auto;padding:12px 12px 90px;max-width:640px;width:100%;margin:0 auto;box-sizing:border-box}.mw-tabs{display:grid;grid-template-columns:repeat(5,1fr);background:#fff;border-top:1px solid #E2E6E1;padding-bottom:env(safe-area-inset-bottom)}.mw-root.full .mw-tabs{position:fixed;left:0;right:0;bottom:0}
  .mw-tabs button{border:0;background:none;padding:8px 0;font-size:12px;color:#7A857F;display:flex;flex-direction:column;align-items:center;gap:2px}.mw-tabs button span{font-size:20px}.mw-tabs button.on{color:var(--mwc);font-weight:700}
  .mw-card{background:#fff;border-radius:16px;padding:14px;margin-bottom:10px;box-shadow:0 1px 4px #0000000d}.mw-card h3{margin:0 0 8px;font-size:17px}.mw-card h4{margin:10px 0 4px;font-size:15px;color:var(--mwc)}.mw-card p{margin:4px 0;line-height:1.55}
  .mw-mut{color:#6F7B75;font-size:13.5px}.mw-big{display:block;font-size:26px;color:var(--mwc)}.mw-row{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.grow{flex:1}
  .mw-b{border:0;border-radius:12px;background:var(--mwc);color:#fff;padding:10px 14px;font-size:15px;font-weight:700;margin:4px 0}.mw-b.ghost{background:#EEF2EF;color:var(--mwc)}.mw-b.sm{padding:6px 10px;font-size:13.5px}.mw-b.wide{width:100%}.mw-b:disabled{opacity:.4}
  .mw-li{border-top:1px solid #EEF1EE;padding:6px 0}.mw-li>span:first-child{font-size:24px}.mw-tag{background:#FFF3C4;border-radius:6px;padding:1px 5px;font-size:11px}
  .mw-steps{display:grid;grid-template-columns:repeat(7,1fr);gap:3px}.mw-steps button{border:0;border-radius:10px;background:#F1F4F1;padding:6px 0;display:flex;flex-direction:column;align-items:center}.mw-steps span{font-size:20px}.mw-steps small{font-size:9.5px;line-height:1.2;color:#6F7B75;word-break:keep-all}.mw-steps .done{background:#E3EFE7}.mw-steps .on{background:var(--mwc)}.mw-steps .on small{color:#fff}
  .mw-bar{display:flex;align-items:center;gap:8px;margin:5px 0;font-size:14px}.mw-bar span{width:68px}.mw-bar i{flex:1;height:10px;background:#EEF1EE;border-radius:6px;overflow:hidden}.mw-bar i b{display:block;height:100%;background:var(--mwc)}
  .mw-q{display:flex;flex-direction:column;gap:4px;padding:6px 0;border-top:1px solid #F0F2F0}.mw-q div{display:flex;gap:4px}.mw-q button{flex:1;border:0;border-radius:8px;background:#F1F4F1;padding:7px 0;font-weight:700}.mw-q button.on{background:var(--mwc);color:#fff}
  .mw-job{border-top:1px solid #F0F2F0;padding:6px 0}.mw-job summary{cursor:pointer;padding:4px 0}.mw-job textarea,.mw-in{width:100%;box-sizing:border-box;border:1px solid #D9DFDA;border-radius:10px;padding:9px;font:inherit;margin:4px 0}.mw-f{display:block;font-size:13px;color:#6F7B75;margin-top:6px}
  .mw-out{white-space:pre-wrap;background:#F6F8F6;border-radius:10px;padding:10px;margin-top:8px;font-size:14px}.mw-out:empty{display:none}.mw-talk{border-left:4px solid var(--mwc);padding:2px 10px;margin:8px 0}.mw-talk p{margin:2px 0}.mw-link{display:block;padding:8px 0;color:var(--mwc);font-weight:700;text-decoration:none;border-top:1px solid #F0F2F0}
  .mw-cpn{display:flex;gap:10px;align-items:center;border:2px dashed #E2B93B;background:#FFFBEA;border-radius:14px;padding:10px;margin:6px 0}.mw-cpn>span{font-size:30px}.mw-cpn b,.mw-cpn small{display:block}.mw-cpn small{font-size:12px;color:#6F7B75}.mw-code{font:800 44px/1.2 ui-monospace,monospace;letter-spacing:6px;background:#FFFBEA;border:3px dashed #E2B93B;border-radius:16px;padding:14px;margin:10px 0}
  .mw-ov{position:fixed;inset:0;background:#0006;z-index:9100;display:flex;align-items:flex-end;justify-content:center}.mw-sheet{background:#fff;border-radius:20px 20px 0 0;padding:16px;width:100%;max-width:560px;max-height:88vh;overflow:auto;box-sizing:border-box}
  .mw-moods{display:flex;gap:6px}.mw-moods button{flex:1;border:0;border-radius:12px;background:#F1F4F1;font-size:26px;padding:6px 0}.mw-moods button.on{background:#FFE9A8}.mw-two{display:grid;grid-template-columns:1fr 1fr;gap:8px}
  .mw-toast{position:fixed;left:50%;bottom:96px;transform:translateX(-50%);background:#23302B;color:#fff;padding:10px 16px;border-radius:12px;z-index:9200;font-size:14px;max-width:86vw}`;
  function open(o) {
    OPT = o || {}; APP = OPT.app || 'app'; tab = 'home'; sub = null;
    if (!document.getElementById('mw-css')) { const s = document.createElement('style'); s.id = 'mw-css'; s.textContent = CSS; document.head.appendChild(s); }
    if (root) root.remove(); root = document.createElement('div'); root.className = 'mw-root' + (OPT.full ? ' full' : ''); root.style.setProperty('--mwc', OPT.color || '#3D6B5A'); root.setAttribute('data-md-keep', '1');
    root.innerHTML = `<div class="mw-head"><b>💼 ${esc(OPT.title || '마음 일터 · 직업재활')}</b>${OPT.full ? '' : '<button data-mw="close">닫기</button>'}</div><div class="mw-body"></div><div class="mw-tabs">${TABS.map(([k, e, t]) => `<button data-mw="tab" data-t="${k}"><span>${e}</span>${t}</button>`).join('')}</div>`;
    root.addEventListener('click', (e) => { const b = e.target.closest('[data-mw]'); if (!b || !root.contains(b) || b.disabled) return; if (b.closest('.mw-ov') && b.dataset.mw === 'x') return; act(b.dataset.mw, b.dataset, b).catch((x) => toast('잠깐 문제가 생겼어요: ' + (x.message || x))); });
    (OPT.mount || document.body).appendChild(root); render();
    if (group() && group().code) { loadCloud().then(() => { CLOUD().onAuth(() => { me = CLOUD().me(); connect(); }); }).catch(() => { }); }
  }
  function close() { if (unsub) try { unsub(); } catch (e) { } unsub = null; if (root) root.remove(); root = null; if (OPT.onClose) OPT.onClose(); }
  window.MWork = { open, close, JOBS, STEPS };
})();
