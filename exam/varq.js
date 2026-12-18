/* varq.js — 마음 패스: 기출 변형('출변형') 자동 생성
 * 내가 가진 기출 선지 DB(엑셀 · CSV · JSON)를 넣으면, 같은 조문 · 같은 세부 쟁점 선지끼리 섞어 새 4지선다를 만들어요.
 *  1) 사전 거르기(정합성)
 *     - 발문의 '옳은 것 / 옳지 않은 것'과 DB의 type(T/F)이 어긋나거나 [유형 표시 확인] 표시가 있는 문항 → 그 문항 선지는 모두 생성 풀에서 빼요 (O/X 뒤집힘 방지)
 *     - 정규화한 글이 같은데 O와 X가 함께 있는 선지 → 자동 출제에서 빼고 '검수 대기'로 따로 둬요 (내가 O · X · 제외로 정하면 그다음부터 반영)
 *  2) 묶기(조문 + 세부 쟁점)
 *     - 조문(clause_id)마다 핵심 키워드를 정하고(DB keywords 또는 자동 추출), 핵심 키워드가 하나도 없는 선지(조문만 언급)는 그 조문 묶음에서 빼요
 *     - sub_topic_id가 있으면 그것으로, 없으면 선지에 든 가장 무게 있는 핵심 키워드로 세부 쟁점을 정해 같은 쟁점끼리만 묶어요
 *     - 한 문제의 선지 4개는 서로 다른 시험(exam_id)에서 오고, 쟁점 밀도(핵심 키워드 비율)가 높은 선지를 먼저 써요
 *  3) 검수 피드백(블랙리스트)
 *     - [부적합]을 누르면 문제를 버리고, 고른 선지(choice_id)를 그 조문(clause_id) 묶음에서 영구히 빼요 → exclude_clause_choice 표에 저장
 * 자료는 이 기기에만 저장돼요. 기출 문구는 앱에 들어 있지 않고, 내가 넣은 자료만 써요. */
