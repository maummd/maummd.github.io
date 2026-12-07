/* maumm-sort.js — 목록 순서 옮기기 (maumm.org 앱 공용)
   회원 · 직원 · 가족 같은 목록에서 ⠿ 손잡이를 마우스로 끌거나(PC) 손가락으로 끌어(휴대폰) 순서를 바꿔요.
   - 끌기가 어려운 분을 위해 손잡이를 누른 채 ↑ ↓ 키, 또는 ‘순서 바꾸기’ 모드의 ▲ ▼ 버튼도 써요.
   쓰는 법:
     목록의 각 줄에 data-msort="아이디" 를 달고, 줄 안에 ${MSort.handle()} 를 넣어요.
     MSort.attach(목록을 감싼 요소, { onEnd: ids => 새 순서 저장, color })
   저장은 앱이 해요(ids 순서대로 ord = 0,1,2…). 이 도구는 화면에서 옮기기만 해요. */
(function () {
  if (window.MSort) return;
  const css = `.msort-h{display:inline-grid;place-items:center;width:28px;height:34px;flex:none;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;color:#9AA0A6;font-size:18px;line-height:1;border-radius:8px}
.msort-h:hover{background:rgba(0,0,0,.05);color:#555}.msort-h:focus-visible{outline:2px solid var(--msort-c,#2F6B5E);outline-offset:1px}
.msort-drag{opacity:.35}.msort-ghost{position:fixed;z-index:99999;pointer-events:none;box-shadow:0 10px 28px rgba(0,0,0,.22);border-radius:12px;opacity:.96;transform:rotate(-.6deg);background:#fff}
body.msort-on{cursor:grabbing!important;user-select:none;-webkit-user-select:none}
.msort-tip{font-size:12px;color:#8A8F98;margin:4px 0 6px}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  const handle = (label) => `<span class="msort-h" role="button" tabindex="0" aria-label="${label || "끌어서 순서 바꾸기 (↑ ↓ 키도 돼요)"}" title="끌어서 순서 바꾸기">⠿</span>`;
  const tip = (t) => `<div class="msort-tip">⠿ 손잡이를 끌어 순서를 바꿀 수 있어요${t ? " · " + t : ""}</div>`;

  function attach(box, opt = {}) {
    if (!box) return;
    if (box._msort) box._msort();
    const sel = opt.item || "[data-msort]";
    if (opt.color) box.style.setProperty("--msort-c", opt.color);
    const items = () => [...box.querySelectorAll(sel)].filter(el => el.parentElement === (box.querySelector(sel) || {}).parentElement);
    const done = () => { const ids = items().map(el => el.getAttribute("data-msort")); if (opt.onEnd) opt.onEnd(ids); };
    let drag = null, ghost = null, ox = 0, oy = 0, moved = false, raf = 0, lastY = 0, swallow = false;

    function down(e) {
      const h = e.target.closest(".msort-h"); if (!h || !box.contains(h)) return;
      const it = h.closest(sel); if (!it) return;
      if (e.button != null && e.button !== 0) return;
      e.preventDefault(); e.stopPropagation();
      drag = it; moved = false; const r = it.getBoundingClientRect(); ox = e.clientX - r.left; oy = e.clientY - r.top; lastY = e.clientY;
      // 줄을 옮기면 손잡이가 문서에서 잠깐 빠져 포인터 잡기가 풀려요 → 문서 전체에서 따라가요
      document.addEventListener("pointermove", move, true); document.addEventListener("pointerup", up, true); document.addEventListener("pointercancel", up, true);
    }
    function startGhost() {
      const r = drag.getBoundingClientRect();
      ghost = drag.cloneNode(true); ghost.classList.add("msort-ghost"); ghost.style.width = r.width + "px"; ghost.style.height = r.height + "px"; ghost.style.margin = "0";
      document.body.appendChild(ghost); drag.classList.add("msort-drag"); document.body.classList.add("msort-on");
      if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) {}
    }
    function move(e) {
      if (!drag) return; e.preventDefault(); lastY = e.clientY;
      if (!moved) { if (Math.abs(e.clientY - (drag.getBoundingClientRect().top + oy)) < 4) return; moved = true; startGhost(); }
      ghost.style.left = (e.clientX - ox) + "px"; ghost.style.top = (e.clientY - oy) + "px";
      const list = items().filter(x => x !== drag);
      let before = null;
      for (const x of list) { const r = x.getBoundingClientRect(); if (e.clientY < r.top + r.height / 2) { before = x; break; } }
      const par = drag.parentElement;
      if (before) { if (before !== drag.nextElementSibling) par.insertBefore(drag, before); }
      else { const last = list[list.length - 1]; if (last && last.nextElementSibling !== drag) last.after(drag); }
      if (!raf) raf = requestAnimationFrame(scrollTick);
    }
    function scrollTick() {
      raf = 0; if (!drag || !moved) return;
      const m = 70, h = innerHeight;
      if (lastY < m) { scrollBy(0, -Math.ceil((m - lastY) / 5)); raf = requestAnimationFrame(scrollTick); }
      else if (lastY > h - m) { scrollBy(0, Math.ceil((lastY - (h - m)) / 5)); raf = requestAnimationFrame(scrollTick); }
    }
    function up() {
      if (!drag) return;
      document.removeEventListener("pointermove", move, true); document.removeEventListener("pointerup", up, true); document.removeEventListener("pointercancel", up, true);
      if (ghost) ghost.remove(); ghost = null; drag.classList.remove("msort-drag"); document.body.classList.remove("msort-on");
      const was = moved; drag = null; moved = false;
      if (was) { swallow = true; setTimeout(() => swallow = false, 350); done(); }
    }
    function click(e) { if (e.target.closest(".msort-h") || swallow) { e.preventDefault(); e.stopPropagation(); } }
    function key(e) {
      const h = e.target.closest && e.target.closest(".msort-h"); if (!h) return;
      if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
      e.preventDefault(); e.stopPropagation();
      const it = h.closest(sel), L = items(), i = L.indexOf(it);
      if (e.key === "ArrowUp" && i > 0) L[i - 1].before(it); else if (e.key === "ArrowDown" && i < L.length - 1) L[i + 1].after(it); else return;
      h.focus(); done();
    }
    box.addEventListener("pointerdown", down, true);
    box.addEventListener("click", click, true);
    box.addEventListener("keydown", key, true);
    box._msort = () => { box.removeEventListener("pointerdown", down, true); box.removeEventListener("click", click, true); box.removeEventListener("keydown", key, true); };
  }
  // 저장 도우미: ids 순서 → { id: ord }
  const ordMap = (ids) => Object.fromEntries(ids.map((id, i) => [id, i]));
  // 정렬 도우미: ord가 있으면 먼저, 없으면 이름순
  const by = (nameKey = "name") => (a, b) => ((a.ord ?? 1e9) - (b.ord ?? 1e9)) || String(a[nameKey] || "").localeCompare(String(b[nameKey] || ""), "ko", { numeric: true });
  window.MSort = { attach, handle, tip, ordMap, by };
})();
