/* app.js — 셀프로(Self Law): 내 사건을 내가 준비하는 법률 도우미
 * 사건 관리 · 서면 작성(한국 · 미국 · 일본 · 중국 · EU) · 국제소송 길잡이 · 기한 계산 · 법령 · 판례 찾기 · 문서 분석 · AI 상담
 * 개인정보: 사건 · 당사자 정보는 이 기기에만 저장. AI에는 이름 · 주소를 [P] · [D] 자리표로 바꿔 보내고, 돌아온 글에서 다시 채워 넣어요. */
'use strict';
(function () {
  const $ = (s) => document.querySelector(s), esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const D = window.SL, COLOR = '#3D5A45', KEY = 'selflaw:';
  const LS = { get(k, d) { try { const v = localStorage.getItem(KEY + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) { toast('저장 공간이 부족해요 — 백업 후 오래된 사건을 지워 주세요'); } } };
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const addDays = (s, n) => { const d = new Date(s + 'T00:00'); d.setDate(d.getDate() + n); return ymd(d); };
  const addMonths = (s, n) => { const d = new Date(s + 'T00:00'); d.setMonth(d.getMonth() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const dleft = (s) => Math.ceil((new Date(s + 'T00:00') - new Date(today() + 'T00:00')) / 864e5);
  function toast(t) { const e = document.createElement('div'); e.className = 'toast'; e.textContent = t; document.body.appendChild(e); setTimeout(() => e.remove(), 2400); }
  const hasAI = () => !!(window.MAI && MAI.has());
  const needAI = () => { if (hasAI()) return true; toast('AI를 연결하면 쓸 수 있어요 (키는 이 기기에만 저장)'); if (window.MAI) MAI.setup({ color: COLOR }); return false; };
  const CUR = { kr: ['KRW', '원'], us: ['USD', '$'], jp: ['JPY', '円'], cn: ['CNY', '元'], eu: ['EUR', '€'] };
  const num = (v) => +String(v || '').replace(/[^\d.]/g, '') || 0;

  /* ---------- 사건 ---------- */
  let CASES = LS.get('cases', []), view = 'home', cid = null, docType = null, jurSel = LS.get('jur', 'kr');
  const save = () => LS.set('cases', CASES), C = () => CASES.find((x) => x.id === cid);
  const blank = (j) => ({ id: 'c' + Date.now().toString(36), at: Date.now(), title: '새 사건', jur: j || 'kr', role: 'plaintiff', kind: 'loan', p: '', pa: '', pt: '', d: '', da: '', dtype: 'individual', amt: '', d1: '', d2: '', rate: '', late: 'serve', fact: '', proof: '', court: '', caseNo: '', crime: '', events: [], dl: [], docs: {} });

  /* ---------- 날짜 · 금액 표기 ---------- */
  const krDate = (s) => s ? s.replace(/-0?/g, '. ') + '.' : '○○○○. ○. ○.';
  const jpDate = (s) => { if (!s) return '令和○年○月○日'; const [y, m, d] = s.split('-').map(Number); return `令和${y - 2018}年${m}月${d}日`; };
  const cnDate = (s) => { if (!s) return '××××年××月××日'; const [y, m, d] = s.split('-').map(Number); return `${y}年${m}月${d}日`; };
  const enDate = (s) => s ? new Date(s + 'T00:00').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : '[date]';
  const deDate = (s) => s ? s.split('-').reverse().join('.') : '[Datum]';
  const money = (c, v) => { const a = num(v ?? c.amt); if (!a) return { kr: '○○○원', us: '$[amount]', jp: '金○○円', cn: '××元', eu: '[Betrag] EUR' }[c.jur]; const s = a.toLocaleString('en-US'); return { kr: a.toLocaleString('ko-KR') + '원', us: '$' + s, jp: '金' + s + '円', cn: s + '元', eu: s.replace(/,/g, '.') + ' EUR' }[c.jur]; };
  const TR = (c) => c.fact ? `\n[아래는 한국어 원문 — 법원 언어로 번역하세요 · 🤖 AI로 본문 쓰기]\n${c.fact}` : '';
  const proofs = (c, def) => (c.proof || def.join('\n')).split('\n').map((x) => x.trim()).filter(Boolean);

  /* ---------- 서면 양식 ---------- */
  const KR_KIND = {
    loan: { k: '대여금', cause: (c) => `1. 원고는 ${krDate(c.d1)} 피고에게 ${money(c)}을 변제기 ${krDate(c.d2)}${c.rate ? ', 이자 연 ' + c.rate + '%' : ''}로 정하여 빌려주었습니다(갑 제1호증).\n2. 그런데 피고는 변제기가 지났는데도 위 돈을 갚지 않고 있습니다.\n3. 따라서 피고는 원고에게 대여금 ${money(c)}과 이에 대한 지연손해금을 지급할 의무가 있습니다.`, ev: ['차용증', '계좌이체 내역', '문자 · 메신저 대화'] },
    goods: { k: '물품대금', cause: (c) => `1. 원고는 ${krDate(c.d1)} 피고와 물품(용역) 공급 계약을 맺고 약정대로 공급을 마쳤습니다(갑 제1호증).\n2. 피고는 대금 ${money(c)}을 ${krDate(c.d2)}까지 지급하기로 하였으나 지금까지 지급하지 않고 있습니다.\n3. 따라서 피고는 원고에게 위 대금과 지연손해금을 지급할 의무가 있습니다.`, ev: ['계약서 · 견적서', '거래명세서 · 세금계산서', '납품 · 완료 확인 자료'] },
    deposit: { k: '임대차보증금 반환', cause: (c) => `1. 원고는 ${krDate(c.d1)} 피고와 임대차계약을 맺고 보증금 ${money(c)}을 지급하였습니다(갑 제1호증).\n2. 임대차가 끝나 원고는 ${krDate(c.d2)} 피고에게 목적물을 인도하였으나 피고는 보증금을 돌려주지 않고 있습니다.\n3. 따라서 피고는 원고에게 보증금 ${money(c)}과 지연손해금을 지급할 의무가 있습니다.`, ev: ['임대차계약서', '보증금 입금 내역', '인도(이사 · 열쇠 반환) 자료', '내용증명'] },
    tort: { k: '손해배상(기)', cause: (c) => `1. 피고는 ${krDate(c.d1)} [행위 내용]으로 원고에게 손해를 입혔습니다.\n2. 원고의 손해는 [항목별 금액] 합계 ${money(c)}입니다(갑 제1호증 이하).\n3. 따라서 피고는 불법행위자로서 원고에게 위 손해를 배상할 의무가 있습니다(민법 제750조).`, ev: ['사진 · 영상', '진단서 · 영수증', '수리비 견적 · 영수증'] },
    wage: { k: '임금', cause: (c) => `1. 원고는 ${krDate(c.d1)}부터 ${krDate(c.d2)}까지 피고에게 고용되어 근로하였습니다(갑 제1호증).\n2. 피고는 원고의 임금 및 퇴직금 합계 ${money(c)}을 지급하지 않고 있습니다(갑 제2호증 체불금품 확인원).\n3. 따라서 피고는 원고에게 위 돈과 지연이자를 지급할 의무가 있습니다(근로기준법 제36조 · 제37조).`, ev: ['근로계약서', '체불임금 등 사업주 확인서 · 체불금품 확인원', '급여 이체 내역'] },
    etc: { k: '금전 청구', cause: (c) => `1. [원고와 피고의 관계]\n2. [청구하는 돈이 생긴 이유와 날짜]\n3. 따라서 피고는 원고에게 ${money(c)}을 지급할 의무가 있습니다.`, ev: ['관련 계약서 · 영수증'] },
  };
  const krLate = (c, from) => c.late === 'wage20' ? `${krDate(addDays(c.d2 || today(), 14))}부터 다 갚는 날까지 연 20%의 비율로 계산한 돈` : c.late === 'serve' || !from ? `이 사건 ${from === 'order' ? '지급명령 정본' : '소장 부본'} 송달 다음 날부터 다 갚는 날까지 연 12%의 비율로 계산한 돈` : `${krDate(addDays(c.late === 'due' ? (c.d2 || c.d1) : c.d1, 1))}부터 ${from === 'order' ? '지급명령 정본' : '소장 부본'} 송달일까지는 연 ${c.late === 'biz' ? 6 : 5}%의, 그 다음 날부터 다 갚는 날까지는 연 12%의 각 비율로 계산한 돈`;
  const krHead = (c, a, b) => `${a}   ${c.p || '○○○'}\n         ${c.pa || '(주소)'}${c.pt ? '\n         연락처 ' + c.pt : ''}\n${b}   ${c.d || '○○○'}\n         ${c.da || '(주소)'}`;
  const KR = {
    complaint: (c) => { const K = KR_KIND[c.kind] || KR_KIND.etc; return `소      장\n\n${krHead(c, '원  고', '피  고')}\n\n${K.k} 청구의 소\n\n청 구 취 지\n\n1. 피고는 원고에게 ${money(c)} 및 이에 대하여 ${krLate(c, 'suit')}을 지급하라.\n2. 소송비용은 피고가 부담한다.\n3. 제1항은 가집행할 수 있다.\n라는 판결을 구합니다.\n\n청 구 원 인\n\n${K.cause(c)}${c.fact ? '\n\n[추가 사실]\n' + c.fact : ''}\n\n입 증 방 법\n\n${proofs(c, K.ev).map((x, i) => `1. 갑 제${i + 1}호증  ${x}`).join('\n')}\n\n첨 부 서 류\n\n1. 위 입증방법          각 1통\n1. 소장 부본            1통\n1. 송달료 납부서         1통\n\n${krDate(today())}\n\n위 원고  ${c.p || '○○○'}  (서명 또는 날인)\n\n${c.court || '○○지방법원'}  귀중`; },
    order: (c) => { const K = KR_KIND[c.kind] || KR_KIND.etc; return `지 급 명 령 신 청 서\n\n${krHead(c, '채 권 자', '채 무 자').replace(/\n {9}/g, '\n           ')}\n\n${K.k} 청구의 독촉사건\n\n신 청 취 지\n\n채무자는 채권자에게 아래 청구금액 및 독촉절차비용을 지급하라\n라는 지급명령을 구합니다.\n\n1. 청구금액: ${money(c)} 및 이에 대하여 ${krLate(c, 'order')}\n2. 독촉절차비용: 인지대 · 송달료 (접수 시 금액)\n\n신 청 이 유\n\n${K.cause(c).replace(/원고/g, '채권자').replace(/피고/g, '채무자')}${c.fact ? '\n\n[추가 사실]\n' + c.fact : ''}\n\n첨 부 서 류\n\n${proofs(c, K.ev).map((x, i) => `${i + 1}. ${x}`).join('\n')}\n\n${krDate(today())}\n\n위 채권자  ${c.p || '○○○'}  (서명 또는 날인)\n\n${c.court || '○○지방법원'}  귀중`; },
    demand: (c) => { const K = KR_KIND[c.kind] || KR_KIND.etc; return `최  고  서 (내용증명)\n\n발 신 인   ${c.p || '○○○'}  ${c.pa || '(주소)'}\n수 신 인   ${c.d || '○○○'}  ${c.da || '(주소)'}\n\n제목: ${K.k} 지급 최고\n\n1. 귀하의 건승을 기원합니다.\n2. ${K.cause(c).replace(/원고/g, '발신인').replace(/피고/g, '귀하').replace(/\(갑 제\d+호증[^)]*\)/g, '').split('\n').slice(0, 2).map((x) => x.replace(/^\d+\. /, '')).join(' ')}\n3. 이에 발신인은 귀하에게 이 서면을 받은 날부터 7일 안에 위 ${money(c)}을 지급하여 주실 것을 최고합니다. 지급 방법은 발신인에게 연락하여 주시기 바랍니다.\n4. 위 기한까지 이행하지 않으시면 부득이 지급명령 신청 또는 민사소송 등 법적 절차를 진행할 수밖에 없으며, 이 경우 지연손해금과 소송비용도 함께 청구하게 됨을 알려 드립니다.${c.fact ? '\n\n[경위]\n' + c.fact : ''}\n\n${krDate(today())}\n\n발신인  ${c.p || '○○○'}  (서명 또는 날인)`; },
    answer: (c) => `답  변  서\n\n사    건   ${c.caseNo || '20○○가단○○○○'}  ${(KR_KIND[c.kind] || KR_KIND.etc).k}\n원    고   ${c.d || '○○○'}\n피    고   ${c.p || '○○○'}\n\n위 사건에 관하여 피고는 다음과 같이 답변합니다.\n\n청구취지에 대한 답변\n\n1. 원고의 청구를 기각한다.\n2. 소송비용은 원고가 부담한다.\n라는 판결을 구합니다.\n\n청구원인에 대한 답변\n\n1. 인정하는 사실: [원고 주장 중 맞는 부분]\n2. 부인하는 사실: [원고 주장 중 사실과 다른 부분]\n3. 피고의 주장: ${c.fact || '[변제 · 상계 · 소멸시효 등 피고의 항변과 그 근거]'}\n\n입 증 방 법\n\n${proofs(c, ['[피고 증거]']).map((x, i) => `1. 을 제${i + 1}호증  ${x}`).join('\n')}\n\n${krDate(today())}\n\n위 피고  ${c.p || '○○○'}  (서명 또는 날인)\n\n${c.court || '○○지방법원'}  귀중`,
    brief: (c) => `준 비 서 면\n\n사    건   ${c.caseNo || '20○○가단○○○○'}\n원    고   ${c.role === 'defendant' ? (c.d || '○○○') : (c.p || '○○○')}\n피    고   ${c.role === 'defendant' ? (c.p || '○○○') : (c.d || '○○○')}\n\n위 사건에 관하여 ${c.role === 'defendant' ? '피고' : '원고'}는 다음과 같이 변론을 준비합니다.\n\n1. 상대방 주장에 대한 반박\n   [상대방 서면의 주장을 하나씩 적고 반박]\n\n2. ${c.role === 'defendant' ? '피고' : '원고'}의 주장\n   ${c.fact || '[사실관계와 법적 근거]'}\n\n3. 결론\n   [구하는 판단]\n\n입 증 방 법\n\n${proofs(c, ['[추가 증거]']).map((x, i) => `1. ${c.role === 'defendant' ? '을' : '갑'} 제${i + 1}호증  ${x}`).join('\n')}\n\n${krDate(today())}\n\n위 ${c.role === 'defendant' ? '피고' : '원고'}  ${c.p || '○○○'}  (서명 또는 날인)\n\n${c.court || '○○지방법원'}  귀중`,
    criminal: (c) => `고  소  장\n\n고 소 인   ${c.p || '○○○'}  ${c.pa || '(주소)'}${c.pt ? '  연락처 ' + c.pt : ''}\n피고소인   ${c.d || '○○○ (모르면 성명불상)'}  ${c.da || '(주소 · 연락처 아는 만큼)'}\n\n고 소 취 지\n\n고소인은 피고소인을 ${c.crime || '[죄명]'}(으)로 고소하오니 철저히 수사하여 처벌하여 주시기 바랍니다.\n\n범 죄 사 실\n\n${c.fact || `피고소인은 ${krDate(c.d1)} [장소]에서 [행위]하였습니다.`}\n\n고 소 이 유\n\n[피해 경위 · 피해 정도 · 처벌을 원하는 이유]\n\n증 거 자 료\n\n${proofs(c, ['[증거]']).map((x, i) => `${i + 1}. ${x}`).join('\n')}\n\n관련 사건의 수사 및 재판 여부\n\n1. 중복 고소 여부: 없음 / 있음\n2. 관련 형사사건 수사 · 재판 여부: 없음 / 있음\n3. 관련 민사소송 여부: 없음 / 있음\n\n이 고소장에 적은 내용은 고소인이 알고 있는 사실 그대로이며, 사실이 아닌 내용을 적으면 무고죄로 처벌받을 수 있음을 알고 있습니다.\n\n${krDate(today())}\n\n고소인  ${c.p || '○○○'}  (서명 또는 날인)\n\n${c.court || '○○경찰서장'}  귀하`,
    memo: (c) => memoKo(c),
  };
  function memoKo(c) { const J = D.jur[c.jur]; return `법률검토 보고서\n\n작성일: ${krDate(today())}\n사건: ${c.title}\n관할 후보: ${J.f} ${J.n} (${J.court})\n우리 쪽: ${({ plaintiff: '원고(청구하는 쪽)', defendant: '피고(청구받은 쪽)', complainant: '고소인', creditor: '채권자' })[c.role] || ''}\n청구 금액: ${money(c)}\n\n1. 사안 개요\n${c.fact || '[사실관계]'}\n\n2. 쟁점\n[청구 근거 · 상대방 예상 주장]\n\n3. 관련 법령 · 판례\n[조문 · 판례 — 원문 확인 필요]\n\n4. 증거\n${proofs(c, ['[증거 목록]']).map((x) => '- ' + x).join('\n')}\n\n5. 절차 선택\n- 관할: ${J.court}\n- 본인소송: ${J.self}\n${J.notes.map((x) => '- ' + x).join('\n')}\n\n6. 송달 · 집행 (국제 사건이면)\n${D.intl.slice(0, 4).map(([t, x]) => `- ${t}: ${x}`).join('\n')}\n\n7. 결론 및 권고\n[권고 절차 · 비용 · 예상 기간]\n\n※ 이 보고서는 스스로 준비하기 위한 참고 초안이며 법률 자문이 아니에요.`; }
  const US_COUNT = (c) => c.kind === 'tort' ? ['Negligence', 'Defendant owed Plaintiff a duty of reasonable care.', 'Defendant breached that duty by [conduct].', 'Defendant\'s breach was the actual and proximate cause of Plaintiff\'s injuries.'] : c.kind === 'etc' ? ['Unjust Enrichment', 'Plaintiff conferred a benefit on Defendant.', 'Defendant knowingly accepted and retained the benefit.', 'It would be inequitable for Defendant to retain the benefit without paying its value.'] : ['Breach of Contract', `On or about ${enDate(c.d1)}, Plaintiff and Defendant entered into a valid and enforceable agreement.`, 'Plaintiff performed all obligations under the agreement.', `Defendant breached the agreement by failing to pay ${money(c)} when due on ${enDate(c.d2)}.`];
  const US = {
    complaint: (c) => { const [cnt, a, b2, c2] = US_COUNT(c), big = num(c.amt) > 75000; return `UNITED STATES DISTRICT COURT\nFOR THE ${(c.court || '[DISTRICT] DISTRICT OF [STATE]').toUpperCase()}\n\n${c.p || '[PLAINTIFF NAME]'},\n        Plaintiff,\n    v.                                   Civil Action No. __________\n${c.d || '[DEFENDANT NAME]'},\n        Defendant.\n\nCOMPLAINT\n\nPlaintiff ${c.p || '[Name]'}, appearing pro se, alleges as follows:\n\nPARTIES\n1. Plaintiff is an individual residing at ${c.pa || '[address]'}, and is a citizen of the Republic of Korea.\n2. Defendant is ${c.dtype === 'company' ? 'a corporation' : 'an individual'} ${c.dtype === 'company' ? 'with its principal place of business' : 'residing'} at ${c.da || '[address]'}.\n\nJURISDICTION AND VENUE\n3. This Court has subject-matter jurisdiction under 28 U.S.C. § 1332(a)(2) because this action is between a citizen of a State and a citizen or subject of a foreign state, and the amount in controversy exceeds $75,000, exclusive of interest and costs.${big ? '' : ' [확인: 청구액이 7만 5천 달러 이하라면 연방 다양성 관할이 없어요 — 주 법원 · Small Claims를 검토하세요]'}\n4. Venue is proper in this District under 28 U.S.C. § 1391(b) because Defendant resides in this District or a substantial part of the events giving rise to the claim occurred here.\n\nFACTS\n5. [Facts in numbered paragraphs]${TR(c)}\n\nCOUNT I — ${cnt.toUpperCase()}\n6. Plaintiff incorporates the preceding paragraphs.\n7. ${a}\n8. ${b2}\n9. ${c2}\n10. As a direct result, Plaintiff has suffered damages of not less than ${money(c)}.\n\nPRAYER FOR RELIEF\nWHEREFORE, Plaintiff respectfully requests that the Court enter judgment in Plaintiff's favor and award:\n  a. damages in the amount of ${money(c)};\n  b. pre- and post-judgment interest as allowed by law;\n  c. the costs of this action; and\n  d. such other relief as the Court deems just and proper.\n\nEXHIBITS\n${proofs(c, ['[Exhibit]']).map((x, i) => `Exhibit ${i + 1}: ${x}`).join('\n')}\n\nDated: ${enDate(today())}\n\nRespectfully submitted,\n\n/s/ ${c.p || '[Name]'}\n${c.p || '[Name]'}, pro se\n${c.pa || '[Address]'}\n${c.pt || '[Phone / Email]'}`; },
    demand: (c) => `${enDate(today())}\n\nVIA EMAIL AND CERTIFIED MAIL\n\n${c.d || '[Recipient]'}\n${c.da || '[Address]'}\n\nRe: Demand for Payment of ${money(c)}\n\nDear ${c.d || 'Sir or Madam'}:\n\nI write regarding the ${({ loan: 'loan', goods: 'payment for goods and services', deposit: 'security deposit', tort: 'damages you caused', wage: 'unpaid wages', etc: 'amount' })[c.kind]} of ${money(c)}${c.d2 ? ', which was due on ' + enDate(c.d2) : ''}. Despite the due date having passed, I have not received payment.${TR(c)}\n\nPlease pay the full amount of ${money(c)} within fourteen (14) days of the date of this letter. If I do not receive payment by then, I intend to pursue all available legal remedies, including filing a lawsuit to recover the amount owed, interest, and costs, without further notice.\n\nThis letter is sent in an effort to resolve this matter without litigation and is without prejudice to my rights.\n\nSincerely,\n\n${c.p || '[Name]'}\n${c.pa || '[Address]'}\n${c.pt || '[Contact]'}`,
    memo: (c) => `MEMORANDUM\n\nTO: File\nFROM: ${c.p || '[Name]'}\nDATE: ${enDate(today())}\nRE: ${c.title} — claim against ${c.d || '[Defendant]'}\n\nQUESTION PRESENTED\n[Whether ...]\n\nBRIEF ANSWER\n[Likely yes/no, because ...]\n\nFACTS\n[Facts]${TR(c)}\n\nDISCUSSION\nI. Jurisdiction and venue\nII. ${US_COUNT(c)[0]}\nIII. Defenses and risks\nIV. Service on a defendant abroad / enforcement\n\nCONCLUSION\n[Recommendation]\n\n[Authorities must be verified before use.]`,
  };
  const JP_KIND = { loan: ['貸金返還請求事件', '金銭を貸し付けた'], goods: ['売買代金請求事件', '商品を売り渡した'], deposit: ['敷金返還請求事件', '建物を賃借し、敷金を差し入れた'], tort: ['損害賠償請求事件', '損害を受けた'], wage: ['賃金請求事件', '雇用され労務を提供した'], etc: ['金員請求事件', '金員の支払を受ける権利を有する'] };
  const JP = {
    complaint: (c) => { const [ev, verb] = JP_KIND[c.kind] || JP_KIND.etc, small = num(c.amt) && num(c.amt) <= 1400000; return `訴　　　状\n\n${jpDate(today())}\n\n${c.court || (small ? '○○簡易裁判所' : '○○地方裁判所')}　御中\n\n原告　${c.p || '○○○○'}　印\n\n〒　${c.pa || '（住所）'}\n原告　${c.p || '○○○○'}\n${c.pt ? '電話　' + c.pt + '\n' : ''}\n〒　${c.da || '（住所）'}\n被告　${c.d || '○○○○'}\n\n${ev}\n訴訟物の価額　${money(c).replace('金', '')}\n貼用印紙額　　○○○○円\n\n第１　請求の趣旨\n１　被告は、原告に対し、${money(c)}及びこれに対する${jpDate(c.d2 ? addDays(c.d2, 1) : '')}から支払済みまで年○パーセントの割合による金員を支払え。\n２　訴訟費用は被告の負担とする。\nとの判決並びに仮執行の宣言を求める。\n\n第２　請求の原因\n１　原告は、被告に対し、${jpDate(c.d1)}、${verb}（甲第１号証）。\n２　被告は、${jpDate(c.d2)}を経過しても、${money(c)}を支払わない。\n３　よって、原告は、被告に対し、${money(c)}及びこれに対する遅延損害金の支払を求める。${TR(c)}\n\n証拠方法\n${proofs(c, ['［証拠］']).map((x, i) => `甲第${i + 1}号証　${x}`).join('\n')}\n\n附属書類\n１　訴状副本　１通\n２　甲号証写し　各１通`; },
    demand: (c) => `催　告　書\n\n${jpDate(today())}\n\n〒${c.da || '（住所）'}\n${c.d || '○○○○'}　殿\n\n〒${c.pa || '（住所）'}\n${c.p || '○○○○'}\n\n前略　私は、貴殿に対し、${jpDate(c.d1)}、${(JP_KIND[c.kind] || JP_KIND.etc)[1]}ところ、貴殿は支払期限である${jpDate(c.d2)}を経過しても${money(c)}を支払っておりません。${TR(c)}\n\nつきましては、本書面到達後14日以内に上記金員をお支払いくださいますよう催告いたします。期限内にお支払いいただけない場合には、法的手続をとることを申し添えます。\n\n草々`,
    memo: (c) => `法的検討メモ\n\n作成日：${jpDate(today())}\n件名：${c.title}\n\n１　事案の概要\n［事実］${TR(c)}\n\n２　争点\n\n３　関係法令・判例（要確認）\n\n４　検討\n\n５　手続の選択（管轄・送達・費用）\n\n６　結論`,
  };
  const CN_KIND = { loan: '民间借贷纠纷', goods: '买卖合同纠纷', deposit: '房屋租赁合同纠纷', tort: '侵权责任纠纷', wage: '劳动争议（须先经劳动仲裁）', etc: '合同纠纷' };
  const CN = {
    complaint: (c) => `民 事 起 诉 状\n\n原告：${c.p || '×××'}，住址：${c.pa || '××'}，联系方式：${c.pt || '××'}。\n被告：${c.d || '×××'}${c.dtype === 'company' ? '（法定代表人：×××，职务：××）' : ''}，住址：${c.da || '××'}。\n\n案由：${CN_KIND[c.kind] || CN_KIND.etc}\n\n诉讼请求：\n1. 判令被告向原告支付${money(c)}；\n2. 判令被告支付逾期付款利息（以${money(c)}为基数，自${cnDate(c.d2 ? addDays(c.d2, 1) : '')}起按全国银行间同业拆借中心公布的一年期贷款市场报价利率计算至实际清偿之日止）；\n3. 本案诉讼费用由被告承担。\n\n事实与理由：\n${cnDate(c.d1)}，原告与被告[事实]。被告至今未履行付款义务。${TR(c)}\n为维护原告的合法权益，特依法向贵院提起诉讼，请依法判决。\n\n证据和证据来源，证人姓名和住所：\n${proofs(c, ['[证据]']).map((x, i) => `${i + 1}. ${x}`).join('\n')}\n\n此致\n${c.court || '××人民法院'}\n\n具状人：${c.p || '×××'}\n${cnDate(today())}\n\n附：本起诉状副本 ${'1'} 份`,
    demand: (c) => `催 告 函\n\n致：${c.d || '×××'}\n地址：${c.da || '××'}\n\n本人${c.p || '×××'}与贵方于${cnDate(c.d1)}发生${CN_KIND[c.kind] || '合同'}关系，贵方应于${cnDate(c.d2)}前支付${money(c)}，但至今未付。${TR(c)}\n\n现特函告：请贵方于收到本函之日起十五日内付清上述款项。逾期未付的，本人将依法提起诉讼，并主张利息及诉讼费用等全部损失。\n\n催告人：${c.p || '×××'}\n${cnDate(today())}`,
    memo: (c) => `法律分析报告\n\n日期：${cnDate(today())}\n案件：${c.title}\n\n一、案件概况\n[事实]${TR(c)}\n\n二、争议焦点\n\n三、相关法律规定（需核实）\n\n四、分析\n\n五、程序选择（管辖、送达、费用、期间）\n\n六、结论与建议`,
  };
  const DE_KIND = { loan: 'Rückzahlung eines Darlehens', goods: 'Kaufpreis / Werklohn', deposit: 'Rückzahlung der Mietkaution', tort: 'Schadensersatz', wage: 'Arbeitslohn', etc: 'Zahlung' };
  const EU = {
    complaint: (c) => `An das\n${c.court || 'Amtsgericht [Ort]'}\n\nKlage\n\nder/des ${c.p || '[Name]'}, ${c.pa || '[Anschrift]'}\n– Kläger(in) –\n\ngegen\n\n${c.d || '[Name]'}, ${c.da || '[Anschrift]'}\n– Beklagte(r) –\n\nwegen: ${DE_KIND[c.kind] || 'Zahlung'}\nStreitwert: ${money(c)}\n\nIch erhebe Klage und werde beantragen:\n\n1. Die/Der Beklagte wird verurteilt, an die/den Kläger(in) ${money(c)} nebst Zinsen in Höhe von ${c.late === 'biz' ? '9' : '5'} Prozentpunkten über dem jeweiligen Basiszinssatz seit dem ${deDate(c.d2 ? addDays(c.d2, 1) : '')} zu zahlen.\n2. Die/Der Beklagte trägt die Kosten des Rechtsstreits.\n\nBegründung:\n\nI. Sachverhalt\nAm ${deDate(c.d1)} [Sachverhalt].${TR(c)}\n\nBeweis:\n${proofs(c, ['[Beweismittel]']).map((x, i) => `Anlage K${i + 1}: ${x}`).join('\n')}\n\nII. Rechtliche Würdigung\n[Anspruchsgrundlage]\n\n${deDate(today())}\n\n${c.p || '[Unterschrift]'}`,
    demand: (c) => `${c.p || '[Name]'}, ${c.pa || '[Anschrift]'}\n\n${c.d || '[Empfänger]'}\n${c.da || '[Anschrift]'}\n\n${deDate(today())}\n\nZahlungsaufforderung über ${money(c)}\n\nSehr geehrte Damen und Herren,\n\nnach unserer Vereinbarung vom ${deDate(c.d1)} war der Betrag von ${money(c)} bis zum ${deDate(c.d2)} fällig. Eine Zahlung ist bis heute nicht eingegangen.${TR(c)}\n\nIch fordere Sie auf, den Betrag bis zum ${deDate(addDays(today(), 14))} zu zahlen. Nach fruchtlosem Fristablauf werde ich ohne weitere Ankündigung gerichtliche Schritte einleiten.\n\nMit freundlichen Grüßen\n\n${c.p || '[Name]'}`,
    smallclaim: (c) => `European Small Claims Procedure — Form A 작성 메모 (영어로 칸에 옮겨 적어요)\n\n[Court] ${c.court || 'Competent court in the Member State of the defendant\'s domicile (or other ground)'}\n[Claimant] ${c.p || '[Name]'}, ${c.pa || '[Address]'}\n[Defendant] ${c.d || '[Name]'}, ${c.da || '[Address]'}\n[Cross-border nature] Claimant domiciled in [Member State]; Defendant domiciled in [Member State]\n[Value of claim] ${money(c)} (must not exceed EUR 5,000, excluding interest and costs)\n[Interest] Statutory interest from ${enDate(c.d2 ? addDays(c.d2, 1) : '')}\n[Details of the claim] On ${enDate(c.d1)}, [facts]. Payment was due on ${enDate(c.d2)} and has not been made.${TR(c)}\n[Evidence] ${proofs(c, ['[Document]']).join('; ')}\n[Oral hearing] Not requested (written procedure)\n\n※ 덴마크를 뺀 EU 회원국 사이 분쟁에만 쓸 수 있어요. 한국에 사는 사람이 EU 상대를 상대로 하려면 상대 나라 국내 절차를 먼저 확인하세요.`,
    memo: (c) => US.memo(c),
  };
  const TPL = { kr: KR, us: US, jp: JP, cn: CN, eu: EU };
  const render1 = (c, t) => (c.docs && c.docs[t]) || (TPL[c.jur][t] ? TPL[c.jur][t](c) : '');

  /* ---------- 한국 비용 ---------- */
  const stamp = (v) => { if (!(v > 0)) return 0; let x = v < 1e7 ? v * 50 / 1e4 : v < 1e8 ? v * 45 / 1e4 + 5000 : v < 1e9 ? v * 40 / 1e4 + 55000 : v * 35 / 1e4 + 555000; return x < 1000 ? 1000 : Math.floor(x / 100) * 100; };

  /* ---------- 개인정보 가리기 (AI 보낼 때) ---------- */
  const MASK = (c) => [[c.p, '[P]'], [c.d, '[D]'], [c.pa, '[P_ADDR]'], [c.da, '[D_ADDR]'], [c.pt, '[P_CONTACT]']].filter(([a]) => a && a.length > 1);
  const mask = (c, t) => { let s = String(t || ''); MASK(c).forEach(([a, b]) => { s = s.split(a).join(b); }); return s; };
  const unmask = (c, t) => { let s = String(t || ''); MASK(c).forEach(([a, b]) => { s = s.split(b).join(a); }); return s; };

  /* ---------- 법령 (마음 패스의 조문 데이터 같이 써요) ---------- */
  let IDX = null; const LAW = {}, BASES = ['../exam/data/', '../ex/data/', 'exam-data/'];
  let BASE = null;
  async function loadIdx() { if (IDX) return IDX; for (const b of BASES) { try { const r = await fetch(b + 'index.json'); if (r.ok) { IDX = await r.json(); BASE = b; return IDX; } } catch (e) { } } return null; }
  async function loadLaw(k) { if (LAW[k]) return LAW[k]; LAW[k] = await (await fetch(BASE + encodeURIComponent(k) + '.json')).json(); return LAW[k]; }
  async function findArticles(q, n) { const I = await loadIdx(); if (!I) return []; const words = [...new Set(String(q).replace(/[^\w가-힣\s]/g, ' ').split(/\s+/).filter((w) => w.length >= 2))].slice(0, 12), hits = [];
    for (const l of I.laws) { const d = await loadLaw(l.k); d.arts.forEach((a) => { const t = a.n + ' ' + (a.t || '') + ' ' + a.x.join(' '); let s = 0, m = 0; words.forEach((w) => { if (t.includes(w)) { m++; s += ((a.t || '').includes(w) ? 3 : 1) * Math.min(3, w.length - 1); } }); if (m) hits.push({ law: d.law, a, s: m * 20 + s }); }); }
    return hits.sort((x, y) => y.s - x.s).slice(0, n || 6); }

  if (window.MI18N) MI18N.add([['내 사건', 'My cases', 'マイ事件'], ['서면', 'Documents', '書面'], ['국제', 'International', '国際'], ['찾기', 'Search', '検索'], ['문서 분석', 'Analyze', '文書分析'], ['AI 상담', 'AI help', 'AI相談'], ['내 사건을 내가 준비해요', 'Prepare your own case', '自分の事件を自分で準備'], ['바로 하기', 'Quick start', 'すぐに始める'], ['백업', 'Backup', 'バックアップ'], ['새 사건', 'New case', '新しい事件'], ['기한 알림', 'Deadline reminders', '期限通知'], ['홈 화면에 설치', 'Install on home screen', 'ホーム画面に追加'], ['셀프로 소개하기', 'Share Self Law', 'セルフローを紹介'], ['국제소송 길잡이', 'Cross-border guide', '国際訴訟ガイド'], ['기한 계산', 'Deadline calculator', '期限計算'], ['받은 서류 분석', 'Analyze received papers', '受け取った書類の分析']]);
  /* ---------- 화면 ---------- */
  const TABS = [['home', '🏠', '내 사건'], ['draft', '📝', '서면'], ['intl', '🌐', '국제'], ['find', '🔎', '찾기'], ['doc', '📄', '문서 분석'], ['ask', '💬', 'AI 상담']];
  const TABOF = { case: 'home', dl: 'home' };
  const jurChips = (cur, act) => `<div class="chips">${Object.entries(D.jur).map(([k, j]) => `<button data-act="${act}" data-j="${k}" class="${cur === k ? 'on' : ''}">${j.f} ${j.n}</button>`).join('')}</div>`;
  const baseU = (u) => u.replace(/(query=|\?q=|search\/site\/)$/, '');
  const link = (t, u, sub) => `<a class="li" href="${u}" target="_blank" rel="noopener" style="text-decoration:none;color:inherit"><span class="grow"><span class="t">${esc(t)}</span>${sub ? `<div class="d">${esc(sub)}</div>` : ''}</span><span class="muted">↗</span></a>`;
  function render() {
    $('#app').innerHTML = `<header><div class="logo">§</div><h1>셀프로<small>Self Law · 내 사건을 내가 준비해요</small></h1>${hasAI() ? '' : '<button class="btn ghost sm" data-act="aiKey">AI 연결</button>'}<button class="btn ghost sm" data-mshare="selflaw" data-mcolor="${COLOR}" aria-label="셀프로 소개하기">📣</button></header><div id="v"></div>
      <nav class="tabs"><div>${TABS.map(([k, i, l]) => `<button class="${view === k || TABOF[view] === k ? 'on' : ''}" data-view="${k}"><i>${i}</i>${l}</button>`).join('')}</div></nav>`;
    (V[view] || V.home)($('#v'));
    if (view === 'home' && window.MToday && $('#mtoday')) MToday.mount($('#mtoday'), { app: 'selflaw', color: COLOR, soft: '#E6EFE8', fold: true, weather: false, route: { title: '법원 · 경찰서 · 법률구조공단 가는 길', prefer: ['법원', '경찰서', '법률구조공단'] }, note: '달력: 사건 기한 · 경위',
      events: (y, m) => { const ym = `${y}-${String(m + 1).padStart(2, '0')}`, r = {}, add = (k, x) => (r[k] = r[k] || []).push(x);
        CASES.forEach((c) => { (c.dl || []).forEach((x) => { if (x.date.startsWith(ym)) add(x.date, { t: x.t, e: '⏰', c: '#B5452F', bg: '#FBEAE6' }); }); (c.events || []).forEach((x) => { if (x.date.startsWith(ym)) add(x.date, { t: x.t, e: '•', c: COLOR }); }); }); return r; },
      onDay: (ds) => { const L = allDl().filter((x) => x.date === ds); toast(L.length ? L.map((x) => `${x.t} · ${x.c.title}`).join(' / ') : `${ds} · 기한 없음`); } });
    if (window.MRemind && CASES.some((c) => (c.dl || []).length)) { remindInit(); try { MRemind.sync(); } catch (e) { } }
  }
  const V = {};

  // 🏠 내 사건
  V.home = (el) => {
    const dl = CASES.flatMap((c) => (c.dl || []).map((x) => ({ ...x, c }))).filter((x) => dleft(x.date) >= -3).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 6);
    el.innerHTML = `${dl.length ? `<div class="card"><h2>⏰ 다가오는 기한</h2>${dl.map((x) => { const n = dleft(x.date); return `<div class="li"><span class="grow"><span class="t">${esc(x.t)}</span><div class="d">${esc(x.c.title)} · ${esc(x.date)}</div></span><b style="color:${n <= 3 ? 'var(--x)' : 'var(--acc)'}">${n > 0 ? 'D-' + n : n === 0 ? '오늘' : '지남'}</b></div>`; }).join('')}</div>` : ''}
      <div class="card"><div class="row"><h2 class="grow" style="margin:0">📁 내 사건 ${CASES.length}</h2><button class="btn sm" data-act="newCase">＋ 새 사건</button></div>
      ${CASES.length ? CASES.slice().sort((a, b) => b.at - a.at).map((c) => `<div class="li"><span class="grow"><span class="t">${D.jur[c.jur].f} ${esc(c.title)}</span><div class="d">${esc(D.kinds[c.kind] || '')} · ${money(c)} · 서면 ${Object.keys(c.docs || {}).length}</div></span><button class="btn ghost sm" data-act="openCase" data-id="${c.id}">열기</button></div>`).join('') : '<p class="muted">받을 돈 · 보증금 · 손해배상 · 외국 회사와의 분쟁처럼 내가 준비할 사건을 만들어요. 사건 정보는 이 기기에만 저장돼요.</p>'}</div>
      <div class="card"><h2>바로 하기</h2><div class="modes"><button class="mode" data-act="newCase"><b>📝 소장 · 내용증명 쓰기</b><small>한국 · 미국 · 일본 · 중국 · EU</small></button><button class="mode" data-view="intl"><b>🌐 국제소송 길잡이</b><small>어느 나라에서 · 송달 · 집행</small></button>
       <button class="mode" data-view="dl"><b>⏰ 기한 계산</b><small>답변서 · 항소 · 이의신청 · 시효</small></button><button class="mode" data-view="doc"><b>📄 받은 서류 분석</b><small>소장 · 계약서 · 판결문 요약 · 대응</small></button></div></div>
      <div id="mtoday"></div>
      <div class="card"><h2>⚙️ 앱</h2><div class="modes"><button class="mode" data-act="remind"><b>🔔 기한 알림</b><small>기한 당일 · 하루 전 · 사흘 전</small></button><button class="mode" data-act="install"><b>📲 홈 화면에 설치</b><small>앱처럼 바로 열기</small></button></div>
      <div style="margin-top:12px">${window.MShare ? MShare.button('selflaw', COLOR, '📣 셀프로 소개하기') : ''}</div><div data-mi18n style="margin-top:12px"></div></div>
      <div class="card"><h2>🗂️ 백업</h2><p class="muted" style="margin:0 0 8px">사건은 이 기기 브라우저에만 있어요. 기기를 바꾸기 전에 파일로 내려받아 두세요.</p><div class="row"><button class="btn ghost grow" data-act="backup">내려받기</button><button class="btn ghost grow" data-act="restore">불러오기</button></div></div>
      <p class="src">셀프로는 스스로 소송 · 분쟁을 준비하도록 돕는 도구이며 법률 자문이 아니에요. 중요한 사건은 대한법률구조공단(132) · 변호사 상담을 함께 받으세요. AI가 쓴 글의 법령 · 판례는 반드시 원문으로 확인하세요.</p>`;
  };
  const ACT = {};
  ACT.install = () => { if (window.MInstall) MInstall.open(); else toast('브라우저 메뉴에서 ‘홈 화면에 추가’를 눌러 주세요'); };
  const allDl = () => CASES.flatMap((c) => (c.dl || []).map((x, i) => ({ ...x, c, i })));
  function remindInit() { if (!window.MRemind) return false; MRemind.init({ app: 'selflaw', name: '셀프로', color: COLOR, presets: [{ id: 'weekly', title: '§ 이번 주 사건 점검', body: '기한 · 증거 · 서면을 확인해요', rep: 'weekly', days: [1], time: '09:00', on: false }],
    sources: [{ key: 'dl', label: '사건 기한', hint: '답변서 · 항소 · 이의신청 등 내가 넣은 기한', leads: [0, 1440, 4320], lead: 1440, on: true, get: () => allDl().map((x) => ({ id: x.c.id + '-' + x.i, at: new Date(x.date + 'T09:00').getTime(), title: `⏰ ${x.t}`, body: `${x.c.title} · ${x.date}까지` })) }] }); return true; }
  ACT.remind = () => { if (remindInit()) MRemind.open(); else toast('알림 도구를 불러오지 못했어요'); };
  ACT.aiKey = () => window.MAI && MAI.setup({ color: COLOR, onChange: () => render() });
  ACT.newCase = () => { const c = blank(jurSel); CASES.push(c); save(); cid = c.id; view = 'case'; render(); scrollTo(0, 0); };
  ACT.openCase = (b, d) => { cid = d.id; view = 'case'; render(); scrollTo(0, 0); };
  ACT.backup = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'selflaw', v: 1, at: new Date().toISOString(), cases: CASES })], { type: 'application/json' })); a.download = `셀프로-백업-${today()}.json`; a.click(); };
  ACT.restore = () => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.onchange = async () => { try { const j = JSON.parse(await i.files[0].text()); if (!Array.isArray(j.cases)) throw 0; const ids = new Set(CASES.map((c) => c.id)); j.cases.forEach((c) => { if (!ids.has(c.id)) CASES.push(c); }); save(); toast(`${j.cases.length}개 사건을 불러왔어요`); render(); } catch (e) { toast('셀프로 백업 파일이 아니에요'); } }; i.click(); };

  // 📁 사건 편집
  V.case = (el) => {
    const c = C(); if (!c) { view = 'home'; return V.home(el); }
    const J = D.jur[c.jur], [cur] = CUR[c.jur], inp = (k, ph, type) => `<input data-cf="${k}" value="${esc(c[k])}" placeholder="${esc(ph)}" ${type ? `type="${type}"` : ''} style="margin-top:6px">`;
    const ta = (k, ph, r) => `<textarea data-cf="${k}" rows="${r || 4}" placeholder="${esc(ph)}" style="margin-top:6px">${esc(c[k])}</textarea>`;
    const A = num(c.amt), small = c.jur === 'kr' && A > 0 && A <= 3e7;
    el.innerHTML = `<div class="card"><div class="row"><button class="btn ghost sm" data-view="home">‹ 사건</button><span class="grow"></span><button class="btn ghost sm" data-act="delCase">지우기</button></div>
      <label class="f">사건 이름</label>${inp('title', '예: 일본 거래처 물품대금')}
      <label class="f">어느 나라 법원 · 절차?</label>${jurChips(c.jur, 'cJur')}<p class="muted" style="font-size:12.5px;margin:6px 0 0">${esc(J.self)}</p>
      <label class="f">우리 쪽 입장</label><div class="chips">${[['plaintiff', '청구하는 쪽(원고)'], ['defendant', '청구받은 쪽(피고)'], ['complainant', '고소인']].map(([k, t]) => `<button data-act="cRole" data-r="${k}" class="${c.role === k ? 'on' : ''}">${t}</button>`).join('')}</div>
      <label class="f">어떤 분쟁?</label><div class="chips">${Object.entries(D.kinds).map(([k, t]) => `<button data-act="cKind" data-k="${k}" class="${c.kind === k ? 'on' : ''}">${t}</button>`).join('')}</div></div>
     <div class="card"><h2>👥 당사자</h2><p class="muted" style="font-size:12.5px;margin:0">이 기기에만 저장돼요. AI에는 이름 · 주소 대신 [P] · [D]로 보내요.</p>
      <label class="f">나</label>${inp('p', '이름 · 상호')}${inp('pa', '주소')}${inp('pt', '연락처 · 이메일 (선택)')}
      <label class="f">상대방</label>${inp('d', '이름 · 회사명')}${inp('da', '주소 (외국이면 그 나라 주소 그대로)')}<div class="chips" style="margin-top:6px">${[['individual', '개인'], ['company', '회사']].map(([k, t]) => `<button data-act="cDt" data-t="${k}" class="${c.dtype === k ? 'on' : ''}">${t}</button>`).join('')}</div></div>
     <div class="card"><h2>💰 청구 · 날짜</h2>
      <label class="f">금액 (${cur})</label>${inp('amt', '숫자만', 'number')}
      <label class="f">${c.kind === 'wage' ? '일하기 시작한 날' : c.kind === 'tort' ? '사고 · 피해 난 날' : '계약 · 빌려준 날'}</label>${inp('d1', '', 'date')}
      <label class="f">${c.kind === 'wage' ? '퇴직한 날' : c.kind === 'deposit' ? '집을 비워 준 날' : '갚기(지급하기)로 한 날'}</label>${inp('d2', '', 'date')}
      ${c.jur === 'kr' ? `<label class="f">지연손해금</label><select data-cf="late"><option value="serve" ${c.late === 'serve' ? 'selected' : ''}>송달 다음 날부터 연 12% (간단)</option><option value="due" ${c.late === 'due' ? 'selected' : ''}>기한 다음 날부터 송달까지 연 5%, 그 뒤 12%</option><option value="biz" ${c.late === 'biz' ? 'selected' : ''}>상거래: 기한 다음 날부터 송달까지 연 6%, 그 뒤 12%</option>${c.kind === 'wage' ? `<option value="wage20" ${c.late === 'wage20' ? 'selected' : ''}>퇴직 임금: 퇴직 후 14일 지난 날부터 연 20%</option>` : ''}</select>` : c.jur === 'eu' ? `<label class="f">이자 (독일 Klage)</label><select data-cf="late"><option value="serve" ${c.late !== 'biz' ? 'selected' : ''}>소비자 거래: 기준금리 + 5%p</option><option value="biz" ${c.late === 'biz' ? 'selected' : ''}>사업자끼리: 기준금리 + 9%p</option></select>` : ''}
      ${c.kind === 'loan' && c.jur === 'kr' ? `<label class="f">약정 이자 (연 %, 선택)</label>${inp('rate', '예: 5')}` : ''}
      ${c.role === 'complainant' ? `<label class="f">죄명</label>${inp('crime', '예: 사기')}` : ''}
      ${small ? '<p class="muted" style="font-size:12.5px">3천만 원 이하라 소액사건이에요 — 이행권고결정으로 빨리 끝날 수 있어요.</p>' : ''}${c.jur === 'eu' && A > 5000 ? '<p class="muted" style="font-size:12.5px">5천 유로를 넘어 EU 소액청구절차는 못 써요.</p>' : ''}${c.jur === 'jp' && A && A <= 1400000 ? '<p class="muted" style="font-size:12.5px">140만 엔 이하라 간이재판소 관할이에요' + (A <= 600000 ? ' · 60만 엔 이하라 소액소송(1회 심리)도 가능해요.' : '.') + '</p>' : ''}</div>
     <div class="card"><h2>📜 사실관계 · 증거</h2><label class="f">있었던 일 (한국어로 시간 순서대로)</label>${ta('fact', '예: 2025. 3. 1. 일본 거래처에 화장품 300만 엔어치를 보냈고, 4. 30.까지 주기로 했는데…', 6)}
      <label class="f">증거 (한 줄에 하나)</label>${ta('proof', '계약서\n송금 내역\n이메일', 4)}
      <label class="f">사건번호 (이미 소송 중이면)</label>${inp('caseNo', '예: 2026가단12345')}<label class="f">법원 · 기관</label>${inp('court', J.court)}</div>
     <div class="card"><h2>🗓️ 경위 · 기한</h2>${(c.events || []).sort((a, b) => a.date.localeCompare(b.date)).map((e, i) => `<div class="li"><span class="grow"><span class="t">${esc(e.date)}</span><div class="d">${esc(e.t)}</div></span><button class="btn ghost sm" data-act="evDel" data-i="${i}">✕</button></div>`).join('')}
      <div class="row" style="margin-top:6px"><input type="date" id="evD" style="width:42%"><input id="evT" placeholder="있었던 일"><button class="btn ghost sm" data-act="evAdd">＋</button></div>
      ${(c.dl || []).map((x, i) => `<div class="li"><span class="grow"><span class="t">⏰ ${esc(x.t)}</span><div class="d">${esc(x.date)}</div></span><button class="btn ghost sm" data-act="dlDel" data-i="${i}">✕</button></div>`).join('')}<button class="btn ghost w" style="margin-top:8px" data-view="dl">⏰ 기한 계산해서 넣기</button></div>
     <div class="card"><h2>📝 이 사건으로 서면 쓰기</h2><div class="modes">${J.docs.map((t) => `<button class="mode" data-act="goDoc" data-t="${t}"><b>${esc(D.docs[t][c.jur])}</b><small>${c.docs && c.docs[t] ? '저장한 글 있음' : J.ln}</small></button>`).join('')}</div>
      ${hasAI() ? '<button class="btn w" style="margin-top:10px" data-act="caseAI">🤖 이 사건 전략 검토 (쟁점 · 절차 · 증거 · 위험)</button>' : ''}</div>`;
  };
  ACT.cJur = (b, d) => { const c = C(); c.jur = d.j; jurSel = d.j; LS.set('jur', d.j); save(); render(); };
  ACT.cRole = (b, d) => { const c = C(); c.role = d.r; save(); render(); };
  ACT.cKind = (b, d) => { const c = C(); c.kind = d.k; save(); render(); };
  ACT.cDt = (b, d) => { const c = C(); c.dtype = d.t; save(); render(); };
  ACT.delCase = () => { if (!confirm('이 사건과 쓴 서면을 모두 지울까요? 되돌릴 수 없어요.')) return; CASES = CASES.filter((x) => x.id !== cid); save(); view = 'home'; render(); };
  ACT.evAdd = () => { const c = C(), d = $('#evD').value, t = $('#evT').value.trim(); if (!d || !t) { toast('날짜와 내용을 적어 주세요'); return; } c.events = c.events || []; c.events.push({ date: d, t }); save(); render(); };
  ACT.evDel = (b, d) => { const c = C(); c.events.sort((a, b2) => a.date.localeCompare(b2.date)).splice(+d.i, 1); save(); render(); };
  ACT.dlDel = (b, d) => { const c = C(); c.dl.splice(+d.i, 1); save(); render(); };
  ACT.goDoc = (b, d) => { docType = d.t; view = 'draft'; render(); scrollTo(0, 0); };
  document.addEventListener('input', (e) => { const k = e.target.dataset && e.target.dataset.cf; if (!k) return; const c = C(); if (!c) return; c[k] = e.target.value; if (k === 'title') c.title = e.target.value || '새 사건'; save(); });
  document.addEventListener('change', (e) => { const k = e.target.dataset && e.target.dataset.cf; if (!k) return; if (['amt', 'late'].includes(k)) render(); });
  ACT.caseAI = () => {
    const c = C(); if (!needAI()) return; const J = D.jur[c.jur];
    MAI.panel({ title: '사건 전략 검토', color: COLOR, intro: '이름 · 주소는 [P] · [D]로 가려 보냈어요. 법령 · 판례는 원문으로 확인하세요.', unmask: (t) => unmask(c, t), build: async () => { const arts = c.jur === 'kr' ? (await findArticles((D.kinds[c.kind] || '') + ' ' + c.fact, 5)).map((h) => `[${h.law} ${h.a.n}${h.a.t ? '(' + h.a.t + ')' : ''}] ${h.a.x.join(' ').slice(0, 400)}`).join('\n') : '';
      return { prompt: `[관할 후보] ${J.n} (${J.court})\n[우리 입장] ${c.role}\n[분쟁] ${D.kinds[c.kind]} · ${money(c)}\n[사실] ${mask(c, c.fact) || '(없음)'}\n[경위] ${(c.events || []).map((e) => e.date + ' ' + mask(c, e.t)).join(' / ')}\n[증거] ${mask(c, c.proof)}\n[그 나라 절차 메모] ${J.notes.join(' / ')}\n${arts ? '[관련 조문]\n' + arts : ''}\n\n한국인이 스스로 준비할 수 있게 쉬운 한국어로 검토해 주세요.\n1) 한 줄 결론 2) 청구(방어) 근거와 요건 — 각 요건에 맞는 증거가 있는지 표로 3) 상대방 예상 주장과 대응 4) 절차 선택(내용증명 → 지급명령 · 소액 · 본안 · ${c.jur === 'kr' ? '조정' : '현지 소송 · 중재 · EU 절차'}) 5) 국제 사건이면 관할 · 준거법 · 송달 · 번역 · 집행 체크 6) 지금 당장 할 일 5가지 7) 변호사 상담이 꼭 필요한 신호.\n판례는 사건번호를 지어내지 말고 '판례 확인 필요'로만 쓰세요. 법령 조문 번호가 확실하지 않으면 [확인 필요]를 붙이세요.`, system: '국내외 민사소송 실무에 밝은 법률 전문가예요. 사실을 지어내지 않고, 불확실한 것은 불확실하다고 표시해요. 법률 자문이 아닌 자기 준비용 안내임을 전제로 써요.' }; } });
  };

  // 📝 서면
  V.draft = (el) => {
    const c = C();
    if (!c) { el.innerHTML = `<div class="card"><h2>📝 서면 쓰기</h2><p class="muted">사건을 고르거나 새로 만들면, 그 정보로 나라별 서면이 바로 채워져요.</p>${CASES.map((x) => `<div class="li"><span class="grow">${D.jur[x.jur].f} ${esc(x.title)}</span><button class="btn ghost sm" data-act="openCase" data-id="${x.id}">열기</button></div>`).join('')}<button class="btn w" style="margin-top:10px" data-act="newCase">＋ 새 사건</button></div>
      <div class="card"><h2>나라별 서면</h2>${Object.entries(D.jur).map(([k, j]) => `<div class="li"><span class="grow"><span class="t">${j.f} ${j.n}</span><div class="d">${j.docs.map((t) => D.docs[t][k]).join(' · ')}</div></span></div>`).join('')}</div>`; return; }
    const J = D.jur[c.jur], docs = J.docs; if (!docType || !docs.includes(docType)) docType = docs[0];
    const text = render1(c, docType), saved = !!(c.docs && c.docs[docType]), A = num(c.amt);
    const fee = c.jur === 'kr' && ['complaint', 'order'].includes(docType) && A ? (() => { const st = stamp(A), small = A <= 3e7; const s = docType === 'order' ? Math.max(1000, Math.floor(st / 10 / 100) * 100) : st; return `<div class="card"><h2>💰 비용 미리 보기</h2><div class="li"><span class="grow">인지액${docType === 'order' ? ' (소장의 10분의 1)' : ''}</span><b>${s.toLocaleString()}원</b></div><div class="li"><span class="grow">전자소송 10% 감액</span><b>${(Math.floor(s * 0.9 / 100) * 100).toLocaleString()}원</b></div>${docType === 'complaint' ? `<div class="li"><span class="grow">송달료 (2명 × ${small ? 10 : 15}회 × 5,640원)</span><b>${(2 * (small ? 10 : 15) * 5640).toLocaleString()}원</b></div>` : ''}<p class="muted" style="font-size:12.5px;margin:6px 0 0">민사소송 등 인지법 기준 · 송달료는 2026. 7. 1. 기준 1회 5,640원. 접수 화면에서 최종 확인하세요.</p></div>`; })() : '';
    el.innerHTML = `<div class="card"><div class="row"><button class="btn ghost sm" data-act="openCase" data-id="${c.id}">‹ ${esc(c.title)}</button></div><div class="chips" style="margin-top:10px">${docs.map((t) => `<button data-act="setDoc" data-t="${t}" class="${docType === t ? 'on' : ''}">${esc(D.docs[t][c.jur])}</button>`).join('')}</div>
      <p class="muted" style="font-size:12.5px;margin:8px 0 0">${J.f} ${esc(J.n)} · ${esc(J.ln)}${saved ? ' · 직접 고친 글 저장됨' : ' · 사건 정보로 자동 작성'}</p></div>
     <div class="card"><div class="row" style="flex-wrap:wrap;gap:6px"><button class="btn sm" data-act="dAI">🤖 AI로 본문 쓰기</button><button class="btn ghost sm" data-act="dKo">🇰🇷 한국어로 읽기</button><button class="btn ghost sm" data-act="dCheck">🔍 빠진 것 점검</button></div>
      <textarea id="dTxt" rows="22" style="margin-top:10px;font:15px/1.8 ${c.jur === 'kr' || c.jur === 'jp' || c.jur === 'cn' ? '"Pretendard Variable",serif' : 'Georgia,serif'};white-space:pre-wrap">${esc(text)}</textarea>
      <div class="row" style="flex-wrap:wrap;gap:6px;margin-top:8px"><button class="btn grow" data-act="dSave">저장</button><button class="btn ghost grow" data-act="dExport">📤 PDF · 워드 · 공유</button><button class="btn ghost" data-act="dPrint" aria-label="인쇄">🖨️</button><button class="btn ghost grow" data-act="dCopy">복사</button>${saved ? '<button class="btn ghost" data-act="dReset">처음 양식으로</button>' : ''}</div></div>
     ${fee}
     <div class="card"><h2>제출 · 도움</h2>${J.links.filter((l) => !l[2]).map(([t, u]) => link(t, u)).join('')}<p class="muted" style="font-size:12.5px;margin:8px 0 0">${J.notes.map(esc).join('<br>')}</p></div>`;
  };
  ACT.setDoc = (b, d) => { docType = d.t; render(); };
  const curText = () => ($('#dTxt') || {}).value || '';
  ACT.dSave = () => { const c = C(); c.docs = c.docs || {}; c.docs[docType] = curText(); save(); toast('저장했어요'); render(); };
  ACT.dReset = () => { if (!confirm('고친 글을 지우고 처음 양식으로 돌아갈까요?')) return; const c = C(); delete c.docs[docType]; save(); render(); };
  ACT.dCopy = async () => { try { await navigator.clipboard.writeText(curText()); toast('복사했어요'); } catch (e) { toast('복사하지 못했어요'); } };
  ACT.dExport = () => { const c = C(), f = { kr: '"Batang","바탕",serif', jp: '"MS Mincho","Hiragino Mincho ProN",serif', cn: '"SimSun","Songti SC",serif' }[c.jur] || '"Times New Roman",serif';
    if (!window.MExport) return ACT.dPrint(); MExport.open(`<div style="font:12pt/2 ${f};white-space:pre-wrap;padding:20mm 18mm">${esc(curText())}</div>`, `${c.title}_${D.docs[docType][c.jur]}`.replace(/[\\/:*?"<>|]/g, ' '), { color: COLOR, title: D.docs[docType][c.jur] }); };
  ACT.dPrint = () => { const c = C(), w = window.open('', '_blank'); if (!w) { toast('팝업을 허용해 주세요'); return; } const f = { kr: '"Batang","바탕",serif', jp: '"MS Mincho","Hiragino Mincho ProN",serif', cn: '"SimSun","Songti SC",serif' }[c.jur] || '"Times New Roman",serif'; w.document.write(`<!doctype html><meta charset="utf-8"><title>${esc(D.docs[docType][c.jur])}</title><style>@page{size:A4;margin:25mm 20mm}body{font:12pt/2 ${f};white-space:pre-wrap;margin:0}</style>${esc(curText())}<script>onload=()=>print()<\/script>`); w.document.close(); };
  ACT.dAI = () => {
    const c = C(); if (!needAI()) return; const J = D.jur[c.jur], name = D.docs[docType][c.jur], base = mask(c, curText());
    MAI.panel({ title: `🤖 ${name}`, color: COLOR, intro: `${J.ln}로 써요. 이름 · 주소는 가려 보내고 돌아오면 다시 채워요. 결과를 본문에 넣으려면 아래 ‘본문에 넣기’를 누르세요.`, unmask: (t) => unmask(c, t), build: async () => ({ prompt: `아래 [양식]의 구조와 형식을 그대로 지키면서, [사실]을 바탕으로 ${J.n} 법원(기관)에 낼 ${name} 완성본을 ${J.ln}로 써 주세요.\n- [P] [D] [P_ADDR] [D_ADDR] [P_CONTACT] 자리표는 그대로 두세요.\n- 사실에 없는 내용은 지어내지 말고 [확인 필요]로 남기세요. 판례 · 사건번호를 지어내지 마세요. 법조문은 확실한 것만.\n- 한국어 원문 사실은 법률 용어에 맞게 ${J.ln}로 옮기세요.\n- 완성본만 쓰고, 맨 끝에 한국어로 '보충할 것' 3줄 이내.\n\n[사실]\n${mask(c, c.fact) || '(없음)'}\n[증거] ${mask(c, c.proof)}\n[분쟁] ${D.kinds[c.kind]} · ${money(c)}\n\n[양식]\n${base}`, system: `${J.n} 민사 실무 서면을 잘 쓰는 법률 실무가예요. 법원 서식 관행을 지키고 사실을 지어내지 않아요.` }) });
    setTimeout(addInsert, 400);
  };
  function addInsert() { const out = document.getElementById('mai-out'); if (!out) return; const btn = document.createElement('button'); btn.textContent = '⤵ 본문에 넣기'; btn.style.cssText = 'margin-top:8px;border:0;border-radius:10px;background:' + COLOR + ';color:#fff;padding:9px 14px;font:inherit;cursor:pointer'; btn.onclick = () => { const t = out.innerText.split(/\n보충할 것|\n\*\*보충할 것/)[0].trim(); const ta = $('#dTxt'); if (ta && t.length > 40) { ta.value = t; ACT.dSave(); } }; out.insertAdjacentElement('afterend', btn); }
  ACT.dKo = () => { const c = C(); if (!needAI()) return; const t = mask(c, curText()); MAI.panel({ title: '🇰🇷 한국어로 읽기', color: COLOR, intro: '외국어 서면을 한국어로 옮기고, 각 부분이 무슨 뜻인지 짧게 설명해요.', unmask: (x) => unmask(c, x), build: async () => ({ prompt: `다음 ${D.jur[c.jur].ln} 법률 서면을 정확한 한국어로 옮기고, 부분마다 [설명] 한 줄을 붙여 주세요. 자리표는 그대로.\n\n${t}`, system: '법률 번역가예요. 뜻을 바꾸지 않고 정확히 옮겨요.' }) }); };
  ACT.dCheck = () => {
    const c = C(), t = curText(), miss = [];
    if (/○○|××|\[(?!P|D|확인)[^\]]{0,30}\]|［/.test(t)) miss.push('아직 채우지 않은 칸([…] · ○○ · ××)이 있어요');
    if (!c.p || !c.d) miss.push('당사자 이름을 적어 주세요'); if (!c.pa || !c.da) miss.push('당사자 주소를 적어 주세요 — 송달에 꼭 필요해요');
    if (!num(c.amt) && docType !== 'criminal' && docType !== 'brief') miss.push('청구 금액이 없어요'); if (!c.proof) miss.push('증거 목록이 비어 있어요');
    if (c.jur !== 'kr' && /[가-힣]{4,}/.test(t)) miss.push('한국어가 남아 있어요 — 법원 언어로 옮겨야 해요(🤖 AI로 본문 쓰기)');
    if (c.jur === 'us' && num(c.amt) <= 75000 && docType === 'complaint') miss.push('7만 5천 달러 이하 — 연방 다양성 관할 요건을 못 채워요. 주 법원 · Small Claims를 확인하세요');
    if (c.jur === 'eu' && docType === 'smallclaim' && num(c.amt) > 5000) miss.push('5천 유로 초과 — EU 소액청구절차를 쓸 수 없어요');
    if (c.jur === 'cn' && c.kind === 'wage') miss.push('중국 노동분쟁은 법원에 앞서 노동중재(劳动仲裁)를 먼저 거쳐요');
    if (!miss.length) miss.push('형식상 빠진 칸은 없어요. 내용 · 증거 번호 · 법원 이름을 한 번 더 확인하세요.');
    toast(miss[0]); const box = document.createElement('div'); box.className = 'ai'; box.innerHTML = '<b>🔍 점검</b>\n' + miss.map((x) => '· ' + esc(x)).join('\n'); const ta = $('#dTxt'); const old = ta.parentElement.querySelector('.ai'); if (old) old.remove(); ta.insertAdjacentElement('beforebegin', box);
  };

  // 🌐 국제
  let intlJ = jurSel;
  V.intl = (el) => {
    const J = D.jur[intlJ];
    el.innerHTML = `<div class="card"><h2>🌐 국제소송 길잡이</h2><p class="muted" style="margin:0 0 8px">상대방이 외국에 있거나 외국 법원에 내야 할 때, 먼저 이 순서로 봐요.</p>${D.intl.map(([t, x, u]) => `<div class="li"><span class="grow"><span class="t">${esc(t)}</span><div class="d" style="white-space:normal">${esc(x)}</div></span>${u ? `<a class="btn ghost sm" style="text-decoration:none" href="${u}" target="_blank" rel="noopener">현황</a>` : ''}</div>`).join('')}</div>
     <div class="card"><h2>나라별</h2>${jurChips(intlJ, 'iJur')}<h3 style="margin:12px 0 4px;font-size:16px">${J.f} ${esc(J.n)} · ${esc(J.court)}</h3><p class="muted" style="margin:0">${esc(J.self)}</p><ul style="padding-left:18px;line-height:1.7;margin:8px 0">${J.notes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      <div class="muted" style="font-size:13px">쓸 수 있는 서면: ${J.docs.map((t) => esc(D.docs[t][intlJ])).join(' · ')}</div>${J.links.map(([t, u, q]) => link(t, q ? baseU(u) : u)).join('')}</div>
     <div class="card"><h2>🤖 국제분쟁 검토 보고서</h2><p class="muted" style="margin:0 0 8px">사건을 고르면 관할 후보 · 준거법 · 송달 · 번역 · 집행 · 비용을 나라별로 비교한 보고서를 써요.</p>${CASES.length ? CASES.map((x) => `<div class="li"><span class="grow">${D.jur[x.jur].f} ${esc(x.title)}</span><button class="btn sm" data-act="intlAI" data-id="${x.id}">보고서</button></div>`).join('') : '<button class="btn ghost w" data-act="newCase">＋ 사건 먼저 만들기</button>'}</div>`;
  };
  ACT.iJur = (b, d) => { intlJ = d.j; render(); };
  ACT.intlAI = (b, d) => {
    const c = CASES.find((x) => x.id === d.id); if (!c || !needAI()) return;
    MAI.panel({ title: '국제분쟁 검토 보고서', color: COLOR, intro: '나라별 비교 보고서예요. 조약 · 법령은 현황표 · 원문으로 꼭 확인하세요.', unmask: (t) => unmask(c, t), build: async () => ({ prompt: `[사건] ${D.kinds[c.kind]} · ${money(c)} · 우리 입장 ${c.role}\n[나: 한국 거주 가정] 주소 ${c.pa ? '[P_ADDR]' : '미기재'}\n[상대방] ${c.dtype === 'company' ? '회사' : '개인'} · 주소 ${mask(c, c.da) || '미기재'}\n[사실] ${mask(c, c.fact)}\n[증거] ${mask(c, c.proof)}\n\n국제분쟁 검토 보고서를 한국어로 써 주세요.\n1. 결론 요약(3줄)\n2. 소송할 수 있는 나라 후보 비교표: 한국 · 상대방 나라 · (해당되면) 미국 · 일본 · 중국 · EU — 국제재판관할 근거, 법원 언어, 본인소송 가능 여부, 대략 비용 · 기간, 판결 집행 가능성\n3. 준거법(계약의 준거법 조항 · 없으면 판단 기준)\n4. 송달(헤이그 송달협약 경로 · 번역 필요)\n5. 증거 · 서류 인증(아포스티유 · 번역 공증)\n6. 소송 말고 대안: 내용증명, 현지 지급명령 · EU 절차, 중재, 조정, 플랫폼 분쟁해결\n7. 단계별 실행 계획과 현지 변호사가 필요한 지점\n조약 가입 여부 · 조문 번호가 확실하지 않으면 [확인 필요]를 붙이고, 판례 · 사건번호는 지어내지 마세요.`, system: '국제 민사소송 · 국제사법 실무 전문가예요. 사실과 조약 상황을 지어내지 않아요.' }) });
  };

  // ⏰ 기한
  let dlJ = jurSel;
  V.dl = (el) => {
    const rows = D.deadlines.map((r, i) => [r, i]).filter(([r]) => r[0] === dlJ);
    el.innerHTML = `<div class="card"><div class="row"><h2 class="grow" style="margin:0">⏰ 기한 계산</h2>${cid ? `<button class="btn ghost sm" data-act="openCase" data-id="${cid}">‹ 사건</button>` : ''}</div>${jurChips(dlJ, 'dlJur')}
      <label class="f">무엇의 기한?</label><select id="dlK">${rows.map(([r, i]) => `<option value="${i}">${esc(r[1])} — ${esc(r[3])}</option>`).join('')}</select>
      <label class="f">기산일 (받은 날 등)</label><input type="date" id="dlS" value="${today()}"><button class="btn w" style="margin-top:10px" data-act="dlGo">계산</button><div id="dlOut"></div>
      <p class="muted" style="font-size:12.5px;margin-top:8px">마지막 날이 공휴일 · 주말이면 다음 평일로 미뤄지는 나라가 많아요(한국 민법 제161조 등). 기산 방법은 나라마다 달라 꼭 법원 안내로 확인하세요.</p></div>
     <div class="card"><h2>⌛ 소멸시효 (돈 받을 권리가 사라지는 기간)</h2>${D.limits.map(([j, t, s]) => `<div class="li"><span class="grow"><span class="t">${D.jur[j].f} ${esc(D.jur[j].n)}</span><div class="d" style="white-space:normal">${esc(t)} · ${esc(s)}</div></span></div>`).join('')}</div>`;
  };
  ACT.dlJur = (b, d) => { dlJ = d.j; render(); };
  ACT.dlGo = () => {
    const r = D.deadlines[+$('#dlK').value], s = $('#dlS').value; if (!r || !s) return;
    const due = typeof r[2] === 'string' ? addMonths(s, parseInt(r[2])) : addDays(s, r[2]), n = dleft(due), c = C();
    $('#dlOut').innerHTML = `<div class="res"><div class="v">${esc(due)} 까지 · ${n > 0 ? 'D-' + n : n === 0 ? '오늘' : '지났어요'}</div><div class="muted">${esc(r[1])} · ${esc(r[4])} · ${esc(r[3])}</div>${c ? `<button class="btn ghost w" style="margin-top:8px" data-act="dlAdd" data-t="${esc(r[1])}" data-date="${due}">‘${esc(c.title)}’ 사건에 넣기</button>` : ''}</div>`;
  };
  ACT.dlAdd = (b, d) => { const c = C(); if (!c) return; c.dl = c.dl || []; c.dl.push({ t: d.t, date: d.date }); save(); if (remindInit()) { try { MRemind.sync(); } catch (e) { } } toast('사건 기한에 넣었어요 · 🔔 알림도 맞춰 둘게요'); };

  // 🔎 찾기
  let fJ = jurSel, FQ = '';
  V.find = async (el) => {
    const J = D.jur[fJ], q = FQ.trim(), enc = encodeURIComponent(q);
    let hits = '';
    if (q && fJ === 'kr') { const H = await findArticles(q, 8); hits = H.length ? H.map((h) => `<div class="li"><span class="grow"><span class="t">${esc(h.law)} ${esc(h.a.n)}${h.a.t ? ' (' + esc(h.a.t) + ')' : ''}</span><div class="d" style="white-space:normal">${esc(h.a.x.join(' ').slice(0, 220))}…</div></span></div>`).join('') : '<p class="muted">앱 속 조문(헌법 · 민법 · 상법 · 민사소송법 · 민사집행법 · 형법 · 형사소송법 · 행정법)에서 못 찾았어요.</p>'; }
    el.innerHTML = `<div class="card"><h2>🔎 법령 · 판례 찾기</h2>${jurChips(fJ, 'fJur')}<div class="row" style="margin-top:10px"><input id="fq" value="${esc(FQ)}" placeholder="${{ kr: '예: 임대차 보증금 반환, 소멸시효', us: 'e.g. breach of contract damages', jp: '例：敷金返還', cn: '例：民间借贷 利息', eu: 'e.g. small claims jurisdiction' }[fJ]}" style="flex:1"><button class="btn" data-act="fGo">찾기</button></div>
      ${hasAI() ? '<button class="btn ghost w" style="margin-top:8px" data-act="fKw">🤖 한국어로 적으면 그 나라 법률 검색어로 바꿔 줘요</button><div id="fKwOut"></div>' : ''}</div>
     ${q && fJ === 'kr' ? `<div class="card"><h2>앱 속 조문</h2>${hits}</div>` : ''}
     <div class="card"><h2>${J.f} ${esc(J.n)} 공식 · 공개 자료</h2>${J.links.map(([t, u, qq]) => link(t, qq && q ? u + enc : qq ? baseU(u) : u, qq && q ? `‘${q}’ 바로 검색` : '')).join('')}
      ${q && hasAI() ? `<button class="btn ghost w" style="margin-top:10px" data-act="fAI">🤖 쟁점 · 찾아볼 법령 정리</button>` : ''}<p class="muted" style="font-size:12.5px;margin-top:8px">판례는 앱에 담지 않고 각 나라 공식 · 공개 판례 사이트로 바로 열어요. AI가 판례 번호를 지어내는 일을 막기 위해서예요.</p></div>`;
  };
  ACT.fJur = (b, d) => { fJ = d.j; render(); };
  ACT.fGo = () => { FQ = $('#fq').value; render(); };
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'fq') { FQ = e.target.value; render(); } });
  ACT.fKw = async (b) => { const q = $('#fq').value.trim(); if (!q) { toast('찾을 내용을 한국어로 적어 주세요'); return; } b.disabled = true; b.textContent = '바꾸는 중…'; try { const t = await MAI.ask(`다음 한국어 법률 질문을 ${D.jur[fJ].n}의 판례 · 법령 데이터베이스에서 쓰는 ${D.jur[fJ].ln} 법률 검색어 5개로 바꿔 주세요. JSON 배열만: ["...", ...]\n\n${q}`, { system: '각국 법률 용어에 정통한 법률 사서예요. JSON만.' }); const L = (JSON.parse(t.slice(t.indexOf('['), t.lastIndexOf(']') + 1)) || []).slice(0, 6);
      $('#fKwOut').innerHTML = `<div class="chips" style="margin-top:8px">${L.map((w) => `<button data-act="fUse" data-w="${esc(w)}">${esc(w)}</button>`).join('')}</div>`; } catch (e) { toast('검색어를 만들지 못했어요'); } b.disabled = false; b.textContent = '🤖 한국어로 적으면 그 나라 법률 검색어로 바꿔 줘요'; };
  ACT.fUse = (b, d) => { FQ = d.w; render(); };
  ACT.fAI = async () => { const q = FQ.trim(); const arts = fJ === 'kr' ? (await findArticles(q, 6)).map((h) => `[${h.law} ${h.a.n}] ${h.a.x.join(' ').slice(0, 400)}`).join('\n') : '';
    MAI.panel({ title: '쟁점 정리', color: COLOR, intro: '찾아볼 법령 · 판례 검색 전략이에요. 판례 번호는 지어내지 않아요.', build: async () => ({ prompt: `[나라] ${D.jur[fJ].n}\n[질문] ${q}\n${arts ? '[앱 속 조문]\n' + arts : ''}\n\n1) 핵심 쟁점 2) 근거가 될 법령(확실한 조문만, 불확실하면 [확인 필요]) 3) 판례를 찾을 때 쓸 검색어와 사이트 4) 스스로 준비할 때 주의점.`, system: '비교법에 밝은 법률 리서처예요. 존재하지 않는 판례나 조문을 만들지 않아요.' }) }); };

  // 📄 문서 분석
  let DOC = LS.get('doc', null);
  V.doc = (el) => {
    el.innerHTML = `<div class="card"><h2>📄 받은 서류 · 계약서 분석</h2><p class="muted" style="margin:0 0 8px">상대방 소장 · 답변서 · 판결문 · 계약서 · 외국어 서류를 넣으면 요약하고 기한 · 쟁점 · 대응을 정리해요. PDF · 워드 · 한글(HWPX) · 사진 · 붙여넣기.</p>
      <div class="row"><button class="btn grow" data-act="docFile">📎 파일 · 사진 넣기</button></div><p class="muted" id="docMsg" style="font-size:13px"></p>
      <textarea id="docTxt" rows="6" placeholder="또는 글을 붙여 넣어요">${esc(DOC ? DOC.text.slice(0, 20000) : '')}</textarea>
      ${DOC ? `<p class="muted" style="font-size:12.5px">${esc(DOC.name)} · ${DOC.text.length.toLocaleString()}자 (이 기기에만 저장)</p>` : ''}</div>
     <div class="card"><h2>무엇을 할까요?</h2><div class="modes">
      <button class="mode" data-act="docAI" data-k="sum"><b>🧭 요약 · 기한 · 할 일</b><small>무슨 서류인지, 언제까지 무엇을</small></button>
      <button class="mode" data-act="docAI" data-k="reply"><b>✍️ 반박 · 답변 초안</b><small>상대 주장별로 대응</small></button>
      <button class="mode" data-act="docAI" data-k="contract"><b>⚠️ 계약서 위험 조항</b><small>관할 · 준거법 · 위약금 · 해지</small></button>
      <button class="mode" data-act="docAI" data-k="tr"><b>🌐 번역 (외국어 ↔ 한국어)</b><small>법률 용어 그대로</small></button></div>
      <label class="f">관련 사건 (선택 — 이름을 가려 보내요)</label><select id="docCase"><option value="">없음</option>${CASES.map((x) => `<option value="${x.id}">${esc(x.title)}</option>`).join('')}</select></div>`;
    $('#docTxt').addEventListener('input', (e) => { DOC = { name: DOC ? DOC.name : '붙여넣은 글', text: e.target.value }; LS.set('doc', DOC); });
  };
  ACT.docFile = async () => {
    if (!window.MReader) { toast('파일 읽기 도구를 불러오지 못했어요'); return; } const f = await MReader.pickFile('.pdf,.docx,.hwpx,.hwp,.txt,image/*'); if (!f) return; const m = $('#docMsg'); m.textContent = '읽는 중… (사진 · 스캔은 1~2분)';
    try { const r = await MReader.read(f, (p) => { m.textContent = '읽는 중… ' + (typeof p === 'number' ? Math.round(p * 100) + '%' : (p || '')); }); const t = r.text || (r.pages || []).map((p) => (p.items || []).map((i) => i.s).join(' ')).join('\n'); if (!t || t.length < 20) throw new Error('글자를 찾지 못했어요'); DOC = { name: f.name, text: t.slice(0, 400000) }; LS.set('doc', DOC); render(); } catch (e) { m.textContent = '⚠️ ' + (e.message || e); }
  };
  ACT.docAI = (b, d) => {
    if (!DOC || !DOC.text.trim()) { toast('서류를 먼저 넣어 주세요'); return; } if (!needAI()) return;
    const c = CASES.find((x) => x.id === ($('#docCase') || {}).value) || null, txt = (c ? mask(c, DOC.text) : DOC.text).slice(0, 60000);
    const task = { sum: '1) 어떤 서류인지(나라 · 법원 · 절차) 2) 핵심 내용 5줄 3) 나에게 요구하는 것 4) 기한(날짜가 있으면 그대로, 법정 기한이면 근거 조문과 함께 — 확실하지 않으면 [확인 필요]) 5) 지금 할 일 체크리스트 6) 위험 신호', reply: '상대방 주장을 번호별로 나누고, 각각 인정 · 부인 · 반박 근거 · 필요한 증거를 표로 정리한 뒤, 이 서류에 대한 답변서(또는 준비서면) 초안을 같은 언어로 써 주세요. 모르는 사실은 [확인 필요].', contract: '계약서의 위험 조항을 표로: 조항 · 위험 내용 · 나에게 불리한 정도(상 · 중 · 하) · 고칠 문안. 특히 관할 · 준거법 · 중재 · 손해배상 한도 · 위약금 · 자동 갱신 · 해지 · 지식재산 · 비밀유지. 마지막에 국제 분쟁이 나면 어디서 다투게 되는지.', tr: '이 서류가 외국어면 한국어로, 한국어면 영어로 정확히 옮기고, 법률 용어는 괄호 안에 원어를 함께 적어 주세요.' }[d.k];
    MAI.panel({ title: { sum: '요약 · 기한 · 할 일', reply: '반박 · 답변 초안', contract: '계약서 위험 조항', tr: '번역' }[d.k], color: COLOR, intro: 'AI 분석은 참고용이에요. 기한은 법원 서류 원문으로 꼭 확인하세요.', unmask: c ? (t) => unmask(c, t) : undefined, build: async () => ({ prompt: `[서류: ${DOC.name}]\n${txt}\n\n${task}\n판례 · 사건번호를 지어내지 마세요.`, system: '국내외 소송 서류를 다루는 법률 실무가예요. 사실을 지어내지 않고 기한을 특히 정확히 봐요.' }) });
  };

  // 💬 AI 상담
  let aJ = jurSel;
  V.ask = (el) => {
    el.innerHTML = `<div class="card"><h2>💬 AI 법률 상담</h2>${jurChips(aJ, 'aJur')}<textarea id="aQ" rows="4" style="margin-top:10px" placeholder="예: 일본 거래처가 물품대금 300만 엔을 안 줘요. 한국에서 소송해도 되나요, 일본에서 해야 하나요?"></textarea>
      <label class="f">관련 사건 (선택)</label><select id="aCase"><option value="">없음</option>${CASES.map((x) => `<option value="${x.id}">${esc(x.title)}</option>`).join('')}</select>
      <button class="btn w" style="margin-top:10px" data-act="askGo">물어보기</button>
      <p class="muted" style="font-size:12.5px;margin-top:8px">${D.jur[aJ].f} ${esc(D.jur[aJ].n)} 기준으로 답해요.${aJ === 'kr' ? ' 앱 속 조문을 찾아 근거로 붙여요.' : ''} 사진 · 서류도 붙여서 물어볼 수 있어요(답이 나온 뒤 📷).</p></div>
     <div class="card"><h2>무료 · 공공 도움</h2>${link('대한법률구조공단 132', 'https://www.klac.or.kr', '국내 무료 상담 · 소송 지원')}${link('일본 法テラス', 'https://www.houterasu.or.jp')}${link('EU e-Justice 포털', 'https://e-justice.europa.eu', '나라별 법률 지원 안내')}</div>`;
  };
  ACT.aJur = (b, d) => { aJ = d.j; render(); };
  ACT.askGo = () => {
    const q = ($('#aQ').value || '').trim(); if (!q) { toast('질문을 적어 주세요'); return; } if (!needAI()) return; const c = CASES.find((x) => x.id === $('#aCase').value) || null, J = D.jur[aJ];
    MAI.panel({ title: `AI 상담 · ${J.n}`, color: COLOR, intro: '참고용 안내예요. 법령 · 판례는 원문으로, 중요한 결정은 변호사와 확인하세요.', unmask: c ? (t) => unmask(c, t) : undefined, build: async () => { const arts = aJ === 'kr' ? (await findArticles(q, 6)).map((h) => `[${h.law} ${h.a.n}${h.a.t ? '(' + h.a.t + ')' : ''}] ${h.a.x.join(' ').slice(0, 500)}`).join('\n') : '';
      return { prompt: `[나라] ${J.n} · ${J.court}\n[절차 메모] ${J.notes.join(' / ')}\n${c ? `[사건] ${D.kinds[c.kind]} · ${money(c)} · ${mask(c, c.fact)}\n` : ''}${arts ? '[관련 조문 원문]\n' + arts + '\n' : ''}\n[질문] ${mask(c || { }, q)}\n\n쉬운 한국어로: 1) 짧은 답 2) 근거(조문 원문이 위에 있으면 그것만 인용, 없으면 [확인 필요]) 3) 선택지와 장단점 4) 다음 할 일 5) 변호사가 꼭 필요한 경우. 판례 사건번호를 지어내지 마세요.`, system: '한국 · 미국 · 일본 · 중국 · EU 민사 절차를 아는 법률 안내자예요. 법률 자문이 아닌 자기 준비용 정보로, 사실과 법령을 지어내지 않아요.' }; } });
  };

  /* ---------- 이벤트 ---------- */
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button,a[data-act]'); if (!b) return; const d = b.dataset;
    if (d.view) { view = d.view; if (d.view === 'home' || d.view === 'draft' && !C()) { } render(); scrollTo(0, 0); return; }
    if (d.act && ACT[d.act]) ACT[d.act](b, d);
  });
  window.SELFLAW = { render, stamp, TPL, mask, unmask };
  render();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
})();