'use strict';
(function () {
  const XV = window.XVIEWS, ACT = window.ACT, COLOR = '#2F4B7A';
  const LS = { get(k, d) { try { const v = localStorage.getItem('vq:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('vq:' + k, JSON.stringify(v)); return true; } catch (e) { toast('기기 저장 공간이 부족해요'); return false; } } };
  const R = Math.random, shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ---------- 읽기: 열 이름 맞추기 ---------- */
  const COLS = {
    exam: /^(exam_?id|시험|시험\s*id|출처|회차|시험명)$/i, qno: /^(q_?no|문항|문항\s*번호|문제\s*번호|번호)$/i, stem: /^(stem|발문|문제|질문)$/i,
    type: /^(type|유형|t\/?f|정오형|문항\s*유형)$/i, cid: /^(choice_?id|선지\s*id|선지\s*번호|지문\s*id)$/i, text: /^(choice(_?text)?|선지|지문|선지\s*내용|내용)$/i,
    ox: /^(ox|o\/?x|정오|진위|정답|참거짓)$/i, clause: /^(clause_?id|조문|조문\s*id|관련\s*조문|근거\s*조문)$/i, sub: /^(sub_?topic(_?id)?|세부\s*쟁점|쟁점|소주제)$/i,
    kw: /^(keywords?|키워드|핵심어)$/i, flag: /^(flag|플래그|비고|표시|검수|메모)$/i,
  };
  const toOX = (v) => { const t = String(v == null ? '' : v).trim().toUpperCase(); if (/^(O|○|T|TRUE|참|맞음|옳음|1|Y)$/.test(t)) return 'O'; if (/^(X|×|✕|F|FALSE|거짓|틀림|옳지않음|0|N)$/.test(t)) return 'X'; return ''; };
  const toTF = (v) => { const t = String(v == null ? '' : v).replace(/\s/g, '').toUpperCase(); if (/^(T|TRUE|옳은것|옳은|맞는것|정)$/.test(t)) return 'T'; if (/^(F|FALSE|옳지않은것|옳지않은|틀린것|부)$/.test(t)) return 'F'; return ''; };
  function parseCSV(text) { const rows = []; let row = [], cell = '', q = false; const d = text.includes('\t') && !text.split('\n')[0].includes(',') ? '\t' : (text.split('\n')[0].includes('\t') ? '\t' : ',');
    for (let i = 0; i < text.length; i++) { const c = text[i]; if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; } else if (c === '"') q = true; else if (c === d) { row.push(cell); cell = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; } else cell += c; }
    if (cell || row.length) { row.push(cell); rows.push(row); } return rows.filter((r) => r.some((x) => String(x).trim())); }
  function rowsToBank(rows) {
    let hi = rows.findIndex((r) => r.filter((c) => Object.values(COLS).some((re) => re.test(String(c).trim()))).length >= 3); if (hi < 0) throw new Error('열 이름(선지 · 정오 · 조문 · 시험 등)을 찾지 못했어요');
    const H = rows[hi].map((c) => String(c).trim()), idx = {}; Object.entries(COLS).forEach(([k, re]) => { const j = H.findIndex((h) => re.test(h)); if (j >= 0) idx[k] = j; });
    if (idx.text == null || idx.ox == null || idx.clause == null) throw new Error('꼭 필요한 열: 선지(choice_text) · 정오(ox) · 조문(clause_id)');
    const out = []; rows.slice(hi + 1).forEach((r, n) => { const g = (k) => (idx[k] == null ? '' : String(r[idx[k]] == null ? '' : r[idx[k]]).trim()); const text = g('text'); if (!text) return;
      out.push({ exam: g('exam') || '시험?', qno: g('qno') || String(n + 1), stem: g('stem'), type: toTF(g('type')) || g('type'), cid: g('cid') || `${g('exam') || 'x'}-${g('qno') || n + 1}-${n}`, text, ox: toOX(g('ox')), clause: g('clause'), sub: g('sub'), kw: g('kw'), flag: g('flag') }); });
    return out;
  }

  /* ---------- 1) 사전 거르기 ---------- */
  const stemType = (s) => { s = String(s || '').replace(/\s/g, ''); if (/옳지않은|틀린|잘못된|적절하지않은|타당하지않은|부적절|아닌것|않는것/.test(s)) return 'F'; if (/옳은|맞는|적절한|타당한/.test(s)) return 'T'; return ''; };
  const normText = (t) => String(t || '').normalize('NFC').replace(/^[\s①-⑳ㄱ-ㅎ가-하]\s*[.)]\s*/, '').replace(/^\(?[①-⑳1-9ㄱ-ㅎ]\)?[.\s]*/, '').replace(/[\s"'“”‘’「」『』.,·:;!?()（）\[\]<>~\-]/g, '').toLowerCase();
  function prefilter(bank) {
    const RES = LS.get('review', {}), byQ = {}; bank.forEach((c) => { (byQ[c.exam + '|' + c.qno] = byQ[c.exam + '|' + c.qno] || []).push(c); });
    const badQ = new Set(), why = {};
    Object.entries(byQ).forEach(([q, L]) => { const st = stemType(L[0].stem), ty = toTF(L[0].type) || '';
      if (L.some((c) => /유형\s*표시\s*확인/.test(c.flag))) { badQ.add(q); why[q] = '[유형 표시 확인] 표시'; } else if (st && ty && st !== ty) { badQ.add(q); why[q] = `발문은 '${st === 'T' ? '옳은 것' : '옳지 않은 것'}'인데 type이 ${ty}`; } });
    const ok = [], typeOut = [], byN = {};
    bank.forEach((c) => { const q = c.exam + '|' + c.qno; if (badQ.has(q)) { typeOut.push({ ...c, why: why[q] }); return; } if (!c.ox || !c.clause) { typeOut.push({ ...c, why: !c.ox ? 'O/X 없음' : '조문 없음' }); return; } const k = normText(c.text); c.nk = k; (byN[k] = byN[k] || []).push(c); });
    const review = []; Object.entries(byN).forEach(([k, L]) => { const s = new Set(L.map((c) => c.ox)); const dec = RES[k];
      if (dec === 'drop') return; if (dec === 'O' || dec === 'X') { L.forEach((c) => ok.push({ ...c, ox: dec })); return; }
      if (s.size > 1) { review.push({ nk: k, text: L[0].text, items: L.map((c) => ({ cid: c.cid, exam: c.exam, qno: c.qno, ox: c.ox, clause: c.clause })) }); return; }
      L.forEach((c) => ok.push(c)); });
    return { ok, typeOut, review, badQ: badQ.size };
  }

  /* ---------- 2) 조문 + 세부 쟁점 묶기 ---------- */
  const STOP = new Set('경우 있다 없다 한다 된다 하는 그 이 수 등 및 또는 때 것 바 대한 대하여 관한 관하여 의한 따른 따라 위한 위하여 아니한 아니다 경우에는 있는 없는 하여야 할 한 그러나 다만 법 법률 조 항 호 제 판례 대법원 판결 규정 해당 같은 다른 모든 각 이를 이는 이에 등의 등을 또한'.split(' '));
  const JOSA = /(으로써|으로서|에서는|에게서|으로는|에서|에게|까지|부터|으로|로써|로서|이라|라고|와는|과는|에는|에도|이나|이며|이고|하고|은|는|이|가|을|를|의|에|와|과|도|로|만|나|며|고)$/;
  const toks = (t) => String(t || '').replace(/[^가-힣A-Za-z0-9]/g, ' ').split(/\s+/).map((w) => w.replace(JOSA, '')).filter((w) => w.length >= 2 && !STOP.has(w) && !/^\d+$/.test(w) && !/^제?\d+조/.test(w));
  function cluster(ok) {
    const BL = new Set(LS.get('black', []).map((x) => x.clause + '§' + x.cid)), byC = {}, df = {}, N = ok.length || 1;
    ok.forEach((c) => { if (BL.has(c.clause + '§' + c.cid)) return; c.tk = [...new Set(toks(c.text))]; c.tk.forEach((w) => { df[w] = (df[w] || 0) + 1; }); (byC[c.clause] = byC[c.clause] || []).push(c); });
    const groups = {}, dropped = [];
    Object.entries(byC).forEach(([cl, L]) => {
      // 조문 핵심 키워드: DB keywords 우선, 없으면 조문 안 비율 × 희소성으로 위 8개
      const given = [...new Set(L.flatMap((c) => String(c.kw || '').split(/[,;·\s]+/).map((x) => x.trim()).filter((x) => x.length >= 2)))];
      let core = given;
      if (!core.length) { const f = {}; L.forEach((c) => c.tk.forEach((w) => { f[w] = (f[w] || 0) + 1; })); core = Object.entries(f).filter(([w, n]) => n >= 2 || L.length < 4).map(([w, n]) => [w, (n / L.length) * Math.log(1 + N / (df[w] || 1))]).sort((a, b) => b[1] - a[1]).slice(0, 8).map((x) => x[0]); }
      const W = {}; core.forEach((w, i) => { W[w] = core.length - i; });
      L.forEach((c) => { const hit = core.filter((w) => c.text.includes(w)); c.dens = core.length ? hit.length / core.length : 0;
        if (!hit.length) { dropped.push({ ...c, why: '조문만 언급 · 핵심 키워드 없음' }); return; }
        const sub = c.sub || hit.sort((a, b) => W[b] - W[a])[0]; c.subk = sub; const g = cl + ' · ' + sub; (groups[g] = groups[g] || { clause: cl, sub, core, list: [] }).list.push(c); });
    });
    return { groups, dropped };
  }
  function makeQ(G, kind) {
    const L = G.list.slice().sort((a, b) => b.dens - a.dens || R() - 0.5), ansOX = kind === 'T' ? 'O' : 'X', disOX = kind === 'T' ? 'X' : 'O';
    for (const a of L.filter((c) => c.ox === ansOX)) { const used = new Set([a.exam]), ds = [];
      for (const c of L) { if (ds.length >= 3) break; if (c.ox !== disOX || used.has(c.exam) || c.nk === a.nk || ds.some((x) => x.nk === c.nk)) continue; used.add(c.exam); ds.push(c); }
      if (ds.length === 3) { const ch = shuffle([a, ...ds]); return { id: 'v' + Date.now().toString(36) + Math.floor(R() * 1e4), clause: G.clause, sub: G.sub, kind, stem: `${G.clause}${G.sub ? ` (${G.sub})` : ''}에 관한 설명으로 ${kind === 'T' ? '옳은' : '옳지 않은'} 것은?`, choices: ch.map((c) => ({ cid: c.cid, text: c.text, ox: c.ox, exam: c.exam, qno: c.qno, dens: Math.round(c.dens * 100) })), ans: ch.indexOf(a), st: 'new' }; } }
    return null;
  }
  function generate(n) {
    const bank = LS.get('bank', []); const P = prefilter(bank), C = cluster(P.ok), out = [];
    const gs = shuffle(Object.values(C.groups).filter((g) => g.list.length >= 4)).sort((a, b) => b.list.reduce((s, c) => s + c.dens, 0) / b.list.length - a.list.reduce((s, c) => s + c.dens, 0) / a.list.length);
    for (let t = 0; out.length < n && t < gs.length * 2; t++) { const g = gs[t % gs.length], q = makeQ(g, R() < 0.5 ? 'T' : 'F') || makeQ(g, 'T') || makeQ(g, 'F'); if (q && !out.some((x) => x.choices.map((c) => c.cid).sort().join() === q.choices.map((c) => c.cid).sort().join())) out.push(q); }
    return { out, P, C, groups: Object.keys(C.groups).length, usable: gs.length };
  }

  /* ---------- 화면 ---------- */
  let TAB = 'make', PLAY = null;
  const st = () => { const bank = LS.get('bank', []); if (!bank.length) return null; const P = prefilter(bank), C = cluster(P.ok); return { bank, P, C }; };
  XV.varq = async (el) => {
    const S = st(), made = LS.get('made', []), black = LS.get('black', []);
    const tabs = [['make', '🔁 만들기'], ['check', '🔍 검수 대기' + (S && S.P.review.length ? ' ' + S.P.review.length : '')], ['black', '🚫 제외 ' + black.length], ['data', '📥 자료']];
    let body = '';
    if (!S || TAB === 'data') body = `<div class="card"><h2>📥 내 기출 선지 DB 넣기</h2><p class="muted" style="margin:0 0 8px">엑셀(.xlsx) · CSV · JSON. 한 줄에 선지 하나예요. 꼭 필요한 열: <b>선지(choice_text) · 정오(ox) · 조문(clause_id)</b>. 있으면 더 정확해요: 시험(exam_id) · 문항(q_no) · 발문(stem) · 유형(type T/F) · 선지ID(choice_id) · 세부쟁점(sub_topic_id) · 키워드 · 비고(‘[유형 표시 확인]’).</p>
      <div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn" data-act="vqImport">📂 파일 고르기</button><button class="btn ghost" data-act="vqSample">📄 양식 받기 (CSV)</button>${S ? `<button class="btn ghost" data-act="vqClear" style="color:#B03A2E">자료 지우기</button>` : ''}</div>
      ${S ? `<p class="muted" style="margin:10px 0 0">지금 선지 ${S.bank.length}개 · 시험 ${new Set(S.bank.map((c) => c.exam)).size}개 · 조문 ${new Set(S.bank.map((c) => c.clause)).size}개 · ${LS.get('bankAt', '')}</p>` : ''}<p class="muted" style="font-size:12.5px;margin:8px 0 0">자료는 이 기기에만 저장돼요. 법무부 공개 기출 · 내가 정리한 DB처럼 쓸 권리가 있는 자료만 넣어 주세요.</p></div>`;
    else if (TAB === 'make') {
      const g = Object.values(S.C.groups), use = g.filter((x) => x.list.length >= 4).length;
      body = `<div class="card"><h2>🔁 기출 변형 만들기</h2>
        <div class="vqst">${[['선지', S.bank.length], ['출제 풀', S.P.ok.length - S.C.dropped.length], ['유형 착오로 뺌', S.P.typeOut.length], ['O/X 충돌 검수 대기', S.P.review.reduce((a, r) => a + r.items.length, 0)], ['조문만 언급 뺌', S.C.dropped.length], ['쟁점 묶음 (4개 이상)', use + ' / ' + g.length]].map(([t, v]) => `<div><b>${v}</b><small>${t}</small></div>`).join('')}</div>
        <div class="row" style="gap:6px;margin-top:10px;flex-wrap:wrap"><button class="btn" data-act="vqGen" data-n="10">10문제 만들기</button><button class="btn ghost" data-act="vqGen" data-n="20">20문제</button>${made.filter((q) => q.st === 'ok').length ? `<button class="btn ghost" data-act="vqPlay">✏️ 적합 판정 ${made.filter((q) => q.st === 'ok').length}문제 풀기</button>` : ''}</div>
        <p class="muted" style="font-size:12.5px;margin:8px 0 0">같은 조문 · 같은 세부 쟁점 선지만 묶고, 네 선지는 서로 다른 시험에서 가져와요. 각 문제를 보고 <b>적합 / 부적합</b>을 눌러 주세요 — 부적합 선지는 그 조문 묶음에서 영구히 빠져요.</p></div>
        ${made.filter((q) => q.st === 'new').map((q) => qCard(q, true)).join('') || ''}
        ${made.filter((q) => q.st !== 'new').length ? `<details class="card"><summary style="cursor:pointer;font-weight:700">검수한 문제 ${made.filter((q) => q.st !== 'new').length}</summary>${made.filter((q) => q.st !== 'new').slice(0, 40).map((q) => qCard(q, false)).join('')}</details>` : ''}`;
    } else if (TAB === 'check') {
      body = `<div class="card"><h2>🔍 검수 대기 · O/X 충돌 ${S.P.review.length}건</h2><p class="muted" style="margin:0">같은 글(띄어쓰기 · 문장부호 무시)인데 시험마다 O와 X가 다르게 적힌 선지예요. 원문을 확인하고 정해 주면 다음부터 반영해요.</p></div>
        ${S.P.review.map((r) => `<div class="card"><p style="margin:0 0 6px">${esc(r.text)}</p><div class="muted" style="font-size:12.5px">${r.items.map((i) => `${esc(i.exam)} ${esc(i.qno)}번 · ${esc(i.clause)} → <b style="color:${i.ox === 'O' ? '#1E6B40' : '#B03A2E'}">${i.ox}</b>`).join('<br>')}</div>
          <div class="row" style="gap:6px;margin-top:8px"><button class="btn sm" data-act="vqRes" data-k="${esc(r.nk)}" data-v="O">O로 확정</button><button class="btn sm" data-act="vqRes" data-k="${esc(r.nk)}" data-v="X">X로 확정</button><button class="btn ghost sm" data-act="vqRes" data-k="${esc(r.nk)}" data-v="drop">출제에서 빼기</button></div></div>`).join('')}
        ${S.P.typeOut.length ? `<details class="card"><summary style="cursor:pointer;font-weight:700">⚠️ 유형 표시 착오 · 빈칸으로 뺀 선지 ${S.P.typeOut.length}</summary>${S.P.typeOut.slice(0, 80).map((c) => `<div style="font-size:13px;padding:4px 0;border-bottom:1px solid var(--line)">${esc(c.exam)} ${esc(c.qno)}번 · <span class="muted">${esc(c.why)}</span><br>${esc(c.text.slice(0, 90))}</div>`).join('')}<p class="muted" style="font-size:12.5px">DB의 type 열이나 표시를 고친 뒤 다시 넣으면 풀에 들어가요.</p></details>` : ''}
        ${S.C.dropped.length ? `<details class="card"><summary style="cursor:pointer;font-weight:700">조문만 언급해 뺀 선지 ${S.C.dropped.length}</summary>${S.C.dropped.slice(0, 60).map((c) => `<div style="font-size:13px;padding:4px 0;border-bottom:1px solid var(--line)">${esc(c.clause)} · ${esc(c.text.slice(0, 90))}</div>`).join('')}</details>` : ''}`;
    } else if (TAB === 'black') {
      body = `<div class="card"><h2>🚫 exclude_clause_choice · ${black.length}</h2><p class="muted" style="margin:0 0 8px">[부적합]으로 조문 묶음에서 영구히 뺀 선지예요. 다른 기기와 나누려면 내보내기 · 가져오기를 써요.</p><div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn ghost sm" data-act="vqBlackOut">⬇ 내보내기 (JSON)</button><button class="btn ghost sm" data-act="vqBlackIn">⬆ 가져오기</button></div></div>
        ${black.slice().reverse().slice(0, 200).map((x, i) => `<div class="li"><span class="grow"><span class="t">${esc(x.clause)} · ${esc(x.cid)}</span><div class="d">${esc((x.text || '').slice(0, 80))} · ${esc((x.at || '').slice(0, 10))}</div></span><button class="btn ghost sm" data-act="vqUnblack" data-c="${esc(x.clause)}" data-id="${esc(x.cid)}">되살리기</button></div>`).join('')}`;
    }
    if (PLAY) body = playView();
    el.innerHTML = `<style>.vqst{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:6px}.vqst div{background:#F4F6FA;border-radius:10px;padding:8px}.vqst b{display:block;font-size:20px;color:${COLOR}}.vqst small{color:#667;font-size:12px}.vqc{border-left:4px solid ${COLOR}}.vqch{padding:6px 8px;border-radius:8px;margin:4px 0;background:#F8FAFC;font-size:14px}.vqch small{color:#778;font-size:11.5px}.vqch.ans{background:#E9F6EE}</style>
      <div class="card" style="padding:10px 14px"><div class="row" style="gap:6px;align-items:center"><button class="btn ghost sm" data-view="study">‹</button><b class="grow">🔁 기출 변형 (출변형)</b></div>${S && !PLAY ? `<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px">${tabs.map(([k, t]) => `<button class="btn ${TAB === k ? '' : 'ghost'} sm" data-act="vqTab" data-t="${k}">${t}</button>`).join('')}</div>` : ''}</div>${body}`;
  };
  function qCard(q, act) { return `<div class="card vqc"><div class="muted" style="font-size:12px">${esc(q.clause)}${q.sub ? ' · ' + esc(q.sub) : ''} · ${q.kind === 'T' ? '옳은 것' : '옳지 않은 것'}${q.st === 'ok' ? ' · ✅ 적합' : q.st === 'bad' ? ' · 🚫 부적합' : ''}</div><b>${esc(q.stem)}</b>
    ${q.choices.map((c, i) => `<div class="vqch ${i === q.ans ? 'ans' : ''}">${'①②③④'[i]} ${esc(c.text)}<br><small>${esc(c.exam)} ${esc(c.qno)}번 · 원래 ${c.ox} · 쟁점 밀도 ${c.dens}%${i === q.ans ? ' · 정답' : ''}</small></div>`).join('')}
    ${act ? `<div class="row" style="gap:6px;margin-top:8px"><button class="btn sm" data-act="vqOk" data-id="${q.id}">✅ 적합</button><button class="btn ghost sm" data-act="vqBad" data-id="${q.id}" style="color:#B03A2E">🚫 부적합</button></div>` : ''}</div>`; }
  function playView() { const q = PLAY.Q[PLAY.i]; if (!q) return `<div class="card" style="text-align:center"><b style="font-size:22px">${PLAY.ok} / ${PLAY.Q.length}</b><p class="muted">기출 변형 풀이 끝!</p><button class="btn" data-act="vqPlayEnd">돌아가기</button></div>`;
    return `<div class="card"><div class="muted">${PLAY.i + 1} / ${PLAY.Q.length} · ${esc(q.clause)}</div><b>${esc(q.stem)}</b>${q.choices.map((c, i) => `<button class="vqch" data-act="vqPick" data-i="${i}" style="display:block;width:100%;text-align:left;border:1px solid var(--line);cursor:pointer;${PLAY.pick != null ? (i === q.ans ? 'background:#E9F6EE;' : i === PLAY.pick ? 'background:#FCE8E6;' : '') : ''}">${'①②③④'[i]} ${esc(c.text)}${PLAY.pick != null ? `<br><small>${esc(c.exam)} ${esc(c.qno)}번 · ${c.ox}</small>` : ''}</button>`).join('')}
      ${PLAY.pick != null ? `<button class="btn" style="width:100%;margin-top:8px" data-act="vqNext">다음 ▶</button>` : ''}</div>`; }

  /* ---------- 동작 ---------- */
  ACT.vqTab = (b, d) => { TAB = d.t; render(); };
  ACT.vqImport = async () => { const f = await MReader.pickFile('.xlsx,.csv,.tsv,.txt,.json'); if (!f) return; try {
      let rows; if (/\.json$/i.test(f.name)) { const j = JSON.parse(await f.text()), L = Array.isArray(j) ? j : (j.choices || j.data || []); const H = Object.keys(L[0] || {}); rows = [H, ...L.map((o) => H.map((h) => o[h]))]; }
      else { const r = await MReader.read(f); rows = r.tables && r.tables.length ? r.tables.flatMap((t) => t.rows) : parseCSV(r.text || ''); }
      const bank = rowsToBank(rows); if (!bank.length) throw new Error('선지를 찾지 못했어요');
      if (LS.set('bank', bank)) { LS.set('bankAt', `${f.name} · ${new Date().toLocaleDateString('ko-KR')}`); LS.set('made', []); TAB = 'make'; const S = st(); toast(`📥 선지 ${bank.length}개 · 유형 착오 ${S.P.typeOut.length} · O/X 충돌 ${S.P.review.length}건 검수 대기`); render(); }
    } catch (e) { toast('읽지 못했어요: ' + (e.message || e)); } };
  ACT.vqSample = () => { const csv = '\uFEFFexam_id,q_no,stem,type,choice_id,choice_text,ox,clause_id,sub_topic_id,keywords,flag\n2025변시,12,다음 설명 중 옳은 것은?,T,2025-12-1,(내 선지 글),O,민법 제162조,소멸시효 기간,"소멸시효,채권,10년",\n2024모의1,7,다음 설명 중 옳지 않은 것은?,F,2024m1-7-3,(내 선지 글),X,민법 제162조,소멸시효 기간,,\n';
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = '기출선지DB_양식.csv'; a.click(); };
  ACT.vqClear = () => { if (!confirm('넣은 기출 선지 자료를 지울까요? (제외 목록 · 검수 결정은 남겨요)')) return; LS.set('bank', []); LS.set('made', []); render(); };
  ACT.vqGen = (b, d) => { const g = generate(+d.n || 10); if (!g.out.length) { toast(g.usable ? '조건에 맞는 묶음이 부족해요 — 서로 다른 시험 선지가 4개 이상 필요해요' : '같은 조문 · 쟁점 선지가 4개 이상인 묶음이 없어요'); return; } LS.set('made', [...g.out, ...LS.get('made', []).filter((q) => q.st !== 'new')].slice(0, 200)); toast(`🔁 ${g.out.length}문제를 만들었어요 — 적합 / 부적합을 골라 주세요`); render(); };
  const setMade = (id, fn) => { const L = LS.get('made', []); const q = L.find((x) => x.id === id); if (q) fn(q); LS.set('made', L); return q; };
  ACT.vqOk = (b, d) => { setMade(d.id, (q) => { q.st = 'ok'; }); render(); };
  ACT.vqBad = (b, d) => { const q = LS.get('made', []).find((x) => x.id === d.id); if (!q) return;
    const box = document.createElement('div'); box.className = 'modal-bg'; box.style.cssText = 'position:fixed;inset:0;background:#0006;z-index:999;display:flex;align-items:flex-end;justify-content:center';
    box.innerHTML = `<div style="background:#fff;border-radius:18px 18px 0 0;padding:16px;max-width:560px;width:100%;max-height:85vh;overflow:auto"><h3 style="margin:0 0 6px">🚫 부적합 — 어떤 선지가 문제인가요?</h3><p class="muted" style="font-size:13px;margin:0 0 8px">고른 선지는 <b>${esc(q.clause)}</b> 묶음에서 영구히 빠져요(exclude_clause_choice). 문제는 폐기해요.</p>
      ${q.choices.map((c, i) => `<label style="display:flex;gap:8px;padding:8px;border:1px solid #E5E7EB;border-radius:10px;margin:4px 0;font-size:14px"><input type="checkbox" value="${i}" style="width:auto"><span>${'①②③④'[i]} ${esc(c.text)}<br><small class="muted">${esc(c.exam)} ${esc(c.qno)}번 · ${c.ox}</small></span></label>`).join('')}
      <div class="row" style="gap:6px;margin-top:10px"><button class="btn grow" id="vqBadGo" style="background:#B03A2E">부적합 저장</button><button class="btn ghost" id="vqBadX">취소</button></div></div>`;
    document.body.appendChild(box); box.querySelector('#vqBadX').onclick = () => box.remove();
    box.querySelector('#vqBadGo').onclick = () => { const sel = [...box.querySelectorAll('input:checked')].map((x) => q.choices[+x.value]); const bl = LS.get('black', []);
      sel.forEach((c) => { if (!bl.some((x) => x.clause === q.clause && x.cid === c.cid)) bl.push({ clause: q.clause, cid: c.cid, text: c.text.slice(0, 120), at: new Date().toISOString(), why: '부적합' }); });
      LS.set('black', bl); setMade(q.id, (x) => { x.st = 'bad'; x.bad = sel.map((c) => c.cid); }); box.remove(); toast(`🚫 폐기 · 선지 ${sel.length}개를 ${q.clause} 묶음에서 뺐어요`); render(); }; };
  ACT.vqRes = (b, d) => { const R2 = LS.get('review', {}); R2[d.k] = d.v; LS.set('review', R2); toast(d.v === 'drop' ? '출제에서 뺐어요' : `${d.v}로 정했어요`); render(); };
  ACT.vqUnblack = (b, d) => { LS.set('black', LS.get('black', []).filter((x) => !(x.clause === d.c && x.cid === d.id))); render(); };
  ACT.vqBlackOut = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ table: 'exclude_clause_choice', rows: LS.get('black', []).map(({ clause, cid, at, why }) => ({ clause_id: clause, choice_id: cid, at, why })) }, null, 1)], { type: 'application/json' })); a.download = 'exclude_clause_choice.json'; a.click(); };
  ACT.vqBlackIn = async () => { const f = await MReader.pickFile('.json'); if (!f) return; try { const j = JSON.parse(await f.text()), rows = j.rows || j; const bl = LS.get('black', []); let n = 0; rows.forEach((r) => { const c = r.clause_id || r.clause, id = r.choice_id || r.cid; if (c && id && !bl.some((x) => x.clause === c && x.cid === id)) { bl.push({ clause: c, cid: id, at: r.at || new Date().toISOString(), why: r.why || '가져옴' }); n++; } }); LS.set('black', bl); toast(`${n}개를 더했어요`); render(); } catch (e) { toast('JSON을 읽지 못했어요'); } };
  ACT.vqPlay = () => { PLAY = { Q: shuffle(LS.get('made', []).filter((q) => q.st === 'ok')), i: 0, ok: 0, pick: null }; render(); };
  ACT.vqPick = (b, d) => { if (PLAY.pick != null) return; PLAY.pick = +d.i; if (PLAY.pick === PLAY.Q[PLAY.i].ans) PLAY.ok++; render(); };
  ACT.vqNext = () => { PLAY.i++; PLAY.pick = null; render(); };
  ACT.vqPlayEnd = () => { PLAY = null; render(); };

  Object.assign(window.TABOF, { varq: 'study' });
  const prevAfter = window.afterRender;
  window.afterRender = (v) => { if (prevAfter) prevAfter(v); if (v === 'study' && (!window.CFG || CFG.exam === 'bar' || !CFG.exam)) { let n = 0; const put = () => { const box = $('#v'); if (typeof view !== 'undefined' && view !== 'study') return; if (box && box.children.length && !box.querySelector('[data-view=varq]')) box.insertAdjacentHTML('afterbegin', `<button class="card" data-view="varq" style="width:100%;text-align:left;border:0;background:#EEF2FA;cursor:pointer"><b>🔁 기출 변형 (출변형)</b><br><span class="muted">내 기출 선지 DB로 같은 조문 · 같은 쟁점 선지를 섞어 새 문제 · 유형 착오 · O/X 충돌 거르기 · 부적합 선지 영구 제외</span></button>`); else if (n++ < 20) setTimeout(put, 100); }; put(); } };
  window.MVQ = { prefilter, cluster, generate, normText, stemType, rowsToBank, parseCSV };
})();
