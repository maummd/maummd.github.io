/* qgen.js — 조문 원문에서 문제를 만들어요 (AI 없이, 틀릴 일 없이)
 * - OX: 원문 그대로면 O, 한 군데(기간 · 숫자 · 할 수 있다/하여야 한다 · 무효/취소 · 선의/악의 · 이상/이하 …)를 바꾸면 X
 * - 빈칸: 숫자+단위나 핵심 낱말을 가리고 4개 중 고르기
 * - 조문 제목: 조문을 읽고 제목 고르기
 * 해설은 항상 원문 조문이에요. 바뀐 곳을 표시해요. */
(function () {
  var R = Math.random, pick = function (a) { return a[Math.floor(R() * a.length)]; }, shuffle = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(R() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  var clean = function (s) { return String(s).replace(/^[①-⑳]\s*/, '').replace(/^\d+\.\s*/, '').replace(/^[가-하]\.\s*/, '').trim(); };
  // 뜻이 반대로 바뀌는 낱말 짝 (앞 → 뒤)
  var SWAP = [
    [/할 수 있다/, '하여야 한다'], [/하여야 한다/, '할 수 있다'], [/할 수 없다/, '할 수 있다'], [/([가-힣]+)하지 못한다/, '$1할 수 있다'],
    [/무효로 한다/, '취소할 수 있다'], [/무효이다/, '유효하다'], [/취소할 수 있다/, '무효로 한다'],
    [/선의의/, '악의의'], [/악의의/, '선의의'], [/선의로/, '악의로'], [/악의로/, '선의로'],
    [/이상의/, '이하의'], [/이하의/, '이상의'], [/초과하는/, '미만인'], [/미만인/, '초과하는'],
    [/대항하지 못한다/, '대항할 수 있다'], [/대항할 수 있다/, '대항하지 못한다'],
    [/중대한 과실/, '경과실'], [/고의 또는 과실/, '고의'], [/연대하여/, '분할하여'],
    [/과반수/, '3분의 2 이상'], [/3분의 2 이상/, '과반수'], [/재적의원/, '출석의원'], [/출석의원/, '재적의원'],
    [/서면으로/, '구두로'], [/지체 없이/, '1개월 이내에'], [/전단/, '후단'], [/본문/, '단서']
  ];
  var NUMS = { 년: [1, 2, 3, 5, 7, 10, 15, 20, 30], 개월: [1, 2, 3, 6, 9, 12], 월: [1, 2, 3, 6], 일: [3, 5, 7, 10, 14, 15, 20, 30, 60, 90], 시간: [12, 24, 48, 72], 주: [1, 2, 4], 명: [1, 2, 3, 5, 10], 인: [1, 2, 3, 5, 9], 배: [2, 3, 5, 10], 세: [14, 18, 19, 20], 회: [1, 2, 3] };
  var NUMRE = /(\d+)\s?(년|개월|월|일|시간|주|명|인|배|세|회)/g;
  var KEYS = [['선의', '악의', '과실', '고의'], ['무효', '취소', '해제', '해지', '철회'], ['추인', '승인', '동의', '허가'], ['법원', '검사', '사법경찰관', '피고인'], ['국회', '대통령', '국무총리', '헌법재판소', '대법원'],
    ['시효', '제척기간', '기한', '조건'], ['채권자', '채무자', '보증인', '제3자'], ['원고', '피고', '참가인', '소송대리인'], ['이사', '감사', '주주총회', '이사회'], ['구속', '체포', '압수', '수색']];
  function sentences(art) { return art.x.map(function (s, i) { return { i: i, s: clean(s) }; }).filter(function (o) { return o.s.length >= 18 && o.s.length <= 240 && !/^삭제/.test(o.s) && !/^\[/.test(o.s) && (o.s.match(/제\d+조/g) || []).length < 3; }); }
  function mutate(s) {
    var opts = [];
    SWAP.forEach(function (r) { var m = s.match(r[0]); if (m) opts.push({ a: m[0], b: m[0].replace(r[0], r[1]), at: m.index }); });
    var m; NUMRE.lastIndex = 0; while ((m = NUMRE.exec(s))) { var pool = (NUMS[m[2]] || []).filter(function (n) { return n !== +m[1]; }); if (pool.length) opts.push({ a: m[0], b: pick(pool) + m[0].replace(/^\d+/, '').replace(/^\s/, '') , at: m.index }); }
    if (!opts.length) return null; var o = pick(opts), t = (s.slice(0, o.at) + o.b + s.slice(o.at + o.a.length)).replace(/(이상|이하)로(써|서)?/g, '$1으로$2').replace(/과반수으로/g, '과반수로'); return { t: t, a: o.a, b: o.b };
  }
  function ox(law, art) {
    var S = sentences(art); if (!S.length) return null; var o = pick(S), want = R() < 0.5;
    if (!want) { var mu = mutate(o.s); if (mu) return { k: 'ox', law: law, n: art.n, title: art.t, pi: o.i, stem: mu.t, ans: 'X', orig: o.s, changed: [mu.a, mu.b], id: 'ox|' + law + '|' + art.n + '|' + o.i + '|' + mu.a + '>' + mu.b }; }
    return { k: 'ox', law: law, n: art.n, title: art.t, pi: o.i, stem: o.s, ans: 'O', orig: o.s, id: 'ox|' + law + '|' + art.n + '|' + o.i + '|O' };
  }
  function cloze(law, art) {
    var S = shuffle(sentences(art)); for (var k = 0; k < S.length; k++) {
      var s = S[k].s, cands = [], m; NUMRE.lastIndex = 0;
      while ((m = NUMRE.exec(s))) { var pool = (NUMS[m[2]] || []).filter(function (n) { return n !== +m[1]; }); if (pool.length >= 3) cands.push({ a: m[0], at: m.index, ch: shuffle(pool).slice(0, 3).map(function (n) { return n + m[2]; }) }); }
      KEYS.forEach(function (g) { g.forEach(function (w) { var i = s.indexOf(w); if (i >= 0) cands.push({ a: w, at: i, ch: shuffle(g.filter(function (x) { return x !== w; })).slice(0, 3) }); }); });
      cands = cands.filter(function (c) { return c.ch.length === 3; }); if (!cands.length) continue;
      var c = pick(cands); return { k: 'cloze', law: law, n: art.n, title: art.t, pi: S[k].i, stem: s.slice(0, c.at) + '【　　　】' + s.slice(c.at + c.a.length), choices: shuffle([c.a].concat(c.ch)), ans: c.a, orig: s, changed: [c.a, c.a], id: 'cz|' + law + '|' + art.n + '|' + S[k].i + '|' + c.a };
    }
    return null;
  }
  function title(law, art, all) {
    if (!art.t) return null; var near = all.filter(function (a) { return a.t && a.t !== art.t && a.p.split(' > ')[0] === art.p.split(' > ')[0]; });
    if (near.length < 3) near = all.filter(function (a) { return a.t && a.t !== art.t; }); if (near.length < 3) return null;
    var body = art.x.map(clean).join(' ').slice(0, 220);
    return { k: 'title', law: law, n: art.n, title: art.t, pi: 0, stem: body + (body.length >= 220 ? '…' : ''), choices: shuffle([art.t].concat(shuffle(near).slice(0, 3).map(function (a) { return a.t; }))), ans: art.t, orig: art.x.map(clean).join('\n'), id: 'ti|' + law + '|' + art.n };
  }
  function make(kind, law, arts, n) {
    var out = [], seen = {}, tries = 0; var pool = arts.filter(function (a) { return a.x && a.x.length; });
    while (out.length < n && tries++ < n * 30) {
      var a = pick(pool), k = kind === 'mix' ? pick(['ox', 'ox', 'cloze', 'title']) : kind;
      var q = k === 'ox' ? ox(law, a) : k === 'cloze' ? cloze(law, a) : title(law, a, pool);
      if (q && !seen[q.id]) { seen[q.id] = 1; out.push(q); }
    }
    return out;
  }
  window.QGen = { make: make, ox: ox, cloze: cloze, title: title, clean: clean };
})();
