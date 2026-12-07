/* maumm-receipt.js — 영수증 · 결제 캡처 · 거래명세서 · 명함 읽기 (maumm.org 앱 공용, MReceipt)
   사진 · 캡처 · PDF · 메모 글에서 필요한 칸만 뽑아요.
   - AI가 연결돼 있으면(MAI.has) AI가 사진 · PDF를 직접 읽어요 (더 정확). 카드번호 · 승인번호 · 사람 이름은 적지 않게 해요.
   - AI가 없으면 이 기기에서 글자를 읽고(MReader: PDF 글자 · 사진 글자 인식) 아래 규칙으로 뽑아요.
   쓰는 법
     const files = await MReceipt.pick({ multiple:false })          // 사진 · 캡처 · PDF 고르기 (취소하면 [])
     const p = await MReceipt.payment(files, { onStep })            // {amt, d, time, store, orderNo, pay, items:[{name,qty,price}], via}
     const c = await MReceipt.contact(files, { onStep })            // {name, tel, fax, addr, email, web, via}
     const s = await MReceipt.statement(files, { onStep })          // 거래명세서: {store, d, items:[{name,qty,price,amt}], total, via}
   via: 'ai' | 'local' — 결과는 항상 화면에서 확인 · 고친 뒤 저장하게 해 주세요. */
