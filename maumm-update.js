/* maumm-update.js — 새 버전 알림 · 자동 업데이트 (maumm.org 모든 앱 공통)
   - 웹: 앱 페이지가 새로 올라오면 "새 버전" 띠를 보여 주고, 앱을 잠시 떠났다 돌아올 때 입력 중이 아니면 저절로 새로 열어요.
   - 설치한 안드로이드 앱(APK): 새 버전이 나오면 '앱 새로 받기'를 알려 줘요.
   - 개인 정보는 보내지 않아요. 같은 앱 페이지를 한 번 더 읽어 비교할 뿐이에요. */
(function () {
  if (window.__maummUpdate) return; window.__maummUpdate = 1;
  const F = '"Pretendard","Noto Sans KR",system-ui,sans-serif';
  const WEB = /(^|\.)maumm\.org$|maummd\.github\.io$|^localhost$|^127\.0\.0\.1$/.test(location.hostname);
  const APP = (location.pathname.split('/').filter(Boolean)[0] || '').replace(/[^a-z0-9-]/gi, '');
  const APK = !WEB && !!(window.NativeDoc || window.Android || /; wv\)/.test(navigator.userAgent));
  if (!APP && WEB) return;
  const url = WEB ? location.pathname.replace(/[^/]*$/, '') : 'https://maumm.org/' + (APP === 'assets' ? '' : APP + '/');
  const KEY = 'maumm-ver-' + (APP || 'app');
  const hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + '.' + s.length; };
  async function remote() {
    try { const r = await fetch(url + (url.includes('?') ? '&' : '?') + 'v=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return null; return hash(await r.text()); } catch (e) { return null; }
  }
  let base = null, shown = false, newer = false, leftAt = 0, latest = null;
  const typing = () => { const a = document.activeElement; return !!(a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)); };
  function bar() {
    if (shown) return; shown = true;
    const d = document.createElement('div'); d.setAttribute('role', 'status');
    d.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 10px);transform:translateX(-50%);z-index:2147483002;background:#0F766E;color:#fff;border-radius:14px;padding:10px 12px 10px 16px;display:flex;gap:10px;align-items:center;font:14px ' + F + ';box-shadow:0 6px 20px rgba(0,0,0,.22);max-width:92vw';
    d.innerHTML = APK ? '<span>✨ 새 버전이 나왔어요</span><a href="https://maumm.org/download/" target="_blank" rel="noopener" style="background:#fff;color:#0F766E;border-radius:10px;padding:7px 12px;font-weight:700;text-decoration:none">앱 새로 받기</a><button type="button" aria-label="닫기" style="border:0;background:none;color:#fff;font-size:18px;cursor:pointer">×</button>'
      : '<span>✨ 새 버전이 나왔어요</span><button type="button" data-go style="border:0;background:#fff;color:#0F766E;border-radius:10px;padding:7px 12px;font:inherit;font-weight:700;cursor:pointer">지금 새로 열기</button><button type="button" aria-label="닫기" style="border:0;background:none;color:#fff;font-size:18px;cursor:pointer">×</button>';
    d.addEventListener('click', (e) => { if (APK && e.target.closest('a')) { try { if (latest) localStorage.setItem(KEY, latest); } catch (x) { /* */ } d.remove(); return; } const b = e.target.closest('button'); if (!b) return; if (b.hasAttribute('data-go')) location.reload(); else d.remove(); });
    document.body.appendChild(d);
  }
  async function check() {
    const h = await remote(); if (!h) return;
    if (APK) {
      let seen = null; try { seen = localStorage.getItem(KEY); } catch (e) { /* */ }
      if (!seen) { try { localStorage.setItem(KEY, h); } catch (e) { /* */ } return; }
      if (seen !== h) { latest = h; newer = true; bar(); }
      return;
    }
    if (!base) { base = h; return; }
    if (h !== base) { newer = true; bar(); try { navigator.serviceWorker && navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.update())); } catch (e) { /* */ } }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { leftAt = Date.now(); return; }
    // 웹: 5분 넘게 떠났다 돌아왔고 새 버전이 있으면, 입력 중이 아닐 때 저절로 새로 열어요
    if (!APK && newer && leftAt && Date.now() - leftAt > 5 * 60e3 && !typing()) { location.reload(); return; }
    if (Date.now() - leftAt > 60e3) check();
  });
  setTimeout(check, 4000); setInterval(check, 20 * 60e3);
  window.MUpdate = { check };
})();
