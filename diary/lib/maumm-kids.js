/* maumm-kids.js — 🧸 아이 놀이방 (마음 가계부)
 * 블록 쌓기 · 실로폰 · 동화책 (직접 쓴 이야기, 휴대폰 음성으로 읽어 주기)
 * - 인터넷 · 광고 · 외부 링크 없음. 점수와 놀이 시간만 저장해요.
 * - 놀이 시간: 부모님이 정한 하루 분(opt.limit). 이 기기에서 센 시간이 넘으면 게임은 쉬고 동화책만 열려요.
 * MKids.open({name, best, onBest(n), limit, speak(text), stop(), color})
 */
(function () {
  if (window.MKids) return;
  var d = document, O = null, ST = { opt: {}, timer: null, active: false };
  var AD = function () { return ST.opt.mode === 'adult'; }, TX = function (k, a) { return AD() ? a : k; };
  var dayKey = function () { var t = new Date(); return 'mkids-use-' + t.getFullYear() + '-' + (t.getMonth() + 1) + '-' + t.getDate(); };
  var used = function () { try { return +localStorage.getItem(dayKey()) || 0; } catch (e) { return 0; } };
  var addUse = function (s) { try { localStorage.setItem(dayKey(), used() + s); } catch (e) { } };
  var left = function () { var L = +ST.opt.limit || 0; return L ? Math.max(0, L * 60 - used()) : Infinity; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  var CSS = '.mk{position:fixed;inset:0;z-index:9000;background:#FFF8EE;display:flex;flex-direction:column;font-family:inherit;color:#33302B;overscroll-behavior:contain}' +
    '.mk-h{display:flex;align-items:center;gap:10px;padding:max(12px,env(safe-area-inset-top)) 16px 10px}.mk-h b{font-size:20px;flex:1}.mk-x{width:44px;height:44px;border-radius:14px;border:0;background:#fff;font-size:20px;box-shadow:0 1px 3px rgba(0,0,0,.08)}' +
    '.mk-t{font-size:13px;background:#fff;border-radius:99px;padding:6px 10px;color:#6B6358}.mk-b{flex:1;overflow:auto;padding:4px 16px calc(16px + env(safe-area-inset-bottom))}' +
    '.mk-tiles{display:grid;gap:14px;margin-top:8px}.mk-tile{display:flex;align-items:center;gap:16px;border:0;border-radius:22px;padding:20px;text-align:left;font-size:20px;font-weight:700;color:#33302B;box-shadow:0 2px 0 rgba(0,0,0,.05)}' +
    '.mk-tile .e{font-size:44px;line-height:1}.mk-tile small{display:block;font-size:14px;font-weight:400;color:#6B6358;margin-top:4px}.mk-tile[disabled]{opacity:.5}' +
    '.mk-note{background:#fff;border-radius:16px;padding:14px;margin-top:14px;font-size:15px;line-height:1.6}' +
    '.mk-cv{display:block;margin:0 auto;background:#FFFDF8;border-radius:14px;box-shadow:inset 0 0 0 2px #F0E6D6;touch-action:none}' +
    '.mk-row{display:flex;gap:10px;justify-content:center;margin-top:12px}.mk-k{flex:1;max-width:90px;height:64px;border:0;border-radius:18px;background:#fff;font-size:26px;box-shadow:0 2px 0 rgba(0,0,0,.08);-webkit-user-select:none;user-select:none}.mk-k:active{transform:translateY(2px);box-shadow:none}' +
    '.mk-stat{display:flex;justify-content:space-between;align-items:center;font-size:16px;margin:4px 2px 10px}.mk-stat b{font-size:22px}' +
    '.mk-big{display:block;width:100%;height:56px;border:0;border-radius:18px;background:#F4A259;color:#fff;font-size:19px;font-weight:700;margin-top:12px}' +
    '.mk-xy{display:flex;gap:6px;align-items:flex-end;justify-content:center;height:230px;margin-top:10px}.mk-bar{flex:1;border:0;border-radius:12px;color:#fff;font-weight:700;font-size:16px;padding-bottom:10px;display:flex;align-items:flex-end;justify-content:center;box-shadow:0 3px 0 rgba(0,0,0,.12);-webkit-user-select:none;user-select:none}' +
    '.mk-bar.hit{transform:translateY(3px);box-shadow:none;filter:brightness(1.1)}.mk-bar.next{outline:4px solid #33302B;outline-offset:2px;animation:mkp 1s ease-in-out infinite}@keyframes mkp{50%{outline-color:transparent}}' +
    '.mk-songs{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.mk-songs button{border:0;border-radius:99px;background:#fff;padding:10px 14px;font-size:15px}.mk-songs button.on{background:#33302B;color:#fff}' +
    '.mk-page{background:#fff;border-radius:24px;padding:22px 20px;min-height:46vh;display:flex;flex-direction:column;justify-content:center;text-align:center}.mk-scene{font-size:76px;line-height:1.1;margin-bottom:14px}.mk-txt{font-size:21px;line-height:1.7;word-break:keep-all}' +
    '.mk-dots{display:flex;gap:6px;justify-content:center;margin-top:12px}.mk-dots i{width:8px;height:8px;border-radius:9px;background:#E3D8C6}.mk-dots i.on{background:#F4A259;width:20px}' +
    '.mk-books{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:8px}.mk-book{border:0;border-radius:20px;padding:16px 12px;text-align:center;font-size:16px;font-weight:700;color:#33302B;min-height:150px}.mk-book .e{font-size:52px;display:block;margin-bottom:8px}' +
    '.mk-fx{position:absolute;pointer-events:none;font-size:28px;animation:mkf 900ms ease-out forwards}@keyframes mkf{to{transform:translateY(-60px);opacity:0}}' +
    '.mk-q{font-size:17px;font-weight:700;margin:16px 2px 8px}.mk-pick{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.mk-pick button{border:0;border-radius:16px;background:#fff;padding:10px 4px;font-size:13px;display:flex;flex-direction:column;align-items:center;gap:4px;box-shadow:0 1px 0 rgba(0,0,0,.06)}.mk-pick button span{font-size:30px;line-height:1.1}.mk-pick button.on{outline:3px solid #F4A259;background:#FFF4E6}' +
    '.mk-in{width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:12px 14px;border:0;border-radius:14px;background:#fff;margin-top:10px;box-shadow:inset 0 0 0 1.5px #EADFCF}.mk-link{border:0;background:none;color:#B5651D;font:inherit;text-decoration:underline;padding:0}' +
    '@media (prefers-reduced-motion:reduce){.mk-bar.next{animation:none}.mk-fx{display:none}}';

  /* ---------- 소리 (실로폰 · 효과음) ---------- */
  var AC = null;
  function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } } if (AC && AC.state === 'suspended') AC.resume(); return AC; }
  function tone(f, dur, vol, type) {
    var a = ac(); if (!a) return; var t = a.currentTime, o = a.createOscillator(), o2 = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o2.type = 'triangle'; o.frequency.value = f; o2.frequency.value = f * 4;
    var g2 = a.createGain(); g2.gain.value = 0.08; o2.connect(g2); g2.connect(g);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.35, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 1.1));
    o.connect(g); g.connect(a.destination); o.start(t); o2.start(t); o.stop(t + (dur || 1.1)); o2.stop(t + (dur || 1.1));
  }
  var chime = function () { [784, 988, 1175].forEach(function (f, i) { setTimeout(function () { tone(f, .5, .18); }, i * 90); }); };

  /* ---------- 틀 ---------- */
  function shell(title, back) {
    O.innerHTML = '<div class="mk-h">' + (back ? '<button class="mk-x" data-k="back" aria-label="뒤로">‹</button>' : '') + '<b>' + title + '</b><span class="mk-t" id="mkT"></span><button class="mk-x" data-k="close" aria-label="닫기">✕</button></div><div class="mk-b" id="mkB"></div>';
    tick(); return O.querySelector('#mkB');
  }
  function tick() { var e = O && O.querySelector('#mkT'); if (!e) return; var l = left(); e.style.display = l === Infinity ? 'none' : ''; e.textContent = l === Infinity ? '' : '⏰ 남은 놀이 ' + Math.ceil(l / 60) + '분'; }
  function play(on) { ST.active = on; }
  setInterval(function () { if (O && ST.active && !d.hidden) { addUse(5); tick(); if (left() <= 0 && ST.gameStop) { ST.gameStop(); timeUp(); } } }, 5000);
  function timeUp() { var b = shell('오늘 놀이 끝!', true); b.innerHTML = '<div class="mk-page"><div class="mk-scene">🌙</div><div class="mk-txt">오늘 놀이 시간을 다 썼어요.<br>정말 잘 놀았어요! 내일 또 만나요.<br><br>동화책은 계속 볼 수 있어요.</div></div><button class="mk-big" data-k="books">📖 동화책 보러 가기</button>'; }

  function home() {
    if (AD()) return homeAdult();
    stopAll(); var nm = ST.opt.name ? esc(ST.opt.name) + '의 ' : '';
    var b = shell('🧸 ' + nm + '놀이방'), out = left() <= 0;
    b.innerHTML = '<div class="mk-tiles">' +
      '<button class="mk-tile" style="background:#E6EFFC" data-k="blocks"' + (out ? ' disabled' : '') + '><span class="e">🧱</span><span>블록 쌓기<small>떨어지는 블록으로 줄을 꽉 채워요' + (ST.opt.best ? ' · 최고 ' + ST.opt.best + '점' : '') + '</small></span></button>' +
      '<button class="mk-tile" style="background:#FCE6EC" data-k="music"' + (out ? ' disabled' : '') + '><span class="e">🎹</span><span>실로폰<small>도레미 마음대로 · 노래 따라 치기</small></span></button>' +
      '<button class="mk-tile" style="background:#E5F4EA" data-k="books"><span class="e">📖</span><span>동화책<small>그림책 4권 · 읽어 주기</small></span></button>' +
      '<button class="mk-tile" style="background:#F1E9FB" data-k="make"' + (out ? ' disabled' : '') + '><span class="e">🪄</span><span>만들기 공방<small>AI 친구와 동화 · 노래 · 게임 만들기</small></span></button>' +
      '<button class="mk-tile" style="background:#FFF1D6" data-k="shelf"><span class="e">📚</span><span>내 책장<small>내가 만든 것 ' + works().length + '개</small></span></button></div>' +
      (out ? '<div class="mk-note">오늘 놀이 시간을 다 썼어요. 동화책은 볼 수 있어요 🌙</div>' : '') +
      '<div class="mk-note">🙂 눈이 피곤하면 창밖을 보고, 물도 한 모금 마셔요.</div>';
  }

  function homeAdult() {
    stopAll(); var b = shell('🎨 ' + (ST.opt.name ? esc(ST.opt.name) + '님의 ' : '') + 'AI 놀이터');
    b.innerHTML = '<div class="mk-tiles">' +
      '<button class="mk-tile" style="background:#F1E9FB" data-k="make"><span class="e">🪄</span><span>만들기 공방<small>AI와 함께 글 · 시 · 노래 · 게임을 지어요</small></span></button>' +
      '<button class="mk-tile" style="background:#FCE6EC" data-k="music"><span class="e">🎹</span><span>실로폰<small>도레미 마음대로 · 옛 노래 따라 치기</small></span></button>' +
      '<button class="mk-tile" style="background:#E6EFFC" data-k="blocks"><span class="e">🧱</span><span>블록 쌓기<small>줄을 채우며 집중 · 머리 쉬기' + (ST.opt.best ? ' · 최고 ' + ST.opt.best + '점' : '') + '</small></span></button>' +
      '<button class="mk-tile" style="background:#FFF1D6" data-k="shelf"><span class="e">📚</span><span>내 작품함<small>내가 만든 것 ' + works().length + '개</small></span></button></div>' +
      '<div class="mk-note">🙂 잘 만들려고 애쓰지 않아도 괜찮아요. 떠오르는 대로, 즐겁게 해 보세요. 작품은 이 휴대폰에만 저장돼요.</div>';
  }
  /* ---------- 🧱 블록 쌓기 ---------- */
  var SH = [[[1, 1, 1, 1]], [[1, 1], [1, 1]], [[0, 1, 0], [1, 1, 1]], [[1, 0, 0], [1, 1, 1]], [[0, 0, 1], [1, 1, 1]], [[0, 1, 1], [1, 1, 0]], [[1, 1, 0], [0, 1, 1]]];
  var COL = ['#8EC5F2', '#F7D774', '#C7A8EE', '#F4A3A8', '#F6B97A', '#9FD8A6', '#8FD3CF'];
  function blocks() {
    if (left() <= 0) return timeUp();
    var b = shell('🧱 블록 쌓기', true), Wc = 10, Hc = 16;
    var cw = Math.min(innerWidth - 32, 360), cs = Math.floor(Math.min(cw / Wc, (innerHeight - 330) / Hc)), W = cs * Wc, H = cs * Hc;
    b.innerHTML = '<div class="mk-stat"><span>점수 <b id="mkS">0</b></span><span>줄 <b id="mkL">0</b></span><span>다음 <canvas id="mkN" width="' + cs * 3 + '" height="' + cs * 2 + '" style="vertical-align:middle"></canvas></span></div>' +
      '<canvas class="mk-cv" id="mkC" width="' + W + '" height="' + H + '"></canvas>' +
      '<div class="mk-row"><button class="mk-k" data-g="l" aria-label="왼쪽">◀</button><button class="mk-k" data-g="r" aria-label="돌리기">⟳</button><button class="mk-k" data-g="d" aria-label="아래로">▼</button><button class="mk-k" data-g="R" aria-label="오른쪽">▶</button></div>';
    var cv = b.querySelector('#mkC'), x = cv.getContext('2d'), nx = b.querySelector('#mkN').getContext('2d');
    var G = [], i; for (i = 0; i < Hc; i++) G.push(new Array(Wc).fill(0));
    var bag = [], score = 0, lines = 0, P, N, over = false, last = 0, acc = 0, raf = 0;
    var pick = function () { if (!bag.length) bag = [0, 1, 2, 3, 4, 5, 6].sort(function () { return Math.random() - .5; }); var k = bag.pop(); return { k: k, m: SH[k].map(function (r) { return r.slice(); }), x: 0, y: 0 }; };
    var fits = function (m, px, py) { for (var r = 0; r < m.length; r++) for (var c = 0; c < m[r].length; c++) if (m[r][c]) { var X = px + c, Y = py + r; if (X < 0 || X >= Wc || Y >= Hc || (Y >= 0 && G[Y][X])) return false; } return true; };
    var spawn = function () { P = N || pick(); N = pick(); P.x = Math.floor((Wc - P.m[0].length) / 2); P.y = -1; if (!fits(P.m, P.x, P.y + 1)) end(); drawNext(); };
    var rot = function () { var m = P.m[0].map(function (_, c) { return P.m.map(function (r) { return r[c]; }).reverse(); }); for (var k of [0, -1, 1, -2, 2]) if (fits(m, P.x + k, P.y)) { P.m = m; P.x += k; tone(660, .15, .1); return; } };
    var speed = function () { return Math.max(380, 950 - Math.floor(lines / 6) * 90); };
    var lock = function () {
      P.m.forEach(function (r, ri) { r.forEach(function (v, ci) { if (v && P.y + ri >= 0) G[P.y + ri][P.x + ci] = P.k + 1; }); });
      if (P.y < 0) return end();
      var n = 0; for (var r = Hc - 1; r >= 0; r--) if (G[r].every(Boolean)) { G.splice(r, 1); G.unshift(new Array(Wc).fill(0)); n++; r++; }
      if (n) { lines += n; score += [0, 100, 250, 400, 600][n]; chime(); fx(n > 1 ? '🌟' : '✨'); } else tone(330, .12, .08);
      b.querySelector('#mkS').textContent = score; b.querySelector('#mkL').textContent = lines; spawn();
    };
    var step = function () { if (fits(P.m, P.x, P.y + 1)) P.y++; else lock(); };
    var cell = function (g, cx, cy, s, c) { g.fillStyle = c; g.beginPath(); g.roundRect ? g.roundRect(cx * s + 1, cy * s + 1, s - 2, s - 2, s * .22) : g.rect(cx * s + 1, cy * s + 1, s - 2, s - 2); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(cx * s + 4, cy * s + 4, s * .3, s * .18); };
    var draw = function () {
      x.clearRect(0, 0, W, H); x.strokeStyle = '#F3ECE0'; x.lineWidth = 1;
      for (var c = 1; c < Wc; c++) { x.beginPath(); x.moveTo(c * cs + .5, 0); x.lineTo(c * cs + .5, H); x.stroke(); }
      G.forEach(function (r, ri) { r.forEach(function (v, ci) { if (v) cell(x, ci, ri, cs, COL[v - 1]); }); });
      if (P && !over) { var gy = P.y; while (fits(P.m, P.x, gy + 1)) gy++; x.globalAlpha = .18; P.m.forEach(function (r, ri) { r.forEach(function (v, ci) { if (v && gy + ri >= 0) cell(x, P.x + ci, gy + ri, cs, COL[P.k]); }); }); x.globalAlpha = 1;
        P.m.forEach(function (r, ri) { r.forEach(function (v, ci) { if (v && P.y + ri >= 0) cell(x, P.x + ci, P.y + ri, cs, COL[P.k]); }); }); }
    };
    var drawNext = function () { nx.clearRect(0, 0, cs * 3, cs * 2); var s = Math.floor(cs * .7); N.m.forEach(function (r, ri) { r.forEach(function (v, ci) { if (v) cell(nx, ci, ri, s, COL[N.k]); }); }); };
    var fx = function (e) { var f = d.createElement('div'); f.className = 'mk-fx'; f.textContent = e; f.style.left = (innerWidth / 2 - 14) + 'px'; f.style.top = (cv.getBoundingClientRect().top + H / 2) + 'px'; O.appendChild(f); setTimeout(function () { f.remove(); }, 950); };
    var loop = function (t) { if (over) return; if (!d.hidden) { acc += t - (last || t); if (acc > speed()) { acc = 0; step(); } draw(); } last = t; raf = requestAnimationFrame(loop); };
    var end = function () {
      over = true; play(false); cancelAnimationFrame(raf); draw(); var best = +ST.opt.best || 0, nb = score > best;
      if (nb) { ST.opt.best = score; try { ST.opt.onBest && ST.opt.onBest(score); } catch (e) { } }
      [523, 659, 784, 1047].forEach(function (f, k) { setTimeout(function () { tone(f, .4, .15); }, k * 120); });
      var m = d.createElement('div'); m.innerHTML = '<div class="mk-note" style="text-align:center;font-size:18px">' + (nb ? '🏆 새 최고 점수! <b>' + score + '점</b>' : '수고했어요! <b>' + score + '점</b> · 최고 ' + best + '점') + '</div><button class="mk-big" data-k="blocks">한 번 더 하기</button>';
      b.appendChild(m);
    };
    var act = function (k) { if (over || !P) return; if (k === 'l' && fits(P.m, P.x - 1, P.y)) P.x--; else if (k === 'R' && fits(P.m, P.x + 1, P.y)) P.x++; else if (k === 'r') rot(); else if (k === 'd') { step(); score += 1; } else if (k === 'D') { while (fits(P.m, P.x, P.y + 1)) { P.y++; score += 2; } lock(); } draw(); };
    var hold = null; b.querySelectorAll('[data-g]').forEach(function (btn) {
      var k = btn.dataset.g; btn.addEventListener('pointerdown', function (e) { e.preventDefault(); ac(); act(k); if (k !== 'r') { clearInterval(hold); hold = setInterval(function () { act(k); }, k === 'd' ? 70 : 140); } });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { btn.addEventListener(ev, function () { clearInterval(hold); }); });
    });
    var sx = 0, sy = 0, moved = false, mx = 0;
    cv.addEventListener('pointerdown', function (e) { sx = mx = e.clientX; sy = e.clientY; moved = false; ac(); });
    cv.addEventListener('pointermove', function (e) { if (e.buttons !== 1 && e.pointerType === 'mouse') return; var dx = e.clientX - mx; if (Math.abs(dx) > cs * .9) { act(dx > 0 ? 'R' : 'l'); mx = e.clientX; moved = true; } });
    cv.addEventListener('pointerup', function (e) { if (e.clientY - sy > cs * 3 && Math.abs(e.clientX - sx) < cs * 2) act('D'); else if (!moved) act('r'); });
    ST.key = function (e) { var m = { ArrowLeft: 'l', ArrowRight: 'R', ArrowUp: 'r', ArrowDown: 'd', ' ': 'D' }[e.key]; if (m) { e.preventDefault(); act(m); } };
    d.addEventListener('keydown', ST.key);
    ST.gameStop = function () { over = true; cancelAnimationFrame(raf); clearInterval(hold); play(false); };
    play(true); spawn(); raf = requestAnimationFrame(loop);
  }

  /* ---------- 🎹 실로폰 ---------- */
  var NOTES = [['도', 523.25, '#F28B82'], ['레', 587.33, '#F6AE63'], ['미', 659.25, '#F2D15C'], ['파', 698.46, '#8FD18F'], ['솔', 783.99, '#6CC3E0'], ['라', 880, '#7FA5EE'], ['시', 987.77, '#B395EA'], ['도', 1046.5, '#F29BC4']];
  // 저작권이 끝난 옛 노래 · 민요 가락만 (계이름 번호 0=도 … 7=높은 도)
  var SONGS = [
    ['반짝반짝 작은 별', [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0, 4, 4, 3, 3, 2, 2, 1, 4, 4, 3, 3, 2, 2, 1, 0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0]],
    ['나비야', [4, 2, 2, 3, 1, 1, 0, 1, 2, 3, 4, 4, 4, 4, 2, 2, 2, 3, 1, 1, 1, 0, 2, 4, 4, 2, 2, 2]],
    ['메리의 어린 양', [2, 1, 0, 1, 2, 2, 2, 1, 1, 1, 2, 4, 4, 2, 1, 0, 1, 2, 2, 2, 2, 1, 1, 2, 1, 0]],
    ['환희의 송가 (베토벤)', [2, 2, 3, 4, 4, 3, 2, 1, 0, 0, 1, 2, 2, 1, 1, 2, 2, 3, 4, 4, 3, 2, 1, 0, 0, 1, 2, 1, 0, 0]]
  ];
  function music() {
    if (left() <= 0) return timeUp();
    var b = shell('🎹 실로폰', true), song = -1, pos = 0;
    var draw = function () {
      b.innerHTML = '<div class="mk-note" style="margin-top:0" id="mkHint">' + (song < 0 ? '마음대로 쳐 보세요! 노래를 고르면 다음에 칠 건반을 알려 줘요.' : '<b>' + SONGS[song][0] + '</b> · 반짝이는 건반을 눌러요 (' + pos + ' / ' + SONGS[song][1].length + ')') + '</div>' +
        '<div class="mk-xy">' + NOTES.map(function (n, k) { return '<button class="mk-bar" data-n="' + k + '" style="background:' + n[2] + ';height:' + (100 - k * 7) + '%">' + n[0] + '</button>'; }).join('') + '</div>' +
        '<div class="mk-songs"><button class="' + (song < 0 ? 'on' : '') + '" data-s="-1">🎶 마음대로</button>' + SONGS.map(function (s, k) { return '<button class="' + (song === k ? 'on' : '') + '" data-s="' + k + '">' + s[0] + '</button>'; }).join('') + '</div>';
      mark();
    };
    var mark = function () { b.querySelectorAll('.mk-bar').forEach(function (e) { e.classList.toggle('next', song >= 0 && +e.dataset.n === SONGS[song][1][pos]); }); };
    b.addEventListener('pointerdown', function (e) {
      var bar = e.target.closest('.mk-bar'); if (bar) { e.preventDefault(); var k = +bar.dataset.n; tone(NOTES[k][1], 1.2, .32); bar.classList.add('hit'); setTimeout(function () { bar.classList.remove('hit'); }, 120);
        if (song >= 0 && k === SONGS[song][1][pos]) { pos++; var h = b.querySelector('#mkHint'); if (pos >= SONGS[song][1].length) { h.innerHTML = '🎉 <b>' + SONGS[song][0] + '</b> 다 쳤어요! 정말 멋져요'; pos = 0; setTimeout(chime, 300); } else h.innerHTML = '<b>' + SONGS[song][0] + '</b> · 반짝이는 건반을 눌러요 (' + pos + ' / ' + SONGS[song][1].length + ')'; mark(); }
        return; }
      var s = e.target.closest('[data-s]'); if (s) { song = +s.dataset.s; pos = 0; draw(); }
    });
    ST.gameStop = function () { play(false); }; play(true); draw();
  }

  /* ---------- 📖 동화책 (마음 가계부에서 직접 쓴 이야기) ---------- */
  var BOOKS = [
    ['다람쥐 토리의 도토리 항아리', '🐿️', '#FCEBD3', [
      ['🌳', '숲속 마을에 다람쥐 토리가 살았어요. 토리는 도토리를 보면 바로바로 먹어 버렸지요.'],
      ['🍂', '어느 날 바람이 차가워졌어요. 할머니 다람쥐가 말했어요. "겨울이 오면 도토리가 하나도 없단다."'],
      ['🏺', '토리는 작은 항아리를 꺼냈어요. "오늘부터 하루에 한 개씩 여기에 모을 거야!"'],
      ['😋', '맛있는 도토리를 보면 꿀꺽 침이 넘어갔어요. 하지만 토리는 꾹 참고 항아리에 쏙 넣었어요.'],
      ['❄️', '눈이 펑펑 내리는 겨울이 왔어요. 토리의 항아리에는 도토리가 가득했지요.'],
      ['🐰', '토리는 배고픈 친구 토끼에게도 도토리를 나눠 주었어요. "모아 두니까 나눌 수도 있구나!"']]],
    ['구름 우체부 몽실이', '☁️', '#E3EEFB', [
      ['☁️', '하늘 우체국에는 구름 우체부 몽실이가 있어요. 몽실이는 바람을 타고 편지를 날라요.'],
      ['✉️', '오늘은 편지가 산더미처럼 많았어요. 몽실이는 혼자서 다 하려고 끙끙댔지요.'],
      ['🌧️', '너무 무거워진 몽실이는 그만 주르륵 비가 되어 버렸어요. 편지가 젖을까 봐 걱정이 됐어요.'],
      ['🌈', '그때 무지개가 다가왔어요. "몽실아, 힘들 땐 도와 달라고 말해도 괜찮아."'],
      ['🕊️', '몽실이는 용기를 내어 말했어요. "도와줄래?" 새들과 바람이 함께 편지를 나눠 들었어요.'],
      ['😊', '편지는 모두 무사히 도착했어요. 몽실이는 생각했어요. "함께하니까 마음도 가벼워지네!"']]],
    ['잠이 안 오는 아기 별', '⭐', '#ECE6F7', [
      ['🌙', '밤하늘 맨 끝에 아기 별 반디가 살았어요. 다른 별들은 모두 쿨쿨 자는데 반디만 말똥말똥했어요.'],
      ['🦉', '부엉이 아저씨가 날아왔어요. "잠이 안 오니? 그럼 아저씨랑 숨쉬기 놀이를 해 볼까?"'],
      ['🌬️', '"코로 천천히 하나, 둘, 셋, 넷 들이마시고… 입으로 후우— 길게 내쉬어 보렴."'],
      ['✨', '반디는 따라 해 보았어요. 숨을 내쉴 때마다 반짝이는 빛이 조금씩 부드러워졌어요.'],
      ['☁️', '몸이 구름처럼 말랑말랑해졌어요. 눈꺼풀이 사르르 무거워졌지요.'],
      ['💤', '"잘 자, 반디야." 아기 별은 포근한 꿈나라로 떠났어요. 너도 같이 후우— 해 볼까?']]],
    ['탁구공 퐁이의 첫 경기', '🏓', '#E2F3EA', [
      ['🏓', '하얀 탁구공 퐁이는 오늘 처음으로 경기에 나가요. 가슴이 콩닥콩닥 뛰었어요.'],
      ['😣', '첫 번째 공! 퐁이는 너무 세게 튀어서 그만 탁구대 밖으로 날아갔어요.'],
      ['😢', '"난 못 하나 봐…" 퐁이가 시무룩해지자 라켓 언니가 말했어요. "실수해도 괜찮아. 다시 해 보자."'],
      ['🎯', '퐁이는 숨을 고르고, 탁구대 가운데를 보며 천천히 통통 튀었어요.'],
      ['👏', '똑딱, 똑딱! 공이 오가는 소리가 신났어요. 구경하던 친구들이 박수를 쳤어요.'],
      ['🏅', '경기가 끝났어요. 이기지는 못했지만 퐁이는 활짝 웃었어요. "다음엔 더 잘할 수 있어!"']]]
  ];
  var canSpeak = function () { return !!(ST.opt.speak || window.speechSynthesis); };
  var say = function (t) { if (ST.opt.speak) return ST.opt.speak(t); if (window.speechSynthesis) { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(t); u.lang = 'ko-KR'; u.rate = .9; speechSynthesis.speak(u); } };
  var hush = function () { try { ST.opt.stop && ST.opt.stop(); } catch (e) { } try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) { } };
  function books() {
    stopAll(); var b = shell('📖 동화책', true);
    b.innerHTML = '<div class="mk-books">' + BOOKS.map(function (k, i) { return '<button class="mk-book" style="background:' + k[2] + '" data-b="' + i + '"><span class="e">' + k[1] + '</span>' + k[0] + '</button>'; }).join('') + '</div>' +
      '<div class="mk-note">이 동화들은 마음 가계부에서 직접 지은 이야기예요. ' + (canSpeak() ? '🔊 누르면 휴대폰 목소리로 읽어 줘요.' : '') + '</div>';
  }
  function read(bi) {
    var B = BOOKS[bi], p = 0, auto = false, b = shell(B[1] + ' ' + B[0], true), at = null;
    var draw = function () {
      var pg = B[3][p];
      b.innerHTML = '<div class="mk-page" style="background:' + B[2] + '"><div class="mk-scene">' + pg[0] + '</div><div class="mk-txt">' + esc(pg[1]) + '</div></div>' +
        '<div class="mk-dots">' + B[3].map(function (_, i) { return '<i class="' + (i === p ? 'on' : '') + '"></i>'; }).join('') + '</div>' +
        '<div class="mk-row"><button class="mk-k" data-p="-1" aria-label="이전 쪽"' + (p ? '' : ' disabled') + '>◀</button>' + (canSpeak() ? '<button class="mk-k" data-p="say" style="max-width:160px;font-size:18px">' + (auto ? '⏸ 멈추기' : '🔊 읽어 주기') + '</button>' : '') + '<button class="mk-k" data-p="1" aria-label="다음 쪽">' + (p < B[3].length - 1 ? '▶' : '🏠') + '</button></div>';
      if (auto) { say(pg[1]); clearTimeout(at); at = setTimeout(function () { if (!auto || !O) return; if (p < B[3].length - 1) { p++; draw(); } else { auto = false; draw(); } }, 1600 + pg[1].length * 170); }
    };
    b.addEventListener('click', function (e) {
      var t = e.target.closest('[data-p]'); if (!t) return; var v = t.dataset.p;
      if (v === 'say') { auto = !auto; if (!auto) { hush(); clearTimeout(at); } draw(); return; }
      if (+v > 0 && p === B[3].length - 1) { auto = false; hush(); return books(); }
      p = Math.max(0, Math.min(B[3].length - 1, p + (+v))); hush(); clearTimeout(at); draw();
    });
    ST.gameStop = function () { auto = false; clearTimeout(at); hush(); };
    draw();
  }

  /* ================= 🪄 만들기 공방 — AI 친구와 동화 · 노래 · 게임 만들기 =================
   * AI가 없어도(키가 없거나 인터넷이 없어도) 모든 만들기가 돼요: 고른 것으로 이 기기 안에서 바로 만들어요.
   * AI에게는 아이가 고른 낱말과 짧은 생각만 보내요. 숫자 여러 자리(전화 · 주소 번지 등)는 지우고 보내요.
   * AI가 돌려주는 건 글 · 계이름 번호 · 정해 둔 목록 안의 그림만 받아요 (코드 · 링크는 버려요). */
  var LSW = function () { return 'mkids-works-' + (ST.opt.app || 'kids'); };
  var works = function () { if (!ST.opt.works && !ST.opt.saveWorks) { try { ST.opt.works = JSON.parse(localStorage.getItem(LSW()) || '[]'); } catch (e) { ST.opt.works = []; } } return (ST.opt.works || []).slice(); };
  var saveWork = function (w) { var L = works().filter(function (x) { return x.id !== w.id; }); L.unshift(w); L = L.slice(0, 24); ST.opt.works = L; try { if (ST.opt.saveWorks) ST.opt.saveWorks(L); else localStorage.setItem(LSW(), JSON.stringify(L)); } catch (e) { } return L; };
  var hasAI = function () { return !!(ST.opt.ai && ST.opt.aiReady && ST.opt.aiReady()); };
  var clean = function (t, n) { return String(t || '').replace(/https?:\/\/\S+/g, '').replace(/\d[\d\s-]{5,}/g, '').replace(/[<>]/g, '').trim().slice(0, n || 60); };
  var KIDSYS = '너는 8살 어린이와 함께 노는 다정한 AI 친구예요. 아주 쉬운 한국어, 짧은 문장, 따뜻한 말투로 써요. ' +
    '무섭거나 다치는 장면, 싸움, 죽음, 연애, 광고, 상표, 실제 사람, 유명 만화 · 영화 캐릭터는 쓰지 않아요 (아이가 말하면 비슷하지만 새로운 친구로 바꿔요). ' +
    '아이의 이름 · 학교 · 주소 · 전화번호를 묻거나 쓰지 않아요. 아이가 슬프거나 힘든 얘기를 하면 "어른에게 꼭 말해 줘"라고 다정하게 말해요. 반드시 JSON 하나만 답해요.';
  var ADSYS = '당신은 마음건강 프로그램에 참여하는 어른 회원과 함께 글 · 노래 · 놀이를 만드는 다정한 창작 친구예요. 존댓말로, 쉽고 담백하게, 따뜻하지만 과장 없이 써요. ' +
    '진단 · 치료 조언 · 상투적인 훈계는 하지 않아요. 상표 · 실제 유명인 · 유명 작품의 문장이나 가사는 쓰지 않고 새로 지어요. 이름 · 주소 · 전화번호 같은 개인정보는 묻거나 쓰지 않아요. ' +
    '죽고 싶다 · 자해 같은 말이 보이면 글 대신 "혼자 견디지 마세요. 자살예방상담 109(24시간), 정신건강 위기상담 1577-0199, 담당 선생님께 꼭 말씀해 주세요"라고 다정하게 써요. 반드시 JSON 하나만 답해요.';
  var CRISIS = /죽고\s*싶|자살|자해|사라지고\s*싶|목숨을|끝내고\s*싶|살기\s*싫/;
  function crisis(t) { if (!CRISIS.test(t || '')) return false; var b = shell('🤝 잠깐만요', true);
    b.innerHTML = '<div class="mk-page"><div class="mk-scene">🤝</div><div class="mk-txt" style="font-size:19px">' + TX('마음이 많이 힘들구나. 혼자 참지 않아도 돼.', '많이 힘드셨군요. 그 마음을 혼자 견디지 않으셔도 돼요.') + '<br><br>' + TX('지금 바로 어른과 이야기할 수 있어요.', '지금 바로 이야기 나눌 수 있어요.') + '</div></div>' +
      '<a class="mk-big" style="display:block;text-align:center;line-height:56px;text-decoration:none" href="tel:109">📞 자살예방상담 109 (24시간)</a><a class="mk-big" style="display:block;text-align:center;line-height:56px;text-decoration:none;background:#6C8EAD" href="tel:15770199">📞 정신건강 위기상담 1577-0199</a>' +
      '<div class="mk-note">' + TX('부모님이나 선생님께 꼭 말해 줘요. 말해 주는 건 용기 있는 일이에요.', '담당 선생님께도 꼭 말씀해 주세요. 위험이 급하면 119에 전화하세요.') + '</div>'; return true; }
  var askJSON = async function (prompt) { var t = await ST.opt.ai(prompt, { system: AD() ? ADSYS : KIDSYS });
 var a = t.indexOf('{'), b = t.lastIndexOf('}'); return JSON.parse(t.slice(a, b + 1)); };
  var josa = function (w, a, b) { var c = String(w).charCodeAt(String(w).length - 1); return w + ((c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28) ? a : b); };
  var busy = function (b, msg) { b.innerHTML = '<div class="mk-page"><div class="mk-scene">🪄</div><div class="mk-txt">' + (msg || 'AI 친구가 만들고 있어요…') + '</div></div>'; };
  var pickGrid = function (items, sel, key) { return '<div class="mk-pick">' + items.map(function (it, i) { return '<button data-' + key + '="' + i + '" class="' + (sel === i ? 'on' : '') + '"><span>' + it[0] + '</span>' + it[1] + '</button>'; }).join('') + '</div>'; };

  function make() {
    if (left() <= 0) return timeUp(); stopAll();
    var b = shell('🪄 만들기 공방', true);
    b.innerHTML = '<div class="mk-tiles">' +
      (AD() ? '<button class="mk-tile" style="background:#E5F4EA" data-k="mkStory"><span class="e">✍️</span><span>나의 글 짓기<small>짧은 이야기 · 시 · 나에게 쓰는 편지</small></span></button>' :
      '<button class="mk-tile" style="background:#E5F4EA" data-k="mkStory"><span class="e">📝</span><span>나만의 동화<small>주인공 · 장소 · 일을 고르면 그림책이 돼요</small></span></button>') +
      '<button class="mk-tile" style="background:#FCE6EC" data-k="mkSong"><span class="e">🎼</span><span>나만의 노래<small>실로폰으로 치면 노래가 돼요 · AI가 이어 만들어요</small></span></button>' +
      '<button class="mk-tile" style="background:#E6EFFC" data-k="mkGame"><span class="e">🕹️</span><span>나만의 게임<small>주인공 · 잡을 것 · 피할 것을 골라 게임을 만들어요</small></span></button></div>' +
      '<div class="mk-note">' + (AD() ? (hasAI() ? '🪄 AI가 함께 지어요. 이름 · 주소 · 전화번호는 적지 말아 주세요.' : 'AI 없이도 만들 수 있어요. <button class="mk-link" data-k="aiSet">AI 연결하기</button>') : hasAI() ? '🪄 AI 친구가 함께 만들어요. 내 이름 · 학교 · 전화번호는 적지 않기로 약속해요!' : '지금은 AI 친구 없이도 만들 수 있어요. <button class="mk-link" data-k="aiSet">부모님: AI 친구 연결하기</button>') + '</div>';
  }

  /* --- 부모님 확인 (곱셈 문제) 뒤에 AI 연결 --- */
  function aiGate() {
    if (AD()) { try { ST.opt.aiSetup && ST.opt.aiSetup(); } catch (e) { } return; }
    var a = 6 + Math.floor(Math.random() * 4), c = 7 + Math.floor(Math.random() * 3), v = prompt('부모님 확인: ' + a + ' × ' + c + ' = ?');
    if (v == null) return; if (+v !== a * c) { alert('답이 달라요. 부모님께 부탁해 주세요.'); return; }
    try { ST.opt.aiSetup && ST.opt.aiSetup(); } catch (e) { }
  }

  /* --- 📝 나만의 동화 --- */
  var HEROES = [['🐰', '토끼'], ['🐻', '곰'], ['🐱', '고양이'], ['🐶', '강아지'], ['🦊', '여우'], ['🐧', '펭귄'], ['🦄', '유니콘'], ['🐢', '거북이'], ['🦖', '공룡'], ['🐝', '꿀벌'], ['🧚', '요정'], ['🤖', '로봇']];
  var PLACES = [['🌲', '숲속'], ['🌊', '바닷속'], ['🚀', '우주'], ['🏰', '성'], ['🏫', '학교'], ['🍰', '과자 나라'], ['🏔️', '눈 덮인 산'], ['🌻', '꽃밭']];
  var PLOTS = [['🤝', '친구를 사귀어요'], ['🧭', '길을 잃었어요'], ['💎', '보물을 찾아요'], ['💪', '무서운 걸 이겨내요'], ['🎂', '생일 파티를 해요'], ['🌠', '소원을 빌어요']];
  function offlineStory(h, nm, pl, pt) {
    var H = nm ? HEROES[h][1] + ' ' + nm : HEROES[h][1], E = HEROES[h][0], P = PLACES[pl][1], PE = PLACES[pl][0];
    var Hg = josa(H, '이', '가'), Hn = josa(H, '은', '는');
    var T = [
      [[PE, P + '에 ' + Hg + ' 살았어요. ' + Hn + ' 혼자 노는 날이 많았어요.'], ['🍃', '어느 날 ' + Hn + ' 저쪽에서 혼자 앉아 있는 친구를 보았어요.'], [E, '가슴이 콩닥콩닥했지만 ' + Hn + ' 용기를 내어 말했어요. "같이 놀래?"'], ['😊', '친구가 활짝 웃었어요. "좋아!"'], ['🎈', '둘은 함께 뛰고, 웃고, 노래했어요. 해가 질 때까지요.'], ['💛', Hn + ' 알았어요. 먼저 다가가면 친구가 생긴다는 걸!']],
      [[PE, P + '에서 신나게 놀던 ' + Hn + ' 문득 주위를 둘러보았어요.'], ['❓', '어, 여기가 어디지? 길을 잃어버렸어요.'], ['😢', '눈물이 나려 했지만 ' + Hn + ' 크게 숨을 쉬었어요. 후우—'], ['🦉', '지나가던 부엉이에게 물었어요. "집에 가는 길을 알려 줄래요?"'], ['🏡', '부엉이가 알려 준 길을 따라가니 저기 우리 집이 보였어요!'], [E, Hn + ' 생각했어요. "모를 땐 물어보면 돼!"']],
      [[PE, P + '에 사는 ' + Hn + ' 낡은 지도 한 장을 주웠어요.'], ['🗺️', '지도에는 반짝이는 별 표시가 있었어요. "보물이다!"'], [E, Hn + ' 언덕을 넘고 시냇물을 건너 별 표시를 찾아갔어요.'], ['📦', '마침내 상자를 열어 보니… 그 안에는 친구들의 웃는 사진이 가득했어요.'], ['🤗', '"가장 소중한 보물은 바로 친구들이구나!"'], ['💎', Hn + ' 상자를 꼭 안고 친구들에게 달려갔어요.']],
      [[PE, P + '에 깜깜한 밤이 왔어요. ' + Hn + ' 어둠이 조금 무서웠어요.'], ['🌑', '바스락! 이상한 소리가 났어요. ' + Hn + ' 이불 속으로 쏙 숨었어요.'], ['🔦', '하지만 손전등을 켜고 살짝 보니… 바람에 흔들리는 나뭇잎이었어요.'], [E, '"뭐야, 너였구나!" ' + Hn + ' 킥킥 웃었어요.'], ['⭐', '하늘을 보니 별들이 반짝반짝 ' + josa(H, '을', '를') + ' 지켜 주고 있었어요.'], ['💪', '"무서울 땐 불을 켜고 확인하면 돼!" ' + Hn + ' 씩씩하게 잠들었어요.']],
      [[PE, '오늘은 ' + H + '의 생일이에요! ' + josa(P, '이', '가') + ' 들썩들썩했어요.'], ['🎂', '친구들이 몰래 케이크를 준비했어요. 쉿, 비밀이에요.'], ['🎉', '"생일 축하해!" 깜짝 놀란 ' + Hn + ' 두 눈이 동그래졌어요.'], [E, Hn + ' 촛불 앞에서 소원을 빌었어요. 후— 하고 불었지요.'], ['🎁', '선물보다 더 좋은 건 친구들의 축하 노래였어요.'], ['💛', '"모두 고마워! 오늘은 최고의 날이야!"']],
      [[PE, P + '의 밤하늘에 별똥별이 지나갔어요. ' + Hn + ' 얼른 두 손을 모았어요.'], ['🌠', '"모두가 행복해지게 해 주세요."'], [E, '다음 날 ' + Hn + ' 소원을 이루려고 작은 일부터 시작했어요.'], ['🌱', '친구의 화분에 물을 주고, 떨어진 쓰레기를 줍고, 먼저 인사했어요.'], ['😊', '그러자 하나둘 웃는 얼굴이 늘어났어요.'], ['✨', Hn + ' 알았어요. 소원은 내가 만들어 가는 거라는 걸!']]];
    var TT = [josa(H, '과', '와') + ' 새 친구', '길을 잃은 ' + H, H + '의 보물찾기', '씩씩한 ' + H, H + '의 생일 파티', H + '의 별똥별 소원'];
    return { title: TT[pt], pages: T[pt] };
  }
  var KINDS = [['📖', '짧은 이야기'], ['🌸', '시'], ['💌', '나에게 편지']];
  var THEMES = [['🍂', '계절의 기억', '바람이 바뀌는 날이면 / 그 계절이 먼저 나를 찾아와요'], ['🏡', '고향', '눈을 감으면 / 낮은 지붕과 골목길이 보여요'], ['🙏', '고마운 사람', '말하지 못한 고마움이 / 마음 한쪽에 따뜻하게 남아 있어요'], ['🌱', '작은 용기', '오늘 내디딘 한 걸음은 / 작지만 분명한 걸음이었어요'],
    ['🎵', '좋아하는 노래', '그 노래가 흐르면 / 나는 잠시 그때로 돌아가요'], ['☕', '평범한 하루', '따뜻한 차 한 잔과 / 아무 일 없는 오후가 고마워요'], ['🌙', '오늘 밤의 마음', '하루를 내려놓는 밤 / 마음도 천천히 숨을 골라요'], ['🌊', '가 보고 싶은 곳', '언젠가 그곳에 서서 / 파도 소리를 오래 듣고 싶어요']];
  var MOODS = [['😊', '기뻐요', '오늘의 기쁨을 / 오래 기억하고 싶어요'], ['😌', '편안해요', '이 편안함을 / 천천히 누려요'], ['🙂', '그저 그래요', '그저 그런 날도 / 소중한 나의 하루예요'], ['😔', '쓸쓸해요', '쓸쓸한 마음도 / 가만히 안아 주어요'], ['😟', '걱정돼요', '걱정은 잠시 내려놓고 / 숨을 한 번 깊이 쉬어요'], ['💪', '힘내고 싶어요', '다시 해 볼 힘이 / 내 안에 조용히 있어요']];
  function offlineWrite(k, th, md, line) {
    var T = THEMES[th], M = MOODS[md], L = line ? '“' + line + '”' : '';
    var nl = function (x) { return x.replace(' / ', '\n'); };
    var mid = L ? [['✍️', L]] : [];
    if (k === 2) return { title: '나에게 — ' + T[1], pages: [['💌', '오늘의 나에게.'], [T[0], nl(T[2])]].concat(mid).concat([[M[0], '요즘 내 마음은 “' + M[1] + '”.\n' + nl(M[2])], ['🌿', '여기까지 와 준 나에게\n고맙다고 말하고 싶어요.\n— 오늘의 내가']]) };
    if (k === 1) return { title: T[1], pages: [[T[0], nl(T[2])]].concat(mid).concat([[M[0], nl(M[2])], ['🌿', '오늘도 여기까지 온 나에게\n수고했다고 말해 주어요.']]) };
    return { title: T[1] + ' 이야기', pages: [[T[0], nl(T[2]).replace('\n', ' ')]].concat(L ? [['✍️', '그때가 떠올라요. ' + L]] : []).concat([[M[0], '지금 나는 ' + M[1].replace(/요$/, '') + '요. ' + nl(M[2]).replace('\n', ' ')], ['🌿', '이야기를 적고 나니 마음이 조금 가벼워졌어요. 오늘도 수고 많았어요.']]) };
  }
  function mkWrite() {
    stopAll(); var b = shell('✍️ 나의 글 짓기', true), k = -1, th = -1, md = -1;
    var keep = function () { return [(b.querySelector('#mkLine') || {}).value || '']; };
    var draw = function (v) {
      b.innerHTML = '<div class="mk-q">1. 무엇을 쓸까요?</div>' + pickGrid(KINDS, k, 'wk').replace('class="mk-pick"', 'class="mk-pick" style="grid-template-columns:repeat(3,1fr)"') +
        '<div class="mk-q">2. 어떤 이야기를 담을까요?</div>' + pickGrid(THEMES, th, 'wt') + '<div class="mk-q">3. 지금 마음은요?</div>' + pickGrid(MOODS, md, 'wm').replace('class="mk-pick"', 'class="mk-pick" style="grid-template-columns:repeat(3,1fr)"') +
        '<div class="mk-q">4. 떠오르는 낱말이나 기억 한 줄 (선택)</div><input class="mk-in" id="mkLine" maxlength="60" placeholder="예: 엄마가 끓여 주던 된장찌개 냄새" value="' + esc(v ? v[0] : '') + '">' +
        '<button class="mk-big" data-go="1">' + (hasAI() ? '🪄 AI와 함께 짓기' : '✍️ 글 짓기') + '</button>';
    };
    b.addEventListener('click', async function (e) {
      var t = e.target.closest('button'); if (!t) return; var v = keep();
      if (t.dataset.wk) { k = +t.dataset.wk; draw(v); return; } if (t.dataset.wt) { th = +t.dataset.wt; draw(v); return; } if (t.dataset.wm) { md = +t.dataset.wm; draw(v); return; }
      if (!t.dataset.go) return;
      if (k < 0 || th < 0 || md < 0) { alert('쓸 것 · 이야기 · 지금 마음을 하나씩 골라 주세요'); return; }
      var raw = v[0]; if (crisis(raw)) return; var line = clean(raw, 60), st = offlineWrite(k, th, md, line);
      if (hasAI()) { busy(b, 'AI와 함께 짓고 있어요…');
        try { var j = await askJSON(['짧은 이야기(4~6쪽, 한 쪽은 1~2문장)', '시(3~5연, 한 연은 2~3줄, 줄바꿈은 \\n)', '나에게 쓰는 편지(4~5단락, 마지막에 "— 오늘의 내가")'][k] + '를 지어 주세요. 담을 이야기: ' + THEMES[th][1] + ', 지금 마음: ' + MOODS[md][1] + (line ? ', 떠오르는 기억: ' + line : '') +
            '. 형식: {"title":"제목","pages":[{"e":"어울리는 이모지 1개","t":"글"}]}');
          var pg = (j.pages || []).slice(0, 8).map(function (x) { return [String(x.e || '🌿').slice(0, 4), clean(x.t, 220)]; }).filter(function (x) { return x[1]; });
          if (pg.some(function (x) { return /109|1577-0199/.test(x[1]); })) { crisis('자해'); return; }
          if (pg.length >= 2) st = { title: clean(j.title, 30) || st.title, pages: pg };
        } catch (err) { alert('AI가 지금 바빠서, 이 휴대폰에서 바로 지었어요.'); } }
      var w = { id: 's' + Date.now().toString(36), type: 'story', title: st.title, e: KINDS[k][0], pages: st.pages, at: Date.now() };
      saveWork(w); readWork(w);
    });
    draw();
  }
  function mkStory() {
    if (AD()) return mkWrite();
    stopAll(); var b = shell('📝 나만의 동화', true), h = -1, pl = -1, pt = -1;
    var draw = function () {
      b.innerHTML = '<div class="mk-q">1. 주인공은 누구예요?</div>' + pickGrid(HEROES, h, 'h') +
        '<input class="mk-in" id="mkNm" maxlength="8" placeholder="주인공 이름 지어 주기 (예: 콩이)">' +
        '<div class="mk-q">2. 어디에서 일어나요?</div>' + pickGrid(PLACES, pl, 'pl') +
        '<div class="mk-q">3. 무슨 일이 생겨요?</div>' + pickGrid(PLOTS, pt, 'pt') +
        (hasAI() ? '<div class="mk-q">4. 더 넣고 싶은 것 (선택)</div><input class="mk-in" id="mkIdea" maxlength="60" placeholder="예: 무지개 사탕이 나왔으면 좋겠어">' : '') +
        '<button class="mk-big" data-go="1">' + (hasAI() ? '🪄 AI 친구야, 동화 만들어 줘!' : '📖 동화 만들기') + '</button>';
    };
    b.addEventListener('click', async function (e) {
      var t = e.target.closest('button'); if (!t) return; var nm0 = (b.querySelector('#mkNm') || {}).value;
      if (t.dataset.h) { h = +t.dataset.h; draw(); b.querySelector('#mkNm').value = nm0 || ''; return; }
      if (t.dataset.pl) { pl = +t.dataset.pl; draw(); b.querySelector('#mkNm').value = nm0 || ''; return; }
      if (t.dataset.pt) { pt = +t.dataset.pt; draw(); b.querySelector('#mkNm').value = nm0 || ''; return; }
      if (t.dataset.go) {
        if (h < 0 || pl < 0 || pt < 0) { alert('주인공 · 장소 · 일어나는 일을 하나씩 골라 주세요'); return; }
        var nm = clean(nm0, 8), idea = clean((b.querySelector('#mkIdea') || {}).value, 60), st = offlineStory(h, nm, pl, pt);
        if (hasAI()) {
          busy(b);
          try {
            var j = await askJSON('어린이가 고른 것으로 6쪽짜리 그림책을 지어 주세요. 주인공: ' + HEROES[h][1] + (nm ? ' (이름: ' + nm + ')' : '') + ', 장소: ' + PLACES[pl][1] + ', 일어나는 일: ' + PLOTS[pt][1] + (idea ? ', 아이의 생각: ' + idea : '') +
              '. 한 쪽은 1~2문장. 마지막 쪽은 따뜻한 깨달음. 형식: {"title":"제목","pages":[{"e":"장면 이모지 1개","t":"글"}]}');
            var pg = (j.pages || []).slice(0, 8).map(function (x) { return [String(x.e || '📖').slice(0, 4), clean(x.t, 140)]; }).filter(function (x) { return x[1]; });
            if (pg.length >= 3) st = { title: clean(j.title, 30) || st.title, pages: pg };
          } catch (err) { alert('AI 친구가 지금 바빠서, 이 기기에서 바로 만들었어요!'); }
        }
        var w = { id: 's' + Date.now().toString(36), type: 'story', title: st.title, e: HEROES[h][0], pages: st.pages, at: Date.now() };
        saveWork(w); readWork(w);
      }
    });
    draw();
  }
  function readWork(w) {
    var p = 0, auto = false, at = null, b = shell((w.e || '📖') + ' ' + esc(w.title), true);
    var draw = function () {
      var pg = w.pages[p];
      b.innerHTML = '<div class="mk-page" style="background:#F6F1FB"><div class="mk-scene">' + esc(pg[0]) + '</div><div class="mk-txt" id="mkPT">' + esc(pg[1]).replace(/\n/g, '<br>') + '</div></div>' +
        '<div class="mk-dots">' + w.pages.map(function (_, i) { return '<i class="' + (i === p ? 'on' : '') + '"></i>'; }).join('') + '</div>' +
        '<div class="mk-row"><button class="mk-k" data-p="-1"' + (p ? '' : ' disabled') + '>◀</button>' + (canSpeak() ? '<button class="mk-k" data-p="say" style="max-width:150px;font-size:18px">' + (auto ? '⏸ 멈추기' : '🔊 읽어 주기') + '</button>' : '') + '<button class="mk-k" data-p="1">' + (p < w.pages.length - 1 ? '▶' : '📚') + '</button></div>' +
        '<div class="mk-row"><button class="mk-k" data-p="edit" style="max-width:none;font-size:16px">✏️ 이 쪽 고치기</button>' + (hasAI() ? '<button class="mk-k" data-p="more" style="max-width:none;font-size:16px">🪄 이어 쓰기</button>' : '') + (ST.opt.share ? '<button class="mk-k" data-p="share" style="max-width:none;font-size:16px">💬 가족에게</button>' : '') + '</div>';
      if (auto) { say(pg[1]); clearTimeout(at); at = setTimeout(function () { if (!auto || !O) return; if (p < w.pages.length - 1) { p++; draw(); } else { auto = false; draw(); } }, 1600 + pg[1].length * 170); }
    };
    b.addEventListener('click', async function (e) {
      var t = e.target.closest('[data-p]'); if (!t) return; var v = t.dataset.p;
      if (v === 'say') { auto = !auto; if (!auto) { hush(); clearTimeout(at); } draw(); return; }
      if (v === 'edit') { var nv = prompt('이 쪽 글을 고쳐요', w.pages[p][1]); if (nv != null && nv.trim()) { w.pages[p][1] = clean(nv, 160); saveWork(w); draw(); } return; }
      if (v === 'share') { try { ST.opt.share('📚 ' + w.title + '\n' + w.pages.map(function (x, i) { return (i + 1) + '. ' + x[1]; }).join('\n')); alert('가족 채팅방에 보냈어요!'); } catch (err) { } return; }
      if (v === 'more') {
        var idea = clean(prompt('다음에 무슨 일이 생기면 좋겠어요? (비워도 돼요)', '') || '', 60); busy(b, 'AI 친구가 이야기를 이어 쓰고 있어요…');
        try { var j = await askJSON('이 그림책 뒤에 2쪽을 이어 써 주세요. 제목: ' + w.title + '. 지금까지: ' + w.pages.map(function (x) { return x[1]; }).join(' / ') + (idea ? '. 아이의 생각: ' + idea : '') + '. 형식: {"pages":[{"e":"이모지","t":"글"}]}');
          (j.pages || []).slice(0, 3).forEach(function (x) { var tt = clean(x.t, 140); if (tt) w.pages.push([String(x.e || '📖').slice(0, 4), tt]); }); w.pages = w.pages.slice(0, 16); saveWork(w); p = Math.min(p + 1, w.pages.length - 1);
        } catch (err) { alert('AI 친구가 지금 바빠요. 조금 뒤에 다시 해 봐요.'); }
        draw(); return;
      }
      if (+v > 0 && p === w.pages.length - 1) { auto = false; hush(); return shelf(); }
      p = Math.max(0, Math.min(w.pages.length - 1, p + (+v))); hush(); clearTimeout(at); draw();
    });
    ST.gameStop = function () { auto = false; clearTimeout(at); hush(); };
    draw();
  }

  /* --- 🎼 나만의 노래 --- */
  function autoMore(seq) { var out = [], c = seq.length ? seq[seq.length - 1] : 0; for (var i = 0; i < 7; i++) { c = Math.max(0, Math.min(7, c + [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)])); out.push(c); } out.push(0); return out; }
  function playSeq(seq, b, done) { var i = 0; var go = function () { if (!O || i >= seq.length) { b.querySelectorAll('.mk-bar').forEach(function (x) { x.classList.remove('hit'); }); return done && done(); } var k = seq[i], bar = b.querySelector('.mk-bar[data-n="' + k + '"]'); tone(NOTES[k][1], .9, .3); if (bar) { bar.classList.add('hit'); setTimeout(function () { bar.classList.remove('hit'); }, 200); } i++; ST.seqT = setTimeout(go, 380); }; go(); }
  function mkSong(w) {
    if (left() <= 0) return timeUp(); stopAll();
    var b = shell('🎼 나만의 노래', true), seq = w ? w.notes.slice() : [], title = w ? w.title : '', lyr = w ? (w.lyrics || '') : '';
    var draw = function () {
      b.innerHTML = '<div class="mk-note" style="margin-top:0">' + (seq.length ? '<b>' + seq.length + '음</b> · ' + seq.map(function (k) { return NOTES[k][0]; }).join(' ') : '건반을 누르면 내 노래가 적혀요 (32음까지)') + (lyr ? '<br>🎤 ' + esc(lyr) : '') + '</div>' +
        '<div class="mk-xy" style="height:190px">' + NOTES.map(function (n, k) { return '<button class="mk-bar" data-n="' + k + '" style="background:' + n[2] + ';height:' + (100 - k * 7) + '%">' + n[0] + '</button>'; }).join('') + '</div>' +
        '<div class="mk-row"><button class="mk-k" data-a="play" style="max-width:none;font-size:16px">▶ 들어 보기</button><button class="mk-k" data-a="undo" style="max-width:none;font-size:16px">↩ 하나 지우기</button><button class="mk-k" data-a="clear" style="max-width:none;font-size:16px">🗑 새로</button></div>' +
        '<div class="mk-row"><button class="mk-k" data-a="more" style="max-width:none;font-size:16px">' + (hasAI() ? TX('🪄 AI야 이어 만들어 줘', '🪄 AI와 이어 만들기') : TX('✨ 이어서 만들어 줘', '✨ 이어서 만들기')) + '</button><button class="mk-k" data-a="save" style="max-width:none;font-size:16px">💾 책장에 넣기</button></div>';
    };
    b.addEventListener('pointerdown', function (e) { var bar = e.target.closest('.mk-bar'); if (!bar) return; e.preventDefault(); var k = +bar.dataset.n; tone(NOTES[k][1], 1, .32); bar.classList.add('hit'); setTimeout(function () { bar.classList.remove('hit'); }, 120); if (seq.length < 32) { seq.push(k); var n = b.querySelector('.mk-note'); n.innerHTML = '<b>' + seq.length + '음</b> · ' + seq.map(function (x) { return NOTES[x][0]; }).join(' ') + (lyr ? '<br>🎤 ' + esc(lyr) : ''); } });
    b.addEventListener('click', async function (e) {
      var t = e.target.closest('[data-a]'); if (!t) return; var a = t.dataset.a;
      if (a === 'play') { clearTimeout(ST.seqT); playSeq(seq, b); }
      else if (a === 'undo') { seq.pop(); draw(); } else if (a === 'clear') { if (!seq.length || confirm('처음부터 다시 만들까요?')) { seq = []; lyr = ''; draw(); } }
      else if (a === 'more') {
        var add = null;
        if (hasAI()) { t.disabled = true; t.textContent = '🪄 만드는 중…';
          try { var j = await askJSON(TX('어린이가', '회원님이') + ' 실로폰으로 만든 가락을 이어 주세요. 계이름 번호 0=도 1=레 2=미 3=파 4=솔 5=라 6=시 7=높은도. 지금 가락: [' + seq.join(',') + ']. 8~12음을 더하고, 마지막은 0이나 7로 끝내요. 이 노래에 어울리는 짧고 귀여운 노랫말 한 줄과 제목도 지어 주세요. 형식: {"title":"","notes":[...],"lyrics":""}');
            add = (j.notes || []).map(Number).filter(function (n) { return n >= 0 && n <= 7 && n % 1 === 0; }).slice(0, 12); if (!title && j.title) title = clean(j.title, 24); if (j.lyrics) lyr = clean(j.lyrics, 60);
          } catch (err) { add = null; } }
        if (!add || !add.length) add = autoMore(seq);
        seq = seq.concat(add).slice(0, 40); draw(); playSeq(seq, b);
      }
      else if (a === 'save') { if (!seq.length) { alert('먼저 건반을 눌러 노래를 만들어요'); return; } var nm = prompt('노래 제목을 지어 주세요', title || '나의 첫 노래'); if (nm == null) return; title = clean(nm, 24) || '나의 노래';
        var ww = saveWork({ id: (w && w.id) || 'm' + Date.now().toString(36), type: 'song', title: title, e: '🎵', notes: seq, lyrics: lyr, at: Date.now() }); w = ww[0]; alert('📚 책장에 넣었어요!'); }
    });
    ST.gameStop = function () { clearTimeout(ST.seqT); play(false); }; play(true); draw();
  }

  /* --- 🕹️ 나만의 게임 (잡기 게임) --- */
  var G_HERO = [['🐱', '고양이'], ['🐶', '강아지'], ['🐻', '곰'], ['🐧', '펭귄'], ['🦖', '공룡'], ['🤖', '로봇'], ['🐰', '토끼'], ['🧚', '요정']];
  var G_GOOD = [['🍎', '사과'], ['⭐', '별'], ['🐟', '물고기'], ['🍩', '도넛'], ['💎', '보석'], ['🎈', '풍선'], ['🍓', '딸기'], ['🥕', '당근']];
  var G_BAD = [['🌧️', '비구름'], ['🪨', '돌멩이'], ['👾', '외계인'], ['🌵', '선인장'], ['🧊', '얼음'], ['🐝', '벌']];
  var G_BG = ['#E6F4FF', '#FFF1D6', '#EAF7E5', '#F6E9FB', '#FFE6E6', '#1F2A44'];
  var G_SP = [['🐢', '느리게'], ['🚲', '보통'], ['🚀', '빠르게']];
  function mkGame() {
    if (left() <= 0) return timeUp(); stopAll();
    var b = shell('🕹️ 나만의 게임', true), c = { h: -1, g: -1, x: -1, bg: 0, sp: 0 };
    var draw = function () {
      b.innerHTML = (hasAI() ? '<div class="mk-q">🪄 말로 설명해도 돼요</div><div style="display:flex;gap:8px"><input class="mk-in" id="mkGi" maxlength="60" placeholder="예: 고양이가 물고기를 잡고 비구름은 피해요" style="flex:1;margin:0"><button class="mk-k" data-ai="1" style="max-width:80px;font-size:16px">만들기</button></div>' : '') +
        '<div class="mk-q">1. 주인공</div>' + pickGrid(G_HERO, c.h, 'gh') + '<div class="mk-q">2. 잡을 것</div>' + pickGrid(G_GOOD, c.g, 'gg') +
        '<div class="mk-q">3. 피할 것</div>' + pickGrid(G_BAD, c.x, 'gx') +
        '<div class="mk-q">4. 배경색</div><div class="mk-pick">' + G_BG.map(function (x, i) { return '<button data-gb="' + i + '" class="' + (c.bg === i ? 'on' : '') + '" style="background:' + x + ';min-height:44px"></button>'; }).join('') + '</div>' +
        '<div class="mk-q">5. 빠르기</div>' + pickGrid(G_SP, c.sp, 'gs') + '<button class="mk-big" data-go="1">▶ 내 게임 만들기</button>';
    };
    b.addEventListener('click', async function (e) {
      var t = e.target.closest('button'); if (!t) return; var dd = t.dataset;
      if (dd.gh) c.h = +dd.gh; else if (dd.gg) c.g = +dd.gg; else if (dd.gx) c.x = +dd.gx; else if (dd.gb) c.bg = +dd.gb; else if (dd.gs) c.sp = +dd.gs;
      else if (dd.ai) { var idea = clean(b.querySelector('#mkGi').value, 60); if (!idea) return; t.disabled = true; t.textContent = '…';
        try { var lst = function (L) { return L.map(function (x, i) { return i + ':' + x[1]; }).join(', '); };
          var j = await askJSON(TX('아이가', '회원님이') + ' 만들고 싶은 잡기 게임: "' + idea + '". 아래 목록에서 번호만 골라 주세요. 주인공[' + lst(G_HERO) + '] 잡을것[' + lst(G_GOOD) + '] 피할것[' + lst(G_BAD) + '] 배경[0:하늘,1:노랑,2:풀밭,3:보라,4:분홍,5:밤] 빠르기[0:느리게,1:보통,2:빠르게]. 게임 이름도 지어 주세요. 형식: {"title":"","h":0,"g":0,"x":0,"bg":0,"sp":0}');
          var ok = function (v, L) { v = +v; return v >= 0 && v < L && v % 1 === 0 ? v : 0; };
          c = { h: ok(j.h, G_HERO.length), g: ok(j.g, G_GOOD.length), x: ok(j.x, G_BAD.length), bg: ok(j.bg, G_BG.length), sp: ok(j.sp, 3), title: clean(j.title, 24) };
        } catch (err) { alert('AI 친구가 지금 바빠요. 아래에서 골라 주세요!'); } }
      else if (dd.go) { if (c.h < 0 || c.g < 0 || c.x < 0) { alert('주인공 · 잡을 것 · 피할 것을 골라 주세요'); return; }
        var nm = c.title || G_HERO[c.h][1] + '의 ' + G_GOOD[c.g][1] + ' 잡기';
        var w = saveWork({ id: 'g' + Date.now().toString(36), type: 'game', title: nm, e: G_HERO[c.h][0], cfg: { h: c.h, g: c.g, x: c.x, bg: c.bg, sp: c.sp }, best: 0, at: Date.now() })[0];
        return playGame(w); }
      else return;
      draw();
    });
    draw();
  }
  function playGame(w) {
    if (left() <= 0) return timeUp(); stopAll();
    var cf = w.cfg, b = shell(esc(w.e + ' ' + w.title), true), W = Math.min(innerWidth - 32, 380), H = Math.min(innerHeight - 260, 520), dark = cf.bg === 5;
    b.innerHTML = '<div class="mk-stat"><span>⭐ <b id="gS">0</b></span><span id="gL">❤️❤️❤️</span><span>⏱ <b id="gT">45</b></span></div><canvas class="mk-cv" id="gC" width="' + W + '" height="' + H + '" style="background:' + G_BG[cf.bg] + '"></canvas>' +
      '<div class="mk-row"><button class="mk-k" data-gm="-1">◀</button><button class="mk-k" data-gm="1">▶</button></div>';
    var cv = b.querySelector('#gC'), x = cv.getContext('2d'), hx = W / 2, items = [], sc = 0, lives = 3, t0 = performance.now(), last = 0, spawnT = 0, raf = 0, over = false, mv = 0;
    var spd = [1.6, 2.4, 3.3][cf.sp], gap = [900, 700, 520][cf.sp], fs = Math.round(W / 9);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    var loop = function (t) {
      if (over) return; var dt = Math.min(50, t - (last || t)); last = t; if (d.hidden) { raf = requestAnimationFrame(loop); return; }
      hx = Math.max(fs / 2, Math.min(W - fs / 2, hx + mv * dt * .35)); spawnT += dt;
      if (spawnT > gap) { spawnT = 0; items.push({ x: fs / 2 + Math.random() * (W - fs), y: -fs, g: Math.random() < .68, v: spd * (0.8 + Math.random() * .5) }); }
      x.clearRect(0, 0, W, H); x.font = fs + 'px serif';
      items.forEach(function (it) { it.y += it.v * dt / 16; x.fillText(it.g ? G_GOOD[cf.g][0] : G_BAD[cf.x][0], it.x, it.y); });
      var hy = H - fs * .8; x.font = Math.round(fs * 1.25) + 'px serif'; x.fillText(G_HERO[cf.h][0], hx, hy);
      items = items.filter(function (it) {
        if (Math.abs(it.x - hx) < fs * .8 && Math.abs(it.y - hy) < fs * .8) { if (it.g) { sc++; tone(880 + (sc % 5) * 60, .2, .15); } else { lives--; tone(196, .35, .2); b.querySelector('#gL').textContent = '❤️'.repeat(Math.max(0, lives)) + '🤍'.repeat(3 - Math.max(0, lives)); } b.querySelector('#gS').textContent = sc; return false; }
        return it.y < H + fs;
      });
      var tl = Math.max(0, 45 - Math.floor((t - t0) / 1000)); b.querySelector('#gT').textContent = tl;
      if (lives <= 0 || tl <= 0) return end();
      raf = requestAnimationFrame(loop);
    };
    var end = function () {
      over = true; cancelAnimationFrame(raf); play(false); var nb = sc > (w.best || 0); if (nb) { w.best = sc; saveWork(w); }
      x.fillStyle = dark ? '#fff' : '#33302B'; x.font = 'bold 26px sans-serif'; x.fillText(nb ? '🏆 새 최고 ' + sc + '점!' : sc + '점 · 최고 ' + (w.best || 0), W / 2, H / 2); chime();
      var m = d.createElement('div'); m.innerHTML = '<button class="mk-big" data-again="1">한 번 더</button>'; b.appendChild(m);
      m.querySelector('[data-again]').onclick = function () { playGame(w); };
    };
    b.querySelectorAll('[data-gm]').forEach(function (bt) { var v = +bt.dataset.gm; bt.addEventListener('pointerdown', function (e) { e.preventDefault(); mv = v; ac(); }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { bt.addEventListener(ev, function () { mv = 0; }); }); });
    cv.addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse' || e.buttons) { var r = cv.getBoundingClientRect(); hx = (e.clientX - r.left) * W / r.width; } });
    cv.addEventListener('pointerdown', function (e) { var r = cv.getBoundingClientRect(); hx = (e.clientX - r.left) * W / r.width; ac(); });
    ST.key = function (e) { if (e.key === 'ArrowLeft') mv = -1; else if (e.key === 'ArrowRight') mv = 1; }; d.addEventListener('keydown', ST.key); d.addEventListener('keyup', function () { mv = 0; });
    ST.gameStop = function () { over = true; cancelAnimationFrame(raf); play(false); };
    play(true); raf = requestAnimationFrame(loop);
  }

  /* --- 📚 내 책장 --- */
  function shelf() {
    stopAll(); var b = shell(TX('📚 내 책장', '📚 내 작품함'), true), L = works();
    b.innerHTML = L.length ? '<div class="mk-books">' + L.map(function (w) { return '<button class="mk-book" style="background:' + ({ story: '#F1E9FB', song: '#FCE6EC', game: '#E6EFFC' })[w.type] + '" data-w="' + esc(w.id) + '"><span class="e">' + esc(w.e || '📖') + '</span>' + esc(w.title) + '<small style="display:block;font-weight:400;color:#6B6358;margin-top:4px">' + ({ story: '동화 ' + (w.pages || []).length + '쪽', song: '노래 ' + (w.notes || []).length + '음', game: '게임 · 최고 ' + (w.best || 0) + '점' })[w.type] + '</small></button>'; }).join('') + '</div><p class="mk-note">꾹 누르면 지울 수 있어요.</p>'
      : '<div class="mk-page"><div class="mk-scene">📚</div><div class="mk-txt">아직 만든 게 없어요.<br>만들기 공방에서 동화 · 노래 · 게임을 만들어 봐요!</div></div><button class="mk-big" data-k="make">🪄 만들기 공방 가기</button>';
    var lp = null;
    b.addEventListener('pointerdown', function (e) { var t = e.target.closest('[data-w]'); if (!t) return; lp = setTimeout(function () { lp = 'del'; var w = works().find(function (x) { return x.id === t.dataset.w; }); if (w && confirm('“' + w.title + '”을(를) 지울까요?')) { ST.opt.works = works().filter(function (x) { return x.id !== w.id; }); try { if (ST.opt.saveWorks) ST.opt.saveWorks(ST.opt.works); else localStorage.setItem(LSW(), JSON.stringify(ST.opt.works)); } catch (er) { } shelf(); } }, 700); });
    b.addEventListener('pointerup', function () { if (lp !== 'del') clearTimeout(lp); });
    b.addEventListener('click', function (e) { var t = e.target.closest('[data-w]'); if (!t) return; if (lp === 'del') { lp = null; return; } var w = works().find(function (x) { return x.id === t.dataset.w; }); if (!w) return;
      if (w.type === 'story') readWork(w); else if (w.type === 'song') mkSong(w); else if (w.type === 'game') playGame(w); });
  }

  function stopAll() { if (ST.gameStop) { try { ST.gameStop(); } catch (e) { } ST.gameStop = null; } if (ST.key) { d.removeEventListener('keydown', ST.key); ST.key = null; } hush(); play(false); }
  function close() { stopAll(); if (O) { O.remove(); O = null; } d.documentElement.style.overflow = ''; try { ST.opt.onClose && ST.opt.onClose(); } catch (e) { } }

  window.MKids = {
    open: function (opt) {
      ST.opt = opt || {}; if (!d.getElementById('mk-css')) { var s = d.createElement('style'); s.id = 'mk-css'; s.textContent = CSS; d.head.appendChild(s); }
      if (O) O.remove(); O = d.createElement('div'); O.className = 'mk'; O.setAttribute('data-md-keep', '1'); d.body.appendChild(O); d.documentElement.style.overflow = 'hidden';
      O.addEventListener('click', function (e) { var k = e.target.closest('[data-k]'); if (!k || k.disabled) return; var v = k.dataset.k; ac();
        if (v === 'close') close(); else if (v === 'back') home(); else if (v === 'blocks') { stopAll(); blocks(); } else if (v === 'music') { stopAll(); music(); } else if (v === 'books') books();
        else if (v === 'make') make(); else if (v === 'shelf') shelf(); else if (v === 'mkStory') mkStory(); else if (v === 'mkSong') mkSong(); else if (v === 'mkGame') mkGame(); else if (v === 'aiSet') aiGate(); });
      O.addEventListener('click', function (e) { var bk = e.target.closest('[data-b]'); if (bk) { stopAll(); read(+bk.dataset.b); } });
      home();
    },
    close: close, isOpen: function () { return !!O; },
    usedToday: function () { return Math.round(used() / 60); }
  };
  d.addEventListener('visibilitychange', function () { if (d.hidden) hush(); });
})();
