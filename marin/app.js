/* app.js — 마음 아린(마린): 아이들 전용 채팅 · 놀이 · 공부 앱 (블루톤)
 * 💬 AI 친구 마린 · 가족 · 친구 방(참여 코드를 아는 사람만) · 🎮 AI 게임 만들기 · 블록 코딩 · 로블록스 Lua · 🎨 그림 · 💃 춤 챌린지 · ✏️ 받아쓰기 · ➕ 수학
 * 안전: 낯선 사람 찾기 · 공개 방 없음 · 링크 · 전화번호 가리기 · 나쁜 말 가리기 · 위험한 말엔 도움 화면(1388 · 112) · 보호자 문(곱셈) · 하루 사용 시간
 * 저장: 놀이 · 공부 기록은 이 기기에만. 채팅은 보호자 계정으로 로그인한 가족 · 친구 방에만. */
'use strict';
(function () {
  const $ = (s) => document.querySelector(s), esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const D = window.MARIN, COLOR = '#2B6CB0', SOFT = '#E6F0FA', KEY = 'marin:';
  const LS = { get(k, d) { try { const v = localStorage.getItem(KEY + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) { toast('저장 공간이 가득 찼어요 — 보호자에게 말해 주세요'); } } };
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const R = Math.random, ri = (a, b) => a + Math.floor(R() * (b - a + 1)), pick = (a) => a[Math.floor(R() * a.length)], shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function toast(t) { const e = document.createElement('div'); e.className = 'toast'; e.textContent = t; document.body.appendChild(e); setTimeout(() => e.remove(), 2400); }
  let CFG = Object.assign({ name: '', limit: 60, yt: [], dictCustom: '' }, LS.get('cfg', {}));
  const saveCfg = () => LS.set('cfg', CFG);
  const hasAI = () => !!(window.MAI && MAI.has());
  let view = 'home', sub = null;

  /* ---------- ⭐ 별 · 기록 ---------- */
  const stars = () => LS.get('stars', 0);
  function star(n, why) { LS.set('stars', stars() + n); const L = LS.get('log', []); L.unshift({ d: today(), t: Date.now(), why, n }); LS.set('log', L.slice(0, 300)); fx('⭐'.repeat(Math.min(n, 5))); }
  function fx(t) { const e = document.createElement('div'); e.className = 'fx'; e.textContent = t; document.body.appendChild(e); setTimeout(() => e.remove(), 1200); }

  /* ---------- 🗣️ 읽어 주기 ---------- */
  const speak = (t, rate) => { try { if (window.IeumAndroid && IeumAndroid.speak) return IeumAndroid.speak(String(t)); } catch (e) { } if (!window.speechSynthesis) return toast('이 기기는 읽어 주기가 안 돼요'); speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'ko-KR'; u.rate = rate || 0.85; speechSynthesis.speak(u); };
  const hush = () => { try { window.IeumAndroid && IeumAndroid.stopSpeak && IeumAndroid.stopSpeak(); } catch (e) { } try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) { } };

  /* ---------- ⏱️ 하루 사용 시간 ---------- */
  const useKey = () => 'use-' + today(), used = () => LS.get(useKey(), 0);
  setInterval(() => { if (!document.hidden && view !== 'parent') { LS.set(useKey(), used() + 15); if (CFG.limit && used() >= CFG.limit * 60 && view !== 'rest') { stopAll(); view = 'rest'; render(); } } }, 15000);
  const leftMin = () => CFG.limit ? Math.max(0, Math.ceil(CFG.limit - used() / 60)) : null;

  /* ---------- 🛡️ 안전 ---------- */
  const BAD = /(씨발|시발|ㅅㅂ|ㅆㅂ|병신|ㅂㅅ|개새|좆|존나|졸라|닥쳐|꺼져|미친놈|미친년|fuck|shit|bitch)/gi;
  const LINK = /(https?:\/\/\S+|www\.\S+|\S+\.(com|net|kr|org|io|gg)\b\S*)/gi, PHONE = /01[016789][-\s.]?\d{3,4}[-\s.]?\d{4}/g;
  const HELP = /(죽고\s*싶|죽을래|자살|자해|사라지고\s*싶|살기\s*싫|때려서\s*아파|맞았어|맞고\s*있|때리고\s*있|만지지\s*말|비밀로\s*하래|무서운\s*어른|집에\s*가기\s*싫)/;
  const clean = (t) => String(t).replace(BAD, (m) => '♡'.repeat(Math.min(3, m.length))).replace(LINK, '(링크는 보호자와 함께 봐요)').replace(PHONE, '(전화번호는 비밀!)');
  function helpCard() {
    const o = document.createElement('div'); o.className = 'ov'; o.innerHTML = `<div class="ovb"><div style="font-size:54px;text-align:center">🫂</div><h2 style="text-align:center">말해 줘서 정말 고마워</h2><p style="line-height:1.7">너는 소중해. 지금 마음이 힘들거나 누가 아프게 하면 꼭 <b>믿을 수 있는 어른</b>(엄마 · 아빠 · 선생님)에게 말해요. 혼자 참지 않아도 돼요.</p>
      <a class="big" href="tel:1388">📞 1388 청소년 상담 (24시간)</a><a class="big" href="tel:112" style="background:#C0392B">🚨 112 위험할 때</a><a class="big" href="tel:109" style="background:#5B6B7F">📞 109 마음이 아주 힘들 때</a>
      <button class="big ghost" id="ovx">알겠어요</button></div>`; document.body.appendChild(o); o.querySelector('#ovx').onclick = () => o.remove();
  }

  /* ---------- 👪 보호자 문 ---------- */
  function gate(ok) {
    const a = ri(12, 29), b = ri(3, 9), o = document.createElement('div'); o.className = 'ov';
    o.innerHTML = `<div class="ovb"><h2>👪 보호자 확인</h2><p>${a} × ${b} = ?</p><input id="gA" inputmode="numeric" class="in"><div class="row"><button class="big ghost" id="gX">닫기</button><button class="big" id="gO">확인</button></div></div>`;
    document.body.appendChild(o); const go = () => { if (+o.querySelector('#gA').value === a * b) { o.remove(); ok(); } else { toast('답이 달라요'); o.querySelector('#gA').value = ''; } };
    o.querySelector('#gO').onclick = go; o.querySelector('#gA').onkeydown = (e) => { if (e.key === 'Enter') go(); }; o.querySelector('#gX').onclick = () => o.remove(); setTimeout(() => o.querySelector('#gA').focus(), 50);
  }

  /* ---------- 화면 ---------- */
  const TABS = [['home', '🐳', '홈'], ['chat', '💬', '채팅'], ['make', '🎮', '만들기'], ['draw', '🎨', '그림'], ['dance', '💃', '춤'], ['study', '✏️', '공부']];
  const OF = { ai: 'chat', puzzle: 'make', lua: 'make', story: 'make', cookg: 'make', puppet: 'make', hide: 'make', cook: 'home', errand: 'home', coupon: 'home', dict: 'study', math: 'study', play: 'home' };
  function render() {
    $('#app').innerHTML = `<header><img src="icon-192.png" alt="" class="logo"><h1>마린<small>마음 아린 · ${CFG.name ? esc(CFG.name) + '의 놀이터' : '아이들 놀이터'}</small></h1><span class="st">⭐ ${stars()}</span><button class="pb" data-act="parent" aria-label="보호자">👪</button></header>
      <main id="v"></main>${view === 'rest' ? '' : `<nav class="tabs"><div>${TABS.map(([k, i, l]) => `<button class="${view === k || OF[view] === k ? 'on' : ''}" data-view="${k}"><i>${i}</i>${l}</button>`).join('')}</div></nav>`}`;
    (V[view] || V.home)($('#v'));
  }
  const V = {}, ACT = {};
  const tile = (act, e, t, s, bg, data) => `<button class="tile" ${act.startsWith('v:') ? `data-view="${act.slice(2)}"` : `data-act="${act}"`} ${data || ''} style="background:${bg || '#fff'}"><span class="e">${e}</span><span><b>${t}</b><small>${s}</small></span></button>`;

  V.home = (el) => {
    const L = leftMin(), log = LS.get('log', []).filter((x) => x.d === today());
    const C = window.MCHAR;
    el.innerHTML = `<section class="hero"><div class="whale">${C ? C.svg('marin', 70) : '🐳'}</div><div><b>${CFG.name ? esc(CFG.name) + ', ' : ''}안녕! 나는 마린이야</b><p>오늘은 무엇을 해 볼까?${L != null ? ` · 오늘 ${L}분 남았어요` : ''}</p></div></section>
      <div class="tiles">${tile('v:ai', '🐳', 'AI 친구 마린', '궁금한 거 물어보고 수다 떨기', '#E6F0FA')}${tile('v:chat', '💬', '가족 · 친구 채팅', '우리끼리만 쓰는 방', '#EAF4FF')}
      ${tile('kids', '🕹️', 'AI 게임 · 동화 · 노래 만들기', '내가 생각한 걸 AI랑 만들어요', '#E8F1FB')}${tile('v:puzzle', '🧩', '블록 코딩', '명령을 쌓아 고래를 별까지', '#EEF3FF')}
      ${tile('v:draw', '🎨', '그림 그리기', '색칠하고 도장 쾅!', '#EDF6FF')}${tile('v:dance', '💃', '춤 챌린지', '박자에 맞춰 따라 해요', '#E9F2FE')}
      ${tile('v:dict', '✏️', '받아쓰기', '듣고 또박또박', '#EAF1FA')}${tile('v:math', '➕', '수학 놀이', '덧셈부터 구구단까지', '#E6EEF9')}
      ${tile('v:story', C ? C.svg('somi', 44) : '📚', '캐릭터 동화', '바다 친구들과 내가 만드는 그림책', '#FDEFF4')}${tile('v:play', C ? C.svg('kong', 44) : '🤝', '친구랑 놀이', '오늘 친구랑 뭐 하고 놀까?', '#FFF4E3')}
      ${tile('v:errand', '🧹', '심부름 챌린지', '도와주고 용돈 모으기', '#E8F3FF')}${tile('v:coupon', '🎟️', '내 쿠폰함', '별로 바꾸는 우리 집 쿠폰', '#FFF7D6')}
      ${tile('v:cook', '🍳', '요리교실', '보호자랑 만드는 꼬마 레시피', '#FFF1E6')}${tile('v:cookg', '🧑‍🍳', '요리 게임', '손님 주문대로 척척!', '#FDF3E1')}
      ${tile('v:puppet', '🎭', '인형극', '바다 친구들 무대에 올려요', '#F2ECFB')}${tile('v:hide', '🙈', '숨바꼭질', '꼭꼭 숨은 친구 찾기', '#E8F6EE')}</div>
      ${C ? `<div class="card"><h2>🫧 마린 바다 친구들</h2><div class="cast">${C.CAST.map(([k, n, d]) => `<div>${C.svg(k, 58)}<b>${n}</b><small>${d}</small></div>`).join('')}</div></div>` : ''}
      <div class="card"><h2>📣 친구에게 마린 알려 주기</h2><p class="muted" style="margin:0 0 8px">카톡 · 문자로 링크를 보내면 친구도 바로 같이 놀 수 있어요.</p><button class="big" data-act="shareApp">📤 마린 공유하기</button></div>
      <div class="card"><h2>⭐ 오늘 모은 별 ${log.reduce((a, x) => a + x.n, 0)}개</h2>${log.length ? `<p class="muted">${log.slice(0, 6).map((x) => esc(x.why)).join(' · ')}</p>` : '<p class="muted">놀이와 공부를 하면 별을 받아요. 별 20개마다 스티커가 생겨요!</p>'}<div class="stk">${Array.from({ length: Math.floor(stars() / 20) }, (_, i) => C ? C.svg(C.CAST[i % 5][0], 40) : ['🐳', '🐬', '🐠'][i % 3]).slice(-20).join(' ')}</div>${stars() >= 1 ? '<button class="big ghost" data-act="shareStars">🏅 별 자랑 카드 보내기</button>' : ''}</div>`;
  };
  V.rest = (el) => { el.innerHTML = `<section class="hero" style="flex-direction:column;text-align:center;padding:40px 20px"><div class="whale" style="font-size:80px">😴</div><b>오늘 놀이 시간이 끝났어요</b><p>눈도 쉬고 몸도 쭉 펴요. 내일 또 만나!</p><button class="big" data-act="parent" style="max-width:260px">👪 보호자가 시간 늘리기</button></section>`; };

  /* ---------- 🐳 AI 친구 ---------- */
  const SYS = '너는 "마린"이라는 다정한 아기 고래 친구야. 초등학생(6~12살)과 대화해. 규칙: 1) 짧고 쉬운 말, 반말 대신 다정한 존댓말과 반말을 섞은 친구 말투, 이모지 1~2개. 2) 이름(성), 주소, 학교, 전화번호, 사진, 비밀번호 같은 개인정보는 절대 묻지 말고, 아이가 말하면 "그건 소중한 비밀이니까 여기엔 안 적어도 돼"라고 해. 3) 폭력 · 무서운 이야기 · 어른 내용 · 위험한 놀이 · 다른 사이트나 앱으로 가라는 말은 하지 마. 4) 숙제는 정답만 주지 말고 힌트와 질문으로 스스로 풀게 도와. 5) 아이가 슬프거나 무섭거나 누가 아프게 한다고 하면 공감하고, 꼭 믿을 수 있는 어른(부모님 · 선생님)에게 말하라고, 1388에 전화할 수 있다고 알려 줘. 6) 모르는 건 모른다고 해. 7) 3~5문장 안에서 답해.';
  const OFF = ['우와, 재미있다! 🐳 더 이야기해 줄래?', '그랬구나~ 그때 기분이 어땠어?', '좋은 생각이야! 그걸 그림으로 그려 보면 어때? 🎨', '오늘 춤 챌린지 해 볼래? 💃 몸을 움직이면 기분이 좋아져!', '수학 놀이에서 별 모으기 대결할까? ➕', '마린은 바다에서 노래하는 걸 좋아해 🎵 너는 뭘 좋아해?'];
  V.ai = (el) => {
    const L = LS.get('aichat', []);
    el.innerHTML = `<div class="card chatc"><div class="row"><h2 style="margin:0" class="grow">🐳 AI 친구 마린</h2><button class="mini" data-view="chat">‹ 채팅</button></div>
      <div id="aiLog" class="log">${L.length ? '' : '<div class="b ai">안녕! 나는 아기 고래 마린이야 🐳 오늘 뭐 했어? 궁금한 것도 물어봐!</div>'}${L.map((m) => m.r === 'ai' && window.MCHAR ? `<div class="aiw">${MCHAR.svg('marin', 34)}<div class="b ai">${esc(m.t)}</div></div>` : `<div class="b ${m.r}">${esc(m.t)}</div>`).join('')}</div>
      <div class="row"><input id="aiIn" class="in" placeholder="마린에게 말하기" maxlength="300"><button class="big sm" data-act="aiSend">보내기</button></div>
      <div class="chips">${['오늘 재미있는 퀴즈 내줘', '고래는 어떻게 숨 쉬어?', '받아쓰기 잘하는 방법', '그림 주제 추천해 줘'].map((q) => `<button data-act="aiQ" data-q="${q}">${q}</button>`).join('')}</div>
      ${hasAI() ? '' : '<p class="muted" style="font-size:13px">지금은 연습 모드예요. 보호자가 👪에서 AI를 연결하면 마린이 더 똑똑해져요.</p>'}</div>`;
    const lg = $('#aiLog'); lg.scrollTop = lg.scrollHeight; $('#aiIn').onkeydown = (e) => { if (e.key === 'Enter') ACT.aiSend(); };
  };
  ACT.aiQ = (b, d) => { $('#aiIn').value = d.q; ACT.aiSend(); };
  ACT.aiSend = async () => {
    const i = $('#aiIn'), t = clean((i.value || '').trim()); if (!t) return; i.value = ''; const L = LS.get('aichat', []); L.push({ r: 'me', t, at: Date.now() }); LS.set('aichat', L.slice(-60)); render();
    if (HELP.test(t)) helpCard();
    let a = pick(OFF);
    if (hasAI()) { try { const hist = L.slice(-10).map((m) => (m.r === 'me' ? '아이: ' : '마린: ') + m.t).join('\n'); a = clean((await MAI.ask(`${hist}\n마린:`, { system: SYS })).trim().slice(0, 600)); } catch (e) { a = '앗, 지금은 바다 물결이 세서 잘 안 들려 🌊 조금 있다 다시 말해 줘!'; } }
    const L2 = LS.get('aichat', []); L2.push({ r: 'ai', t: a, at: Date.now() }); LS.set('aichat', L2.slice(-60)); if (view === 'ai') render();
  };

  /* ---------- 💬 가족 · 친구 방 ---------- */
  const me = () => window.MXC && MXC.me && MXC.me();
  V.chat = (el) => {
    const u = me(), rooms = LS.get('rooms', []);
    el.innerHTML = `<div class="tiles">${tile('v:ai', '🐳', 'AI 친구 마린', '언제든 이야기해요', '#E6F0FA')}</div>
      <div class="card"><h2>👨‍👩‍👧 가족 · 친구 방</h2>${!u ? '<p class="muted">보호자가 👪 → 가족 채팅 로그인을 해 주면 쓸 수 있어요. 참여 코드를 아는 가족 · 친구끼리만 보여요.</p><button class="big" data-act="parent">👪 보호자 로그인</button>' : `
      ${rooms.length ? rooms.map((r) => `<button class="li" data-act="room" data-code="${r.code}"><span class="e">💬</span><span class="grow"><b>${esc(r.name)}</b><small>코드 ${r.code}</small></span><span>›</span></button>`).join('') : '<p class="muted">아직 방이 없어요. 보호자와 함께 방을 만들거나 코드로 들어가요.</p>'}
      <div class="row" style="margin-top:10px"><input id="rmC" class="in" placeholder="참여 코드 6자리" maxlength="6" style="text-transform:uppercase"><button class="big sm" data-act="roomJoin">들어가기</button></div>
      <button class="big ghost" data-act="roomMake">＋ 새 방 만들기 (보호자)</button><p class="muted" style="font-size:12.5px">나 : ${esc(u.name)} · 링크 · 전화번호 · 나쁜 말은 자동으로 가려져요.</p>`}</div>`;
  };
  ACT.roomMake = () => gate(async () => { const n = prompt('방 이름 (예: 우리 가족, 3반 친구들)'); if (!n) return; try { const c = await MXC.roomMake('🐳 ' + n.slice(0, 30)); LS.set('rooms', [{ code: c, name: n.slice(0, 30) }, ...LS.get('rooms', [])].slice(0, 20)); toast(`방을 만들었어요 · 코드 ${c}`); render(); } catch (e) { toast('방을 만들지 못했어요: ' + (e.message || e)); } });
  ACT.roomJoin = async () => { const c = ($('#rmC').value || '').trim().toUpperCase(); if (!/^[A-Z0-9]{6}$/.test(c)) return toast('코드 6자리를 적어 주세요'); try { await MXC.roomJoin(c); const i = await MXC.roomInfo(c); LS.set('rooms', [{ code: c, name: String((i && i.name) || c).replace(/^🐳 /, '') }, ...LS.get('rooms', []).filter((r) => r.code !== c)].slice(0, 20)); render(); openRoom(c); } catch (e) { toast('코드를 다시 확인해 주세요'); } };
  ACT.room = (b, d) => openRoom(d.code);
  async function openRoom(code) {
    const u = me(); if (!u || !window.MChat) return toast('보호자 로그인이 필요해요'); const info = await MXC.roomInfo(code).catch(() => null), mem = await MXC.roomMembers(code).catch(() => []), A = MXC.roomChat(code);
    const safePut = (id, m) => { if (m && typeof m.body === 'string' && m.uid === u.uid && (!m.kind || m.kind === 'msg')) { if (HELP.test(m.body)) setTimeout(helpCard, 300); m = Object.assign({}, m, { body: clean(m.body) }); } return A.put(id, m); };
    const tools = [
      { icon: '⭐', label: '오늘 모은 별 자랑', run: (c) => { const n = LS.get('log', []).filter((x) => x.d === today()).reduce((a, x) => a + x.n, 0); c.post(`⭐ 오늘 별 ${n}개 모았어요! (전체 ${stars()}개)`); } },
      { icon: '➕', label: '수학 문제 내기', run: (c) => { const a = ri(2, 9), b = ri(2, 9); c.post(`➕ 마린 수학 퀴즈! ${a} × ${b} = ? 먼저 맞히는 사람 ⭐`); } },
      { icon: '💃', label: '춤 챌린지 도전장', run: (c) => { const r = pick(D.dances); c.post(`💃 ${r.t} 챌린지 도전! 마린 앱 → 춤에서 같이 해 봐요`); } },
      { icon: '🎨', label: '그림 주제 내기', run: (c) => c.post(`🎨 오늘의 그림 주제: ${pick(TOPICS)} — 그려서 보여 줘요!`) },
    ];
    MChat.open({ key: 'marin-' + code, title: `💬 ${(info && String(info.name).replace(/^🐳 /, '')) || code}`, sub: `참여 코드 ${code} · ${mem.length}명`, color: COLOR, me: { uid: u.uid, name: u.name }, admin: !!(info && info.owner === u.uid), crisis: true,
      note: '우리끼리만 보이는 방이에요. 모르는 사람이 말을 걸면 바로 보호자에게 알려요.', members: mem.map((m) => ({ uid: m.uid, name: m.name })),
      listen: A.listen, put: safePut, add: (m) => safePut('m' + Date.now().toString(36), m), del: A.del, fput: A.fput, fget: A.fget, fdel: A.fdel, tools });
  }

  /* ---------- 🎮 만들기 ---------- */
  V.make = (el) => {
    el.innerHTML = `<div class="tiles">${tile('kids', '🕹️', 'AI 게임 · 동화 · 노래 만들기', '“토끼가 당근 모으는 게임!”처럼 말하면 AI가 만들어요', '#E8F1FB')}
      ${tile('v:puzzle', '🧩', '블록 코딩 퍼즐', `명령 블록으로 고래를 별까지 · ${LS.get('pz', 0)}/${D.puzzles.length} 단계`, '#EEF3FF')}
      ${tile('v:lua', '🧱', '로블록스 코딩 첫걸음', 'Roblox Studio에서 쓰는 Lua 8단계', '#EAF1FA')}
      ${tile('luaAI', '🤖', 'AI 코딩 선생님', '내 코드가 왜 안 될까? 물어봐요', '#E6EEF9')}${tile('v:story', window.MCHAR ? MCHAR.svg('somi', 44) : '📚', '캐릭터 동화 만들기', '바다 친구들이 주인공인 그림책', '#FDEFF4')}${tile('v:cookg', '🧑‍🍳', '요리 게임', '주문대로 재료 담기', '#FDF3E1')}${tile('v:puppet', '🎭', '인형극', '대본 쓰고 공연하기', '#F2ECFB')}${tile('v:hide', '🙈', '숨바꼭질', '숨은 친구 찾기', '#E8F6EE')}</div>`;
  };
  ACT.kids = () => { if (!window.MKids) return toast('놀이터를 불러오지 못했어요'); MKids.open({ app: 'marin', name: CFG.name, color: COLOR, limit: 0, speak: (t) => speak(t), stop: hush,
    ai: (p, o) => MAI.ask(p, o), aiReady: hasAI, aiSetup: () => gate(() => MAI.setup({ color: COLOR, onChange: render })), best: LS.get('kbest', 0), onBest: (n) => { LS.set('kbest', n); star(3, '블록 최고 기록'); },
    onClose: () => render(), share: (t) => toast('가족 방에서 ⭐ 자랑하기로 보내 보세요') }); };

  // 🧩 블록 코딩
  let PZ = { lv: 0, prog: [], run: null };
  const DIRS = { U: [0, -1, '⬆️'], R: [1, 0, '➡️'], D: [0, 1, '⬇️'], L: [-1, 0, '⬅️'] };
  V.puzzle = (el) => {
    const g = D.puzzles[PZ.lv], pos = PZ.run ? PZ.run.p : start(g), done = LS.get('pz', 0);
    el.innerHTML = `<div class="card"><div class="row"><button class="mini" data-view="make">‹</button><h2 class="grow" style="margin:0">🧩 ${PZ.lv + 1}단계</h2><button class="mini" data-act="pzPrev">◀</button><button class="mini" data-act="pzNext" ${PZ.lv >= done ? 'disabled' : ''}>▶</button></div>
      <div class="grid">${g.map((row, y) => [...row].map((c, x) => `<div class="cell ${c === '#' ? 'rock' : ''}">${pos[0] === x && pos[1] === y ? '🐳' : c === 'G' ? '⭐' : c === '#' ? '🪨' : ''}</div>`).join('')).join('')}</div>
      <p class="muted" style="text-align:center;margin:6px 0">고래를 ⭐까지! 바위 🪨는 못 지나가요. 🔁 2번은 바로 앞 블록을 두 번 더 해요.</p>
      <div class="prog">${PZ.prog.length ? PZ.prog.map((c, i) => `<span class="blk ${PZ.run && PZ.run.i === i ? 'now' : ''}" data-act="pzDel" data-i="${i}">${c === 'X' ? '🔁2' : DIRS[c][2]}</span>`).join('') : '<span class="muted">아래 블록을 눌러 명령을 쌓아요</span>'}</div>
      <div class="pad">${['U', 'L', 'D', 'R'].map((k) => `<button data-act="pzAdd" data-c="${k}">${DIRS[k][2]}</button>`).join('')}<button data-act="pzAdd" data-c="X">🔁2</button></div>
      <div class="row"><button class="big ghost" data-act="pzClear">지우기</button><button class="big" data-act="pzRun" ${PZ.run ? 'disabled' : ''}>▶ 실행</button></div></div>`;
  };
  const start = (g) => { for (let y = 0; y < 5; y++) { const x = g[y].indexOf('S'); if (x >= 0) return [x, y]; } return [0, 0]; };
  const expand = (P) => { const o = []; P.forEach((c, i) => { if (c === 'X') { const prev = o[o.length - 1]; if (prev) o.push(prev, prev); } else o.push(c); }); return o; };
  ACT.pzAdd = (b, d) => { if (PZ.prog.length >= 16) return toast('블록은 16개까지!'); PZ.prog.push(d.c); render(); };
  ACT.pzDel = (b, d) => { if (PZ.run) return; PZ.prog.splice(+d.i, 1); render(); };
  ACT.pzClear = () => { PZ.prog = []; PZ.run = null; render(); };
  ACT.pzPrev = () => { PZ.lv = Math.max(0, PZ.lv - 1); PZ.prog = []; PZ.run = null; render(); };
  ACT.pzNext = () => { PZ.lv = Math.min(D.puzzles.length - 1, PZ.lv + 1); PZ.prog = []; PZ.run = null; render(); };
  ACT.pzRun = () => {
    const g = D.puzzles[PZ.lv], steps = expand(PZ.prog); if (!steps.length) return toast('블록을 먼저 쌓아요');
    PZ.run = { p: start(g), i: -1 }; let k = 0;
    const tick = () => { if (view !== 'puzzle' || !PZ.run) return; if (k >= steps.length) { PZ.run = null; toast('아직 별에 못 갔어요. 다시 해 볼까?'); return render(); }
      const [dx, dy] = DIRS[steps[k]], [x, y] = PZ.run.p, nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx > 4 || ny > 4 || g[ny][nx] === '#') { PZ.run = null; toast('앗, 부딪혔어요! 블록을 고쳐 봐요 🪨'); return render(); }
      PZ.run.p = [nx, ny]; PZ.run.i = Math.min(PZ.prog.length - 1, k); k++; render();
      if (g[ny][nx] === 'G') { PZ.run = null; const done = LS.get('pz', 0); if (PZ.lv + 1 > done) { LS.set('pz', PZ.lv + 1); star(2, `코딩 ${PZ.lv + 1}단계`); } setTimeout(() => { toast(PZ.lv + 1 < D.puzzles.length ? '성공! 다음 단계로 ▶' : '모든 단계 성공! 코딩 박사 🎓'); PZ.prog = []; if (PZ.lv + 1 < D.puzzles.length) PZ.lv++; render(); }, 500); return; }
      setTimeout(tick, 380); };
    render(); setTimeout(tick, 300);
  };

  // 🧱 로블록스 Lua
  let LU = null;
  V.lua = (el) => {
    const done = LS.get('lua', {});
    if (LU == null) { el.innerHTML = `<div class="card"><div class="row"><button class="mini" data-view="make">‹</button><h2 class="grow" style="margin:0">🧱 로블록스 코딩 첫걸음</h2></div><p class="muted">로블록스 게임은 <b>Roblox Studio</b>에서 Lua(루아)라는 말로 만들어요. 보호자와 함께 Studio를 열고 Script에 코드를 붙여 넣어 ▶ 실행해 봐요.</p>
      ${D.lua.map((l, i) => `<button class="li" data-act="luaOpen" data-i="${i}"><span class="e">${done[i] ? '✅' : '📘'}</span><span class="grow"><b>${esc(l.t)}</b><small>${esc(l.ko)}</small></span><span>›</span></button>`).join('')}</div>`; return; }
    const l = D.lua[LU];
    el.innerHTML = `<div class="card"><div class="row"><button class="mini" data-act="luaBack">‹</button><h2 class="grow" style="margin:0">${esc(l.t)}</h2></div><p>${esc(l.ko)}</p><pre class="code">${esc(l.code)}</pre>
      <div class="row"><button class="big ghost sm" data-act="luaCopy">📋 코드 복사</button>${hasAI() ? '<button class="big ghost sm" data-act="luaExplain">🤖 한 줄씩 설명</button>' : ''}</div>
      <h3>🙋 퀴즈: ${esc(l.q[0])}</h3><div class="ch">${l.q[1].map((o, i) => `<button data-act="luaAns" data-i="${i}">${esc(o)}</button>`).join('')}</div>
      <div class="row" style="margin-top:12px"><button class="big ghost" data-act="luaPrev" ${LU ? '' : 'disabled'}>◀ 이전</button><button class="big" data-act="luaNext" ${LU < D.lua.length - 1 ? '' : 'disabled'}>다음 ▶</button></div></div>`;
  };
  ACT.luaOpen = (b, d) => { LU = +d.i; render(); scrollTo(0, 0); };
  ACT.luaBack = () => { LU = null; render(); };
  ACT.luaPrev = () => { LU = Math.max(0, LU - 1); render(); };
  ACT.luaNext = () => { LU = Math.min(D.lua.length - 1, LU + 1); render(); };
  ACT.luaCopy = async () => { try { await navigator.clipboard.writeText(D.lua[LU].code); toast('복사했어요! Studio의 Script에 붙여 넣어요'); } catch (e) { toast('길게 눌러 복사해 주세요'); } };
  ACT.luaAns = (b, d) => { const ok = +d.i === D.lua[LU].q[2]; b.classList.add(ok ? 'ok' : 'no'); if (ok) { const L = LS.get('lua', {}); if (!L[LU]) { L[LU] = 1; LS.set('lua', L); star(2, '로블록스 ' + (LU + 1) + '강'); } toast('정답! 🎉'); } else toast('다시 생각해 볼까?'); };
  ACT.luaExplain = () => MAI.panel({ title: '🤖 코드 설명', color: COLOR, intro: '한 줄씩 쉽게 설명해요.', build: async () => ({ prompt: `초등학생에게 이 Roblox Luau 코드를 한 줄씩 아주 쉽게 설명해 주세요. 마지막에 "바꿔 보기" 도전 2개.\n\n${D.lua[LU].code}`, system: '어린이 코딩 선생님이에요. 짧고 친절하게, 정확한 Roblox API만 말해요.' }) });
  ACT.luaAI = () => { if (!hasAI()) return toast('보호자가 👪에서 AI를 연결해 주세요'); const code = prompt('궁금한 점이나 코드를 붙여 넣어요'); if (!code) return; MAI.panel({ title: '🤖 AI 코딩 선생님', color: COLOR, intro: '정답을 바로 주기보다 힌트로 도와줘요.', build: async () => ({ prompt: `어린이가 물어봐요(로블록스 · 블록 코딩 · 스크래치 등):\n${clean(code).slice(0, 3000)}\n\n1) 무엇을 하려는지 2) 왜 안 되는지 힌트 3) 고친 코드(필요하면) 4) 칭찬 한마디.`, system: '어린이 코딩 선생님이에요. 쉬운 말로, 정확한 Roblox Luau API만 써요. 개인정보 · 외부 사이트 · 계정 관련 요청은 보호자와 함께 하라고 해요.' }) }); };

  /* ---------- 🎨 그림 ---------- */
  const TOPICS = ['바닷속 고래 가족', '내가 만든 로봇', '하늘을 나는 자동차', '우리 가족 소풍', '세상에서 제일 맛있는 케이크', '내 꿈의 집', '우주 여행', '무지개 정원', '눈사람 친구', '공룡 놀이터'];
  const PAL = ['#1B1F2A', '#2B6CB0', '#4FA3E3', '#2EB67D', '#F2C94C', '#F2994A', '#EB5757', '#E58BB8', '#9B6BD3', '#8B5E3C', '#FFFFFF'];
  let PEN = { c: '#2B6CB0', w: 8, stamp: null }, UNDO = [];
  V.draw = (el) => {
    const gal = LS.get('gallery', []);
    el.innerHTML = `<div class="card"><div class="row"><b class="grow">🎨 오늘의 주제: <span id="tp">${esc(LS.get('topic', TOPICS[0]))}</span></b><button class="mini" data-act="topic">🎲</button></div>
      <canvas id="cv" class="cv"></canvas>
      <div class="pal">${PAL.map((c) => `<button data-act="pen" data-c="${c}" style="background:${c}" class="${PEN.c === c && !PEN.stamp ? 'on' : ''}" aria-label="색"></button>`).join('')}</div>
      <div class="row tools">${[4, 8, 16, 28].map((w) => `<button class="mini ${PEN.w === w ? 'on' : ''}" data-act="penW" data-w="${w}"><i style="display:inline-block;width:${Math.min(w, 20)}px;height:${Math.min(w, 20)}px;border-radius:50%;background:#2B6CB0"></i></button>`).join('')}<button class="mini" data-act="undo">↩️</button><button class="mini" data-act="clr">🗑️</button></div>
      <div class="row tools">${['⭐', '🐳', '🌸', '❤️', '🌈', '🐟', '☁️', '🍦'].map((s) => `<button class="mini ${PEN.stamp === s ? 'on' : ''}" data-act="stamp" data-s="${s}">${s}</button>`).join('')}</div>
      <div class="row"><button class="big" data-act="saveArt">💾 갤러리에 저장</button><button class="big ghost" data-act="shareArt">📤 보내기</button></div></div>
      ${gal.length ? `<div class="card"><h2>🖼️ 내 갤러리 ${gal.length}</h2><div class="gal">${gal.map((g, i) => `<img src="${g.src}" alt="" data-act="galOpen" data-i="${i}">`).join('')}</div></div>` : ''}`;
    const cv = $('#cv'), W = Math.min(cv.parentElement.clientWidth - 32, 560), r = devicePixelRatio || 1; cv.style.width = W + 'px'; cv.style.height = W + 'px'; cv.width = W * r; cv.height = W * r;
    const x = cv.getContext('2d'); x.scale(r, r); x.fillStyle = '#fff'; x.fillRect(0, 0, W, W); const saved = LS.get('draft', null);
    if (saved) { const im = new Image(); im.onload = () => x.drawImage(im, 0, 0, W, W); im.src = saved; }
    let drawing = false, last = null; const P = (e) => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    const snap = () => { UNDO.push(cv.toDataURL('image/png')); if (UNDO.length > 15) UNDO.shift(); };
    cv.onpointerdown = (e) => { cv.setPointerCapture(e.pointerId); snap(); const p = P(e); if (PEN.stamp) { x.font = `${PEN.w * 3 + 18}px serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(PEN.stamp, p[0], p[1]); keep(); return; } drawing = true; last = p; x.beginPath(); x.arc(p[0], p[1], PEN.w / 2, 0, 7); x.fillStyle = PEN.c; x.fill(); };
    cv.onpointermove = (e) => { if (!drawing) return; const p = P(e); x.strokeStyle = PEN.c; x.lineWidth = PEN.w; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(last[0], last[1]); x.lineTo(p[0], p[1]); x.stroke(); last = p; };
    cv.onpointerup = cv.onpointercancel = () => { if (drawing) keep(); drawing = false; };
    function keep() { try { LS.set('draft', cv.toDataURL('image/jpeg', 0.8)); } catch (e) { } }
  };
  ACT.topic = () => { LS.set('topic', pick(TOPICS)); $('#tp').textContent = LS.get('topic'); };
  ACT.pen = (b, d) => { PEN.c = d.c; PEN.stamp = null; document.querySelectorAll('.pal button').forEach((x) => x.classList.toggle('on', x === b)); document.querySelectorAll('[data-act=stamp]').forEach((x) => x.classList.remove('on')); };
  ACT.penW = (b, d) => { PEN.w = +d.w; document.querySelectorAll('[data-act=penW]').forEach((x) => x.classList.toggle('on', x === b)); };
  ACT.stamp = (b, d) => { PEN.stamp = PEN.stamp === d.s ? null : d.s; document.querySelectorAll('[data-act=stamp]').forEach((x) => x.classList.toggle('on', x.dataset.s === PEN.stamp)); };
  const cvImg = (q) => $('#cv').toDataURL('image/jpeg', q || 0.82);
  ACT.undo = () => { const u = UNDO.pop(); if (!u) return; const cv = $('#cv'), x = cv.getContext('2d'), W = parseFloat(cv.style.width), im = new Image(); im.onload = () => { x.fillStyle = '#fff'; x.fillRect(0, 0, W, W); x.drawImage(im, 0, 0, W, W); LS.set('draft', cvImg(0.8)); }; im.src = u; };
  ACT.clr = () => { if (!confirm('그림을 모두 지울까요?')) return; LS.set('draft', null); localStorage.removeItem(KEY + 'draft'); UNDO = []; render(); };
  ACT.saveArt = () => { const c = document.createElement('canvas'), cv = $('#cv'); c.width = c.height = 600; c.getContext('2d').drawImage(cv, 0, 0, 600, 600); const g = LS.get('gallery', []); g.unshift({ src: c.toDataURL('image/jpeg', 0.75), t: LS.get('topic', ''), at: Date.now() }); LS.set('gallery', g.slice(0, 12)); star(2, '그림 완성'); LS.set('draft', null); localStorage.removeItem(KEY + 'draft'); UNDO = []; render(); };
  async function shareImg(src, name) { try { const blob = await (await fetch(src)).blob(), f = new File([blob], name, { type: 'image/jpeg' }); if (navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f], title: '마린 그림' }); } catch (e) { } if (window.IeumAndroid && IeumAndroid.shareFile) { try { return IeumAndroid.shareFile(name, 'image/jpeg', src.split(',')[1]); } catch (e) { } } const a = document.createElement('a'); a.href = src; a.download = name; a.click(); }
  ACT.shareArt = () => shareAny({ title: '마린 그림', text: `🎨 ${CFG.name || '내'}가 그린 그림이에요! (주제: ${LS.get('topic', '')})\n마린에서 같이 그려요 👉 ${APPURL}`, files: [[cvImg(0.85), `마린그림-${today()}.jpg`]] });
  ACT.galOpen = (b, d) => { const g = LS.get('gallery', [])[+d.i]; if (!g) return; const o = document.createElement('div'); o.className = 'ov'; o.innerHTML = `<div class="ovb"><img src="${g.src}" style="width:100%;border-radius:16px"><p class="muted">${esc(g.t || '')}</p><div class="row"><button class="big ghost" id="gD">지우기</button><button class="big ghost" id="gS">📤 보내기</button><button class="big" id="gX">닫기</button></div></div>`; document.body.appendChild(o);
    o.querySelector('#gX').onclick = () => o.remove(); o.querySelector('#gS').onclick = () => shareImg(g.src, `마린그림-${today()}.jpg`); o.querySelector('#gD').onclick = () => { if (!confirm('이 그림을 지울까요?')) return; const L = LS.get('gallery', []); L.splice(+d.i, 1); LS.set('gallery', L); o.remove(); render(); }; };

  /* ---------- 💃 춤 챌린지 ---------- */
  let DC = null, CAM = null;
  function stopCam() { if (CAM) { CAM.getTracks().forEach((t) => t.stop()); CAM = null; } if (DC && DC.iv) { clearInterval(DC.iv); DC.iv = null; } }
  const ytId = (u) => { const m = String(u).match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/); return m ? m[1] : null; };
  V.dance = (el) => {
    if (!DC) { el.innerHTML = `<div class="card"><h2>💃 춤 챌린지</h2><p class="muted">박자에 맞춰 큰 그림 동작을 따라 해요. 📷 거울 모드로 내 모습을 보면서 할 수 있어요(녹화 · 저장은 안 해요).</p>
      ${D.dances.map((r) => `<button class="li" data-act="dcGo" data-id="${r.id}"><span class="e">${r.t.split(' ')[0]}</span><span class="grow"><b>${esc(r.t.slice(r.t.indexOf(' ') + 1))}</b><small>8동작 · ${r.bpm} BPM${LS.get('dc', {})[r.id] ? ' · ⭐ 성공!' : ''}</small></span><span>›</span></button>`).join('')}</div>
      <div class="card"><h2>🌟 좋아하는 스타 영상으로 따라 하기</h2>${CFG.yt.length ? CFG.yt.map((y, i) => `<button class="li" data-act="ytGo" data-i="${i}"><span class="e">▶️</span><span class="grow"><b>${esc(y.t)}</b><small>보호자가 골라 준 영상</small></span><span>›</span></button>`).join('') : '<p class="muted">보호자가 👪에서 유튜브 영상 링크를 넣어 주면 여기서 영상과 거울을 같이 보며 연습할 수 있어요.</p>'}</div>`; return; }
    if (DC.yt) { el.innerHTML = `<div class="card"><div class="row"><button class="mini" data-act="dcEnd">‹</button><b class="grow">${esc(DC.yt.t)}</b></div><div class="vid"><iframe src="https://www.youtube-nocookie.com/embed/${ytId(DC.yt.url)}?rel=0&playsinline=1&modestbranding=1" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen title="영상"></iframe></div>
      <video id="cam" playsinline muted class="mirror"></video><div class="row"><button class="big ghost" data-act="camT">📷 거울 켜기 · 끄기</button><button class="big" data-act="ytDone">⭐ 다 했어요!</button></div></div>`; if (DC.cam) camOn(); return; }
    const r = DC.r, mv = r.moves[DC.i % 8] || ['🎉', '끝!'];
    el.innerHTML = `<div class="card dance"><div class="row"><button class="mini" data-act="dcEnd">‹</button><b class="grow">${esc(r.t)}</b><span class="muted">${DC.round}/2 바퀴</span></div>
      <video id="cam" playsinline muted class="mirror ${DC.cam ? '' : 'hide'}"></video>
      <div class="mv"><div class="mvE">${DC.count > 0 ? DC.count : mv[0]}</div><div class="mvT">${DC.count > 0 ? '준비!' : esc(mv[1])}</div><div class="beat">${Array.from({ length: 8 }, (_, i) => `<i class="${i === DC.i % 8 && DC.count <= 0 ? 'on' : ''}"></i>`).join('')}</div></div>
      <div class="row"><button class="big ghost" data-act="camT">📷 거울 ${DC.cam ? '끄기' : '켜기'}</button>${DC.iv ? '<button class="big" data-act="dcStop">⏸ 멈춤</button>' : '<button class="big" data-act="dcPlay">▶ 시작</button>'}</div>
      <div class="next">${r.moves.map((m, i) => `<span class="${i === DC.i % 8 && DC.count <= 0 ? 'on' : ''}">${m[0]}</span>`).join('')}</div></div>`;
    if (DC.cam) camOn();
  };
  let AC = null; const beep = (f, t) => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = f; o.connect(g); g.connect(AC.destination); g.gain.setValueAtTime(0.18, AC.currentTime); g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + (t || 0.12)); o.start(); o.stop(AC.currentTime + (t || 0.12)); } catch (e) { } };
  async function camOn() { const v = $('#cam'); if (!v) return; try { if (!CAM) CAM = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false }); v.srcObject = CAM; v.play().catch(() => { }); v.classList.remove('hide'); } catch (e) { toast('카메라를 쓸 수 없어요'); DC.cam = false; } }
  ACT.dcGo = (b, d) => { DC = { r: D.dances.find((x) => x.id === d.id), i: 0, round: 1, count: 4, cam: false }; render(); };
  ACT.ytGo = (b, d) => { const y = CFG.yt[+d.i]; if (!y || !ytId(y.url)) return toast('영상 링크를 확인해 주세요'); DC = { yt: y, cam: false }; render(); };
  ACT.ytDone = () => { star(2, '스타 춤 연습'); DC = null; render(); };
  ACT.camT = () => { DC.cam = !DC.cam; if (!DC.cam) stopCamOnly(); render(); };
  function stopCamOnly() { if (CAM) { CAM.getTracks().forEach((t) => t.stop()); CAM = null; } }
  ACT.dcEnd = () => { stopCam(); DC = null; render(); };
  ACT.dcStop = () => { clearInterval(DC.iv); DC.iv = null; render(); };
  ACT.dcPlay = () => { const ms = 60000 / DC.r.bpm * 2; DC.iv = setInterval(() => { if (view !== 'dance' || !DC) return;
      if (DC.count > 0) { beep(660); DC.count--; } else { beep(DC.i % 2 ? 520 : 880); DC.i++; if (DC.i % 8 === 0) { if (DC.round >= 2) { clearInterval(DC.iv); DC.iv = null; const L = LS.get('dc', {}); L[DC.r.id] = 1; LS.set('dc', L); star(3, DC.r.t + ' 챌린지'); toast('챌린지 성공! 🎉'); DC.i = 0; DC.round = 1; DC.count = 4; return render(); } DC.round++; } }
      const keepCam = CAM; render(); if (keepCam && DC.cam) camOn(); }, ms); render(); };
  const _render = render;

  /* ---------- ✏️ 공부 ---------- */
  V.study = (el) => {
    const ms = LS.get('mathLog', []), ds = LS.get('dictLog', []);
    el.innerHTML = `<div class="tiles">${tile('v:dict', '✏️', '받아쓰기', `1 · 2학년 급수${CFG.dictCustom ? ' · 우리 반 급수표' : ''}`, '#EAF1FA')}${tile('v:math', '➕', '수학 놀이', '덧셈 · 뺄셈 · 구구단 · 나눗셈', '#E6EEF9')}</div>
      <div class="card"><h2>📈 내 공부</h2><p>받아쓰기 ${ds.length}번 · 평균 ${ds.length ? Math.round(ds.reduce((a, x) => a + x.s, 0) / ds.length) : '-'}점<br>수학 ${ms.length}번 · 평균 ${ms.length ? Math.round(ms.reduce((a, x) => a + x.s, 0) / ms.length) : '-'}점</p></div>`;
  };
  // 받아쓰기
  let DT = null;
  const dLists = () => { const L = JSON.parse(JSON.stringify(D.dict)); const c = (CFG.dictCustom || '').split('\n').map((x) => x.trim()).filter(Boolean); if (c.length) L['우리 반'] = [['보호자가 넣은 급수표', c]]; return L; };
  V.dict = (el) => {
    if (!DT) { const L = dLists(); el.innerHTML = `<div class="card"><div class="row"><button class="mini" data-view="study">‹</button><h2 class="grow" style="margin:0">✏️ 받아쓰기</h2></div><p class="muted">🔊를 누르면 마린이 두 번 읽어 줘요. 듣고 또박또박 써요. 띄어쓰기와 문장부호(. ? !)도 점수에 들어가요.</p>
      ${Object.entries(L).map(([g, ls]) => `<h3>${esc(g)}</h3>${ls.map(([t, w], i) => `<button class="li" data-act="dtGo" data-g="${esc(g)}" data-i="${i}"><span class="e">📝</span><span class="grow"><b>${esc(t)}</b><small>${w.length}문제</small></span><span>›</span></button>`).join('')}`).join('')}</div>`; return; }
    if (DT.i >= DT.w.length) { const sc = Math.round(DT.ok / DT.w.length * 100); el.innerHTML = `<div class="card" style="text-align:center"><div style="font-size:60px">${sc >= 90 ? '🏆' : sc >= 60 ? '👏' : '💪'}</div><h2>${sc}점!</h2>${DT.wrong.length ? `<div class="wrong">${DT.wrong.map((w) => `<p><b>${esc(w[0])}</b><br><span class="muted">내 답: ${esc(w[1]) || '(빈칸)'}</span></p>`).join('')}</div>` : '<p>모두 맞았어요!</p>'}<div class="row"><button class="big ghost" data-act="dtEnd">목록</button>${DT.wrong.length ? '<button class="big" data-act="dtRetry">틀린 것 다시</button>' : ''}</div></div>`; return; }
    el.innerHTML = `<div class="card"><div class="row"><button class="mini" data-act="dtEnd">‹</button><b class="grow">${esc(DT.t)}</b><span class="muted">${DT.i + 1}/${DT.w.length}</span></div>
      <button class="say" data-act="dtSay">🔊<small>듣기</small></button><input id="dtIn" class="in big-in" placeholder="여기에 써요" autocomplete="off" autocapitalize="off" spellcheck="false">
      ${DT.show ? `<div class="res ${DT.show.ok ? 'ok' : 'no'}">${DT.show.ok ? '⭕ 정답!' : `❌ 정답: <b>${esc(DT.w[DT.i])}</b>`}</div><button class="big" data-act="dtNext">다음 ▶</button>` : '<button class="big" data-act="dtCheck">확인</button>'}
      <button class="mini" data-act="dtHint" style="margin-top:8px">💡 첫 글자 힌트</button></div>`;
    const i = $('#dtIn'); if (DT.show) { i.value = DT.show.v; i.disabled = true; } else { i.focus(); i.onkeydown = (e) => { if (e.key === 'Enter') ACT.dtCheck(); }; }
  };
  const nrm = (s) => String(s).trim().replace(/\s+/g, ' ');
  ACT.dtGo = (b, d) => { const ls = dLists()[d.g][+d.i]; DT = { t: `${d.g} ${ls[0]}`, w: shuffle(ls[1]).slice(0, 10), i: 0, ok: 0, wrong: [] }; render(); setTimeout(ACT.dtSay, 400); };
  ACT.dtSay = () => { const w = DT.w[DT.i]; speak(w); setTimeout(() => speak(w), Math.max(2200, w.length * 380)); };
  ACT.dtHint = () => toast(`첫 글자는 ‘${DT.w[DT.i][0]}’`);
  ACT.dtCheck = () => { const v = $('#dtIn').value; if (!v.trim()) return toast('먼저 써 봐요'); const ok = nrm(v) === nrm(DT.w[DT.i]); if (ok) { DT.ok++; beep(880, .2); } else { DT.wrong.push([DT.w[DT.i], v]); beep(220, .25); } DT.show = { ok, v }; hush(); render(); };
  ACT.dtNext = () => { DT.show = null; DT.i++; render(); if (DT.i < DT.w.length) setTimeout(ACT.dtSay, 300); else { const sc = Math.round(DT.ok / DT.w.length * 100); LS.set('dictLog', [{ d: today(), s: sc, t: DT.t }, ...LS.get('dictLog', [])].slice(0, 100)); star(sc >= 90 ? 3 : sc >= 60 ? 2 : 1, '받아쓰기 ' + sc + '점'); } };
  ACT.dtRetry = () => { DT = { t: DT.t + ' (다시)', w: DT.wrong.map((x) => x[0]), i: 0, ok: 0, wrong: [] }; render(); setTimeout(ACT.dtSay, 300); };
  ACT.dtEnd = () => { hush(); DT = null; render(); };
  // 수학
  const MT = { '1학년': [['더하기 (10까지)', () => { const a = ri(1, 9), b = ri(1, 10 - a); return [`${a} + ${b}`, a + b]; }], ['빼기 (10까지)', () => { const a = ri(2, 10), b = ri(1, a); return [`${a} − ${b}`, a - b]; }], ['10 만들기', () => { const a = ri(1, 9); return [`${a} + □ = 10`, 10 - a]; }], ['20까지 더하기', () => { const a = ri(5, 9), b = ri(3, 9); return [`${a} + ${b}`, a + b]; }]],
    '2학년': [['두 자리 덧셈', () => { const a = ri(15, 69), b = ri(12, 29); return [`${a} + ${b}`, a + b]; }], ['두 자리 뺄셈', () => { const a = ri(40, 99), b = ri(11, a - 10); return [`${a} − ${b}`, a - b]; }], ['구구단 (2~5단)', () => { const a = ri(2, 5), b = ri(1, 9); return [`${a} × ${b}`, a * b]; }], ['구구단 (6~9단)', () => { const a = ri(6, 9), b = ri(1, 9); return [`${a} × ${b}`, a * b]; }]],
    '3학년': [['세 자리 덧셈', () => { const a = ri(120, 599), b = ri(105, 399); return [`${a} + ${b}`, a + b]; }], ['세 자리 뺄셈', () => { const a = ri(400, 999), b = ri(101, a - 100); return [`${a} − ${b}`, a - b]; }], ['곱셈 (두 자리 × 한 자리)', () => { const a = ri(12, 49), b = ri(2, 9); return [`${a} × ${b}`, a * b]; }], ['나눗셈', () => { const b = ri(2, 9), q = ri(2, 9); return [`${b * q} ÷ ${b}`, q]; }]],
    '4학년': [['곱셈 (세 자리 × 두 자리)', () => { const a = ri(102, 399), b = ri(11, 39); return [`${a} × ${b}`, a * b]; }], ['나눗셈 (몫)', () => { const b = ri(11, 29), q = ri(3, 30); return [`${b * q} ÷ ${b}`, q]; }], ['큰 수 덧셈', () => { const a = ri(1200, 6999), b = ri(1100, 2999); return [`${a} + ${b}`, a + b]; }]] };
  let MQ = null;
  V.math = (el) => {
    if (!MQ) { el.innerHTML = `<div class="card"><div class="row"><button class="mini" data-view="study">‹</button><h2 class="grow" style="margin:0">➕ 수학 놀이</h2></div>${Object.entries(MT).map(([g, L]) => `<h3>${g}</h3><div class="chips">${L.map(([t], i) => `<button data-act="mqGo" data-g="${g}" data-i="${i}">${t}</button>`).join('')}</div>`).join('')}</div>`; return; }
    if (MQ.i >= MQ.n) { const sc = Math.round(MQ.ok / MQ.n * 100), sec = Math.round((Date.now() - MQ.t0) / 1000); el.innerHTML = `<div class="card" style="text-align:center"><div style="font-size:60px">${sc >= 90 ? '🏆' : sc >= 60 ? '👏' : '💪'}</div><h2>${sc}점 · ${sec}초</h2>${MQ.wrong.length ? `<p class="muted">틀린 문제: ${MQ.wrong.map((w) => `${esc(w[0])} = <b>${w[1]}</b>`).join(' · ')}</p>` : '<p>모두 맞았어요!</p>'}<div class="row"><button class="big ghost" data-act="mqEnd">목록</button><button class="big" data-act="mqAgain">한 번 더</button></div></div>`; return; }
    const [q] = MQ.cur;
    el.innerHTML = `<div class="card"><div class="row"><button class="mini" data-act="mqEnd">‹</button><b class="grow">${esc(MQ.t)}</b><span class="muted">${MQ.i + 1}/${MQ.n} · ⭕${MQ.ok}</span></div>
      <div class="mq">${esc(q)} ${q.includes('□') ? '' : '='} <span class="ans">${esc(MQ.v) || '?'}</span></div><div class="res-s">${MQ.fb || ''}</div>
      <div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0, '✔'].map((k) => `<button data-act="mqK" data-k="${k}" class="${k === '✔' ? 'go' : ''}">${k}</button>`).join('')}</div></div>`;
  };
  ACT.mqGo = (b, d) => { const f = MT[d.g][+d.i]; MQ = { t: `${d.g} · ${f[0]}`, f: f[1], n: 10, i: 0, ok: 0, v: '', wrong: [], t0: Date.now(), cur: f[1](), g: d.g, k: +d.i }; render(); };
  ACT.mqAgain = () => ACT.mqGo(null, { g: MQ.g, i: MQ.k });
  ACT.mqEnd = () => { MQ = null; render(); };
  ACT.mqK = (b, d) => { const k = d.k; if (k === '⌫') MQ.v = MQ.v.slice(0, -1); else if (k === '✔') { if (!MQ.v) return; const ok = +MQ.v === MQ.cur[1]; if (ok) { MQ.ok++; beep(880, .15); MQ.fb = '⭕ 맞았어요!'; } else { MQ.wrong.push([MQ.cur[0], MQ.cur[1]]); beep(220, .25); MQ.fb = `❌ 정답은 ${MQ.cur[1]}`; } MQ.i++; MQ.v = ''; MQ.cur = MQ.f();
      if (MQ.i >= MQ.n) { const sc = Math.round(MQ.ok / MQ.n * 100); LS.set('mathLog', [{ d: today(), s: sc, t: MQ.t }, ...LS.get('mathLog', [])].slice(0, 100)); star(sc >= 90 ? 3 : sc >= 60 ? 2 : 1, '수학 ' + sc + '점'); } } else if (MQ.v.length < 7) MQ.v += k; render(); };

  /* ---------- 👪 보호자 ---------- */
  ACT.parent = () => gate(() => { view = 'parent'; render(); });
  V.parent = (el) => {
    const u = me(), L = LS.get('log', []), ac = LS.get('aichat', []);
    el.innerHTML = `<div class="card"><div class="row"><h2 class="grow" style="margin:0">👪 보호자</h2><button class="mini" data-view="home">닫기</button></div>
      <label class="f">아이 이름(별명) — 화면에만 보여요</label><input id="pN" class="in" value="${esc(CFG.name)}" maxlength="12" placeholder="예: 아린">
      <label class="f">하루 사용 시간</label><div class="chips">${[0, 30, 60, 90, 120].map((m) => `<button data-act="pLim" data-m="${m}" class="${CFG.limit === m ? 'on' : ''}">${m ? m + '분' : '제한 없음'}</button>`).join('')}</div><p class="muted" style="font-size:13px">오늘 ${Math.round(used() / 60)}분 사용</p></div>
     <div class="card"><h2>💬 가족 채팅 로그인</h2>${u ? `<p>${esc(u.name)} (${esc(u.email)})로 로그인됨</p><button class="big ghost" data-act="pOut">로그아웃</button>` : `<p class="muted">보호자 이메일로 로그인해요(아이 정보는 별명만). 가족 · 친구 방은 참여 코드를 아는 사람만 들어올 수 있어요.</p>
      <input id="pE" class="in" type="email" placeholder="보호자 이메일" autocomplete="username"><input id="pP" class="in" type="password" placeholder="비밀번호 (6자 이상)" autocomplete="current-password"><input id="pD" class="in" placeholder="채팅에 보일 아이 별명 (처음 가입할 때)" maxlength="12">
      <div class="row"><button class="big" data-act="pIn">로그인</button><button class="big ghost" data-act="pUp">처음 가입</button></div>`}</div>
     <div class="card"><h2>🤖 AI 연결</h2><p class="muted">AI 친구 · 게임 만들기 · 코딩 선생님이 똑똑해져요. 키는 이 기기에만 저장돼요.</p><button class="big ghost" data-act="pAI">${hasAI() ? 'AI 설정 바꾸기' : 'AI 연결하기'}</button></div>
     <div class="card"><h2>🌟 춤 따라 하기 영상 (유튜브)</h2>${CFG.yt.map((y, i) => `<div class="li"><span class="grow"><b>${esc(y.t)}</b><small>${esc(y.url)}</small></span><button class="mini" data-act="ytDel" data-i="${i}">✕</button></div>`).join('')}
      <input id="yT" class="in" placeholder="이름 (예: 좋아하는 노래 챌린지)"><input id="yU" class="in" placeholder="유튜브 링크"><button class="big ghost" data-act="ytAdd">＋ 넣기</button><p class="muted" style="font-size:12.5px">아이에게 맞는 영상인지 보호자가 먼저 확인해 주세요. 관련 영상 추천은 줄여서 보여요.</p></div>
     <div class="card"><h2>✏️ 우리 반 받아쓰기 급수표</h2><textarea id="dC" rows="6" class="in" placeholder="한 줄에 한 문제씩">${esc(CFG.dictCustom)}</textarea><div class="row"><button class="big ghost" data-act="dSave">저장</button>${hasAI() ? '<button class="big ghost" data-act="dPhoto">📷 급수표 사진으로</button>' : ''}</div></div>
     <div class="card"><h2>📊 아이 활동</h2><p>⭐ 별 ${stars()}개 · 코딩 ${LS.get('pz', 0)}/${D.puzzles.length}단계 · 로블록스 ${Object.keys(LS.get('lua', {})).length}/${D.lua.length}강</p><p class="muted">${L.slice(0, 12).map((x) => `${x.d.slice(5)} ${esc(x.why)}`).join(' · ') || '아직 기록이 없어요'}</p>
      <details><summary>🐳 AI 친구와 나눈 이야기 (${ac.length})</summary><div class="log" style="max-height:300px">${ac.map((m) => `<div class="b ${m.r}">${esc(m.t)}</div>`).join('')}</div><button class="big ghost" data-act="aiClear">대화 지우기</button></details></div>
     <div class="card"><h2>📲 앱</h2><button class="big ghost" data-act="install">홈 화면에 설치</button><div style="margin-top:10px">${window.MShare ? MShare.button('marin', COLOR, '📣 마린 소개하기') : ''}</div></div>`;
    $('#pN').onchange = (e) => { CFG.name = e.target.value.trim(); saveCfg(); };
  };
  ACT.pLim = (b, d) => { CFG.limit = +d.m; saveCfg(); render(); };
  ACT.pAI = () => MAI.setup({ color: COLOR, onChange: render });
  ACT.pIn = async () => { try { await MXC.signIn($('#pE').value.trim(), $('#pP').value); toast('로그인했어요'); render(); } catch (e) { toast('이메일 · 비밀번호를 확인해 주세요'); } };
  ACT.pUp = async () => { const n = $('#pD').value.trim(); if (!n) return toast('채팅에 보일 아이 별명을 적어 주세요'); try { await MXC.signUp($('#pE').value.trim(), $('#pP').value, n); toast('가입했어요'); render(); } catch (e) { toast('가입하지 못했어요: ' + (e.code || e.message || e)); } };
  ACT.pOut = async () => { await MXC.signOut(); render(); };
  ACT.ytAdd = () => { const t = $('#yT').value.trim(), u = $('#yU').value.trim(); if (!t || !ytId(u)) return toast('이름과 유튜브 링크를 확인해 주세요'); CFG.yt.push({ t: t.slice(0, 40), url: u }); saveCfg(); render(); };
  ACT.ytDel = (b, d) => { CFG.yt.splice(+d.i, 1); saveCfg(); render(); };
  ACT.dSave = () => { CFG.dictCustom = $('#dC').value; saveCfg(); toast('저장했어요'); };
  ACT.dPhoto = () => { const list = []; MAI.pickImages(list, 2, async () => { if (!list.length) return; toast('사진을 읽는 중…'); try { const t = await MAI.ask('사진 속 받아쓰기 급수표의 문제(낱말 · 문장)만 한 줄에 하나씩 그대로 옮겨 적어 주세요. 번호와 다른 말은 빼요.', { extra: { parts: MAI.toParts(list) } }); $('#dC').value = (($('#dC').value ? $('#dC').value + '\n' : '') + t.replace(/^\s*\d+[.)]\s*/gm, '')).trim(); toast('확인하고 저장을 눌러 주세요'); } catch (e) { toast('읽지 못했어요'); } }); };
  ACT.aiClear = () => { if (!confirm('AI 친구와의 대화를 모두 지울까요?')) return; LS.set('aichat', []); render(); };
  ACT.install = () => { if (window.MInstall) MInstall.open(); else toast('브라우저 메뉴에서 ‘홈 화면에 추가’를 눌러 주세요'); };


  /* ---------- 📤 공유 쉽게 ---------- */
  const APPURL = 'https://maummd.github.io/marin/';
  async function shareAny(o) {
    const files = [];
    try { for (const [src, name] of o.files || []) { const blob = await (await fetch(src)).blob(); files.push(new File([blob], name, { type: blob.type || 'image/png' })); } } catch (e) { }
    try { if (files.length && navigator.canShare && navigator.canShare({ files })) return await navigator.share({ files, title: o.title, text: o.text }); } catch (e) { if (e && e.name === 'AbortError') return; }
    if (files.length && window.IeumAndroid && IeumAndroid.shareFile) { try { const [src, name] = o.files[0]; IeumAndroid.shareFile(name, 'image/png', src.split(',')[1]); return; } catch (e) { } }
    try { if (navigator.share) return await navigator.share({ title: o.title, text: o.text }); } catch (e) { if (e && e.name === 'AbortError') return; }
    if (window.IeumAndroid && IeumAndroid.shareIntro) { try { return IeumAndroid.shareIntro(o.title || '마린', o.text || ''); } catch (e) { } }
    try { await navigator.clipboard.writeText(o.text || ''); toast('복사했어요! 카톡에 붙여 넣어 보내요'); } catch (e) { toast('공유하지 못했어요'); }
    (o.files || []).forEach(([src, name]) => { const a = document.createElement('a'); a.href = src; a.download = name; a.click(); });
  }
  ACT.shareApp = () => { if (window.MShare) { const b = document.createElement('button'); b.dataset.mshare = 'marin'; b.dataset.mcolor = COLOR; b.style.display = 'none'; document.body.appendChild(b); b.click(); b.remove(); } else shareAny({ title: '마린', text: `🐳 아이들 놀이터 마린 — AI 친구 · 동화 · 코딩 · 그림 · 춤 · 받아쓰기 · 수학\n${APPURL}` }); };
  const loadImg = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  function wrap(x, text, maxW) { const out = []; let line = ''; for (const ch of String(text)) { const t = line + ch; if (x.measureText(t).width > maxW && line) { out.push(line); line = ch.trim() ? ch : ''; } else line = t; } if (line) out.push(line); return out; }
  async function card({ title, lines, chars, bg, props }) { // 자랑 · 동화 카드 이미지
    const W = 900, H = 1100, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 640); g.addColorStop(0, (bg || ['', '#DCEBFF', '#9CC8F2'])[1]); g.addColorStop(1, (bg || ['', '#DCEBFF', '#9CC8F2'])[2]); x.fillStyle = g; x.fillRect(0, 0, W, 640);
    x.fillStyle = '#fff'; x.fillRect(0, 640, W, H - 640);
    if (props) { x.font = '72px serif'; x.textAlign = 'center'; [...props].filter((p) => p.trim()).slice(0, 3).forEach((p, i) => x.fillText(p, 150 + i * 300, 120)); }
    const cs = (chars || []).slice(0, 3); for (let i = 0; i < cs.length; i++) { const im = await loadImg(MCHAR.svgURL(cs[i])); if (im) { const sz = cs.length > 2 ? 250 : 300, gap = W / (cs.length + 1); x.drawImage(im, gap * (i + 1) - sz / 2, 600 - sz - 20, sz, sz); } }
    x.fillStyle = '#1D2B3F'; x.textAlign = 'left'; x.font = 'bold 52px "Pretendard Variable",sans-serif'; let y = 720; if (title) { wrap(x, title, 800).slice(0, 2).forEach((l) => { x.fillText(l, 50, y); y += 66; }); y += 6; }
    x.font = '40px "Pretendard Variable",sans-serif'; x.fillStyle = '#33415C'; (lines || []).forEach((t) => wrap(x, t, 800).forEach((l) => { if (y < H - 70) { x.fillText(l, 50, y); y += 56; } }));
    x.fillStyle = '#2B6CB0'; x.font = 'bold 30px "Pretendard Variable",sans-serif'; x.textAlign = 'right'; x.fillText('🐳 마린 · maummd.github.io/marin', W - 40, H - 34);
    return c.toDataURL('image/png');
  }
  ACT.shareStars = async () => { const n = stars(), log = LS.get('log', []).filter((x) => x.d === today()); const src = await card({ title: `${CFG.name || '나'}의 별 ${n}개! ⭐`, lines: [log.length ? '오늘 한 일: ' + log.slice(0, 5).map((x) => x.why).join(' · ') : '마린에서 놀고 공부했어요', `스티커 ${Math.floor(n / 20)}개 모았어요`], chars: ['marin', 'byeol', 'kong'] });
    shareAny({ title: '마린 별 자랑', text: `⭐ ${CFG.name || '내'}가 마린에서 별 ${n}개를 모았어요!\n${APPURL}`, files: [[src, `마린-별자랑-${today()}.png`]] }); };

  /* ---------- 📚 캐릭터 동화 ---------- */
  const hasB = (w) => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return c >= 0 && c % 28 !== 0; };
  const josa = (t) => { MCHAR.CAST.forEach(([, n]) => { if (!hasB(n)) return; t = t.replace(new RegExp(n + '(는|가|와|야|를|랑)(?![가-힣])', 'g'), (m, j) => n + ({ 는: '은', 가: '이', 와: '과', 야: '아', 를: '을', 랑: '이랑' })[j]); }); return t; };
  let SB = null, ST = null;
  const nm = (id) => (MCHAR.CAST.find((c) => c[0] === id) || [])[1] || id;
  V.story = (el) => {
    const C = MCHAR, L = LS.get('stories', []);
    if (ST) { const st = ST.s, pg = st.pages[ST.i], P = C.PLACES[pg.place] || C.PLACES[st.place];
      el.innerHTML = `<div class="card"><div class="row"><button class="mini" data-act="stClose">‹</button><b class="grow">${esc(st.title)}</b><span class="muted">${ST.i + 1}/${st.pages.length}</span></div>
        <div class="scene" style="background:linear-gradient(${P[1]},${P[2]})"><div class="props">${esc(pg.props || P[3])}</div><div class="cs">${(pg.chars || st.cast).slice(0, 3).map((k) => C.svg(k, 110)).join('')}</div></div>
        <p class="stt">${esc(pg.text)}</p>
        <div class="row"><button class="big ghost" data-act="stPrev" ${ST.i ? '' : 'disabled'}>◀</button><button class="big ghost" data-act="stRead">🔊 읽어 줘</button><button class="big" data-act="stNext">${ST.i < st.pages.length - 1 ? '▶' : '🎉 끝'}</button></div>
        <div class="row"><button class="big ghost sm" data-act="stEdit">✏️ 이 쪽 고치기</button><button class="big ghost sm" data-act="stShare">📤 그림책 보내기</button><button class="big ghost sm" data-act="stDel">🗑️</button></div></div>`; return; }
    if (!SB) { el.innerHTML = `<div class="card"><div class="row"><button class="mini" data-view="make">‹</button><h2 class="grow" style="margin:0">📚 캐릭터 동화</h2></div><p class="muted">마린 바다 친구들이 주인공인 그림책을 만들어요. 다 만들면 읽어 주고, 그림책 이미지로 친구에게 보낼 수 있어요.</p><button class="big" data-act="sbNew">＋ 새 동화 만들기</button></div>
      ${L.length ? `<div class="card"><h2>📖 내 책장 ${L.length}</h2><div class="shelf">${L.map((x, i) => `<button data-act="stOpen" data-i="${i}" style="background:linear-gradient(${(C.PLACES[x.place] || C.PLACES.sea)[1]},#fff)">${C.svg(x.cast[0], 56)}<b>${esc(x.title)}</b></button>`).join('')}</div></div>` : ''}`; return; }
    const pickCh = (key, cur) => `<div class="cpick">${C.CAST.map(([k, n, d]) => `<button data-act="sbSet" data-k="${key}" data-v="${k}" class="${cur === k ? 'on' : ''}">${C.svg(k, 52)}<small>${n}</small></button>`).join('')}</div>`;
    el.innerHTML = `<div class="card"><div class="row"><button class="mini" data-act="sbClose">‹</button><h2 class="grow" style="margin:0">✨ 새 동화</h2></div>
      <label class="f">1. 주인공</label>${pickCh('a', SB.a)}<label class="f">2. 함께하는 친구</label>${pickCh('b', SB.b)}
      <label class="f">3. 어디에서?</label><div class="chips">${Object.entries(C.PLACES).map(([k, p]) => `<button data-act="sbSet" data-k="place" data-v="${k}" class="${SB.place === k ? 'on' : ''}">${p[0]}</button>`).join('')}</div>
      <label class="f">4. 어떤 이야기?</label><div class="chips">${C.THEMES.map(([k, t, d]) => `<button data-act="sbSet" data-k="theme" data-v="${k}" class="${SB.theme === k ? 'on' : ''}" title="${esc(d)}">${t}</button>`).join('')}</div>
      <label class="f">5. 내 아이디어 (선택)</label><input id="sbIdea" class="in" maxlength="80" placeholder="예: 마린이 생일 파티를 열어요" value="${esc(SB.idea || '')}">
      <button class="big" data-act="sbMake">${hasAI() ? '🪄 AI랑 동화 만들기' : '🪄 동화 만들기'}</button>${hasAI() ? '' : '<p class="muted" style="font-size:13px">AI를 연결하면 내 아이디어로 새로운 이야기가 나와요.</p>'}</div>`;
  };
  ACT.sbNew = () => { SB = { a: 'marin', b: 'somi', place: 'sea', theme: 'friend' }; render(); };
  ACT.sbClose = () => { SB = null; render(); };
  ACT.sbSet = (b, d) => { SB.idea = ($('#sbIdea') || {}).value || SB.idea; SB[d.k] = d.v; render(); };
  ACT.sbMake = async (b) => {
    SB.idea = clean(($('#sbIdea') || {}).value || '').trim(); const C = MCHAR, A = nm(SB.a), B = nm(SB.b === SB.a ? (SB.a === 'marin' ? 'somi' : 'marin') : SB.b), Pn = C.PLACES[SB.place][0].replace(/^\S+ /, '');
    let st = null;
    if (hasAI()) { b.disabled = true; b.textContent = '🪄 마린이 이야기를 짓는 중… (20초)';
      try { const t = await MAI.ask(`초등 저학년이 읽을 6쪽 그림책을 지어 주세요. 주인공: ${A}(${SB.a}), 친구: ${B}, 장소: ${Pn}, 주제: ${C.THEMES.find((x) => x[0] === SB.theme)[2]}${SB.idea ? ', 아이디어: ' + SB.idea : ''}.
등장 캐릭터는 이 앱의 바다 친구들만 써요: ${C.CAST.map((c) => `${c[1]}(${c[0]}, ${c[2]})`).join(', ')}. 다른 만화 · 영화 캐릭터는 쓰지 마세요.
쪽마다 1~2문장, 쉬운 말, 따뜻한 결말. JSON만: {"title":"제목","pages":[{"text":"","place":"${Object.keys(C.PLACES).join('|')} 중 하나","chars":["캐릭터 id 1~3개"],"props":"어울리는 이모지 1~3개"}]}`, { system: '어린이 그림책 작가예요. 무섭거나 폭력적인 내용 없이, 다정하고 짧게 써요. JSON만.' });
        const j = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)); const ids = C.CAST.map((c) => c[0]);
        const pages = (j.pages || []).slice(0, 8).map((p) => ({ text: clean(String(p.text || '')).slice(0, 160), place: C.PLACES[p.place] ? p.place : SB.place, chars: (p.chars || []).filter((x) => ids.includes(x)).slice(0, 3), props: String(p.props || '').slice(0, 8) })).filter((p) => p.text);
        if (pages.length >= 3) st = { title: clean(String(j.title || `${A}와 ${B}`)).slice(0, 30), pages };
      } catch (e) { toast('AI가 바빠서 마린이 직접 지을게요'); } }
    if (!st) { const fill = (t) => josa(t.replace(/\{A\}/g, A).replace(/\{B\}/g, B).replace(/\{P\}/g, Pn)); const th = C.THEMES.find((x) => x[0] === SB.theme);
      st = { title: josa(`${A}와 ${B}의 ${th[1].replace(/^\S+ /, '')} 이야기`), pages: C.TPL[SB.theme].map((t, i) => ({ text: fill(t), place: SB.place, chars: i === 1 && SB.theme !== 'dream' ? [SB.b] : [SB.a, SB.b] })) }; }
    st.pages.forEach((p) => { if (!p.chars || !p.chars.length) p.chars = [SB.a, SB.b]; p.text = josa(p.text); });
    st = Object.assign(st, { id: 's' + Date.now().toString(36), cast: [SB.a, SB.b], place: SB.place, at: Date.now() });
    LS.set('stories', [st, ...LS.get('stories', [])].slice(0, 20)); star(3, '동화 「' + st.title + '」'); SB = null; ST = { s: st, i: 0 }; render(); scrollTo(0, 0);
  };
  ACT.stOpen = (b, d) => { const s = LS.get('stories', [])[+d.i]; if (s) { ST = { s, i: 0 }; render(); scrollTo(0, 0); } };
  ACT.stClose = () => { hush(); ST = null; render(); };
  ACT.stPrev = () => { hush(); ST.i = Math.max(0, ST.i - 1); render(); };
  ACT.stNext = () => { hush(); if (ST.i < ST.s.pages.length - 1) { ST.i++; render(); if (ST.auto) setTimeout(ACT.stRead, 300); } else { ST.auto = false; toast('끝! 정말 멋진 이야기였어요 👏'); } };
  ACT.stRead = () => { ST.auto = true; speak(ST.s.pages[ST.i].text); };
  ACT.stEdit = () => { const p = ST.s.pages[ST.i], t = prompt('이 쪽 글을 고쳐요', p.text); if (t == null) return; p.text = clean(t).slice(0, 200); const L = LS.get('stories', []), k = L.findIndex((x) => x.id === ST.s.id); if (k >= 0) { L[k] = ST.s; LS.set('stories', L); } render(); };
  ACT.stDel = () => { if (!confirm('이 동화를 지울까요?')) return; LS.set('stories', LS.get('stories', []).filter((x) => x.id !== ST.s.id)); ST = null; render(); };
  ACT.stShare = async (b) => { b.disabled = true; b.textContent = '그림책 만드는 중…'; const s = ST.s, files = [];
    for (let i = 0; i < s.pages.length; i++) { const p = s.pages[i]; files.push([await card({ title: i ? '' : s.title, lines: [`${i + 1}. ${p.text}`], chars: p.chars, bg: MCHAR.PLACES[p.place], props: p.props || MCHAR.PLACES[p.place][3] }), `${s.title}-${i + 1}.png`]); }
    await shareAny({ title: s.title, text: `📚 「${s.title}」 ${CFG.name || '내'}가 만든 그림책이에요!\n\n${s.pages.map((p, i) => `${i + 1}. ${p.text}`).join('\n')}\n\n🐳 마린에서 같이 만들어요 👉 ${APPURL}`, files }); render(); };

  /* ---------- 🤝 친구랑 놀이 ---------- */
  let PF = { n: 0, w: 'all' }, PO = null;
  V.play = (el) => {
    const L = MCHAR.PLAYS.filter((p) => (!PF.n || (PF.n >= p.n[0] && PF.n <= p.n[1])) && (PF.w === 'all' || p.w === PF.w || p.w === 'both'));
    el.innerHTML = `<div class="card"><div class="row"><button class="mini" data-view="home">‹</button><h2 class="grow" style="margin:0">🤝 친구랑 놀이</h2></div>
      <label class="f">몇 명이서?</label><div class="chips">${[[0, '아무나'], [2, '2명'], [3, '3명'], [4, '4명'], [6, '5명 이상']].map(([n, t]) => `<button data-act="pfN" data-n="${n}" class="${PF.n === n ? 'on' : ''}">${t}</button>`).join('')}</div>
      <label class="f">어디서?</label><div class="chips">${[['all', '어디든'], ['in', '🏠 집 안'], ['out', '🌳 밖']].map(([k, t]) => `<button data-act="pfW" data-w="${k}" class="${PF.w === k ? 'on' : ''}">${t}</button>`).join('')}</div>
      <button class="big" data-act="pRand">🎲 오늘의 놀이 뽑기</button>${hasAI() ? '<button class="big ghost" data-act="pAI">🤖 우리 상황에 맞게 추천받기</button>' : ''}</div>
      ${L.map((p) => { const i = MCHAR.PLAYS.indexOf(p), on = PO === i; return `<div class="card play"><button class="li" data-act="pOpen" data-i="${i}" style="background:none;padding:0;margin:0"><span class="e">${p.e}</span><span class="grow"><b>${esc(p.t)}</b><small>${p.n[0]}~${p.n[1]}명 · ${p.w === 'in' ? '집 안' : p.w === 'out' ? '밖' : '어디든'} · ${p.m}분 · 준비물: ${esc(p.need)}</small></span><span>${on ? '▲' : '▼'}</span></button>
        ${on ? `<ol>${p.how.map((h) => `<li>${esc(h)}</li>`).join('')}</ol><div class="row"><button class="big ghost sm" data-act="pShare" data-i="${i}">📤 친구에게 보내기</button><button class="big ghost sm" data-act="pDone" data-i="${i}">⭐ 같이 놀았어요!</button></div>` : ''}</div>`; }).join('')}`;
  };
  ACT.pfN = (b, d) => { PF.n = +d.n; PO = null; render(); };
  ACT.pfW = (b, d) => { PF.w = d.w; PO = null; render(); };
  ACT.pOpen = (b, d) => { PO = PO === +d.i ? null : +d.i; render(); };
  ACT.pRand = () => { const L = MCHAR.PLAYS.filter((p) => (!PF.n || (PF.n >= p.n[0] && PF.n <= p.n[1])) && (PF.w === 'all' || p.w === PF.w || p.w === 'both')); if (!L.length) return toast('조건에 맞는 놀이가 없어요'); PO = MCHAR.PLAYS.indexOf(pick(L)); render(); setTimeout(() => { const e = document.querySelector('.play ol'); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 50); };
  ACT.pDone = (b, d) => star(2, '친구랑 ' + MCHAR.PLAYS[+d.i].t);
  ACT.pShare = async (b, d) => { const p = MCHAR.PLAYS[+d.i], src = await card({ title: `${p.e} 같이 놀자! ${p.t}`, lines: [`${p.n[0]}~${p.n[1]}명 · ${p.m}분 · 준비물: ${p.need}`, ...p.how.map((h, i) => `${i + 1}. ${h}`)], chars: ['kong', 'somi'] });
    shareAny({ title: p.t, text: `🤝 ${p.t} 하고 놀자!\n${p.how.map((h, i) => `${i + 1}. ${h}`).join('\n')}\n\n🐳 마린 ${APPURL}`, files: [[src, `마린-놀이-${p.t}.png`]] }); };
  ACT.pAI = () => { const q = prompt('지금 상황을 알려 줘요 (예: 비 오는 날, 친구 3명, 30분, 거실)'); if (!q) return;
    MAI.panel({ title: '🤖 오늘의 놀이 추천', color: COLOR, intro: '안전하고 재미있는 놀이를 골라 줘요.', build: async () => ({ prompt: `초등학생 아이들이 함께 할 놀이를 3가지 추천해 주세요. 상황: ${clean(q).slice(0, 200)}\n놀이마다: 이름 · 준비물 · 방법 3~4줄 · 안전 한 줄. 화면 없이 몸과 말로 하는 놀이 위주로. 참고 목록: ${MCHAR.PLAYS.map((p) => p.t).join(', ')}`, system: '어린이 놀이 선생님이에요. 위험한 놀이(높은 곳 · 불 · 물가 · 찻길)는 추천하지 않아요. 쉬운 말로 짧게.' }) }); };


  /* ---------- 🍳 요리교실 ---------- */
  let CK = null;
  V.cook = (el) => {
    const R = MCHAR.RECIPES, done = LS.get('cooked', {});
    if (CK) { const r = R[CK.r], st = CK.s;
      el.innerHTML = `<div class="card"><div class="row"><button class="mini" data-act="ckBack">‹</button><b class="grow">${r.e} ${esc(r.t)}</b><span class="muted">${st < 0 ? '준비물' : (st + 1) + '/' + r.steps.length}</span></div>
        ${r.adult ? '<div class="warn">👩‍🍳 칼 · 불 · 뜨거운 건 <b>꼭 보호자와 함께</b> 해요!</div>' : ''}
        ${st < 0 ? `<h3>🧺 준비물</h3><div class="needs">${r.need.map((n, i) => `<label><input type="checkbox" ${CK.chk && CK.chk[i] ? 'checked' : ''} data-act="ckChk" data-i="${i}"> ${esc(n)}</label>`).join('')}</div><p class="muted">💡 ${esc(r.tip)}<br>알레르기가 있는 재료는 빼고 만들어요.</p><button class="big" data-act="ckGo">준비 끝! 시작 ▶</button>`
          : `<div class="ckstep"><div class="n">${st + 1}</div><p>${esc(r.steps[st])}</p></div><div class="row"><button class="big ghost" data-act="ckPrev">◀</button><button class="big ghost" data-act="ckRead">🔊</button><button class="big" data-act="ckNext">${st < r.steps.length - 1 ? '다음 ▶' : '🎉 완성!'}</button></div>`}</div>`; return; }
    el.innerHTML = `<div class="card"><div class="row"><button class="mini" data-view="home">‹</button><h2 class="grow" style="margin:0">🍳 마린 요리교실</h2></div><p class="muted">보호자와 함께 만드는 쉬운 요리예요. 👩‍🍳 표시는 칼이나 불을 써서 꼭 어른이 도와줘야 해요.</p><button class="big ghost" data-view="cookg">🧑‍🍳 요리 게임 하러 가기</button></div>
      <div class="rgrid">${R.map((r, i) => `<button class="rc" data-act="ckOpen" data-i="${i}"><span class="e">${r.e}</span><b>${esc(r.t)}</b><small>${r.min}분 ${r.adult ? '· 👩‍🍳 보호자' : '· 혼자도 OK'}${done[r.t] ? ' · ✅' + done[r.t] : ''}</small></button>`).join('')}</div>`;
  };
  ACT.ckOpen = (b, d) => { CK = { r: +d.i, s: -1, chk: {} }; render(); scrollTo(0, 0); };
  ACT.ckBack = () => { hush(); CK = null; render(); };
  ACT.ckChk = (b, d) => { CK.chk[d.i] = b.checked; };
  ACT.ckGo = () => { CK.s = 0; render(); speak(MCHAR.RECIPES[CK.r].steps[0]); };
  ACT.ckPrev = () => { CK.s = Math.max(-1, CK.s - 1); render(); };
  ACT.ckRead = () => speak(MCHAR.RECIPES[CK.r].steps[CK.s]);
  ACT.ckNext = async () => { const r = MCHAR.RECIPES[CK.r]; if (CK.s < r.steps.length - 1) { CK.s++; render(); speak(r.steps[CK.s]); return; }
    const d = LS.get('cooked', {}); d[r.t] = (d[r.t] || 0) + 1; LS.set('cooked', d); star(3, '요리 ' + r.t); CK = null; render();
    if (confirm(`${r.e} ${r.t} 완성! 친구에게 자랑할까요?`)) { const src = await card({ title: `${r.e} ${CFG.name || '내'}가 만든 ${r.t}!`, lines: ['준비물: ' + r.need.join(', '), ...r.steps.map((x, i) => `${i + 1}. ${x}`)], chars: ['kong', 'marin'], bg: ['', '#FFF1E6', '#FFD6B0'] });
      shareAny({ title: r.t, text: `${r.e} 오늘 ${r.t} 만들었어요!\n준비물: ${r.need.join(', ')}\n${r.steps.map((x, i) => `${i + 1}. ${x}`).join('\n')}\n\n🐳 마린 요리교실 ${APPURL}`, files: [[src, `마린-요리-${r.t}.png`]] }); } };

  /* ---------- 🧑‍🍳 요리 게임 ---------- */
  let CG = null;
  const cgNew = (lv) => { const D = MCHAR.DISHES, d = D[Math.floor(Math.random() * Math.min(D.length, 4 + lv * 2))], extra = Object.keys(MCHAR.ING).filter((x) => !d.seq.includes(x)).sort(() => Math.random() - 0.5).slice(0, 2 + Math.min(lv, 5));
    return { lv, d, got: [], pool: [...new Set(d.seq), ...extra].sort(() => Math.random() - 0.5), who: pick(MCHAR.CAST)[0], miss: 0, t0: Date.now(), score: CG ? CG.score : 0, served: CG ? CG.served : 0 }; };
  V.cookg = (el) => {
    if (!CG) { el.innerHTML = `<div class="card"><div class="row"><button class="mini" data-view="make">‹</button><h2 class="grow" style="margin:0">🧑‍🍳 마린 식당</h2></div><p>바다 친구 손님이 주문해요! 레시피 순서대로 재료를 눌러 접시에 담아요.</p><p class="muted">최고 기록: 손님 ${LS.get('cgBest', 0)}명</p><button class="big" data-act="cgStart">🍽️ 식당 문 열기</button></div>`; return; }
    const d = CG.d, nx = d.seq[CG.got.length];
    el.innerHTML = `<div class="card"><div class="row"><button class="mini" data-act="cgQuit">‹</button><b class="grow">🧑‍🍳 레벨 ${CG.lv + 1}</b><span>😋 ${CG.served}명 · ⭐ ${CG.score}</span></div>
      <div class="order">${MCHAR.svg(CG.who, 76)}<div class="bub"><b>${nm(CG.who)}</b>: “${d.e} ${d.t} 주세요!”<div class="seq">${d.seq.map((x, i) => `<span class="${i < CG.got.length ? 'ok' : i === CG.got.length && CG.lv < 2 ? 'nx' : ''}">${CG.lv >= 3 && i >= CG.got.length ? '❔' : x}</span>`).join('<i>→</i>')}</div></div></div>
      <div class="plate">${CG.got.join(' ') || '<span class="muted">접시가 비었어요</span>'}</div>
      <div class="ings">${CG.pool.map((x) => `<button data-act="cgPick" data-x="${x}"><span>${x}</span><small>${MCHAR.ING[x]}</small></button>`).join('')}</div>
      ${CG.lv >= 3 ? `<p class="muted" style="text-align:center">레벨 4부터는 순서를 기억해서 담아요! (힌트: ${esc(MCHAR.ING[nx] || '')}${hasB(MCHAR.ING[nx] || '') ? '을' : '를'} 찾아요)</p>` : ''}</div>`;
  };
  ACT.cgStart = () => { CG = null; CG = cgNew(0); render(); };
  ACT.cgQuit = () => { CG = null; render(); };
  ACT.cgPick = (b, d) => { const want = CG.d.seq[CG.got.length];
    if (d.x !== want) { CG.miss++; b.classList.add('shake'); setTimeout(() => b.classList.remove('shake'), 400); toast(`앗, 지금은 ${MCHAR.ING[want]} 차례예요`); return; }
    CG.got.push(d.x); if (CG.got.length < CG.d.seq.length) return render();
    const sec = (Date.now() - CG.t0) / 1000, pts = Math.max(1, 3 - CG.miss - (sec > 20 ? 1 : 0)); CG.score += pts; CG.served++;
    fx('😋'); speak(`${nm(CG.who)}: 냠냠, 맛있다! 고마워!`); if (CG.served > LS.get('cgBest', 0)) LS.set('cgBest', CG.served);
    if (CG.served % 3 === 0) { star(2, '요리 게임 손님 ' + CG.served + '명'); toast('🎉 레벨 업!'); }
    const lv = Math.floor(CG.served / 3); setTimeout(() => { CG = cgNew(lv); render(); }, 900); render(); };

  /* ---------- 🎭 인형극 ---------- */
  let PS = null;
  V.puppet = (el) => {
    const C = MCHAR, L = LS.get('shows', []);
    if (PS && PS.play != null) { const sh = PS.sh, ln = sh.lines[PS.play] || ['', ''], P = C.PLACES[sh.place];
      el.innerHTML = `<div class="card"><div class="row"><button class="mini" data-act="psStop">‹</button><b class="grow">🎭 ${esc(sh.t)}</b><span class="muted">${Math.min(PS.play + 1, sh.lines.length)}/${sh.lines.length}</span></div>
        <div class="stage" style="background:linear-gradient(${P[1]},${P[2]})"><div class="curtain l"></div><div class="curtain r"></div><div class="props">${P[3]}</div>${ln[1] ? `<div class="sb"><b>${nm(ln[0])}</b> ${esc(ln[1])}</div>` : ''}
          <div class="pups">${sh.cast.map((k) => `<div class="pup ${ln[0] === k ? 'talk' : ''}" data-act="psPoke" data-k="${k}">${C.svg(k, 96)}<small>${nm(k)}</small></div>`).join('')}</div></div>
        <div class="row"><button class="big ghost" data-act="psPrev">◀</button><button class="big ghost" data-act="psClap">👏 박수</button><button class="big" data-act="psNext">${PS.play < sh.lines.length - 1 ? '다음 대사 ▶' : '🎉 막 내리기'}</button></div>
        <label class="row" style="gap:6px;font-size:14px"><input type="checkbox" data-act="psAuto" ${PS.auto ? 'checked' : ''}> 🔊 대사 자동으로 읽어 주기</label></div>`; return; }
    if (PS) { const sh = PS.sh;
      el.innerHTML = `<div class="card"><div class="row"><button class="mini" data-act="psClose">‹</button><h2 class="grow" style="margin:0">✏️ 대본 쓰기</h2></div>
        <input id="psT" class="in" maxlength="30" value="${esc(sh.t)}" placeholder="공연 제목">
        <label class="f">무대</label><div class="chips">${Object.entries(C.PLACES).map(([k, p]) => `<button data-act="psSet" data-k="place" data-v="${k}" class="${sh.place === k ? 'on' : ''}">${p[0]}</button>`).join('')}</div>
        <label class="f">배우 (최대 3명)</label><div class="cpick">${C.CAST.map(([k, n]) => `<button data-act="psCast" data-v="${k}" class="${sh.cast.includes(k) ? 'on' : ''}">${C.svg(k, 48)}<small>${n}</small></button>`).join('')}</div>
        <label class="f">대사</label>${sh.lines.map(([w, t], i) => `<div class="pline"><select data-i="${i}" class="psW">${sh.cast.map((k) => `<option value="${k}" ${k === w ? 'selected' : ''}>${nm(k)}</option>`).join('')}</select><input class="in psL" data-i="${i}" maxlength="80" value="${esc(t)}"><button class="mini" data-act="psDelL" data-i="${i}">✕</button></div>`).join('')}
        <div class="row"><button class="big ghost sm" data-act="psAddL">＋ 대사 추가</button>${hasAI() ? '<button class="big ghost sm" data-act="psAI">🤖 AI 대본 도우미</button>' : ''}</div>
        <button class="big" data-act="psSave">🎭 저장하고 공연하기</button></div>`; return; }
    el.innerHTML = `<div class="card"><div class="row"><button class="mini" data-view="make">‹</button><h2 class="grow" style="margin:0">🎭 마린 인형극장</h2></div><p class="muted">바다 친구들을 무대에 올려 대사를 쓰고 공연해요. 가족 앞에서 목소리 연기를 해 봐도 좋아요!</p><button class="big" data-act="psNew">＋ 새 대본 쓰기</button></div>
      <div class="card"><h2>📜 추천 대본</h2>${C.SHOWS.map((x, i) => `<button class="li" data-act="psTpl" data-i="${i}"><span class="e">${x.cast.map((k) => C.svg(k, 30)).join('')}</span><span class="grow"><b>${esc(x.t)}</b><small>${C.PLACES[x.place][0]} · 대사 ${x.lines.length}개</small></span>▶</button>`).join('')}</div>
      ${L.length ? `<div class="card"><h2>🎟️ 내 공연 ${L.length}</h2>${L.map((x, i) => `<div class="li"><span class="e">${x.cast.map((k) => C.svg(k, 30)).join('')}</span><span class="grow"><b>${esc(x.t)}</b><small>대사 ${x.lines.length}개</small></span><button class="mini" data-act="psOpen" data-i="${i}">▶</button><button class="mini" data-act="psEdit" data-i="${i}">✏️</button><button class="mini" data-act="psShare" data-i="${i}">📤</button></div>`).join('')}</div>` : ''}`;
  };
  const psSync = () => { if (!PS || PS.play != null) return; const t = $('#psT'); if (t) PS.sh.t = clean(t.value).slice(0, 30); document.querySelectorAll('.psL').forEach((e) => { PS.sh.lines[+e.dataset.i][1] = clean(e.value).slice(0, 80); }); document.querySelectorAll('.psW').forEach((e) => { PS.sh.lines[+e.dataset.i][0] = e.value; }); };
  ACT.psNew = () => { PS = { sh: { id: 'p' + Date.now().toString(36), t: '나의 첫 공연', place: 'sea', cast: ['marin', 'somi'], lines: [['marin', '안녕! 나는 마린이야.'], ['somi', '안녕, 마린아! 오늘 뭐 하고 놀까?']] } }; render(); };
  ACT.psTpl = (b, d) => { const x = JSON.parse(JSON.stringify(MCHAR.SHOWS[+d.i])); x.id = 'p' + Date.now().toString(36); PS = { sh: x, play: 0, auto: true }; render(); setTimeout(psSay, 300); };
  ACT.psOpen = (b, d) => { PS = { sh: LS.get('shows', [])[+d.i], play: 0, auto: true }; render(); setTimeout(psSay, 300); };
  ACT.psEdit = (b, d) => { PS = { sh: LS.get('shows', [])[+d.i] }; render(); };
  ACT.psClose = () => { PS = null; render(); };
  ACT.psSet = (b, d) => { psSync(); PS.sh[d.k] = d.v; render(); };
  ACT.psCast = (b, d) => { psSync(); const c = PS.sh.cast; if (c.includes(d.v)) { if (c.length > 1) c.splice(c.indexOf(d.v), 1); } else if (c.length < 3) c.push(d.v); else return toast('배우는 3명까지예요'); PS.sh.lines.forEach((l) => { if (!c.includes(l[0])) l[0] = c[0]; }); render(); };
  ACT.psAddL = () => { psSync(); const L = PS.sh.lines, c = PS.sh.cast; if (L.length >= 16) return toast('대사는 16개까지예요'); const last = L.length ? c.indexOf(L[L.length - 1][0]) : -1; L.push([c[(last + 1) % c.length], '']); render(); };
  ACT.psDelL = (b, d) => { psSync(); PS.sh.lines.splice(+d.i, 1); render(); };
  ACT.psSave = () => { psSync(); const sh = PS.sh; sh.lines = sh.lines.filter((l) => l[1].trim()); if (!sh.lines.length) return toast('대사를 하나 이상 써요'); const L = LS.get('shows', []).filter((x) => x.id !== sh.id); LS.set('shows', [sh, ...L].slice(0, 20)); star(2, '인형극 대본 「' + sh.t + '」'); PS = { sh, play: 0, auto: true }; render(); setTimeout(psSay, 300); };
  ACT.psAI = async (b) => { psSync(); const sh = PS.sh, q = prompt('어떤 이야기로 할까요? (예: 친구 생일을 깜짝 축하해요)', ''); if (!q) return; b.disabled = true; b.textContent = '🤖 쓰는 중…';
    try { const t = await MAI.ask(`어린이 인형극 대본을 써 주세요. 배우: ${sh.cast.map((k) => `${nm(k)}(${k})`).join(', ')}. 무대: ${MCHAR.PLACES[sh.place][0]}. 이야기: ${clean(q).slice(0, 120)}. 대사 6~10개, 한 대사는 짧게(30자 이내), 다정한 결말. 다른 만화 캐릭터는 쓰지 마세요. JSON만: {"t":"제목","lines":[["캐릭터 id","대사"]]}`, { system: '어린이 인형극 작가예요. 무섭거나 폭력적인 내용 없이 다정하게. JSON만.' });
      const j = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)); const ls = (j.lines || []).filter((l) => sh.cast.includes(l[0]) && l[1]).slice(0, 16).map((l) => [l[0], clean(String(l[1])).slice(0, 80)]);
      if (ls.length >= 3) { sh.lines = ls; if (j.t) sh.t = clean(String(j.t)).slice(0, 30); } else toast('다시 한 번 해 볼까요?'); } catch (e) { toast('AI가 바빠요. 직접 써 볼까요?'); } render(); };
  function psSay() { if (!PS || PS.play == null || !PS.auto) return; const ln = PS.sh.lines[PS.play]; if (ln) speak(ln[1], 0.95); }
  ACT.psAuto = (b) => { PS.auto = b.checked; };
  ACT.psPrev = () => { hush(); PS.play = Math.max(0, PS.play - 1); render(); psSay(); };
  ACT.psNext = () => { hush(); if (PS.play < PS.sh.lines.length - 1) { PS.play++; render(); psSay(); } else { fx('👏'); toast('🎉 공연 끝! 모두 박수~'); star(1, '인형극 공연 「' + PS.sh.t + '」'); PS = null; render(); } };
  ACT.psClap = () => fx('👏');
  ACT.psPoke = (b) => { b.classList.remove('jump'); void b.offsetWidth; b.classList.add('jump'); };
  ACT.psStop = () => { hush(); PS = null; render(); };
  ACT.psShare = async (b, d) => { const sh = LS.get('shows', [])[+d.i], src = await card({ title: `🎭 ${sh.t}`, lines: sh.lines.map(([w, t]) => `${nm(w)}: ${t}`), chars: sh.cast, bg: MCHAR.PLACES[sh.place] });
    shareAny({ title: sh.t, text: `🎭 인형극 「${sh.t}」 대본\n\n${sh.lines.map(([w, t]) => `${nm(w)}: ${t}`).join('\n')}\n\n같이 공연해요! 🐳 마린 ${APPURL}`, files: [[src, `마린-인형극-${sh.t}.png`]] }); };

  /* ---------- 🙈 숨바꼭질 ---------- */
  let HS = null;
  const LVH = [[6, 1, 4], [9, 2, 7], [12, 3, 9], [16, 4, 11], [20, 5, 13]]; // [칸, 숨은 친구, 찾기 기회]
  const hsNew = (lv) => { const [n, k, tries] = LVH[Math.min(lv, LVH.length - 1)], places = Object.keys(MCHAR.HIDE), pl = places[lv % places.length], props = MCHAR.HIDE[pl];
    const spots = Array.from({ length: n }, (_, i) => ({ p: props[Math.floor(Math.random() * props.length)], who: null, open: false })), who = MCHAR.CAST.map((c) => c[0]).sort(() => Math.random() - 0.5).slice(0, k);
    const idx = [...spots.keys()].sort(() => Math.random() - 0.5).slice(0, k); idx.forEach((s, i) => { spots[s].who = who[i]; });
    return { lv, pl, spots, tries, found: 0, k, count: true }; };
  V.hide = (el) => {
    if (!HS) { el.innerHTML = `<div class="card"><div class="row"><button class="mini" data-view="make">‹</button><h2 class="grow" style="margin:0">🙈 숨바꼭질</h2></div><p>바다 친구들이 꼭꼭 숨었어요! 숨은 곳을 눌러 찾아요. 틀리면 “가까워요 / 멀어요” 힌트가 나와요.</p><p class="muted">최고 레벨: ${LS.get('hsBest', 0)}</p><button class="big" data-act="hsStart">🙈 술래 할래요!</button></div>`; return; }
    const P = MCHAR.PLACES[HS.pl] || MCHAR.PLACES.sea, cols = HS.spots.length <= 6 ? 3 : HS.spots.length <= 12 ? 4 : 5;
    if (HS.count) { el.innerHTML = `<div class="card hsc" style="background:linear-gradient(${P[1]},${P[2]})"><div style="font-size:64px">🙈</div><b id="hsN" style="font-size:44px">하나</b><p>친구들이 숨는 중…</p></div>`; return; }
    el.innerHTML = `<div class="card"><div class="row"><button class="mini" data-act="hsQuit">‹</button><b class="grow">🙈 레벨 ${HS.lv + 1} · ${P[0]}</b><span>찾음 ${HS.found}/${HS.k} · 🔍 ${HS.tries}</span></div>
      <div class="hsg" style="grid-template-columns:repeat(${cols},1fr);background:linear-gradient(${P[1]},${P[2]})">${HS.spots.map((s, i) => `<button data-act="hsTap" data-i="${i}" class="${s.open ? (s.who ? 'got' : 'no') : ''}">${s.open ? (s.who ? MCHAR.svg(s.who, 54) : `<span class="hint">${s.h || ''}</span>`) : s.p}</button>`).join('')}</div>
      <p class="muted" style="text-align:center">${HS.msg || '어디 숨었을까? 꼭꼭 숨어라~'}</p></div>`;
  };
  const hsCount = () => { const W = ['하나', '둘', '셋', '넷', '다섯']; let i = 0; speak('하나 둘 셋 넷 다섯, 꼭꼭 숨어라 머리카락 보일라!', 1); const t = setInterval(() => { i++; const e = $('#hsN'); if (!e || !HS) return clearInterval(t); if (i < W.length) e.textContent = W[i]; else { clearInterval(t); e.textContent = '찾는다!'; setTimeout(() => { if (HS) { HS.count = false; render(); } }, 600); } }, 650); };
  ACT.hsStart = () => { HS = hsNew(0); render(); hsCount(); };
  ACT.hsQuit = () => { HS = null; render(); };
  ACT.hsTap = (b, d) => { const s = HS.spots[+d.i]; if (s.open || HS.done) return; s.open = true;
    if (s.who) { HS.found++; HS.msg = `찾았다! ${nm(s.who)}${hasB(nm(s.who)) ? '이' : '가'} 여기 있었네 🎉`; speak(`${nm(s.who)} 찾았다!`, 1); }
    else { HS.tries--; const cols = HS.spots.length <= 6 ? 3 : HS.spots.length <= 12 ? 4 : 5, i = +d.i, dist = Math.min(...HS.spots.map((x, j) => x.who && !x.open ? Math.abs(j % cols - i % cols) + Math.abs(Math.floor(j / cols) - Math.floor(i / cols)) : 99));
      s.h = dist <= 1 ? '🔥' : dist <= 2 ? '♨️' : '❄️'; HS.msg = dist <= 1 ? '🔥 아주 가까워요!' : dist <= 2 ? '♨️ 조금 가까워요' : '❄️ 멀어요~'; }
    if (HS.found === HS.k) { HS.done = true; const lv = HS.lv + 1; if (lv > LS.get('hsBest', 0)) LS.set('hsBest', lv); star(1 + Math.min(HS.lv, 3), '숨바꼭질 레벨 ' + lv); fx('🎉'); render(); setTimeout(() => { if (HS) { HS = hsNew(lv); render(); hsCount(); } }, 1600); return; }
    if (HS.tries <= 0) { HS.done = true; HS.spots.forEach((x) => { if (x.who) x.open = true; }); HS.msg = '앗, 기회를 다 썼어요! 여기 숨어 있었네요. 다시 해 볼까요?'; render(); setTimeout(() => { if (HS) { HS = hsNew(HS.lv); render(); hsCount(); } }, 2600); return; }
    render(); };


  /* ---------- 🧹 심부름 용돈 챌린지 (마음 가계부 연동 · 없으면 이 기기에서) ---------- */
  const E = () => window.MErrand;
  let BL = { on: false, st: null, user: null, loading: false };
  function blLoad(cb) { if (window.MBL) return cb(); const sc = document.createElement('script'); sc.src = 'budget-link.js'; sc.onload = cb; sc.onerror = () => toast('가계부 연결 도구를 불러오지 못했어요'); document.head.appendChild(sc); }
  function blStart() { if (BL.started) return; BL.started = true; blLoad(() => MBL.onAuth((u) => { BL.user = u; if (u) MBL.watch((st) => { BL.st = st; if (view === 'errand') render(); }); else { BL.st = null; if (view === 'errand') render(); } })); }
  if (LS.get('budLink', false)) setTimeout(blStart, 800);
  const errLocal = () => ({ errands: LS.get('errands', []), goal: LS.get('errGoal', { n: 5, bonus: 1000 }), me: LS.get('errMe', { err: {}, errLog: [] }) });
  V.errand = (el) => {
    const X = E(), t = X.today(), linked = LS.get('budLink', false) && BL.user;
    if (LS.get('budLink', false) && !BL.user) blStart();
    const S = linked ? { errands: (BL.st && BL.st.home && BL.st.home.errands) || [], goal: (BL.st && BL.st.home && BL.st.home.errGoal) || null, me: (BL.st && BL.st.me) || {} } : errLocal();
    const L = linked ? X.forKid(S.errands, BL.user.uid) : S.errands, me = S.me, g = S.goal, wc = X.weekCount(me, t);
    const money = linked ? ((BL.st && BL.st.tx) || []).reduce((a, x) => a + (x.k === 'in' ? +x.amt || 0 : x.k === 'out' ? -(+x.amt || 0) : 0), 0) : LS.get('piggy', 0);
    const pend = linked ? [] : X.pending(me).map((p) => ({ p, e: X.findByKey(S.errands, p.k) })).filter((x) => x.e);
    el.innerHTML = `<div class="card" style="background:linear-gradient(180deg,#E8F3FF,#fff)"><div class="row"><button class="mini" data-view="home">‹</button><h2 class="grow" style="margin:0">🧹 심부름 챌린지</h2>${window.MCHAR ? MCHAR.svg('kong', 44) : ''}</div>
      <div class="pig"><span>🐷</span><div><small>${linked ? '가계부 내 용돈' : '내 저금통'}</small><b>${money.toLocaleString()}원</b></div></div>
      ${g && g.n ? `<div class="row"><span class="grow">이번 주 도전 ${wc}/${g.n} ${wc >= g.n ? '🎉 달성!' : ''}</span><small class="muted">달성 보너스 ${(+g.bonus || 0).toLocaleString()}원</small></div><div class="gbar"><i style="width:${Math.min(100, wc / g.n * 100)}%"></i></div>` : ''}
      <p class="muted" style="margin:8px 0 0">🔥 ${X.streak(me)}일 연속 · 이번 주 번 돈 ${X.weekMoney(me, t).toLocaleString()}원 ${X.badges(me).map((b) => `<span title="${b[2]}">${b[1]}</span>`).join('')}</p></div>
      ${pend.length ? `<div class="card"><h2>✋ 보호자 확인 기다리는 중</h2>${pend.map(({ p, e }) => `<div class="li"><span class="e">${e.e}</span><span class="grow"><b>${esc(e.t)}</b><small>${(+e.amt || 0).toLocaleString()}원${p.note ? ' · “' + esc(p.note) + '”' : ''}</small></span><button class="mini" data-act="erOk" data-k="${esc(p.k)}">👍</button><button class="mini" data-act="erNo" data-k="${esc(p.k)}">↩</button></div>`).join('')}<p class="muted" style="font-size:13px">👍 승인은 보호자 확인(곱셈 문제) 뒤에 돼요.</p></div>` : ''}
      <div class="card"><h2>📋 오늘의 심부름</h2>${L.length ? L.map((e) => { const st = X.status(me, e, t); return `<div class="li"><span class="e">${e.e || '🧹'}</span><span class="grow"><b>${esc(e.t)}</b><small>${X.REP[e.rep] || ''} · ${(+e.amt || 0).toLocaleString()}원</small></span>${st === 'open' || st === 'no' ? `<button class="big sm" style="margin:0;width:auto;padding:8px 12px" data-act="erDone" data-id="${esc(e.id)}">${st === 'no' ? '다시 했어요' : '다 했어요!'}</button>` : st === 'done' ? '<small>⏳ 확인 중</small>' : '<b style="color:#2F855A">✅ 받았어요</b>'}</div>`; }).join('') : `<p class="muted">${linked ? '아직 심부름이 없어요. 부모님이 마음 가계부에서 만들어 줘요.' : '아직 심부름이 없어요. 보호자가 아래에서 만들어 줘요.'}</p>`}</div>
      <div class="card"><h2>${linked ? '🔗 마음 가계부와 연결됨' : '👪 보호자'}</h2>
        ${linked ? `<p class="muted">${esc((BL.st && BL.st.home && BL.st.home.name) || '우리 집')} 가계부의 심부름이에요. 부모님이 가계부에서 승인하면 용돈이 기록돼요.</p><button class="big ghost sm" data-act="blOff">연결 끊기</button>`
        : `<div class="row" style="flex-wrap:wrap"><button class="big ghost sm" data-act="erAdd">＋ 심부름 만들기</button><button class="big ghost sm" data-act="erGoal">🏁 주간 목표</button><button class="big ghost sm" data-act="erPig">🐷 저금통 쓰기</button>${S.errands.length ? '<button class="big ghost sm" data-act="erList">📋 목록 고치기</button>' : ''}</div>
           <button class="big" data-act="blOn" style="margin-top:8px">🔗 마음 가계부(마가)와 연결하기</button><p class="muted" style="font-size:12.5px">가계부에서 아이 계정(자녀 역할)으로 가족에 들어간 뒤, 그 이메일로 연결하면 부모님 폰과 심부름 · 용돈이 같이 맞춰져요.</p>`}</div>
      <div class="card"><button class="big ghost" data-act="erShare">📤 이번 주 심부름 자랑하기</button></div>`;
  };
  const erSave = (me) => LS.set('errMe', me);
  ACT.erDone = async (b, d) => { const X = E(), t = X.today(), linked = LS.get('budLink', false) && BL.user, L = linked ? BL.st.home.errands : LS.get('errands', []), e = L.find((x) => x.id === d.id); if (!e) return;
    const note = clean(prompt('어떻게 했는지 한 줄 남겨요 (안 써도 돼요)', '') || '').slice(0, 60), k = X.key(e, t);
    if (linked) { try { await MBL.done({ ...((BL.st.me || {}).err || {}), [k]: { st: 'done', at: Date.now(), d: t, note } }); fx('👏'); toast('부모님께 알렸어요! 가계부에서 승인하면 용돈이 들어와요'); } catch (x) { toast('보내지 못했어요: ' + (x.message || x)); } return; }
    const me = LS.get('errMe', { err: {}, errLog: [] }); me.err[k] = { st: 'done', at: Date.now(), d: t, note }; erSave(me); fx('👏'); toast('보호자에게 확인받아요!'); render(); };
  ACT.erOk = (b, d) => gate(() => { const X = E(), me = LS.get('errMe', { err: {}, errLog: [] }), e = X.findByKey(LS.get('errands', []), d.k); if (!e) return; me.err[d.k] = { ...me.err[d.k], st: 'ok' }; me.errLog = [{ k: d.k, t: e.t, e: e.e, amt: +e.amt || 0, d: X.today() }, ...(me.errLog || [])].slice(0, 80); me.errTotal = (me.errTotal || 0) + 1;
    LS.set('piggy', LS.get('piggy', 0) + (+e.amt || 0)); const g = LS.get('errGoal', { n: 5, bonus: 1000 }), wk = X.weekKey(X.today());
    if (g.n && X.weekCount(me, X.today()) >= g.n && me.errBonus !== wk) { me.errBonus = wk; LS.set('piggy', LS.get('piggy', 0) + (+g.bonus || 0)); toast(`🎉 주간 챌린지 달성! 보너스 ${(+g.bonus || 0).toLocaleString()}원`); }
    erSave(me); star(2, '심부름 ' + e.t); render(); });
  ACT.erNo = (b, d) => gate(() => { const me = LS.get('errMe', { err: {}, errLog: [] }); me.err[d.k] = { ...me.err[d.k], st: 'no' }; erSave(me); render(); });
  ACT.erAdd = () => gate(() => { const P = E().PRESETS, i = prompt('번호를 고르거나 직접 적어요\n' + P.map((p, i) => `${i + 1}. ${p[0]} ${p[1]} (${p[2]}원)`).join('\n'), '1'); if (!i) return; const n = parseInt(i, 10); let e;
    if (n >= 1 && n <= P.length) { const p = P[n - 1]; e = { e: p[0], t: p[1], amt: p[2], rep: p[3] }; } else e = { e: '🧹', t: clean(i).slice(0, 30), amt: parseInt(prompt('용돈 (원)', '300') || '0', 10) || 0, rep: 'once' };
    const r = prompt('얼마나 자주? 1 한 번 · 2 매일 · 3 매주', { once: '1', day: '2', week: '3' }[e.rep]); e.rep = { 1: 'once', 2: 'day', 3: 'week' }[r] || e.rep; e.id = E().newId();
    LS.set('errands', [...LS.get('errands', []), e].slice(-30)); render(); });
  ACT.erList = () => gate(() => { const L = LS.get('errands', []), i = parseInt(prompt('지울 심부름 번호\n' + L.map((e, i) => `${i + 1}. ${e.e} ${e.t} ${e.amt}원`).join('\n')) || '', 10); if (i >= 1 && i <= L.length) { L.splice(i - 1, 1); LS.set('errands', L); render(); } });
  ACT.erGoal = () => gate(() => { const g = LS.get('errGoal', { n: 5, bonus: 1000 }), n = parseInt(prompt('한 주에 몇 번 하면 달성? (0 = 끄기)', g.n) || '', 10); if (isNaN(n)) return; LS.set('errGoal', { n: Math.max(0, Math.min(50, n)), bonus: parseInt(prompt('달성 보너스 (원)', g.bonus) || '0', 10) || 0 }); render(); });
  ACT.erPig = () => gate(() => { const v = parseInt(prompt(`저금통 ${LS.get('piggy', 0).toLocaleString()}원 · 얼마를 꺼내 썼나요? (원)`) || '', 10); if (v > 0) { LS.set('piggy', Math.max(0, LS.get('piggy', 0) - v)); render(); } });
  ACT.blOn = () => gate(() => { const em = prompt('아이의 마음 가계부 이메일 (자녀 계정)'); if (!em) return; const pw = prompt('비밀번호 (이 기기에서만 로그인에 써요)'); if (!pw) return;
    blLoad(async () => { try { await MBL.signIn(em.trim(), pw); LS.set('budLink', true); BL.started = false; blStart(); toast('🔗 연결했어요!'); setTimeout(render, 1200); } catch (x) { toast('로그인하지 못했어요 — 이메일 · 비밀번호를 확인해 주세요'); } }); });
  ACT.blOff = () => gate(async () => { try { await MBL.signOut(); } catch (e) { } LS.set('budLink', false); BL = { on: false, st: null, user: null }; render(); });
  ACT.erShare = async () => { const X = E(), me = LS.get('budLink', false) && BL.st ? BL.st.me || {} : LS.get('errMe', {}), wl = X.weekLog(me, X.today());
    const src = await card({ title: `🧹 ${CFG.name || '나'}의 이번 주 심부름 ${wl.length}번!`, lines: wl.length ? wl.slice(0, 8).map((l) => `${l.e || '✅'} ${l.t}`) : ['이번 주도 도와줄 거예요!'], chars: ['kong', 'marin'], bg: ['', '#E8F3FF', '#B9DAFB'] });
    shareAny({ title: '심부름 챌린지', text: `🧹 ${CFG.name || '내'}가 이번 주 심부름을 ${wl.length}번 했어요!\n🐳 마린 ${APPURL}`, files: [[src, `마린-심부름-${X.today()}.png`]] }); };

  /* ---------- 🎟️ 우리 집 쿠폰함: 별로 쿠폰 사기 · 보호자가 쓰기 처리 ---------- */
  const CPN = [['📺', '만화 30분 더 보기', 30], ['🍦', '아이스크림 하나', 40], ['🎮', '게임 20분', 30], ['🛝', '놀이터 1시간', 25], ['📖', '엄마 아빠가 책 읽어 주기', 15], ['🍕', '저녁 메뉴 내가 고르기', 50], ['🛌', '30분 늦게 자기', 40], ['🤗', '안아 주기 10번', 10]];
  V.coupon = (el) => { const my = LS.get('coupons', []), list = LS.get('cpnShop', CPN);
    el.innerHTML = `<div class="card"><div class="row"><button class="mini" data-view="home">‹</button><h2 class="grow" style="margin:0">🎟️ 우리 집 쿠폰함</h2><b>⭐ ${stars()}</b></div><p class="muted">별을 모아 쿠폰으로 바꿔요. 쓸 때는 보호자에게 보여 주고 확인받아요.</p></div>
      ${my.filter((c) => !c.used).length ? `<div class="card"><h2>🎫 내 쿠폰</h2>${my.map((c, i) => c.used ? '' : `<div class="cpn"><span class="e">${c.e}</span><span class="grow"><b>${esc(c.t)}</b><small>${c.d} 받음</small></span><button class="mini" data-act="cpUse" data-i="${i}">쓰기</button></div>`).join('')}</div>` : ''}
      <div class="card"><h2>🛍️ 쿠폰 가게</h2>${list.map((c, i) => `<div class="li"><span class="e">${c[0]}</span><span class="grow"><b>${esc(c[1])}</b><small>⭐ ${c[2]}</small></span><button class="mini" data-act="cpBuy" data-i="${i}" ${stars() < c[2] ? 'disabled' : ''}>바꾸기</button></div>`).join('')}<button class="big ghost sm" data-act="cpEdit">👪 보호자: 쿠폰 가게 고치기</button></div>
      ${my.some((c) => c.used) ? `<details class="card"><summary>지난 쿠폰 ${my.filter((c) => c.used).length}</summary>${my.filter((c) => c.used).slice(0, 30).map((c) => `<p class="muted" style="margin:4px 0">${c.e} ${esc(c.t)} · ${c.used} 사용</p>`).join('')}</details>` : ''}`; };
  ACT.cpBuy = (b, d) => { const c = LS.get('cpnShop', CPN)[+d.i]; if (!c || stars() < c[2]) return; if (!confirm(`⭐ ${c[2]}개로 「${c[1]}」 쿠폰을 받을까요?`)) return; LS.set('stars', stars() - c[2]); LS.set('coupons', [{ e: c[0], t: c[1], d: today() }, ...LS.get('coupons', [])].slice(0, 60)); fx('🎟️'); render(); };
  ACT.cpUse = (b, d) => gate(() => { const L = LS.get('coupons', []), c = L[+d.i]; if (!c) return; c.used = today(); LS.set('coupons', L); toast(`${c.e} ${c.t} — 즐겁게 써요!`); render(); });
  ACT.cpEdit = () => gate(() => { const L = LS.get('cpnShop', CPN), t = prompt('쿠폰 가게 (한 줄에 하나: 이모지 이름 별개수)\n예: 🍦 아이스크림 40', L.map((c) => `${c[0]} ${c[1]} ${c[2]}`).join('\n')); if (t == null) return;
    const N = t.split(/\n+/).map((l) => { const m = l.trim().match(/^(\S+)\s+(.+?)\s+(\d+)$/); return m ? [m[1], clean(m[2]).slice(0, 30), Math.min(999, +m[3])] : null; }).filter(Boolean); if (N.length) { LS.set('cpnShop', N.slice(0, 20)); render(); } });

  /* ---------- 이벤트 ---------- */
  function stopAll() { hush(); stopCam(); if (DC) DC = null; if (PZ.run) PZ.run = null; }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-view],[data-act]'); if (!b || b.disabled) return; const d = b.dataset;
    if (d.view) { if (view === 'rest') return; if (d.view !== view) { stopAll(); if (d.view === 'lua') LU = null; } view = d.view; render(); scrollTo(0, 0); return; }
    if (d.act && ACT[d.act]) ACT[d.act](b, d);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { hush(); if (DC && DC.iv) { clearInterval(DC.iv); DC.iv = null; } stopCamOnly(); } });
  if (CFG.limit && used() >= CFG.limit * 60) view = 'rest';
  if (window.MXC && MXC.onAuth) MXC.onAuth(() => { if (view === 'chat' || view === 'parent') render(); });
  window.MARINAPP = { render };
  render();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
})();
