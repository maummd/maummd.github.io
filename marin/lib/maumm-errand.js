/* 🧹 심부름 용돈 챌린지 공용 도구 (마음 가계부 · 마린)
   자료: home.errands = [{id, t, e, amt, kid:'all'|uid, rep:'once'|'day'|'week'}], home.errGoal = {n, bonus}
         members/{uid}.err = {[key]: {st:'done'|'ok'|'no', at, d, note}},  members/{uid}.errLog = [{k, t, e, amt, d}]  (부모 승인 기록, 최근 80)
   아이는 자기 member 문서에 'done'만 적고, 부모가 승인하면 'ok' + 용돈 기록(가계부: 부모 지출 · 아이 수입). 돈은 부모님이 직접 보내요. */
(function () {
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = () => ymd(new Date());
  const weekKey = (s) => { const d = new Date((s || today()) + 'T00:00'); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return ymd(d); };
  const key = (e, s) => e.rep === 'day' ? `${e.id}@${s || today()}` : e.rep === 'week' ? `${e.id}@w${weekKey(s)}` : e.id;
  const forKid = (L, uid) => (L || []).filter((e) => !e.kid || e.kid === 'all' || e.kid === uid);
  const status = (m, e, s) => (((m || {}).err || {})[key(e, s)] || {}).st || 'open';
  const weekLog = (m, s) => ((m || {}).errLog || []).filter((l) => weekKey(l.d) === weekKey(s));
  const weekCount = (m, s) => weekLog(m, s).length;
  const weekMoney = (m, s) => weekLog(m, s).reduce((a, l) => a + (+l.amt || 0), 0);
  const streak = (m) => { const D = new Set(((m || {}).errLog || []).map((l) => l.d)); let n = 0; const d = new Date(); if (!D.has(ymd(d))) d.setDate(d.getDate() - 1); while (D.has(ymd(d))) { n++; d.setDate(d.getDate() - 1); } return n; };
  const pending = (m) => Object.entries((m || {}).err || {}).filter(([, v]) => v && v.st === 'done').map(([k, v]) => ({ k, ...v }));
  const findByKey = (L, k) => (L || []).find((e) => e.id === String(k).split('@')[0]);
  const newId = () => 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const REP = { once: '한 번', day: '매일', week: '매주' };
  const PRESETS = [['🧹', '내 방 청소하기', 500, 'week'], ['🍽️', '수저 · 물컵 놓기', 200, 'day'], ['🧺', '빨래 개기', 500, 'week'], ['♻️', '분리수거 돕기', 300, 'week'], ['🛏️', '이불 개기', 200, 'day'], ['👟', '현관 신발 정리', 200, 'day'], ['🌱', '화분에 물 주기', 200, 'week'], ['🐶', '반려동물 밥 주기', 300, 'day'], ['🛒', '장보기 짐 들기', 500, 'once'], ['📚', '책상 정리', 300, 'week'], ['🧼', '설거지 돕기', 500, 'once'], ['🧸', '장난감 정리', 300, 'day']];
  const BADGES = [[1, '🌱', '첫 심부름'], [5, '⭐', '심부름 새싹'], [15, '🏅', '척척 도우미'], [30, '🏆', '우리 집 히어로'], [60, '👑', '심부름 왕']];
  const badges = (m) => { const n = ((m || {}).errTotal || ((m || {}).errLog || []).length); return BADGES.filter(([k]) => n >= k); };
  window.MErrand = { ymd, today, weekKey, key, forKid, status, weekCount, weekMoney, weekLog, streak, pending, findByKey, newId, REP, PRESETS, BADGES, badges };
})();