(function () {
  if (window.MReceipt) return;
  const HERE = (document.currentScript && document.currentScript.src) || new URL('lib/maumm-receipt.js', location.href).href;
  const num = (s) => { const v = parseFloat(String(s == null ? '' : s).replace(/[^0-9.\-]/g, '')); return isFinite(v) ? v : 0; };
  const z = (n) => String(n).padStart(2, '0');
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };
  const b64 = (f) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = () => rej(r.error); r.readAsDataURL(f); });
  const isImg = (f) => /^image\//.test(f.type || '') || /\.(jpe?g|png|webp|heic|gif)$/i.test(f.name || '');
  const isPdf = (f) => /pdf/.test(f.type || '') || /\.pdf$/i.test(f.name || '');

  function reader() {
    if (window.MReader) return Promise.resolve(window.MReader);
    return new Promise((res, rej) => { const s = document.createElement('script'); s.src = new URL('maumm-reader.js', HERE).href; s.onload = () => res(window.MReader); s.onerror = () => rej(new Error('읽기 도구를 불러오지 못했어요')); document.head.appendChild(s); });
  }
  function pick(opt = {}) {
    return new Promise((res) => {
      const i = document.createElement('input'); i.type = 'file'; i.accept = opt.accept || 'image/*,.pdf,application/pdf,.txt'; if (opt.multiple) i.multiple = true;
      i.style.display = 'none'; document.body.appendChild(i);
      i.onchange = () => { const f = [...i.files]; i.remove(); res(f); };
      i.addEventListener('cancel', () => { i.remove(); res([]); });
      i.click();
    });
  }
  // 글자로 읽기 (PDF 글 · 사진 글자 인식 · 메모)
  async function text(files, onStep) {
    let out = '';
    for (const f of files) {
      if (typeof f === 'string') { out += '\n' + f; continue; }
      onStep && onStep(isImg(f) ? `${f.name || '사진'} 글자 읽는 중… (30초쯤)` : `${f.name || '파일'} 읽는 중…`);
      const R = await reader(); const r = await R.read(f); out += '\n' + (r.text || '');
    }
    // PDF에서 글자마다 띄어 읽힌 줄 붙이기
    return out.split('\n').map((l) => { l = l.replace(/(\d)\s*([.\-/:,])\s*(?=\d)/g, '$1$2'); const t = l.trim().split(/\s+/), o = []; let run = ''; t.forEach((x) => { if (/^[가-힣()]$/.test(x)) run += x; else { if (run) { o.push(run); run = ''; } o.push(x); } }); if (run) o.push(run); return o.join(' '); }).join('\n');
  }
  // AI로 읽기: 사진 · PDF는 그대로, 글은 붙여서
  async function ai(files, prompt, onStep) {
    const parts = []; let extra = '';
    for (const f of files) {
      if (typeof f === 'string') { extra += '\n' + f; continue; }
      if ((isImg(f) || isPdf(f)) && f.size < 15e6) parts.push({ inline_data: { mime_type: isPdf(f) ? 'application/pdf' : (f.type || 'image/jpeg'), data: await b64(f) } });
      else extra += '\n' + (await text([f], onStep));
    }
    onStep && onStep('🤖 AI가 읽는 중… (10~30초)');
    const t = await window.MAI.ask(prompt + '\n카드번호 · 승인번호 · 사람 이름(직원 · 고객)은 절대 쓰지 마세요. JSON만 답하세요.' + (extra.trim() ? '\n\n자료:\n' + extra.slice(0, 30000) : ''), { system: '영수증 · 명세서 · 명함을 정확히 읽어 JSON으로만 답하는 도우미입니다.', extra: { parts, temperature: 0.1, maxTokens: 6000 } });
    const m = t.match(/[\[{][\s\S]*[\]}]/); if (!m) throw new Error('AI 답을 읽지 못했어요');
    return JSON.parse(m[0]);
  }
  const useAI = (opt) => opt.ai !== false && window.MAI && window.MAI.has && window.MAI.has();
  async function run(files, opt, prompt, local) {
    files = (files || []).filter(Boolean); if (!files.length) return null;
    if (useAI(opt)) { try { const j = await ai(files, prompt, opt.onStep); return { ...local.fix(j), via: 'ai' }; } catch (e) { console.warn('AI 읽기 실패 → 이 기기에서 읽어요', e); opt.onStep && opt.onStep('AI가 안 돼 이 기기에서 읽는 중…'); } }
    const t = await text(files, opt.onStep); return { ...local.parse(t), via: 'local', text: t };
  }
  // ---- 날짜 · 금액 규칙 (AI 없을 때) ----
  function dateOf(t) {
    const m = t.match(/(20\d\d)\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})/) || t.match(/(\d{2})[.\-/](\d{1,2})[.\-/](\d{1,2})(?!\d)/);
    if (!m) return { d: '', time: '' };
    let y = +m[1]; if (y < 100) y += 2000;
    const tm = t.slice(m.index).match(/(\d{1,2}):(\d{2})/);
    return { d: `${y}-${z(m[2])}-${z(m[3])}`, time: tm ? `${z(tm[1])}:${tm[2]}` : '' };
  }
  const AMT = /([0-9]{1,3}(?:,[0-9]{3})+|[0-9]{3,9})\s*원?/;
  function totalOf(lines) {
    const keys = [/(최종\s*)?결제\s*(금액|하실\s*금액)|총\s*결제|받을\s*금액|청구\s*금액|합\s*계\s*금액|총\s*금액|총\s*액|합\s*계|TOTAL/i, /신용\s*카드|카드\s*결제|결제|승인\s*금액/];
    for (const k of keys) for (let i = lines.length - 1; i >= 0; i--) { const l = lines[i]; if (k.test(l) && !/부가세|과세|면세|할인|포인트|적립|거스름/.test(l)) { const m = l.replace(k, ' ').match(AMT) || (lines[i + 1] || '').match(AMT); if (m && num(m[1]) >= 100) return num(m[1]); } }
    const all = lines.flatMap((l) => [...l.matchAll(new RegExp(AMT.source + '(?=\\s*원|$)', 'g'))].map((m) => num(m[1]))).filter((v) => v >= 100 && v < 1e8);
    return all.length ? Math.max(...all) : 0;
  }
  const storeOf = (lines) => (lines.find((l) => /(주식회사|\(주\)|㈜|상호|가맹점|매장|점$|마트|쿠팡|센터|병원|의원|약국|상사|몰)/.test(l) && !/[0-9]{3,}-[0-9]{2,}/.test(l)) || lines.find((l) => /[가-힣]{2,}/.test(l) && !/영수증|명세서|거래|고객|카드|전표/.test(l)) || '').replace(/^(상호|가맹점명?|매장명?|공급자|판매자)\s*[:：]?\s*/, '').replace(/(결제)?\s*영수증|거래\s*명세서|매출\s*전표/g, '').trim().slice(0, 40);

  const PAY = {
    fix: (j) => { const x = Array.isArray(j) ? (j[0] || {}) : j; return { amt: Math.round(num(x.amt || x.total)), d: /^\d{4}-\d\d-\d\d$/.test(x.d || '') ? x.d : '', time: x.time || '', store: String(x.store || x.merchant || '').slice(0, 40), orderNo: String(x.orderNo || '').slice(0, 40), pay: String(x.pay || ''), items: (x.items || []).map((i) => ({ name: String(i.name || '').slice(0, 60), qty: num(i.qty) || 1, price: Math.round(num(i.price)) })).filter((i) => i.name) }; },
    parse: (t) => { const L = t.split('\n').map((s) => s.trim()).filter(Boolean); const dd = dateOf(t); const on = t.match(/주문\s*번호\s*[:：]?\s*([A-Za-z0-9\-]{6,})/); const pay = (t.match(/(현대|신한|삼성|KB국민|국민|하나|롯데|우리|NH농협|농협|BC|비씨|씨티|카카오페이|네이버페이|토스페이|페이코)\s*(카드|체크)?/i) || [''])[0]; return { amt: totalOf(L), ...dd, store: storeOf(L), orderNo: on ? on[1] : '', pay, items: [] }; },
  };
  const CONTACT = {
    fix: (j) => { const x = Array.isArray(j) ? (j[0] || {}) : j; return { name: String(x.name || '').slice(0, 60), tel: String(x.tel || ''), fax: String(x.fax || ''), addr: String(x.addr || '').slice(0, 120), email: String(x.email || ''), web: String(x.web || '') }; },
    parse: (t) => { const L = t.split('\n').map((s) => s.trim()).filter(Boolean); const tel = (t.match(/(?:T(?:el)?|전화|대표|☎|📞)?\s*[:.]?\s*(0\d{1,2}[-.)\s]?\d{3,4}[-.\s]?\d{4}|1\d{3}-\d{4})/i) || [])[1] || ''; const fax = (t.match(/(?:F(?:ax)?|팩스)\s*[:.]?\s*(0\d{1,2}[-.)\s]?\d{3,4}[-.\s]?\d{4})/i) || [])[1] || ''; const addr = (L.find((l) => /(서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충청|충북|충남|전라|전북|전남|경상|경북|경남|제주)/.test(l) && /(로|길|동|읍|면)\s*\d|\d+\s*(번지|층|호)/.test(l)) || '').replace(/^(주소|A(ddr)?)\s*[:.]?\s*/i, ''); const name = L.find((l) => /(센터|병원|의원|클리닉|복지관|시설|재단|협회|보건소|학교|주식회사|㈜|\(주\))/.test(l)) || ''; return { name: name.slice(0, 60), tel: tel.replace(/[)\s.]/g, '-').replace(/-+/g, '-'), fax, addr, email: (t.match(/[\w.+-]+@[\w-]+\.[\w.]+/) || [''])[0], web: (t.match(/(https?:\/\/|www\.)[^\s]+/) || [''])[0] }; },
  };
  const STMT = {
    fix: (j) => { const x = Array.isArray(j) ? { items: j } : j; const items = (x.items || []).map((i) => ({ name: String(i.name || '').slice(0, 60), qty: num(i.qty) || 1, price: Math.round(num(i.price)), amt: Math.round(num(i.amt)) || Math.round(num(i.price) * (num(i.qty) || 1)) })).filter((i) => i.name); return { store: String(x.store || '').slice(0, 40), d: /^\d{4}-\d\d-\d\d$/.test(x.d || '') ? x.d : '', items, total: Math.round(num(x.total)) || items.reduce((a, i) => a + i.amt, 0) }; },
    parse: (t) => { const L = t.split('\n').map((s) => s.trim()).filter(Boolean); const items = []; L.forEach((l) => { if (/합계|소계|총액|부가세|공급가|세액|계좌|전화|주소|사업자|대표/.test(l)) return; const m = l.match(/^(.{2,40}?)\s+(\d{1,4})\s*(?:개|EA|ea|박스|BOX|팩|권|병|통|세트)?\s+([0-9,]{3,})(?:\s+([0-9,]{3,}))?\s*$/); if (m && /[가-힣A-Za-z]/.test(m[1])) items.push({ name: m[1].trim(), qty: +m[2], price: num(m[3]), amt: m[4] ? num(m[4]) : num(m[3]) * +m[2] }); }); return { store: storeOf(L), ...dateOf(t), items, total: totalOf(L) || items.reduce((a, i) => a + i.amt, 0) }; },
  };
  const payment = (files, opt = {}) => run(files, opt, `영수증 · 결제 완료 화면 캡처에서 한 건의 결제를 읽어 JSON 객체 하나로: {"amt":최종 결제 금액(숫자),"d":"YYYY-MM-DD","time":"HH:MM","store":"가게 · 판매처","orderNo":"주문번호(있으면)","pay":"결제수단(카드사 · 페이 이름만)","items":[{"name":"품목","qty":수량,"price":단가}]}. 연도가 없으면 ${new Date().getFullYear()}년. 할인 · 포인트를 뺀 실제 결제 금액을 amt로.`, PAY);
  const contact = (files, opt = {}) => run(files, opt, `명함 · 기관 안내문 · 간판 사진에서 기관 연락처를 읽어 JSON 객체 하나로: {"name":"기관 · 가게 이름","tel":"대표 전화","fax":"팩스","addr":"주소","email":"이메일","web":"누리집"}. 사람 이름 · 직함 · 휴대전화는 쓰지 말고 기관 대표 정보만.`, CONTACT);
  const statement = (files, opt = {}) => run(files, opt, `거래명세서 · 납품서 · 영수증에서 품목을 읽어 JSON 객체 하나로: {"store":"공급처","d":"YYYY-MM-DD","items":[{"name":"품목명","qty":수량,"price":단가,"amt":금액}],"total":합계 금액}.`, STMT);
  // ---- 🏦 은행 · 토스 · 카드사 거래내역 (엑셀 · CSV · PDF · 캡처) → [{d,time,merchant,amt,k:'out'|'in',memo,raw}] ----
  // 엑셀 · CSV는 머리줄(거래일시 · 출금액 · 입금액 · 잔액 · 적요 …)을 찾아 칸을 맞춰 읽어요. 잔액 칸은 금액으로 쓰지 않아요.
  const H = {
    d: /거래\s*일시|거래\s*일자|거래\s*일|이용\s*일시|이용\s*일자|이용\s*일|승인\s*일시|승인\s*일자|매출\s*일|결제\s*일|일자|날짜|일시|date/i,
    t: /^시간$|거래\s*시간|승인\s*시간|이용\s*시간|time/i,
    out: /출금|찾으신|지급\s*금액|보낸\s*금액|이용\s*금액|결제\s*금액|승인\s*금액|청구\s*금액|사용\s*금액|withdraw/i,
    in: /입금|맡기신|받은\s*금액|deposit/i,
    amt: /^금액$|거래\s*금액|^amount$/i,
    bal: /잔액|잔고|balance/i,
    desc: /적요|내용|가맹점|이용\s*하신\s*곳|거래처|받는\s*분|보낸\s*분|상대|메모|기재|사용처|상호|거래\s*내용|입금자|description/i,
    kind: /구분|거래\s*구분|입출|유형|type/i,
    cancel: /취소|상태|승인\s*구분/,
  };
  function dateCell(v) {
    if (v == null || v === '') return null;
    if (typeof v === 'number' && v > 20000 && v < 80000) { const d = new Date(Math.round((v - 25569) * 864e5)); return { d: `${d.getUTCFullYear()}-${z(d.getUTCMonth() + 1)}-${z(d.getUTCDate())}`, time: d.getUTCHours() || d.getUTCMinutes() ? `${z(d.getUTCHours())}:${z(d.getUTCMinutes())}` : '' }; }
    const s = String(v).trim(); let m = s.match(/(20\d\d)\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})/) || s.match(/^(\d{2})[.\-/](\d{1,2})[.\-/](\d{1,2})/);
    let y; if (m) { y = +m[1]; if (y < 100) y += 2000; } else { m = s.match(/^(\d{1,2})[.\-/월]\s*(\d{1,2})/); if (!m) return null; const now = new Date(); y = now.getFullYear(); if (+m[1] > now.getMonth() + 2) y--; m = [m[0], y, m[1], m[2]]; }
    const tm = s.match(/(\d{1,2}):(\d{2})/);
    return { d: `${y}-${z(m[2])}-${z(m[3])}`, time: tm ? `${z(tm[1])}:${tm[2]}` : '' };
  }
  function tableRows(rows) {
    // 머리줄 찾기: 날짜 칸 + (출금 · 입금 · 금액 칸) 이 있는 첫 줄 (위쪽 20줄 안)
    let hi = -1, col = {};
    for (let i = 0; i < Math.min(rows.length, 25); i++) {
      const r = (rows[i] || []).map((c) => String(c == null ? '' : c).replace(/\s+/g, ' ').trim()); const c = {};
      r.forEach((h, j) => { if (!h || h.length > 20) return; if (H.desc.test(h) && !H.bal.test(h) && !H.d.test(h)) (c.descs = c.descs || []).push(j); for (const k of ['bal', 'd', 't', 'out', 'in', 'amt', 'desc', 'kind', 'cancel']) if (c[k] == null && H[k].test(h) && !(k !== 'bal' && H.bal.test(h)) && !(k === 'd' && H.t.test(h) && !/일/.test(h))) { c[k] = j; break; } });
      if (c.d != null && (c.out != null || c.in != null || c.amt != null)) { hi = i; col = c; break; }
    }
    if (hi < 0) return null;
    const out = [];
    for (let i = hi + 1; i < rows.length; i++) {
      const r = rows[i] || []; const dd = dateCell(r[col.d]); if (!dd) continue;
      const GEN = /^(체크|체크카드|카드|이체|타행|당행|모바일|인뱅|인터넷|폰뱅킹|ATM|CD|CMS|자동이체|FB|대체|입금|출금|현금|이자|결제|타행이체|오픈뱅킹)$/;
      const dv = (col.descs || (col.desc != null ? [col.desc] : [])).map((j) => String(r[j] || '').trim()).filter(Boolean);
      const desc = (dv.find((x) => !GEN.test(x.replace(/\s/g, ''))) || dv[0] || '');
      if (/^(합\s*계|소\s*계|총\s*계|누\s*계)/.test(desc)) continue;
      const all = r.map((c) => String(c == null ? '' : c)).join(' ');
      if (/합계|소계|총\s*계/.test(all) && !desc) continue;
      let o = col.out != null ? num(r[col.out]) : 0, n = col.in != null ? num(r[col.in]) : 0;
      if (!o && !n && col.amt != null) { const v = num(r[col.amt]); const kd = col.kind != null ? String(r[col.kind] || '') : ''; if (/입금|받|환불|수입/.test(kd) || v < 0 && /입/.test(all)) n = Math.abs(v); else o = v; }
      if (!o && !n) continue;
      const cancel = (col.cancel != null && /취소/.test(String(r[col.cancel] || ''))) || /승인\s*취소|결제\s*취소/.test(all);
      const k = n && !o ? 'in' : 'out', amt = Math.round(Math.abs(o || n)) * (cancel && k === 'out' ? -1 : 1);
      out.push({ d: dd.d, time: dd.time || (col.t != null ? (String(r[col.t] || '').match(/\d{1,2}:\d{2}/) || [''])[0] : ''), merchant: (desc || (col.kind != null ? String(r[col.kind] || '') : '') || '거래').slice(0, 30), amt, k, raw: all.slice(0, 200), src: 'bank' });
    }
    return out;
  }
  function textRows(t) {
    // PDF · 캡처 글: 날짜로 시작하는 줄에서 금액을 찾아요. 금액이 2개 이상이면 마지막은 잔액으로 보고 빼요.
    const out = [];
    t.split('\n').map((l) => l.trim()).filter(Boolean).forEach((l) => {
      if (/합계|소계|총\s*계|결제\s*예정|청구\s*금액/.test(l)) return;
      const dd = dateCell(l); if (!dd) return;
      const rest = l.replace(/^(20\d\d|\d{2})?\s*[.\-/]?\s*\d{1,2}\s*[.\-/]\s*\d{1,2}(\s+\d{1,2}:\d{2}(:\d{2})?)?/, ' ');
      const ams = [...rest.matchAll(/-?[0-9]{1,3}(?:,[0-9]{3})+|-?\b[0-9]{3,9}\b/g)].map((m) => ({ v: num(m[0]), i: m.index, s: m[0] })).filter((a) => a.v);
      if (!ams.length) return;
      const pickA = ams.length >= 2 ? ams[ams.length - 2] : ams[0];
      const merchant = rest.slice(0, ams[0].i).replace(/\s+/g, ' ').replace(/^[\s\-:]+|[\s\-:]+$/g, '').slice(0, 30);
      const k = /입금|이자|환급|급여|받은/.test(l) && !/출금|결제|승인/.test(l) ? 'in' : 'out';
      out.push({ d: dd.d, time: dd.time, merchant: merchant || '거래', amt: Math.abs(Math.round(pickA.v)) * (/취소/.test(l) && k === 'out' ? -1 : 1), k, raw: l.slice(0, 200), src: 'bank' });
    });
    return out;
  }
  async function bankRows(files, opt = {}) {
    const all = [], fails = [];
    for (const f of (files || [])) {
      const nm = f.name || '파일';
      try {
        if (/\.(xlsx|xlsm|xls|csv)$/i.test(nm) || /sheet|excel|csv/.test(f.type || '')) {
          opt.onStep && opt.onStep(`${nm} 읽는 중…`); const R = await reader(); const r = await R.read(f);
          let got = []; (r.tables || []).forEach((tb) => { const x = tableRows(tb.rows || []); if (x) got = got.concat(x); });
          if (!got.length) got = textRows((r.tables || []).map((tb) => (tb.rows || []).map((rw) => rw.join(' ')).join('\n')).join('\n'));
          if (!got.length) fails.push(nm); all.push(...got.map((x) => ({ ...x, file: nm }))); continue;
        }
        if (useAI(opt) && (isImg(f) || isPdf(f))) {
          try {
            const j = await ai([f], `은행 · 토스 · 카드사 거래내역(명세서 · 화면 캡처)에서 모든 거래를 JSON 배열로: [{"d":"YYYY-MM-DD","time":"HH:MM 또는 빈칸","merchant":"적요 · 가맹점 · 상대","amt":금액(숫자, 잔액 아님),"k":"out(출금 · 결제) 또는 in(입금)"}]. 잔액 · 합계 · 한도 · 결제예정 금액은 빼요. 취소는 amt 음수. 연도가 없으면 ${new Date().getFullYear()}년.`, opt.onStep);
            const arr = (Array.isArray(j) ? j : j.items || []).filter((x) => x && +x.amt).map((x) => ({ d: /^\d{4}-\d\d-\d\d$/.test(x.d || '') ? x.d : '', time: x.time || '', merchant: String(x.merchant || '거래').slice(0, 30), amt: Math.round(+x.amt), k: x.k === 'in' ? 'in' : 'out', raw: '', src: 'ai', file: nm }));
            if (arr.length) { all.push(...arr); continue; }
          } catch (e) { console.warn(e); }
        }
        const t = await text([f], opt.onStep); const got = textRows(t); if (!got.length) fails.push(nm); all.push(...got.map((x) => ({ ...x, file: nm })));
      } catch (e) { console.error(e); fails.push(nm + ' (' + (e.message || e) + ')'); }
    }
    return { rows: all, fails };
  }
  // 📖 은행 · 토스 · 카드사 내역 파일 받는 법 (앱 메뉴 이름은 바뀔 수 있어요)
  const BANK_GUIDE = [
    ['토스 · 토스뱅크', '토스 앱 → 토스뱅크 계좌 → 위쪽 ‘관리’ → 거래내역서 발급 → 엑셀(또는 PDF) 고르기 → 기간 고르고 저장'],
    ['다른 은행 앱 (국민 · 신한 · 우리 · 하나 · 농협 · 카카오뱅크 등)', '앱 → 계좌 → 거래내역(입출금 내역) → ‘내보내기 · 저장 · 거래내역서 발급’ 메뉴 → 엑셀이나 PDF → 휴대폰에 저장. 메뉴가 안 보이면 인터넷뱅킹(PC)의 ‘거래내역 조회 → 엑셀 저장’이 가장 확실해요'],
    ['카드사 앱 (현대 · 삼성 · 신한 · 국민 등)', '앱 → 이용내역 → 기간 고르기 → ‘엑셀 저장 · 이용내역서 · 명세서 PDF’ 받기. 매달 오는 이메일 명세서(PDF)를 그대로 넣어도 돼요'],
    ['파일 저장이 어려우면', '거래내역 화면을 캡처해서 넣어요 (여러 장 한꺼번에 가능). AI가 연결돼 있으면 캡처도 정확히 읽어요'],
    ['자동으로 받고 싶으면 (안드로이드)', '토스 · 은행 · 카드 앱의 결제 · 입출금 푸시 알림을 켜 두고, 이 앱 설정에서 ‘결제 알림 자동 기록’을 켜요. 그다음부터는 결제할 때마다 저절로 들어와요'],
  ];
  function guideHtml(color) {
    return `<div style="font-size:14px;line-height:1.6">${BANK_GUIDE.map(([t, d], i) => `<div style="display:flex;gap:8px;margin:8px 0"><b style="flex:none;width:22px;height:22px;border-radius:50%;background:${color || '#2B5C74'};color:#fff;display:grid;place-items:center;font-size:12px">${i + 1}</b><div><b>${t}</b><div style="color:#555">${d}</div></div></div>`).join('')}
      <p style="font-size:12.5px;color:#888;margin-top:6px">은행 · 토스와 앱을 직접 잇는 연결은 금융당국 허가를 받은 마이데이터 사업자만 할 수 있어서, 이 방법(파일 · 캡처 · 알림)으로 가져와요. 받은 파일은 이 기기에서 읽고, 계좌번호는 저장하지 않아요.</p></div>`;
  }
  window.MReceipt = { pick, text, payment, contact, statement, bankRows, tableRows, textRows, guideHtml, BANK_GUIDE, today };
})();
