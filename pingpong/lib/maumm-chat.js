/* maumm-chat.js — maumm.org 앱 공용 채팅방 (MChat) v2
   앱은 저장 방법만 넘겨줘요:
   MChat.open({ key, title, sub, color, me:{uid,name}, anon:false, admin:false, crisis:true, note:'안내 한 줄', members: 숫자 | [{uid,name}],
     listen(cb, err)→끊기함수,
     put(id, doc)→Promise   (새 방식: 만들기 · 고치기 모두 · 문서 전체를 씀)  — 없으면 add(m) 를 씀 (예전 방식, 꾸미기 기능 꺼짐)
     del(id)→Promise, report(id)→Promise (선택),
     fput(id, doc) · fget(id)→doc · fdel(id) (선택: 사진 · 파일 조각 저장소) })
   메시지 문서: { uid, name, body, at(ISO), kind?, re?{id,name,body}, rx?{uid:이모지}, edited?, file?{fid,n,name,type,size,thumb,w,h},
                 poll?{q,opts,multi}, votes?{uid:[번호]}, ev?{title,when,place}, rsvp?{uid:'y'|'m'|'n'} }
   방 정보 문서(같은 모음, id가 _ 로 시작): _r_{uid} 읽음 · _t_{uid} 입력 중 · _p_{uid} 공지 · _c_{uid} 방 설정(관리자)
   MChat.unread(list, key, uid) → 안 읽은 수 (새 메시지 알림 · 앱 아이콘 숫자도 여기서) · MChat.local(key) → 이 기기 저장 어댑터 */
(function () {
  'use strict';
  if (window.MChat) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } };
  const RISK = /죽고\s*싶|자살|자해|극단적\s*선택|살고\s*싶지\s*않|사라지고\s*싶|목숨을|손목을|뛰어내리/;
  const PII = /\d{6}\s*-\s*[1-4]\d{6}|01[016789][-\s]?\d{3,4}[-\s]?\d{4}|\d{4}[-\s]\d{4}[-\s]\d{4}[-\s]\d{4}/;
  const META = /^(read|typing|pin|cfg|chunk)$/;
  const isMsg = (m) => m && !(m.id && String(m.id)[0] === '_') && !META.test(m.kind || '') && (m.body || m.kind);
  const L = () => (window.MI18N && MI18N.lang && MI18N.lang()) || 'ko';
  const WK = { ko: '일월화수목금토', ja: '日月火水木金土' }, WEN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MEN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const day = (iso) => { const d = new Date(iso); if (isNaN(d)) return ''; const l = L(), y = d.getFullYear() !== new Date().getFullYear() ? d.getFullYear() : 0;
    if (l === 'en') return `${WEN[d.getDay()]}, ${MEN[d.getMonth()]} ${d.getDate()}${y ? ', ' + y : ''}`;
    if (l === 'ja') return `${y ? y + '年' : ''}${d.getMonth() + 1}月${d.getDate()}日 ${WK.ja[d.getDay()]}曜日`;
    return `${y ? y + '년 ' : ''}${d.getMonth() + 1}월 ${d.getDate()}일 ${WK.ko[d.getDay()]}요일`; };
  const hm = (iso) => { const d = new Date(iso); if (isNaN(d)) return ''; const h = d.getHours(), mm = String(d.getMinutes()).padStart(2, '0'), l = L(), h12 = (h % 12) || 12;
    return l === 'en' ? `${h12}:${mm} ${h < 12 ? 'AM' : 'PM'}` : l === 'ja' ? `${h < 12 ? '午前' : '午後'}${h12}:${mm}` : `${h < 12 ? '오전' : '오후'} ${h12}:${mm}`; };
  const when = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : day(iso) + ' ' + hm(iso); };
  const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const kb = (n) => n > 1048576 ? (n / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(n / 1024)) + 'KB';
  const strip = (m) => { const o = {}; Object.keys(m || {}).forEach((k) => { if (k !== 'id' && m[k] !== undefined) o[k] = m[k]; }); return o; };
  const hue = (s) => { let h = 0; for (const c of String(s || '')) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
  const RX = ['👍', '❤️', '😂', '😮', '😢', '🙏', '👏', '🎉'];
  const CHUNK = 700000, FMAX = 5 * 1048576;

  const STY = `.mc-bg{position:fixed;inset:0;z-index:2147482900;background:#E7ECEF;display:flex;flex-direction:column;font:15px/1.5 'Noto Sans KR','Apple SD Gothic Neo',system-ui,sans-serif;color:#222}
.mc-bg button{font:inherit}.mc-bg [hidden],.mc-sheet [hidden]{display:none!important}
.mc-top{display:flex;align-items:center;gap:6px;padding:8px 10px;padding-top:max(8px,env(safe-area-inset-top));background:#fff;border-bottom:1px solid #E2E5E3}
.mc-top b{display:block;font-size:17px;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mc-top small{display:block;color:#888;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mc-x{border:0;background:#F0F2F1;border-radius:12px;min-width:44px;min-height:44px;font-size:18px;cursor:pointer;color:#333}
.mc-pin{display:flex;align-items:center;gap:8px;margin:8px 10px 0;padding:8px 10px;background:#fff;border-radius:12px;box-shadow:0 1px 3px rgba(0,0,0,.08);cursor:pointer;font-size:14px}
.mc-pin .t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mc-srch{display:flex;gap:6px;align-items:center;padding:6px 10px;background:#fff;border-bottom:1px solid #E2E5E3}
.mc-srch input{flex:1;min-height:40px;border:1.5px solid #D7DCD9;border-radius:12px;padding:0 10px;font:inherit}
.mc-list{flex:1;overflow:auto;padding:6px 10px 10px;-webkit-overflow-scrolling:touch;position:relative}
.mc-day{text-align:center;margin:14px 0 8px}.mc-day span{background:rgba(0,0,0,.1);color:#444;font-size:12px;padding:3px 12px;border-radius:99px}
.mc-newline{text-align:center;margin:12px 0;font-size:12px;color:#fff}.mc-newline span{background:rgba(47,107,94,.75);padding:3px 12px;border-radius:99px}
.mc-row{display:flex;gap:7px;margin:2px 0;align-items:flex-start}.mc-row.me{justify-content:flex-end}
.mc-av{width:36px;height:36px;border-radius:14px;flex:none;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:15px}
.mc-av.sp{visibility:hidden;height:1px}
.mc-col{max-width:78%;min-width:0;display:flex;flex-direction:column}.mc-row.me .mc-col{align-items:flex-end}
.mc-who{font-size:12.5px;color:#555;margin:6px 0 2px 2px}
.mc-line{display:flex;align-items:flex-end;gap:5px}.mc-row.me .mc-line{flex-direction:row-reverse}
.mc-b{padding:8px 12px;border-radius:16px;background:#fff;box-shadow:0 1px 1px rgba(0,0,0,.05);word-break:break-word;cursor:pointer;-webkit-user-select:text;user-select:text;min-width:0}
.mc-row.me .mc-b{background:var(--mc);color:#fff}.mc-row.me .mc-b a{color:#fff}
.mc-b.hit{outline:3px solid #F5B400}.mc-b.mine-ment{box-shadow:0 0 0 2px #F5B400}
.mc-meta{display:flex;flex-direction:column;align-items:flex-end;flex:none;font-size:11px;color:#888;line-height:1.25;margin-bottom:2px}.mc-row:not(.me) .mc-meta{align-items:flex-start}
.mc-n{color:#E0A100;font-weight:700;font-size:11.5px}
.mc-ed{font-size:11px;opacity:.7;margin-left:4px}
.mc-q{border-left:3px solid rgba(0,0,0,.25);padding:2px 8px;margin:0 0 6px;font-size:13px;opacity:.85;cursor:pointer;max-height:3.2em;overflow:hidden}.mc-row.me .mc-q{border-color:rgba(255,255,255,.6)}
.mc-ment{font-weight:700;background:rgba(245,180,0,.25);border-radius:4px;padding:0 2px}
.mc-rx{display:flex;flex-wrap:wrap;gap:4px;margin-top:3px}.mc-rx button{border:1px solid #D7DCD9;background:#fff;border-radius:99px;padding:1px 8px;font-size:13px;cursor:pointer;min-height:28px}.mc-rx button.on{border-color:var(--mc);background:#EEF5F2}
.mc-img{display:block;max-width:220px;max-height:260px;border-radius:12px;margin:-2px -4px 0;cursor:zoom-in;background:#ddd}
.mc-file{display:flex;gap:10px;align-items:center;min-width:180px}.mc-file .ic{font-size:26px}.mc-file small{display:block;opacity:.75}
.mc-poll b,.mc-ev b{display:block;margin-bottom:6px}.mc-opt{display:block;width:100%;text-align:left;position:relative;overflow:hidden;border:1.5px solid #D7DCD9;background:#fff;color:#222;border-radius:10px;padding:8px 10px;margin:4px 0;min-height:40px;cursor:pointer;min-width:200px}
.mc-opt i{position:absolute;left:0;top:0;bottom:0;background:rgba(47,107,94,.14);font-style:normal}.mc-opt span{position:relative}.mc-opt em{position:relative;float:right;font-style:normal;color:#666}.mc-opt.on{border-color:#2F6B5E;font-weight:700}
.mc-ev .r{display:flex;gap:6px;margin-top:8px;flex-wrap:wrap}.mc-ev .r button{flex:1;min-height:38px;border-radius:10px;border:1.5px solid #D7DCD9;background:#fff;color:#222;cursor:pointer;padding:4px 6px}.mc-ev .r button.on{border-color:#2F6B5E;background:#EEF5F2;font-weight:700}
.mc-small{font-size:12px;opacity:.75;margin-top:4px}
.mc-typing{font-size:12.5px;color:#666;padding:2px 4px 0;min-height:18px}
.mc-down{position:absolute;right:14px;bottom:86px;border:0;background:var(--mc);color:#fff;border-radius:99px;padding:8px 14px;box-shadow:0 2px 8px rgba(0,0,0,.25);cursor:pointer;z-index:2}
.mc-bar{display:flex;align-items:center;gap:8px;padding:6px 12px;background:#F6F8F7;border-top:1px solid #E2E5E3;font-size:13px}.mc-bar .t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mc-in{display:flex;gap:6px;padding:8px 8px calc(8px + env(safe-area-inset-bottom));background:#fff;border-top:1px solid #E2E5E3;align-items:flex-end;position:relative}
.mc-in textarea{flex:1;resize:none;max-height:120px;min-height:44px;font:inherit;padding:10px 12px;border:1.5px solid #D7DCD9;border-radius:22px;box-sizing:border-box;outline:none}
.mc-in textarea:focus{border-color:var(--mc)}
.mc-plus{border:0;background:#F0F2F1;border-radius:22px;min-width:44px;min-height:44px;font-size:22px;cursor:pointer;color:#444}
.mc-send{border:0;border-radius:22px;min-width:60px;min-height:44px;background:var(--mc);color:#fff;font-weight:700;font-size:15px;cursor:pointer}.mc-send:disabled{opacity:.45}
.mc-mp{position:absolute;left:56px;bottom:58px;background:#fff;border-radius:12px;box-shadow:0 4px 18px rgba(0,0,0,.2);max-height:200px;overflow:auto;min-width:160px;z-index:3}.mc-mp button{display:block;width:100%;text-align:left;border:0;background:#fff;padding:10px 14px;min-height:44px;cursor:pointer}
.mc-note{font-size:12.5px;color:#666;background:#FFF8E6;border-radius:12px;padding:8px 11px;margin:6px 0 8px}
.mc-tip{font-size:12.5px;background:#EEF3FF;color:#2A4A8A;border-radius:12px;padding:8px 11px;margin:6px 0 8px;display:flex;gap:8px;align-items:center}.mc-tip button{border:0;background:#2A4A8A;color:#fff;border-radius:10px;padding:6px 10px;cursor:pointer;min-height:36px}
.mc-crisis{font-size:13px;background:#FFECEC;color:#8A1C1C;border-radius:12px;padding:9px 12px;margin:6px 0}
.mc-empty{text-align:center;color:#888;padding:46px 10px}
.mc-sheet-bg{position:fixed;inset:0;background:rgba(0,0,0,.35);z-index:2147482950;display:flex;align-items:flex-end;justify-content:center}
.mc-sheet{background:#fff;width:100%;max-width:520px;border-radius:18px 18px 0 0;padding:12px 12px calc(12px + env(safe-area-inset-bottom));max-height:86vh;overflow:auto;box-sizing:border-box}
.mc-sheet h3{margin:4px 4px 10px;font-size:16px}.mc-sheet .rx{display:flex;gap:4px;justify-content:space-between;padding:4px 2px 10px;border-bottom:1px solid #eee;margin-bottom:6px}
.mc-sheet .rx button{border:0;background:#F3F5F4;border-radius:12px;font-size:22px;min-width:44px;min-height:44px;cursor:pointer}.mc-sheet .rx button.on{background:#DDEFE7}
.mc-sheet .it{display:flex;gap:10px;align-items:center;width:100%;text-align:left;border:0;background:#fff;padding:12px 8px;min-height:48px;font-size:15px;cursor:pointer;border-radius:10px;color:#222}.mc-sheet .it:hover{background:#F5F7F6}.mc-sheet .it.red{color:#C62828}
.mc-sheet label{display:block;font-size:13px;color:#555;margin:10px 4px 4px}.mc-sheet input[type=text],.mc-sheet input[type=datetime-local]{width:100%;box-sizing:border-box;min-height:44px;border:1.5px solid #D7DCD9;border-radius:12px;padding:0 10px;font:inherit}
.mc-sheet .go{width:100%;min-height:48px;border:0;border-radius:14px;background:var(--mc,#2F6B5E);color:#fff;font-weight:700;font-size:16px;margin-top:14px;cursor:pointer}
.mc-sheet .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.mc-sheet .grid button{border:0;background:#F3F5F4;border-radius:14px;min-height:76px;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font-size:13px;color:#333}.mc-sheet .grid button b{font-size:26px}
.mc-view{position:fixed;inset:0;background:#000;z-index:2147482990;display:flex;flex-direction:column}.mc-view img{flex:1;object-fit:contain;min-height:0;width:100%}.mc-view .b{display:flex;gap:8px;padding:10px;padding-bottom:calc(10px + env(safe-area-inset-bottom));justify-content:space-between}.mc-view .b button,.mc-view .b a{border:0;background:rgba(255,255,255,.15);color:#fff;border-radius:12px;padding:10px 16px;min-height:44px;text-decoration:none;cursor:pointer;font:15px system-ui}
.mc-btn-badge{display:inline-block;min-width:18px;padding:0 6px;border-radius:99px;background:#E5484D;color:#fff;font-size:12px;line-height:18px;text-align:center;margin-left:4px}`;
  let st = null;
  function css() { if (st) return; st = document.createElement('style'); st.textContent = STY; document.head.appendChild(st); }
  const confirmLike = (q) => window.confirm(q);
  const alertLike = (q) => window.alert(q);
  const toastLike = (q) => { const t = document.createElement('div'); t.textContent = q; t.style.cssText = 'position:fixed;left:50%;bottom:110px;transform:translateX(-50%);background:rgba(0,0,0,.8);color:#fff;padding:9px 16px;border-radius:99px;z-index:2147483000;font:14px system-ui;max-width:86vw;text-align:center'; document.body.appendChild(t); setTimeout(() => t.remove(), 1800); };

  // ---------- 사진 · 파일 ----------
  const readURL = (f) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f); });
  const loadImg = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  async function shrinkImg(f, max, q) {
    const img = await loadImg(await readURL(f)); let w = img.naturalWidth, h = img.naturalHeight; const s = Math.min(1, max / Math.max(w, h)); w = Math.round(w * s); h = Math.round(h * s);
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h);
    let d = c.toDataURL('image/jpeg', q); while (d.length > 2600000 && q > 0.4) { q -= 0.12; d = c.toDataURL('image/jpeg', q); }
    return { data: d, w, h };
  }
  const FCACHE = {};
  async function fileData(o, f) {
    if (FCACHE[f.fid]) return FCACHE[f.fid];
    const parts = []; for (let i = 0; i < (f.n || 1); i++) { const d = await o.fget(`${f.fid}_${i}`); if (!d || !d.data) throw new Error('missing'); parts.push(d.data); }
    return (FCACHE[f.fid] = parts.join(''));
  }
  const dl = (url, name) => { const a = document.createElement('a'); a.href = url; a.download = name || 'file'; document.body.appendChild(a); a.click(); a.remove(); };

  // ---------- 바닥 시트 ----------
  function sheet(html, color) {
    const bg = document.createElement('div'); bg.className = 'mc-sheet-bg'; bg.innerHTML = `<div class="mc-sheet" role="dialog" aria-modal="true" style="--mc:${color || '#2F6B5E'}">${html}</div>`;
    bg.addEventListener('click', (e) => { if (e.target === bg) bg.remove(); });
    document.body.appendChild(bg); return bg;
  }

  // ---------- 📹 영상통화 (WebRTC · 최대 6명) ----------
  // 서버 규칙을 바꾸지 않고 기존 채팅 저장소만 써요:
  //   방 문서 _v_{uid}  (kind:'typing', body: JSON {c 통화번호, on, o:{상대:오퍼파일}, a:{상대:응답파일}}) — 누가 통화 중인지 실시간으로 알려요
  //   사진 조각 저장소 v…  (kind:'call', data: JSON {type, sdp}) — 연결 정보 한 통씩
  // 영상 · 음성은 서버를 거치지 않고 사람끼리 바로 오가요(STUN만 사용).
  const VSTY = `.mv-bg{position:fixed;inset:0;z-index:2147482950;background:#111;color:#fff;display:flex;flex-direction:column;font:15px/1.5 'Noto Sans KR','Apple SD Gothic Neo',system-ui,sans-serif}
.mv-top{display:flex;align-items:center;gap:8px;padding:10px 12px;padding-top:max(10px,env(safe-area-inset-top))}.mv-top b{flex:1;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mv-top small{color:#bbb;font-size:12.5px}
.mv-grid{flex:1;min-height:0;display:grid;gap:6px;padding:0 6px;grid-template-columns:1fr;grid-auto-rows:1fr}
.mv-grid.n2{grid-template-columns:1fr}.mv-grid.n3,.mv-grid.n4{grid-template-columns:1fr 1fr}.mv-grid.n5,.mv-grid.n6{grid-template-columns:1fr 1fr}
@media (min-aspect-ratio:1/1){.mv-grid.n2{grid-template-columns:1fr 1fr}.mv-grid.n5,.mv-grid.n6{grid-template-columns:1fr 1fr 1fr}}
.mv-t{position:relative;background:#222;border-radius:14px;overflow:hidden;min-height:0}.mv-t video{width:100%;height:100%;object-fit:cover;background:#222}
.mv-t .nm{position:absolute;left:8px;bottom:8px;background:rgba(0,0,0,.55);padding:2px 10px;border-radius:99px;font-size:13px}
.mv-t .av{position:absolute;inset:0;display:none;align-items:center;justify-content:center}.mv-t .av i{font-style:normal;width:96px;height:96px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:40px;font-weight:700;color:#fff;transition:box-shadow .15s}
.mv-bg.aud .mv-t video{opacity:0}.mv-bg.aud .mv-t .av{display:flex}.mv-bg.aud .mv-me{display:none}.mv-t.talk{box-shadow:inset 0 0 0 3px #3DDC84}.mv-bg.aud .mv-t.talk .av i{box-shadow:0 0 0 6px rgba(61,220,132,.55)}
.mv-top .tm{font-variant-numeric:tabular-nums;color:#bbb;font-size:12.5px;margin-right:6px}.mv-bar button.on{background:#3DDC84;color:#111}
.mv-t .st{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:12px;font-size:14px;color:#ddd}
.mv-me{position:absolute;right:12px;top:calc(56px + env(safe-area-inset-top));width:28vw;max-width:150px;aspect-ratio:3/4;border-radius:12px;overflow:hidden;background:#333;box-shadow:0 2px 10px rgba(0,0,0,.5);z-index:2}
.mv-me video{width:100%;height:100%;object-fit:cover;transform:scaleX(-1)}.mv-me.back video{transform:none}
.mv-bar{display:flex;justify-content:center;gap:14px;padding:14px;padding-bottom:calc(14px + env(safe-area-inset-bottom))}
.mv-bar button{width:58px;height:58px;border-radius:50%;border:0;background:#3A3A3C;color:#fff;font-size:24px;cursor:pointer}.mv-bar button.off{background:#fff;color:#111}.mv-bar .end{background:#E5484D}
.mv-bar button small{display:block;font-size:10.5px;margin-top:-2px}
.mc-call{display:flex;align-items:center;gap:8px;margin:8px 10px 0;padding:9px 12px;background:#1F7A4D;color:#fff;border-radius:12px;font-size:14px;cursor:pointer}.mc-call b{flex:1}.mc-call span{background:#fff;color:#1F7A4D;border-radius:99px;padding:3px 12px;font-weight:700}`;
  let vst = null;
  const VMAX = 6, ALIVE = 45000;
  // STUN: 바로 연결 · TURN(Open Relay 공개 중계): 통신사 LTE · 회사 와이파이처럼 바로 연결이 막힌 곳에서 영상을 대신 전달해요(암호화된 채로)
  const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }, { urls: 'stun:stun.cloudflare.com:3478' },
    { urls: ['turn:openrelay.metered.ca:80', 'turn:openrelay.metered.ca:443', 'turn:openrelay.metered.ca:443?transport=tcp', 'turns:openrelay.metered.ca:443?transport=tcp'], username: 'openrelayproject', credential: 'openrelayproject' }];
  const jparse = (s) => { try { return JSON.parse(s || '{}') || {}; } catch (e) { return {}; } };
  // 같은 계정을 휴대폰 두 대에서 써도 따로 연결되게: 기기마다 번호
  const DEV = window.MC_DEV || LS('mc-dev') || (() => { const d = Math.random().toString(36).slice(2, 10); LS('mc-dev', d); return d; })();
  const callOf = (m) => m && String(m.id || '').indexOf('_v_') === 0;
  const liveCall = (m, now) => { if (!callOf(m)) return null; const b = jparse(m.body); return b.on && now - new Date(m.at).getTime() < ALIVE ? b : null; };
  function gathered(pc) { // 연결 후보를 다 모을 때까지(최대 3초) 기다려요 → 한 번에 보내요
    return new Promise((ok) => { if (pc.iceGatheringState === 'complete') return ok();
      const t = setTimeout(ok, 2000); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } }); });
  }
  function caller(o, me, uid, put, color, title) {
    const C = { on: false, peers: {}, done: {}, all: [] };
    if (!vst) { vst = document.createElement('style'); vst.textContent = VSTY; document.head.appendChild(vst); }
    let stream = null, vbg = null, beat = null, cid = '', mine = { o: {}, a: {} }, facing = 'user', camOff = false, micOff = false, tip = null;
    let mode = 'v', t0 = 0, clock = null, lvl = null, actx = null, an = {}, hadPeer = false, wake = null, shareTr = null;
    const isMob = /Android|iPhone|iPad/.test(navigator.userAgent);
    // 🟢 말하는 사람 표시: 소리 크기를 재서 테두리를 밝혀요
    function meter(id, st) { try { if (!st.getAudioTracks().length) return; actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume();
      const a = actx.createAnalyser(); a.fftSize = 256; actx.createMediaStreamSource(st).connect(a); an[id] = { a, d: new Uint8Array(a.frequencyBinCount) }; } catch (e) { } }
    function levels() { if (!vbg) return; Object.keys(an).forEach((id) => { const x = an[id]; x.a.getByteFrequencyData(x.d); let v = 0; for (let i = 0; i < x.d.length; i++) v += x.d[i];
      const t = id === ME ? null : vbg.querySelector(`[data-p="${CSS.escape(id)}"]`); if (t) t.classList.toggle('talk', v / x.d.length > 18); }); }
    const fmt = (ms) => { const z = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(z / 3600), m = Math.floor(z / 60) % 60, ss = String(z % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`; };
    const durTxt = (ms) => { const m = Math.round(ms / 60000); return m < 1 ? '1분 미만' : m >= 60 ? `${Math.floor(m / 60)}시간 ${m % 60}분` : `${m}분`; };
    const ME = uid + '~' + DEV;
    const nmOf = (k) => { const u = String(k).split('~')[0]; const m = C.all.find((x) => x.uid === u && x.name); return (m && m.name) || '참여자'; };
    const writeMe = () => put('_v_' + uid + '_' + DEV, { uid, name: me.name || '', kind: 'typing', body: JSON.stringify({ c: cid, on: C.on ? 1 : 0, d: DEV, m: mode, t: t0, o: mine.o, a: mine.a }).slice(0, 1000), at: new Date().toISOString() });
    async function sendSig(peer, desc, kindKey) {
      const fid = 'v' + rid();
      await o.fput(fid, { uid, kind: 'call', i: 0, n: 1, at: new Date().toISOString(), data: JSON.stringify({ type: desc.type, sdp: desc.sdp, from: ME, to: peer, c: cid }) });
      const old = mine[kindKey][peer]; mine[kindKey][peer] = fid; await writeMe();
      if (old && o.fdel) o.fdel(old).catch(() => { });
    }
    function tile(peer) {
      let t = vbg && vbg.querySelector(`[data-p="${CSS.escape(peer)}"]`); if (t || !vbg) return t;
      t = document.createElement('div'); t.className = 'mv-t'; t.dataset.p = peer;
      const nm = nmOf(peer);
      t.innerHTML = `<video autoplay playsinline></video><div class="av"><i style="background:hsl(${hue(peer)},45%,45%)" data-noi18n>${esc(String(nm).trim().slice(0, 1) || '?')}</i></div><div class="st">연결하는 중…</div><div class="nm" data-noi18n>${esc(nm)}</div>`;
      vbg.querySelector('.mv-grid').appendChild(t); layout(); return t;
    }
    function layout() { if (!vbg) return; const g = vbg.querySelector('.mv-grid'), n = g.children.length;
      g.className = 'mv-grid n' + Math.max(1, n);
      const w = vbg.querySelector('#mv-wait'); if (w) w.hidden = n > 0;
      vbg.querySelector('#mv-n').textContent = `${n + 1}명`; }
    function drop(peer) { const p = C.peers[peer]; delete an[peer]; if (p) { try { p.pc.close(); } catch (e) { } delete C.peers[peer]; }
      const t = vbg && vbg.querySelector(`[data-p="${CSS.escape(peer)}"]`); if (t) t.remove(); layout(); }
    function newPc(peer) {
      const pc = new RTCPeerConnection({ iceServers: ICE });
      stream.getTracks().forEach((tr) => pc.addTrack(tr, stream));
      const p = { pc, peer, at: Date.now() }; C.peers[peer] = p;
      pc.ontrack = (e) => { const t = tile(peer); if (!t) return; const v = t.querySelector('video'); if (v.srcObject !== e.streams[0]) { v.srcObject = e.streams[0]; v.play().catch(() => { }); meter(peer, e.streams[0]); } };
      pc.onconnectionstatechange = () => { const t = tile(peer), s = pc.connectionState; if (!t) return; const st = t.querySelector('.st');
        if (s === 'connected') { st.textContent = ''; st.hidden = true; hadPeer = true; }
        else if (s === 'failed') { st.hidden = false; st.textContent = '연결이 끊겼어요 · 다시 연결하는 중…'; if (ME < peer) setTimeout(() => { if (C.on && C.peers[peer] === p) { drop(peer); offer(peer); } }, 1500); }
        else if (s === 'disconnected') { st.hidden = false; st.textContent = '잠시 끊겼어요…'; } };
      tile(peer); return p;
    }
    async function offer(peer) { // uid가 작은 쪽이 먼저 걸어요(동시에 걸려 꼬이지 않게)
      if (C.peers[peer]) return; const p = newPc(peer);
      try { await p.pc.setLocalDescription(await p.pc.createOffer()); await gathered(p.pc); if (C.peers[peer] !== p) return; await sendSig(peer, p.pc.localDescription, 'o'); }
      catch (e) { drop(peer); }
    }
    async function onOffer(peer, fid) {
      if (C.done[fid]) return; C.done[fid] = 1;
      try { const d = await o.fget(fid); if (!d || !d.data) return; const s = jparse(d.data); if (s.to !== ME || s.c !== cid) return;
        if (C.peers[peer]) drop(peer); const p = newPc(peer);
        await p.pc.setRemoteDescription({ type: 'offer', sdp: s.sdp }); await p.pc.setLocalDescription(await p.pc.createAnswer()); await gathered(p.pc);
        if (C.peers[peer] !== p) return; await sendSig(peer, p.pc.localDescription, 'a');
      } catch (e) { C.done[fid] = 0; }
    }
    async function onAnswer(peer, fid) {
      if (C.done[fid]) return; const p = C.peers[peer]; if (!p || p.pc.signalingState !== 'have-local-offer') return; C.done[fid] = 1;
      try { const d = await o.fget(fid); const s = jparse(d && d.data); if (s.to !== ME || s.c !== cid) return; await p.pc.setRemoteDescription({ type: 'answer', sdp: s.sdp }); }
      catch (e) { C.done[fid] = 0; }
    }
    function sync() {
      if (!C.on) return; const now = Date.now(), live = {};
      C.all.forEach((m) => { const b = liveCall(m, now); if (!b) return; const k = m.uid + '~' + (b.d || ''); if (k !== ME && b.c === cid) live[k] = b; });
      Object.keys(C.peers).forEach((p) => { if (!live[p]) drop(p); });
      Object.keys(live).slice(0, VMAX - 1).forEach((p) => { const b = live[p];
        if (b.o && b.o[ME]) onOffer(p, b.o[ME]);
        else if (ME < p && !C.peers[p]) offer(p);
        if (b.a && b.a[ME]) onAnswer(p, b.a[ME]); });
    }
    function others(now) { const r = {}; (C.all || []).forEach((m) => { const b = liveCall(m, now || Date.now()); if (!b || m.uid + '~' + (b.d || '') === ME) return; (r[b.c] = r[b.c] || []).push(m); }); return r; }
    function ui() {
      if (!vst) { vst = document.createElement('style'); vst.textContent = VSTY; document.head.appendChild(vst); }
      vbg = document.createElement('div'); vbg.className = 'mv-bg' + (mode === 'a' ? ' aud' : ''); vbg.style.setProperty('--mc', color);
      const share = mode === 'v' && !isMob && navigator.mediaDevices.getDisplayMedia;
      vbg.innerHTML = `<div class="mv-top"><b>${mode === 'a' ? '📞' : '📹'} ${esc(title || '통화')}</b><span class="tm" id="mv-tm" data-noi18n>0:00</span><small id="mv-n" data-noi18n>1명</small></div>
        <div class="mv-grid n1"></div><div class="mv-t" id="mv-wait" style="position:absolute;inset:70px 12px 110px;background:transparent"><div class="st">다른 사람이 들어오기를 기다리는 중…<br>채팅방 사람들에게 ‘참여’ 버튼이 보여요.</div></div>
        <div class="mv-me" id="mv-me"><video autoplay playsinline muted></video></div>
        <div class="mv-bar"><button id="mv-mic" aria-label="마이크 끄기">🎤</button>${mode === 'a' ? '' : '<button id="mv-cam" aria-label="카메라 끄기">📷</button><button id="mv-flip" aria-label="카메라 전환">🔄</button>'}${share ? '<button id="mv-scr" aria-label="화면 공유">🖥</button>' : ''}<button class="end" id="mv-end" aria-label="통화 끝내기">📞</button></div>`;
      document.body.appendChild(vbg);
      const $ = (s) => vbg.querySelector(s), mv = $('#mv-me video'); mv.srcObject = stream; mv.play().catch(() => { });
      $('#mv-end').onclick = () => stop();
      $('#mv-mic').onclick = (e) => { micOff = !micOff; stream.getAudioTracks().forEach((t) => (t.enabled = !micOff)); e.currentTarget.classList.toggle('off', micOff); e.currentTarget.textContent = micOff ? '🔇' : '🎤'; };
      if ($('#mv-scr')) $('#mv-scr').onclick = () => shareScreen();
      clock = setInterval(() => { const e = vbg && vbg.querySelector('#mv-tm'); if (e) e.textContent = fmt(Date.now() - t0); }, 1000);
      lvl = setInterval(levels, 300);
      try { navigator.wakeLock && navigator.wakeLock.request('screen').then((w) => { wake = w; }).catch(() => { }); } catch (e) { }
      if ($('#mv-cam')) $('#mv-cam').onclick = (e) => { camOff = !camOff; stream.getVideoTracks().forEach((t) => (t.enabled = !camOff)); e.currentTarget.classList.toggle('off', camOff); $('#mv-me').style.opacity = camOff ? .3 : 1; };
      if ($('#mv-flip')) $('#mv-flip').onclick = flip;
      tip = setTimeout(() => { if (C.on && Object.values(C.peers).some((p) => p.pc.connectionState !== 'connected')) toastLike('연결이 오래 걸리면 와이파이 ↔ 데이터를 바꿔 보세요'); }, 20000);
    }
    // 🖥 화면 공유 (PC): 내 카메라 대신 화면을 보내요
    async function shareScreen() {
      const b = vbg.querySelector('#mv-scr');
      if (shareTr) { shareTr.stop(); return; }
      try { const s = await navigator.mediaDevices.getDisplayMedia({ video: true }); shareTr = s.getVideoTracks()[0]; const cam = stream.getVideoTracks()[0];
        const swap = (tr) => Object.values(C.peers).forEach((p) => p.pc.getSenders().forEach((sd) => { if (sd.track && sd.track.kind === 'video') sd.replaceTrack(tr); }));
        swap(shareTr); b.classList.add('on'); vbg.querySelector('#mv-me video').srcObject = s;
        shareTr.onended = () => { swap(cam); shareTr = null; if (vbg) { b.classList.remove('on'); vbg.querySelector('#mv-me video').srcObject = stream; } };
      } catch (e) { }
    }
    async function flip() { // 휴대폰은 카메라 두 개를 한꺼번에 못 열어요 → 지금 카메라를 먼저 끄고 바꿔요
      const want = facing === 'user' ? 'environment' : 'user', ot = stream.getVideoTracks()[0];
      const get = (fm) => navigator.mediaDevices.getUserMedia({ video: { facingMode: fm, width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
      if (ot) { ot.stop(); stream.removeTrack(ot); }
      let s = null, nf = want;
      try { s = await get({ exact: want }); } catch (e) { try { s = await get(want); } catch (e2) { } }
      if (!s) { nf = facing; try { s = await get(facing); toastLike('다른 카메라를 쓸 수 없어요'); } catch (e3) { return toastLike('카메라를 다시 켜지 못했어요'); } }
      const nt = s.getVideoTracks()[0];
      Object.values(C.peers).forEach((p) => p.pc.getSenders().forEach((sd) => { if (sd.track === null || (sd.track && sd.track.kind === 'video')) { if (!sd.track || sd.track.kind === 'video') sd.replaceTrack(nt).catch(() => { }); } }));
      nt.enabled = !camOff; stream.addTrack(nt); facing = nf;
      if (vbg) { vbg.querySelector('#mv-me').classList.toggle('back', nf === 'environment'); const mv = vbg.querySelector('#mv-me video'); mv.srcObject = null; mv.srcObject = stream; mv.play().catch(() => { }); }
    }
    async function start(want) {
      if (C.on) return;
      if (!navigator.mediaDevices || !window.RTCPeerConnection) return alertLike('이 브라우저에서는 영상통화를 할 수 없어요. 크롬 · 사파리 최신 버전에서 열어 주세요.');
      const now = Date.now(), oth = others(now), ids = Object.keys(oth).sort((a, b) => oth[b].length - oth[a].length);
      if (ids.length && oth[ids[0]].length >= VMAX) return alertLike(`통화는 최대 ${VMAX}명까지 함께할 수 있어요`);
      const ex = ids.length ? jparse(oth[ids[0]][0].body) : null;
      mode = ex ? (ex.m === 'a' && want !== 'v' ? 'a' : (ex.m || 'v')) : (want === 'a' ? 'a' : 'v'); t0 = (ex && ex.t) || Date.now(); hadPeer = false; camOff = false; micOff = false; an = {};
      const AUD = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
      try { stream = await navigator.mediaDevices.getUserMedia(mode === 'a' ? { audio: AUD } : { video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: AUD }); }
      catch (e) { try { stream = await navigator.mediaDevices.getUserMedia({ audio: AUD }); if (mode === 'v') { camOff = true; toastLike('카메라를 쓸 수 없어 음성으로만 연결해요'); } }
        catch (e2) { return alertLike('카메라 · 마이크 권한이 필요해요. 휴대폰 설정 → 앱(또는 브라우저) → 권한에서 카메라와 마이크를 허용해 주세요.'); } }
      cid = ids[0] || rid(); mine = { o: {}, a: {} }; C.done = {}; C.on = true; ui();
      if (camOff) { const b = vbg.querySelector('#mv-cam'); if (b) b.classList.add('off'); }
      meter(ME, stream);
      try { await writeMe(); } catch (e) { stop(); return alertLike('통화를 시작하지 못했어요 — 연결이나 권한을 확인해 주세요'); }
      if (!ids.length) put('m' + rid(), { uid, name: me.name || '', body: mode === 'a' ? '📞 음성통화를 시작했어요 — 위의 ‘참여’를 눌러 함께해요' : '📹 영상통화를 시작했어요 — 위의 ‘참여’를 눌러 함께해요', at: new Date().toISOString() }).catch(() => { });
      beat = setInterval(() => { writeMe().catch(() => { }); sync(); }, 15000);
      sync();
    }
    function stop() {
      if (!C.on) return; C.on = false; clearInterval(beat); clearTimeout(tip); clearInterval(clock); clearInterval(lvl); an = {};
      try { wake && wake.release(); } catch (e) { } wake = null; try { shareTr && shareTr.stop(); } catch (e) { } shareTr = null;
      const nowS = Date.now(), still = (C.all || []).some((m) => { const b = liveCall(m, nowS); return b && b.c === cid && m.uid + '~' + (b.d || '') !== ME; });
      if (!still && t0) put('m' + rid(), { uid, name: me.name || '', body: hadPeer ? `${mode === 'a' ? '📞 음성' : '📹 영상'}통화가 끝났어요 · ${durTxt(nowS - t0)}` : `${mode === 'a' ? '📞 음성' : '📹 영상'}통화를 마쳤어요 (아무도 들어오지 않았어요)`, at: new Date().toISOString() }).catch(() => { });
      Object.keys(C.peers).forEach(drop);
      try { stream && stream.getTracks().forEach((t) => t.stop()); } catch (e) { }
      const files = [...Object.values(mine.o), ...Object.values(mine.a)]; mine = { o: {}, a: {} };
      writeMe().catch(() => { }); if (o.fdel) files.forEach((f) => o.fdel(f).catch(() => { }));
      if (vbg) { vbg.remove(); vbg = null; }
      if (C.onChange) C.onChange();
    }
    C.feed = (all) => { C.all = all; sync(); };
    C.others = others; C.start = start; C.stop = stop;
    return C;
  }

  function open(o) {
    css(); close();
    const me = o.me || {}, color = o.color || '#2F6B5E', uid = me.uid || '';
    const legacy = +(LS('mc-legacy-' + o.key) || 0) > Date.now() - 6 * 3600000; // 서버 규칙이 아직 예전이면 기본 채팅으로
    const RICH = !!o.put && !o.anon && !!uid && !legacy, FILES = RICH && !!(o.fput && o.fget);
    const VOK = FILES && o.video !== false && !!(navigator.mediaDevices && window.RTCPeerConnection);
    const put = (id, d) => o.put(id, strip(d)).catch((e) => { if (e && /permission/i.test(e.code || e.message || '') && !legacy && !bg._fell) { bg._fell = 1; LS('mc-legacy-' + o.key, String(Date.now())); setTimeout(() => { close(true); open(o); }, 50); } throw e; });
    LS('mc-title-' + o.key, o.title || ''); LASTO[o.key] = o; ringOff(o.key);
    const seenBefore = LS('mc-seen-' + o.key) || '';
    const bg = document.createElement('div'); bg.className = 'mc-bg'; bg.id = 'mc-bg'; bg.style.setProperty('--mc', color); bg.dataset.key = o.key;
    bg.innerHTML = `<div class="mc-top"><div style="flex:1;min-width:0"><b>💬 ${esc(o.title || '채팅방')}</b><small>${esc(o.sub || '')}</small></div>
        ${VOK ? '<button class="mc-x" id="mc-abtn" aria-label="음성통화">📞</button><button class="mc-x" id="mc-vbtn" aria-label="영상통화">📹</button>' : ''}<button class="mc-x" id="mc-sbtn" aria-label="대화 검색">🔍</button>${RICH || ('Notification' in window) ? '<button class="mc-x" id="mc-menu" aria-label="채팅방 메뉴">☰</button>' : ''}<button class="mc-x" id="mc-close" aria-label="닫기">✕</button></div>
      <div class="mc-srch" id="mc-srch" hidden><input id="mc-sq" type="search" placeholder="대화 내용 검색" aria-label="대화 내용 검색"><span id="mc-sn" style="font-size:12.5px;color:#666;min-width:44px;text-align:center"></span><button class="mc-x" id="mc-sup" aria-label="이전">▲</button><button class="mc-x" id="mc-sdn" aria-label="다음">▼</button></div>
      <div id="mc-callw"></div><div id="mc-pinw"></div>
      <div class="mc-list" id="mc-list" aria-live="polite"><div class="mc-empty">불러오는 중…</div></div>
      <button class="mc-down" id="mc-down" hidden>↓ 새 메시지</button>
      <div class="mc-typing" id="mc-typing" data-noi18n></div>
      <div id="mc-barw"></div>
      <div class="mc-in">${RICH ? '<button class="mc-plus" id="mc-plus" aria-label="사진 · 파일 · 투표 · 일정 보내기">＋</button>' : ''}<textarea id="mc-tx" rows="1" placeholder="${o.anon ? '익명으로 보내요 · 실명 · 연락처 · 환자 정보는 쓰지 마세요' : '메시지 보내기'}" maxlength="1000"></textarea><button class="mc-send" id="mc-go" disabled>보내기</button><div class="mc-mp" id="mc-mp" hidden></div></div>`;
    document.body.appendChild(bg);
    try { history.pushState({ mc: 1 }, ''); bg._pushed = true; } catch (e) { }
    let vc = null;
    bg._pop = () => { if (vc && vc.on) { vc.stop(); try { history.pushState({ mc: 1 }, ''); } catch (e) { } return; } close(true); }; window.addEventListener('popstate', bg._pop);
    const $ = (s) => bg.querySelector(s);
    $('#mc-close').onclick = () => close();
    if (VOK) {
      vc = caller(o, me, uid, put, color, o.title); bg._call = vc;
      const callBar = () => { const w = $('#mc-callw'); if (!w) return; const oth = vc.others(), ids = Object.keys(oth); let n = 0, who = [];
        let md = 'v'; ids.forEach((c) => { if (oth[c].length > n) { n = oth[c].length; who = oth[c].map((m) => m.name || '참여자'); md = jparse(oth[c][0].body).m || 'v'; } });
        w.innerHTML = !vc.on && n ? `<div class="mc-call" id="mc-join">${md === 'a' ? '📞' : '📹'} <b data-noi18n>${esc(who.slice(0, 3).join(', '))}${who.length > 3 ? ' 외' : ''} · ${md === 'a' ? '음성통화' : '영상통화'} 중</b><span>참여</span></div>` : '';
        const j = $('#mc-join'); if (j) j.onclick = () => vc.start(); };
      vc.onChange = callBar; bg._callBar = callBar;
      // 통화 방법 고르기: 앱 안 통화(바로 · 무료) 또는 Google Meet · Jitsi(전문 화상회의 서버 → 느린 망에서도 안정적)
      const goURL = (u) => { const a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); };
      const postLink = (u, label) => put('m' + rid(), { uid, name: me.name || '', body: `${label} — 아래 링크를 눌러 들어오세요\n${u}`.slice(0, 1000), at: new Date().toISOString() });
      function meetPaste() {
        const sh = sheet(`<h3 style="margin:0 0 6px">🟢 Google Meet 링크 보내기</h3><p style="margin:0 0 8px;font-size:14px;color:#555">Meet에서 회의를 만든 뒤 <b>회의 링크 복사</b>를 눌러 아래에 붙여 넣어 주세요. 채팅방 사람들은 링크만 누르면 들어와요.</p>
          <input type="text" id="mc-meetu" placeholder="https://meet.google.com/abc-defg-hij" style="width:100%;box-sizing:border-box;min-height:44px;border:1.5px solid #D7DCD9;border-radius:12px;padding:0 10px;font:inherit">
          <div style="display:flex;gap:8px;margin-top:8px"><button class="go" id="mc-meetp" style="flex:1;background:#5f6368">📋 붙여넣기</button><button class="go" id="mc-meets" style="flex:1">채팅방에 보내기</button></div>`, color);
        const inp = sh.querySelector('#mc-meetu');
        sh.querySelector('#mc-meetp').onclick = async () => { try { inp.value = (await navigator.clipboard.readText()).trim(); } catch (e) { inp.focus(); toastLike('입력칸을 길게 눌러 붙여 넣어 주세요'); } };
        sh.querySelector('#mc-meets').onclick = () => { const m = String(inp.value).match(/https?:\/\/meet\.google\.com\/[a-z0-9-]+/i) || String(inp.value).match(/\b([a-z]{3}-[a-z]{4}-[a-z]{3})\b/i);
          if (!m) return toastLike('Meet 링크를 붙여 넣어 주세요'); const u = m[0].indexOf('http') === 0 ? m[0] : 'https://meet.google.com/' + m[1];
          postLink(u, '🟢 Google Meet 화상회의').then(() => { sh.remove(); toastLike('채팅방에 보냈어요'); }).catch(() => toastLike('보내지 못했어요')); };
      }
      const ask = (md) => { if (vc.on) return; const n = Object.keys(vc.others()).length;
        if (n) return vc.start(md);
        const sh = sheet(`<h3 style="margin:0 0 4px">${md === 'a' ? '📞 음성통화' : '📹 영상통화'} 방법 고르기</h3><p style="margin:0 0 10px;font-size:13px;color:#666">사람이 많거나 연결이 자주 끊기면 Google Meet을 추천해요. 통화 내용은 저장되지 않아요.</p>
          <button class="go" data-w="app" style="text-align:left;padding:12px 14px">${md === 'a' ? '📞' : '📹'} 앱에서 바로 ${md === 'a' ? '음성' : '영상'}통화<br><small style="font-weight:400;opacity:.85">설치 없이 바로 · 2~4명 · 와이파이에서 잘 돼요</small></button>
          <button class="go" data-w="meet" style="text-align:left;padding:12px 14px;background:#1a73e8">🟢 Google Meet으로 통화 (가장 안정적)<br><small style="font-weight:400;opacity:.85">구글 계정 · Meet 앱 · 회의 만든 뒤 링크를 채팅방에 보내요</small></button>
          <button class="go" data-w="jitsi" style="text-align:left;padding:12px 14px;background:#24467a">🔵 Jitsi 화상회의 (링크 자동 공유)<br><small style="font-weight:400;opacity:.85">무료 · 처음 들어가는 사람만 구글 로그인 · 휴대폰은 Jitsi Meet 앱</small></button>`, color);
        sh.querySelectorAll('[data-w]').forEach((b) => b.onclick = async () => { const w = b.dataset.w; sh.remove(); LS('mc-callway', w);
          if (w === 'app') return vc.start(md);
          if (w === 'meet') { goURL('https://meet.google.com/new'); setTimeout(meetPaste, 600); return; }
          const room = 'maumm-' + Array.from(crypto.getRandomValues(new Uint8Array(8)), (x) => 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31]).join('');
          const u = `https://meet.jit.si/${room}${md === 'a' ? '#config.startWithVideoMuted=true' : ''}`;
          try { await postLink(u, md === 'a' ? '🔵 Jitsi 음성통화' : '🔵 Jitsi 화상회의'); } catch (e) { return toastLike('보내지 못했어요'); }
          goURL(u); }); };
      $('#mc-vbtn').onclick = () => ask('v'); $('#mc-abtn').onclick = () => ask('a');
      const vt = setInterval(callBar, 10000); bg._vt = vt;
      const aj = LS('mc-aj-' + o.key); if (aj) { LS('mc-aj-' + o.key, null); setTimeout(() => { if (document.getElementById('mc-bg') === bg) vc.start(); }, 900); }
    }
    const list = $('#mc-list'), tx = $('#mc-tx'), go = $('#mc-go'), down = $('#mc-down');
    let all = [], msgs = [], reads = {}, typing = [], pins = [], cfg = { photos: true }, names = {};
    let atBottom = true, first = true, replyTo = null, editing = null, sq = '', hits = [], hi = -1, lastCount = 0;
    list.addEventListener('scroll', () => { atBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 80; if (atBottom) { down.hidden = true; markRead(); } });
    down.onclick = () => { list.scrollTop = list.scrollHeight; down.hidden = true; };
    const mine = (m) => m.uid ? m.uid === uid : !!(o.isMine && o.isMine(m));
    const canDel = (m) => !!o.del && (mine(m) || o.admin);
    const nm = (u) => names[u] || (u === uid ? (me.name || '나') : '');
    // 함께 있는 사람 수 (읽음 숫자 계산용)
    const memberN = () => { if (Array.isArray(o.members)) return o.members.length; if (typeof o.members === 'number' && o.members > 0) return o.members;
      const s = new Set(Object.keys(reads)); msgs.forEach((m) => m.uid && s.add(m.uid)); if (uid) s.add(uid); return s.size; };
    const unreadOf = (m) => { if (!RICH) return 0; let r = 0; Object.keys(reads).forEach((u) => { if (u === m.uid || reads[u] >= m.at) r++; }); if (m.uid && !(m.uid in reads)) r++; return Math.max(0, memberN() - r); };

    const mention = (h) => h.replace(/(^|\s)@([^\s@<]{1,20})/g, (x, a, n) => `${a}<span class="mc-ment">@${n}</span>`);
    const linkify = (t) => { let h = esc(t).replace(/(https?:\/\/[^\s<]+)/g, (u) => /^https:\/\/(meet\.google\.com|meet\.jit\.si)\//.test(u) ? `<a href="${u}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin-top:6px;padding:8px 14px;border-radius:99px;background:#1a73e8;color:#fff;text-decoration:none;font-weight:700">🎥 회의 들어가기</a>` : `<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`);
      h = mention(h); if (sq) { const r = new RegExp('(' + esc(sq).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![^<]*>)', 'gi'); h = h.replace(r, '<mark>$1</mark>'); } return h.replace(/\n/g, '<br>'); };
    const mentionsMe = (m) => !!(me.name && (m.body || '').includes('@' + me.name));

    function content(m) {
      const k = m.kind || 'msg';
      if (k === 'file' && m.file) { const f = m.file;
        if (/^image\//.test(f.type) && f.thumb) return `<img class="mc-img" data-mcimg="${esc(m.id)}" src="${esc(f.thumb)}" alt="사진" width="${Math.min(220, f.w || 220)}">${m.body ? `<div data-noi18n style="margin-top:6px">${linkify(m.body)}</div>` : ''}`;
        return `<div class="mc-file" data-mcfile="${esc(m.id)}"><span class="ic">📎</span><div style="min-width:0"><div data-noi18n style="font-weight:700;word-break:break-all">${esc(f.name || '파일')}</div><small>${kb(f.size || 0)} · 눌러서 받기</small></div></div>`; }
      if (isQuiz(m)) return quizView(m);
      if (k === 'poll' && m.poll) { const P = m.poll, V = m.votes || {}, vs = Object.keys(V), my = V[uid] || [];
        const cnt = P.opts.map((x, i) => vs.filter((u) => (V[u] || []).includes(i)).length), tot = vs.length || 1;
        return `<div class="mc-poll"><b>📊 <span data-noi18n>${esc(P.q)}</span></b>${P.opts.map((x, i) => `<button class="mc-opt ${my.includes(i) ? 'on' : ''}" data-vote="${esc(m.id)}|${i}"><i style="width:${Math.round(cnt[i] / tot * 100)}%"></i><span data-noi18n>${my.includes(i) ? '✓ ' : ''}${esc(x)}</span><em>${cnt[i]}</em></button>`).join('')}
          <div class="mc-small">${P.multi ? '여러 개 고를 수 있어요 · ' : ''}${vs.length}명 참여${vs.length ? ` · <span data-noi18n>${esc(vs.map(nm).filter(Boolean).join(', '))}</span>` : ''}</div></div>`; }
      if (k === 'ev' && m.ev) { const E = m.ev, R = m.rsvp || {}, my = R[uid], by = (v) => Object.keys(R).filter((u) => R[u] === v);
        return `<div class="mc-ev"><b>📅 <span data-noi18n>${esc(E.title)}</span></b><div>🕒 ${esc(when(E.when))}</div>${E.place ? `<div data-noi18n>📍 ${esc(E.place)}</div>` : ''}
          <div class="r">${[['y', '갈게요'], ['m', '아직 몰라요'], ['n', '못 가요']].map(([v, t]) => `<button class="${my === v ? 'on' : ''}" data-rsvp="${esc(m.id)}|${v}">${t} ${by(v).length}</button>`).join('')}</div>
          ${by('y').length ? `<div class="mc-small">갈 사람: <span data-noi18n>${esc(by('y').map(nm).filter(Boolean).join(', '))}</span></div>` : ''}<button class="mc-opt" style="text-align:center;margin-top:6px" data-ics="${esc(m.id)}">📆 내 캘린더에 넣기</button></div>`; }
      const lastG = (re) => { for (let i = msgs.length - 1; i >= 0; i--) if (re.test(String(msgs[i].body || ''))) return msgs[i].id; return null; };
      const gb = /^🔤 끝말잇기(?! 끝)/.test(String(m.body || '')) && lastG(/^🔤 끝말잇기/) === m.id ? '<button class="mc-opt" style="text-align:center;margin-top:6px;min-width:0" data-game="0">🔤 나도 이어 하기</button>' : /^🧱 블록 쌓기 /.test(String(m.body || '')) ? '<button class="mc-opt" style="text-align:center;margin-top:6px;min-width:0" data-game="2">🧱 나도 도전하기</button>' : '';
      return `<span data-noi18n>${linkify(m.body)}</span>${m.edited ? '<span class="mc-ed">수정됨</span>' : ''}${RICH ? gb : ''}`;
    }

    function draw() {
      const keep = list.scrollHeight - list.scrollTop;
      let html = o.note ? `<div class="mc-note">${esc(o.note)}</div>` : '';
      if (('Notification' in window) && Notification.permission === 'default' && LS('mc-noti') == null && !o.anon) html += `<div class="mc-tip">🔔 <span style="flex:1">새 메시지가 오면 알려 드릴까요?</span><button data-noti="1">알림 켜기</button><button data-noti="0" style="background:#ccc;color:#333">괜찮아요</button></div>`;
      if (!msgs.length) { list.innerHTML = html + `<div class="mc-empty">아직 대화가 없어요.<br>첫 인사를 남겨 보세요 👋</div>`; wire(); return; }
      let lastDay = '', lastWho = '', lastMin = '', newDone = !seenBefore;
      msgs.forEach((m, idx) => {
        const d = day(m.at); if (d !== lastDay) { html += `<div class="mc-day"><span>${d}</span></div>`; lastDay = d; lastWho = ''; }
        if (!newDone && m.at > seenBefore && !mine(m)) { html += `<div class="mc-newline" id="mc-nl"><span>여기부터 안 읽은 메시지</span></div>`; newDone = true; lastWho = ''; }
        const my = mine(m), who = o.anon ? (m.tag || '익명') : (m.name || ''), wkey = (m.uid || who);
        const nx = msgs[idx + 1], sameNext = nx && (mine(nx) === my) && ((nx.uid || (o.anon ? nx.tag : nx.name)) === wkey) && hm(nx.at) === hm(m.at) && day(nx.at) === d;
        const head = !my && wkey !== lastWho;
        lastWho = my ? '__me' : wkey;
        const n = unreadOf(m);
        const meta = `<div class="mc-meta">${n ? `<span class="mc-n" aria-label="안 읽은 사람 ${n}명">${n}</span>` : ''}${sameNext ? '' : `<span>${hm(m.at)}</span>`}</div>`;
        const q = m.re ? `<div class="mc-q" data-jump="${esc(m.re.id)}"><b data-noi18n>${esc(m.re.name || '')}</b> <span data-noi18n>${esc(String(m.re.body || '').slice(0, 80))}</span></div>` : '';
        const rx = m.rx && Object.keys(m.rx).length ? (() => { const c = {}; Object.values(m.rx).forEach((e) => c[e] = (c[e] || 0) + 1);
          return `<div class="mc-rx">${Object.entries(c).map(([e, k]) => `<button data-rxt="${esc(m.id)}|${e}" class="${m.rx[uid] === e ? 'on' : ''}">${e} ${k}</button>`).join('')}</div>`; })() : '';
        const av = my ? '' : `<div class="mc-av ${head ? '' : 'sp'}" style="background:hsl(${hue(wkey)},45%,52%)" aria-hidden="true">${esc((who || '?').trim().slice(0, 1))}</div>`;
        html += `<div class="mc-row ${my ? 'me' : ''}" id="mcm-${esc(m.id)}">${av}<div class="mc-col">${head ? `<div class="mc-who" data-noi18n>${esc(who)}</div>` : ''}<div class="mc-line"><div class="mc-b ${mentionsMe(m) && !my ? 'mine-ment' : ''}" data-mcb="${esc(m.id)}">${q}${content(m)}</div>${meta}</div>${rx}</div></div>`;
        if (o.crisis && RISK.test(m.body || '')) html += `<div class="mc-crisis">💛 힘든 마음이 느껴져요. 혼자 견디지 마세요 — 자살예방상담 <a href="tel:109">109</a> · 정신건강위기상담 <a href="tel:15770199">1577-0199</a> · 위급하면 <a href="tel:119">119</a></div>`;
      });
      list.innerHTML = html;
      if (first) { const nl = $('#mc-nl'); if (nl) nl.scrollIntoView({ block: 'center' }); else list.scrollTop = list.scrollHeight; first = false; atBottom = !nl || list.scrollHeight - list.scrollTop - list.clientHeight < 80; }
      else if (atBottom) list.scrollTop = list.scrollHeight;
      else { list.scrollTop = list.scrollHeight - keep; if (msgs.length > lastCount) down.hidden = false; }
      lastCount = msgs.length;
      wire(); drawPin(); if (sq) findHits(false); markRead();
    }
    function wire() {
      list.querySelectorAll('[data-noti]').forEach((b) => b.onclick = async () => { if (b.dataset.noti === '1') await askNoti(); else LS('mc-noti', '0'); draw(); });
      list.querySelectorAll('[data-mcb]').forEach((b) => b.addEventListener('click', (e) => { if (e.target.closest('a,button,img,[data-mcfile],[data-jump]')) return; const sel = window.getSelection && String(window.getSelection()); if (sel && sel.length > 1) return; actions(b.dataset.mcb); }));
      list.querySelectorAll('[data-jump]').forEach((b) => b.onclick = () => jump(b.dataset.jump));
      list.querySelectorAll('[data-rxt]').forEach((b) => b.onclick = () => { const [id, e] = b.dataset.rxt.split('|'); react(id, e); });
      list.querySelectorAll('[data-game]').forEach((b) => b.onclick = () => { try { GAMES[+b.dataset.game].run(ctx()); } catch (e) { alertLike('게임을 열지 못했어요'); } });
      list.querySelectorAll('[data-vote]').forEach((b) => b.onclick = () => { const [id, i] = b.dataset.vote.split('|'); vote(id, +i); });
      list.querySelectorAll('[data-rsvp]').forEach((b) => b.onclick = () => { const [id, v] = b.dataset.rsvp.split('|'); rsvp(id, v); });
      list.querySelectorAll('[data-ics]').forEach((b) => b.onclick = () => ics(b.dataset.ics));
      list.querySelectorAll('[data-mcimg]').forEach((b) => b.onclick = () => viewImg(b.dataset.mcimg));
      list.querySelectorAll('[data-mcfile]').forEach((b) => b.onclick = () => getFile(b.dataset.mcfile));
    }
    const byId = (id) => msgs.find((m) => m.id === id);
    function jump(id) { const el = bg.querySelector(`#mcm-${CSS.escape(id)} .mc-b`); if (!el) return toastLike('지난 메시지라 찾을 수 없어요'); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 1600); }

    // ---------- 읽음 · 입력 중 ----------
    let lastRead = '', rdT = 0;
    function markRead() {
      if (!msgs.length) return; const top = msgs[msgs.length - 1].at || '';
      if (atBottom || first) LS('mc-seen-' + o.key, top);
      if (!RICH || document.hidden || !atBottom || top <= (reads[uid] || '') || top === lastRead) return;
      clearTimeout(rdT); rdT = setTimeout(() => { lastRead = top; put('_r_' + uid, { uid, name: me.name || '', kind: 'read', body: '', at: top }).catch(() => { lastRead = ''; }); }, 600);
    }
    const onVis = () => { if (!document.hidden) markRead(); }; document.addEventListener('visibilitychange', onVis); bg._vis = onVis;
    let tyAt = 0;
    function typed() { if (!RICH) return; const n = Date.now(); if (n - tyAt < 4000) return; tyAt = n; put('_t_' + uid, { uid, name: me.name || '', kind: 'typing', body: '', at: new Date(n).toISOString() }).catch(() => { }); }
    function stopTyping() { if (!RICH || !tyAt) return; tyAt = 0; put('_t_' + uid, { uid, name: me.name || '', kind: 'typing', body: '', at: '2000-01-01T00:00:00.000Z' }).catch(() => { }); }
    function drawTyping() { const now = Date.now(), t = typing.filter((x) => x.uid !== uid && now - new Date(x.at).getTime() < 7000).map((x) => x.name || '누군가');
      $('#mc-typing').textContent = t.length ? (L() === 'en' ? `${t.join(', ')} ${t.length > 1 ? 'are' : 'is'} typing…` : L() === 'ja' ? `${t.join('、')}さんが入力中…` : `${t.join(', ')}님이 입력 중…`) : ''; }
    const tyTimer = setInterval(drawTyping, 2000); bg._ty = tyTimer;

    // ---------- 공지 ----------
    function drawPin() {
      const p = pins.filter((x) => byId(x.to) || x.body).sort((a, b) => String(b.at).localeCompare(String(a.at)))[0], w = $('#mc-pinw');
      if (!p) { w.innerHTML = ''; return; }
      const can = o.del && (p.uid === uid || o.admin);
      w.innerHTML = `<div class="mc-pin" data-pinj="${esc(p.to || '')}"><span>📌</span><span class="t"><b>공지</b> · <span data-noi18n>${esc(p.body || '')}</span></span>${can ? `<button class="mc-x" style="min-width:36px;min-height:36px" data-unpin="1" aria-label="공지 내리기">✕</button>` : ''}</div>`;
      w.querySelector('[data-pinj]').onclick = (e) => { if (e.target.closest('[data-unpin]')) return; if (p.to) jump(p.to); };
      const u = w.querySelector('[data-unpin]'); if (u) u.onclick = async () => { if (!confirmLike('공지를 내릴까요?')) return; for (const x of pins) if (x.uid === uid || o.admin) try { await o.del(x.id); } catch (e) { } };
    }
    async function pin(m) { try { await put('_p_' + uid, { uid, name: me.name || '', kind: 'pin', to: m.id, body: String(m.body || (m.poll && m.poll.q) || (m.ev && m.ev.title) || (m.file && m.file.name) || '').slice(0, 120), at: new Date().toISOString() }); toastLike('공지로 올렸어요'); } catch (e) { alertLike('공지로 올리지 못했어요'); } }

    // ---------- 메시지 메뉴 ----------
    function actions(id) {
      const m = byId(id); if (!m) return; const my = mine(m), text = m.body || '';
      let readInfo = '';
      if (RICH && my) { const rd = Object.keys(reads).filter((u) => u !== uid && reads[u] >= m.at).map(nm).filter(Boolean); const n = unreadOf(m);
        readInfo = `<div class="mc-small" style="padding:0 6px 6px">읽음 ${rd.length}${rd.length ? `: <span data-noi18n>${esc(rd.join(', '))}</span>` : ''}${n ? ` · 안 읽음 ${n}` : ''}</div>`; }
      const it = (k, ic, t, red) => `<button class="it ${red ? 'red' : ''}" data-a="${k}"><span style="width:24px;text-align:center">${ic}</span>${t}</button>`;
      const sh = sheet(`${readInfo}${RICH ? `<div class="rx">${RX.map((e) => `<button data-e="${e}" class="${m.rx && m.rx[uid] === e ? 'on' : ''}" aria-label="반응 ${e}">${e}</button>`).join('')}</div>` : ''}
        ${RICH ? it('reply', '↩️', '답장') : ''}${text ? it('copy', '📋', '복사') + it('tr', '🌐', '번역하기') : ''}${RICH ? it('pin', '📌', '공지로 올리기') : ''}
        ${my && RICH && (!m.kind || m.kind === 'msg') ? it('edit', '✏️', '고치기') : ''}${canDel(m) ? it('del', '🗑️', '지우기', 1) : ''}${!my && o.report ? it('rep', '🚩', '신고하기', 1) : ''}${it('x', '', '닫기')}`, color);
      sh.querySelectorAll('[data-e]').forEach((b) => b.onclick = () => { sh.remove(); react(id, b.dataset.e); });
      sh.querySelectorAll('[data-a]').forEach((b) => b.onclick = async () => { sh.remove(); const a = b.dataset.a;
        if (a === 'reply') { replyTo = m; editing = null; bar(); tx.focus(); }
        else if (a === 'copy') { try { await navigator.clipboard.writeText(text); toastLike('복사했어요'); } catch (e) { alertLike(text); } }
        else if (a === 'tr') trSheet(text);
        else if (a === 'pin') pin(m);
        else if (a === 'edit') { editing = m; replyTo = null; tx.value = text; fit(); bar(); tx.focus(); }
        else if (a === 'del') { if (!confirmLike('이 메시지를 지울까요?')) return; try { await o.del(id); if (m.file && o.fdel) for (let i = 0; i < (m.file.n || 1); i++) o.fdel(`${m.file.fid}_${i}`).catch(() => { }); } catch (e) { alertLike('지우지 못했어요'); } }
        else if (a === 'rep') { if (!confirmLike('이 메시지를 신고할까요? 여러 번 신고되면 가려져요.')) return; try { await o.report(id); toastLike('신고했어요'); } catch (e) { alertLike('이미 신고했거나 신고하지 못했어요'); } }
      });
    }
    // 🌐 메시지 번역: 누른 메시지 하나만. 먼저 이 기기 안 번역(크롬 내장)을 쓰고, 안 되면 동의를 받고 번역 서비스(MyMemory)에 그 글만 보내요.
    const TRL = [['en', 'English'], ['ja', '日本語'], ['de', 'Deutsch'], ['fr', 'Français'], ['zh', '中文'], ['ko', '한국어']];
    const srcOf = (t) => /[가-힣]/.test(t) ? 'ko' : /[\u3040-\u30ff]/.test(t) ? 'ja' : /[\u4e00-\u9fff]/.test(t) ? 'zh' : 'en';
    async function trText(text, to) {
      const from = srcOf(text); if (from === to) return { t: text, how: '같은 언어' };
      const lim = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('slow')), ms))]);
      try { if (self.Translator && (await lim(Translator.availability({ sourceLanguage: from, targetLanguage: to }), 3000)) === 'available') { const tr = await lim(Translator.create({ sourceLanguage: from, targetLanguage: to }), 5000); return { t: await lim(tr.translate(text), 8000), how: '이 기기 안에서 번역' }; } } catch (e) { }
      if (LS('mc-tr-ok') !== '1') { if (!confirmLike('이 메시지 하나만 번역 서비스(MyMemory)에 보내 번역해요.\n이름 · 연락처 · 건강 정보가 들어 있으면 보내지 마세요.\n계속할까요?')) throw new Error('cancel'); LS('mc-tr-ok', '1'); }
      const ac = new AbortController(), tmo = setTimeout(() => ac.abort(), 12000); const r = await fetch('https://api.mymemory.translated.net/get?q=' + encodeURIComponent(text.slice(0, 480)) + '&langpair=' + from + '|' + (to === 'zh' ? 'zh-CN' : to), { signal: ac.signal }).finally(() => clearTimeout(tmo));
      const j = await r.json(); const t = j && j.responseData && j.responseData.translatedText; if (!t || j.responseStatus >= 400) throw new Error('fail');
      return { t, how: '번역 서비스(MyMemory)' };
    }
    function trSheet(text) {
      const last = LS('mc-tr-to') || (srcOf(text) === 'ko' ? 'en' : 'ko');
      const sh = sheet(`<h3>🌐 번역하기</h3><div class="mc-small" data-noi18n style="padding:0 4px 8px;white-space:pre-wrap">${esc(text.slice(0, 300))}</div>
        <div class="grid" style="grid-template-columns:repeat(3,1fr)">${TRL.map(([k, n]) => `<button data-tl2="${k}" style="min-height:52px${k === last ? ';outline:2px solid var(--mc)' : ''}">${n}</button>`).join('')}</div><div id="trout" data-noi18n style="padding:12px 6px;white-space:pre-wrap;font-size:15.5px"></div>`, color);
      const out = sh.querySelector('#trout');
      const run = async (to) => { LS('mc-tr-to', to); out.textContent = '번역하는 중…';
        try { const r = await trText(text, to); out.innerHTML = `${esc(r.t)}<div class="mc-small" style="margin-top:8px">${esc(r.how)} · 기계 번역이라 틀릴 수 있어요</div><button class="it" id="trcp" style="justify-content:center">📋 번역 복사</button>`;
          sh.querySelector('#trcp').onclick = async () => { try { await navigator.clipboard.writeText(r.t); toastLike('복사했어요'); } catch (e) { alertLike(r.t); } }; }
        catch (e) { out.textContent = e.message === 'cancel' ? '' : '번역하지 못했어요 — 인터넷 연결을 확인하거나 잠시 뒤 다시 해 주세요'; } };
      sh.querySelectorAll('[data-tl2]').forEach((b) => b.onclick = () => run(b.dataset.tl2));
    }
    async function react(id, e) { const m = byId(id); if (!m || !RICH) return; const rx = Object.assign({}, m.rx || {}); if (rx[uid] === e) delete rx[uid]; else rx[uid] = e;
      try { await put(id, Object.assign(strip(m), { rx })); } catch (er) { alertLike('반응을 남기지 못했어요'); } }
    async function vote(id, i) { const m = byId(id); if (!m || !RICH) return; if (isQuiz(m) && (m.votes || {})[uid]) return toastLike('퀴즈는 한 번만 고를 수 있어요'); const V = Object.assign({}, m.votes || {}); let my = (V[uid] || []).slice();
      if (m.poll.multi) my = my.includes(i) ? my.filter((x) => x !== i) : my.concat(i).sort(); else my = my[0] === i ? [] : [i];
      if (my.length) V[uid] = my; else delete V[uid]; try { await put(id, Object.assign(strip(m), { votes: V })); } catch (er) { alertLike('투표하지 못했어요'); } }
    async function rsvp(id, v) { const m = byId(id); if (!m || !RICH) return; const R = Object.assign({}, m.rsvp || {}); if (R[uid] === v) delete R[uid]; else R[uid] = v;
      try { await put(id, Object.assign(strip(m), { rsvp: R })); } catch (er) { alertLike('답하지 못했어요'); } }
    function ics(id) { const m = byId(id); if (!m || !m.ev) return; const d = new Date(m.ev.when), e = new Date(d.getTime() + 3600000), f = (x) => x.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
      const s = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//maumm//chat//KO', 'BEGIN:VEVENT', 'UID:' + m.id + '@maumm.org', 'DTSTAMP:' + f(new Date()), 'DTSTART:' + f(d), 'DTEND:' + f(e), 'SUMMARY:' + String(m.ev.title).replace(/[,;\n]/g, ' '), m.ev.place ? 'LOCATION:' + String(m.ev.place).replace(/[,;\n]/g, ' ') : '', 'END:VEVENT', 'END:VCALENDAR'].filter(Boolean).join('\r\n');
      dl(URL.createObjectURL(new Blob([s], { type: 'text/calendar' })), 'event.ics'); }
    async function viewImg(id) { const m = byId(id); if (!m || !m.file) return; const v = document.createElement('div'); v.className = 'mc-view';
      v.innerHTML = `<img alt="사진" src="${esc(m.file.thumb)}"><div class="b"><button data-c>✕ 닫기</button><span style="color:#aaa;align-self:center;font:13px system-ui" data-s>불러오는 중…</span><a data-d hidden>⬇ 저장</a></div>`;
      document.body.appendChild(v); v.querySelector('[data-c]').onclick = () => v.remove();
      try { const d = await fileData(o, m.file); v.querySelector('img').src = d; const a = v.querySelector('[data-d]'); a.href = d; a.download = m.file.name || 'photo.jpg'; a.hidden = false; v.querySelector('[data-s]').textContent = ''; }
      catch (e) { v.querySelector('[data-s]').textContent = '원본을 불러오지 못했어요'; } }
    async function getFile(id) { const m = byId(id); if (!m || !m.file) return; toastLike('받는 중…'); try { dl(await fileData(o, m.file), m.file.name); } catch (e) { alertLike('파일을 받지 못했어요'); } }

    // ---------- 답장 · 고치기 줄 ----------
    function bar() { const w = $('#mc-barw'); const t = editing ? `✏️ 고치는 중` : replyTo ? `↩️ <b data-noi18n>${esc(replyTo.name || replyTo.tag || '')}</b>에게 답장 · <span data-noi18n>${esc(String(replyTo.body || '').slice(0, 60))}</span>` : '';
      w.innerHTML = t ? `<div class="mc-bar"><span class="t">${t}</span><button class="mc-x" style="min-width:36px;min-height:36px" aria-label="취소">✕</button></div>` : '';
      if (t) w.querySelector('button').onclick = () => { if (editing) { tx.value = ''; fit(); } editing = null; replyTo = null; bar(); }; }

    // ---------- 검색 ----------
    const sbox = $('#mc-srch'), sin = $('#mc-sq');
    $('#mc-sbtn').onclick = () => { sbox.hidden = !sbox.hidden; if (!sbox.hidden) sin.focus(); else { sq = ''; sin.value = ''; draw(); } };
    function findHits(go) { hits = msgs.filter((m) => sq && JSON.stringify([m.body, m.poll && m.poll.q, m.ev && m.ev.title, m.file && m.file.name, m.name, m.tag]).toLowerCase().includes(sq.toLowerCase())).map((m) => m.id);
      if (go) hi = hits.length - 1; $('#mc-sn').textContent = sq ? (hits.length ? `${hi + 1}/${hits.length}` : '0') : ''; if (go && hits.length) jump(hits[hi]); }
    let sT = 0; sin.addEventListener('input', () => { clearTimeout(sT); sT = setTimeout(() => { sq = sin.value.trim(); draw(); findHits(true); }, 250); });
    $('#mc-sup').onclick = () => { if (!hits.length) return; hi = (hi - 1 + hits.length) % hits.length; findHits(false); jump(hits[hi]); };
    $('#mc-sdn').onclick = () => { if (!hits.length) return; hi = (hi + 1) % hits.length; findHits(false); jump(hits[hi]); };

    // ---------- 메뉴 ----------
    const mb = $('#mc-menu'); if (mb) mb.onclick = () => {
      const on = LS('mc-noti') === '1' && ('Notification' in window) && Notification.permission === 'granted';
      const imgs = msgs.filter((m) => m.file);
      const it = (k, ic, t) => `<button class="it" data-a="${k}"><span style="width:24px;text-align:center">${ic}</span>${t}</button>`;
      const sh = sheet(`<h3>☰ 채팅방</h3>${('Notification' in window) ? it('noti', on ? '🔕' : '🔔', on ? '새 메시지 알림 끄기' : '새 메시지 알림 켜기') : ''}
        ${imgs.length ? it('files', '🖼️', `사진 · 파일 모아 보기 (${imgs.length})`) : ''}${RICH && o.admin ? it('photos', cfg.photos ? '🚫' : '📷', cfg.photos ? '이 방에서 사진 · 파일 보내기 막기' : '이 방에서 사진 · 파일 보내기 허용') : ''}
        <div class="mc-small" style="padding:8px">${RICH ? `함께 있는 사람 ${memberN()}명 · ` : ''}앱을 닫으면 알림이 오지 않을 수 있어요. 휴대폰 홈 화면에 설치해 두면 더 잘 와요.</div>${it('x', '', '닫기')}`, color);
      sh.querySelectorAll('[data-a]').forEach((b) => b.onclick = async () => { sh.remove(); const a = b.dataset.a;
        if (a === 'noti') { if (on) { LS('mc-noti', '0'); toastLike('알림을 껐어요'); } else await askNoti(); draw(); }
        else if (a === 'photos') { try { await put('_c_' + uid, { uid, name: me.name || '', kind: 'cfg', photos: !cfg.photos, body: '', at: new Date().toISOString() }); toastLike(cfg.photos ? '사진 · 파일 보내기를 막았어요' : '사진 · 파일 보내기를 허용했어요'); } catch (e) { alertLike('바꾸지 못했어요 (관리자만 바꿀 수 있어요)'); } }
        else if (a === 'files') { const s2 = sheet(`<h3>🖼️ 사진 · 파일</h3><div class="grid">${imgs.slice().reverse().map((m) => /^image\//.test(m.file.type) && m.file.thumb ? `<button data-im="${esc(m.id)}" style="padding:0;overflow:hidden"><img src="${esc(m.file.thumb)}" alt="사진" style="width:100%;height:76px;object-fit:cover"></button>` : `<button data-fl="${esc(m.id)}"><b>📎</b><span data-noi18n style="word-break:break-all;font-size:11px">${esc(m.file.name)}</span></button>`).join('')}</div>`, color);
          s2.querySelectorAll('[data-im]').forEach((x) => x.onclick = () => { s2.remove(); viewImg(x.dataset.im); }); s2.querySelectorAll('[data-fl]').forEach((x) => x.onclick = () => { s2.remove(); getFile(x.dataset.fl); }); }
      });
    };

    // ---------- ＋ 보내기 (사진 · 파일 · 투표 · 일정) ----------
    const plus = $('#mc-plus'); if (plus) plus.onclick = () => {
      const b = (k, ic, t) => `<button data-p="${k}"><b>${ic}</b>${t}</button>`;
      const TL = tools();
      const sh = sheet(`<div class="grid">${FILES && cfg.photos ? b('photo', '🖼️', '사진') + b('cam', '📷', '카메라') + b('file', '📎', '파일') : ''}${b('poll', '📊', '투표')}${b('ev', '📅', '일정')}</div><div class="mc-small" style="padding:10px 4px 2px;font-weight:700">🎮 같이 놀기</div><div class="grid">${GAMES.map((t, i) => `<button data-gm="${i}"><b>${t.icon}</b>${esc(t.label)}</button>`).join('')}</div>${FILES && !cfg.photos ? '<div class="mc-small" style="padding:8px">관리자가 이 방에서 사진 · 파일 보내기를 막아 두었어요.</div>' : ''}
        ${TL.length ? `<div class="mc-small" style="padding:10px 4px 2px;font-weight:700">🧰 앱 기능을 채팅방에서</div><div class="grid">${TL.map((t, i) => `<button data-tl="${i}"><b>${t.icon}</b>${esc(t.label)}</button>`).join('')}</div>` : ''}`, color);
      sh.querySelectorAll('[data-p]').forEach((x) => x.onclick = () => { sh.remove(); const k = x.dataset.p;
        if (k === 'poll') pollForm(); else if (k === 'ev') evForm(); else pickFiles(k); });
      sh.querySelectorAll('[data-gm]').forEach((x) => x.onclick = () => { sh.remove(); try { GAMES[+x.dataset.gm].run(ctx()); } catch (e) { alertLike('게임을 열지 못했어요'); } });
      sh.querySelectorAll('[data-tl]').forEach((x) => x.onclick = () => { sh.remove(); const t = TL[+x.dataset.tl]; try { t.run(ctx()); } catch (e) { alertLike('이 기능을 열지 못했어요'); } });
    };
    function pickFiles(k) { const i = document.createElement('input'); i.type = 'file'; if (k !== 'file') i.accept = 'image/*'; if (k === 'cam') i.capture = 'environment'; if (k === 'photo') i.multiple = true;
      i.onchange = () => sendFiles([...(i.files || [])].slice(0, 10), k === 'file'); i.click(); }
    let warned = false;
    async function sendFiles(fs, asFile) {
      if (!fs.length) return;
      if (!warned && !confirmLike('사진 · 파일은 이 방 사람들이 모두 볼 수 있어요. 이름 · 주민번호 · 연락처 · 진료 정보가 보이지 않는지 확인했나요?')) return; warned = true;
      for (const f of fs) {
        try {
          const img = !asFile && /^image\//.test(f.type); let data, w = 0, h = 0, thumb = '', type = f.type || 'application/octet-stream', name = f.name || 'file', size = f.size;
          if (img) { const big = await shrinkImg(f, 1600, 0.82); data = big.data; w = big.w; h = big.h; thumb = (await shrinkImg(f, 360, 0.6)).data; type = 'image/jpeg'; size = Math.round(data.length * 0.75); if (!/\.jpe?g$/i.test(name)) name = name.replace(/\.[^.]+$/, '') + '.jpg'; }
          else { if (f.size > FMAX) { alertLike(`파일이 너무 커요 (5MB까지) — ${f.name}`); continue; } data = await readURL(f); }
          toastLike('보내는 중…');
          const fid = 'f' + rid(), n = Math.ceil(data.length / CHUNK), at = new Date().toISOString();
          for (let i = 0; i < n; i++) await o.fput(`${fid}_${i}`, { uid, kind: 'chunk', i, n, at, data: data.slice(i * CHUNK, (i + 1) * CHUNK) });
          FCACHE[fid] = data;
          await put('m' + rid(), { uid, name: me.name || '', body: '', at: new Date().toISOString(), kind: 'file', file: { fid, n, name: name.slice(0, 120), type, size, thumb, w, h } });
          atBottom = true;
        } catch (e) { alertLike('보내지 못했어요 — 연결이나 권한을 확인해 주세요' + (e && e.code ? ` (${e.code})` : '')); break; }
      }
    }
    // ---------- 🧰 앱 기능 도구: 채팅방 안에서 각 앱 기능을 쓰고 결과를 바로 올려요 ----------
    //   o.tools = [{ icon, label, run(ctx) }]  ctx: post(text) · poll(q, opts, multi) · event(title, whenISO, place) · sheet(html) · members() · me · color
    function ctx() {
      return {
        me, color, uid,
        post: (text) => put('m' + rid(), { uid, name: me.name || '', body: String(text).slice(0, 1000), at: new Date().toISOString() }).then(() => { atBottom = true; }),
        poll: (q, opts, multi) => put('m' + rid(), { uid, name: me.name || '', body: String(q).slice(0, 120), at: new Date().toISOString(), kind: 'poll', poll: { q: String(q).slice(0, 120), opts: opts.slice(0, 8).map((x) => String(x).slice(0, 60)), multi: !!multi }, votes: {} }).then(() => { atBottom = true; }),
        event: (title, when, place) => put('m' + rid(), { uid, name: me.name || '', body: title, at: new Date().toISOString(), kind: 'ev', ev: { title, when, place: place || '' }, rsvp: { [uid]: 'y' } }).then(() => { atBottom = true; }),
        sheet: (h) => sheet(h, color),
        members: () => { const n = Object.assign({}, names); if (me.name) n[uid] = me.name; if (Array.isArray(o.members)) o.members.forEach((m) => { if (m && (m.uid || m.id)) n[m.uid || m.id] = m.name || n[m.uid || m.id]; }); return [...new Set(Object.values(n).filter(Boolean))]; },
        alert: alertLike, toast: toastLike, msgs: () => msgs.slice(),
      };
    }
    function tools() {
      const T = [];
      // 공용: 뽑기 · 팀 나누기 / N빵 정산
      T.push({ icon: '🎲', label: '뽑기 · 팀 나누기', run: drawTool });
      T.push({ icon: '🧮', label: 'N빵 정산', run: splitTool });
      if (window.MLife && MLife.pickMeals) { T.push({ icon: '🍚', label: '오늘 뭐 먹지 투표', run: mealTool }); T.push({ icon: '🎡', label: '놀거리 투표', run: playTool }); }
      if (window.MRoute) T.push({ icon: '📍', label: '모임 장소 · 가는 길', run: placeTool });
      (Array.isArray(o.tools) ? o.tools : []).forEach((t) => t && t.run && T.push(t));
      return T;
    }
    function drawTool(c) {
      const ms = c.members();
      const sh = c.sheet(`<h3>🎲 뽑기 · 팀 나누기</h3><label>누구 중에서 (한 줄에 한 명 · 쉼표 가능)</label><textarea id="dw" rows="4" style="width:100%;box-sizing:border-box;border:1.5px solid #D7DCD9;border-radius:12px;padding:8px;font:inherit">${esc(ms.join('\n'))}</textarea>
        <label>무엇을</label><input type="text" id="dt" maxlength="40" placeholder="예: 오늘 설거지 당번 · 발표 순서">
        <div style="display:flex;gap:6px;margin-top:8px"><button class="go" id="d1" style="flex:1">한 명 뽑기</button><button class="go" id="do" style="flex:1;background:#5f6368">순서 정하기</button><button class="go" id="d2" style="flex:1;background:#24467a">팀 2개</button></div>`);
      const L = () => sh.querySelector('#dw').value.split(/[\n,，]/).map((x) => x.trim()).filter(Boolean), what = () => sh.querySelector('#dt').value.trim();
      const sh2 = (a) => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1); [r[i], r[j]] = [r[j], r[i]]; } return r; };
      const go = (t) => c.post(t).then(() => sh.remove()).catch(() => c.alert('올리지 못했어요'));
      sh.querySelector('#d1').onclick = () => { const l = L(); if (l.length < 2) return c.alert('두 명 이상 적어 주세요'); go(`🎲 ${what() || '뽑기'} 결과: 「${sh2(l)[0]}」\n(후보 ${l.length}명: ${l.join(', ')})`); };
      sh.querySelector('#do').onclick = () => { const l = L(); if (l.length < 2) return c.alert('두 명 이상 적어 주세요'); go(`🎲 ${what() || '순서'}: ${sh2(l).map((n, i) => `${i + 1}. ${n}`).join('  ')}`); };
      sh.querySelector('#d2').onclick = () => { const l = sh2(L()); if (l.length < 2) return c.alert('두 명 이상 적어 주세요'); const A = l.filter((_, i) => i % 2 === 0), B = l.filter((_, i) => i % 2); go(`🎲 ${what() || '팀 나누기'}\n🔵 A팀: ${A.join(', ')}\n🔴 B팀: ${B.join(', ')}`); };
    }
    function splitTool(c) {
      const n0 = Math.max(2, c.members().length || 2);
      const sh = c.sheet(`<h3>🧮 N빵 정산</h3><label>모두 얼마 (원)</label><input type="text" id="st" inputmode="numeric" placeholder="예: 84000"><label>몇 명</label><input type="text" id="sn" inputmode="numeric" value="${n0}">
        <label>무엇 · 누가 냈나요 (선택)</label><input type="text" id="sw" maxlength="40" placeholder="예: 회식 · 윤아가 냄"><label style="display:flex;gap:8px;align-items:center;min-height:44px"><input type="checkbox" id="sr" checked style="width:22px;height:22px"> 100원 단위로 올림</label><button class="go" id="sgo">정산 올리기</button>`);
      sh.querySelector('#sgo').onclick = () => { const t = +String(sh.querySelector('#st').value).replace(/[^\d]/g, ''), n = +String(sh.querySelector('#sn').value).replace(/[^\d]/g, '');
        if (!t || !n) return c.alert('금액과 사람 수를 적어 주세요'); let per = t / n; if (sh.querySelector('#sr').checked) per = Math.ceil(per / 100) * 100;
        c.post(`🧮 N빵 정산${sh.querySelector('#sw').value.trim() ? ' · ' + sh.querySelector('#sw').value.trim() : ''}\n모두 ${t.toLocaleString()}원 ÷ ${n}명 = 1인 ${Math.round(per).toLocaleString()}원`).then(() => sh.remove()); };
    }
    function mealTool(c) {
      const h = new Date().getHours(), k = h < 10 ? 'b' : h < 15 ? 'l' : 'd', lab = { b: '아침', l: '점심', d: '저녁' }[k], L = MLife.pickMeals(k, 4);
      if (!L.length) return c.alert('추천할 메뉴가 없어요');
      c.poll(`🍚 오늘 ${lab} 뭐 먹을까요?`, L.map((m) => `${m.e} ${m.n}`), false).catch(() => c.alert('올리지 못했어요'));
    }
    function playTool(c) {
      const area = (prompt('어느 지역에서 놀까요? (비워도 돼요)', '') || '').trim().slice(0, 20), L = MLife.pickPlays(3);
      c.poll(`🎡 ${area ? area + ' ' : ''}이번 주말 어디 갈까요?`, L.map((p) => `${p.e} ${p.n}`), true).then(() => c.post(`📍 찾아보기\n${L.map((p) => `${p.e} ${p.n}: https://map.naver.com/p/search/${encodeURIComponent((area ? area + ' ' : '') + p.q)}`).join('\n')}`)).catch(() => c.alert('올리지 못했어요'));
    }
    function placeTool(c) {
      const sh = c.sheet(`<h3>📍 모임 장소 알리기</h3><label>어디서</label><input type="text" id="pp" maxlength="60" placeholder="예: 수원역 1번 출구, 서울대병원 본관"><label>언제 (선택)</label><input type="datetime-local" id="pw"><button class="go" id="pgo2">채팅방에 올리기</button><button class="it" id="prt">🚌 나는 몇 시에 나가야 할까?</button>`);
      sh.querySelector('#prt').onclick = () => { const v = sh.querySelector('#pp').value.trim(), w = sh.querySelector('#pw').value; sh.remove(); MRoute.open({ to: v, at: w || undefined, color, title: '모임 장소 가는 길' }); };
      sh.querySelector('#pgo2').onclick = async () => { const v = sh.querySelector('#pp').value.trim(), w = sh.querySelector('#pw').value; if (!v) return c.alert('장소를 적어 주세요'); const q = encodeURIComponent(v);
        try { if (w) await c.event(`모임 · ${v}`, new Date(w).toISOString(), v); await c.post(`📍 모임 장소: ${v}\n네이버지도 https://map.naver.com/p/search/${q}\n카카오맵 https://map.kakao.com/?q=${q}\n(＋ → 📍 모임 장소에서 ‘몇 시에 나가야 할까’를 계산할 수 있어요)`); sh.remove(); } catch (e) { c.alert('올리지 못했어요'); } };
    }
    // ---------- 🎮 같이 놀기: 끝말잇기 · 퀴즈 · 블록 쌓기 ----------
    // 서버 규칙은 그대로 두고, 보통 메시지와 투표 칸으로만 주고받아요.
    const GW = '🔤 끝말잇기';
    const isHan = (w) => /^[가-힣]{2,10}$/.test(w);
    function dueum(ch) { // 두음 법칙: 력 → 역, 녀 → 여, 라 → 나
      const c = ch.charCodeAt(0) - 0xAC00; if (c < 0 || c > 11171) return [ch];
      const cho = Math.floor(c / 588), jung = Math.floor((c % 588) / 28), jong = c % 28, Y = [2, 6, 7, 12, 17, 20];
      const mk = (ci) => String.fromCharCode(0xAC00 + ci * 588 + jung * 28 + jong);
      if (cho === 5) return [ch, mk(Y.includes(jung) ? 11 : 2)];
      if (cho === 2 && Y.includes(jung)) return [ch, mk(11)];
      return [ch];
    }
    function wordState() {
      let words = [], by = [], last = -1;
      msgs.forEach((m, i) => { const b = String(m.body || '');
        let r = b.match(/^🔤 끝말잇기 시작! 첫 단어: ([가-힣]+)/); if (r) { words = [r[1]]; by = [m.uid]; last = i; return; }
        if (/^🔤 끝말잇기 끝/.test(b)) { words = []; by = []; last = -1; return; }
        r = b.match(/^🔤 끝말잇기 · ([가-힣]+)/); if (r && words.length) { words.push(r[1]); by.push(m.uid); last = i; } });
      return { words, by, on: words.length > 0 };
    }
    function wordTool(c) {
      const S = wordState(), lastW = S.words[S.words.length - 1] || '', next = lastW ? dueum(lastW.slice(-1)) : [];
      const chain = S.words.slice(-12).map((w, i, a) => `<span style="display:inline-block;background:#F3F5F4;border-radius:10px;padding:4px 9px;margin:2px">${esc(w)}</span>${i < a.length - 1 ? '→' : ''}`).join('');
      const sh = c.sheet(`<h3>🔤 끝말잇기</h3>${S.on ? `<div class="mc-small" style="padding:0 4px 6px">지금까지 ${S.words.length}개 · 같은 단어는 한 번만 써요</div><div style="padding:0 4px 8px;line-height:2">${chain}</div>
        <label>「${esc(next.join('」 또는 「'))}」(으)로 시작하는 단어</label>` : '<div class="mc-small" style="padding:0 4px 6px">첫 단어를 정하면 방 사람들이 차례로 이어 가요. 두음 법칙(력 → 역)도 돼요.</div><label>첫 단어</label>'}
        <input type="text" id="gw" maxlength="10" autocomplete="off" placeholder="한글 2~10자"><button class="go" id="gwgo">${S.on ? '이어 가기' : '시작하기'}</button>
        ${S.on ? '<div style="display:flex;gap:6px"><button class="it" id="gwnew" style="flex:1;justify-content:center">🔄 새 게임</button><button class="it" id="gwend" style="flex:1;justify-content:center">🏁 그만하기</button></div>' : ''}`);
      const inp = sh.querySelector('#gw'); setTimeout(() => inp.focus(), 50);
      const go = async (start) => {
        const w = inp.value.trim().replace(/\s+/g, '');
        if (!isHan(w)) return c.alert('한글 2~10자로 적어 주세요');
        if (!start) {
          if (!next.includes(w[0])) return c.alert(`「${next.join('」 또는 「')}」(으)로 시작해야 해요`);
          if (S.words.includes(w)) return c.alert('이미 나온 단어예요');
        }
        try { await c.post(start ? `${GW} 시작! 첫 단어: ${w} → 다음 「${dueum(w.slice(-1)).join('/')}」` : `${GW} · ${w} → 다음 「${dueum(w.slice(-1)).join('/')}」 (${S.words.length + 1}번째)`); sh.remove(); } catch (e) { c.alert('올리지 못했어요'); }
      };
      sh.querySelector('#gwgo').onclick = () => go(!S.on);
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(!S.on); } });
      const nw = sh.querySelector('#gwnew'); if (nw) nw.onclick = () => { if (!inp.value.trim()) return c.alert('새 게임의 첫 단어를 칸에 적어 주세요'); go(true); };
      const en = sh.querySelector('#gwend'); if (en) en.onclick = () => c.post(`${GW} 끝! 모두 ${S.words.length}개 이었어요 👏`).then(() => sh.remove()).catch(() => c.alert('올리지 못했어요'));
    }
    // 🧠 퀴즈: 투표 칸에 정답 번호(ans)를 함께 넣어요. 고르면 바로 정답을 보여 줘요 (한 번만 고를 수 있어요)
    const QZ = [
      ['태양계에서 가장 큰 행성은?', ['목성', '토성', '지구', '해왕성'], 0], ['1기압에서 물이 끓는 온도는?', ['80℃', '90℃', '100℃', '120℃'], 2],
      ['한글(훈민정음)을 만든 임금은?', ['태조', '세종대왕', '정조', '광개토대왕'], 1], ['한글날은 언제일까요?', ['3월 1일', '8월 15일', '10월 3일', '10월 9일'], 3],
      ['훈민정음을 처음 만들었을 때 글자 수는?', ['24자', '26자', '28자', '30자'], 2], ['사람 심장은 몇 개의 방으로 나뉠까요?', ['2개', '3개', '4개', '6개'], 2],
      ['지구에서 가장 넓은 바다는?', ['대서양', '인도양', '북극해', '태평양'], 3], ['올림픽(하계)은 몇 년마다 열릴까요?', ['2년', '3년', '4년', '5년'], 2],
      ['빛의 삼원색이 아닌 것은?', ['빨강', '초록', '파랑', '노랑'], 3], ['맞춤법이 바른 것은?', ['안 돼요', '안 되요', '않 돼요', '안되여'], 0],
      ['맞춤법이 바른 것은?', ['몇일', '며칠', '몇 일', '멷일'], 1], ['맞춤법이 바른 것은?', ['설겆이', '설거지', '설겇이', '설걷이'], 1],
      ['맞춤법이 바른 것은?', ['어떡게', '어떻게', '어떠케', '어떻개'], 1], ['맞춤법이 바른 것은?', ['금새', '금세', '금쇄', '금샤'], 1],
      ['거미의 다리는 몇 개일까요?', ['6개', '8개', '10개', '12개'], 1], ['곤충의 다리는 몇 개일까요?', ['4개', '6개', '8개', '10개'], 1],
      ['남한에서 가장 높은 산은?', ['지리산', '설악산', '한라산', '태백산'], 2], ['독도는 어느 도에 속할까요?', ['강원특별자치도', '경상북도', '경상남도', '전라남도'], 1],
      ['1년 중 낮이 가장 긴 날은?', ['춘분', '하지', '추분', '동지'], 1], ['식물이 빛으로 양분을 만드는 일은?', ['광합성', '호흡', '증산 작용', '발효'], 0],
      ['사람 몸에서 가장 큰 기관은?', ['간', '뇌', '피부', '폐'], 2], ['어른의 뼈는 대략 몇 개일까요?', ['106개', '206개', '306개', '406개'], 1],
      ['햇빛을 받으면 피부에서 만들어지는 비타민은?', ['비타민 A', '비타민 B', '비타민 C', '비타민 D'], 3], ['판소리 다섯 마당이 아닌 것은?', ['춘향가', '심청가', '수궁가', '장화홍련가'], 3],
      ['태극기의 네 괘가 아닌 것은?', ['건', '곤', '감', '진'], 3], ['보통 피아노의 건반 수는?', ['66개', '76개', '88개', '96개'], 2],
      ['축구 경기에서 한 팀은 몇 명이 뛸까요?', ['9명', '10명', '11명', '12명'], 2], ['지금 공식 탁구공의 지름은?', ['38mm', '40mm', '42mm', '44mm'], 1],
      ['물의 화학식은?', ['CO₂', 'H₂O', 'O₂', 'NaCl'], 1], ['소금의 주성분은?', ['염화나트륨', '탄산칼슘', '포도당', '염화칼륨'], 0],
      ['가장 가벼운 원소는?', ['헬륨', '산소', '수소', '탄소'], 2], ['달이 지구를 한 바퀴 도는 데 걸리는 시간은?', ['하루', '일주일', '약 한 달', '1년'], 2],
      ['고래는 어떤 동물일까요?', ['어류', '포유류', '양서류', '파충류'], 1], ['대한민국의 나라꽃은?', ['진달래', '개나리', '무궁화', '장미'], 2],
      ['‘일석이조’의 뜻은?', ['한 가지 일로 두 가지 이득', '돌 하나로 집 짓기', '두 사람이 한마음', '한 번에 두 번 실수'], 0], ['‘등불을 든 여인’으로 불린 간호사는?', ['나이팅게일', '마리 퀴리', '헬렌 켈러', '테레사 수녀'], 0],
      ['손을 씻을 때 권장하는 시간은?', ['5초', '10초', '30초 이상', '3분 이상'], 2], ['어른 심폐소생술 가슴 압박 속도는 1분에?', ['60~80회', '80~100회', '100~120회', '140~160회'], 2],
      ['우리나라 화재 · 구급 신고 번호는?', ['112', '119', '114', '120'], 1], ['혈압을 나타내는 단위는?', ['mmHg', 'kg', 'mL', '℃'], 0],
      ['김치를 담글 때 가장 흔한 주재료는?', ['배추', '양배추', '상추', '시금치'], 0], ['우리 몸에서 피를 온몸으로 보내는 곳은?', ['간', '위', '심장', '콩팥'], 2],
    ];
    const isQuiz = (m) => m && m.kind === 'poll' && m.poll && typeof m.poll.ans === 'number';
    function quizTool(c) {
      const sc = {}; msgs.filter(isQuiz).forEach((m) => Object.entries(m.votes || {}).forEach(([u, v]) => { sc[u] = sc[u] || [0, 0]; sc[u][1]++; if ((v || [])[0] === m.poll.ans) sc[u][0]++; }));
      const rank = Object.entries(sc).sort((a, b) => b[1][0] - a[1][0] || a[1][1] - b[1][1]).slice(0, 8);
      const sh = c.sheet(`<h3>🧠 퀴즈</h3><div class="grid" style="grid-template-columns:1fr 1fr"><button id="qz1"><b>🎲</b>상식 퀴즈 내기</button><button id="qz2"><b>✍️</b>내가 문제 내기</button></div>
        ${rank.length ? `<div class="mc-small" style="padding:12px 4px 4px;font-weight:700">🏆 이 방 퀴즈 점수</div>${rank.map(([u, [a, n]], i) => `<div class="mc-small" style="padding:3px 6px">${['🥇', '🥈', '🥉'][i] || (i + 1) + '.'} <span data-noi18n>${esc(nm(u) || '참여자')}</span> · ${a} / ${n}문제</div>`).join('')}` : '<div class="mc-small" style="padding:12px 4px">문제를 올리면 방 사람들이 골라요. 고르면 바로 정답이 보여요.</div>'}`);
      const send = (q, opts, ans) => put('m' + rid(), { uid, name: me.name || '', body: '🧠 ' + q, at: new Date().toISOString(), kind: 'poll', poll: { q: '🧠 ' + q, opts, multi: false, ans }, votes: {} }).then(() => { atBottom = true; sh.remove(); }).catch(() => c.alert('올리지 못했어요'));
      sh.querySelector('#qz1').onclick = () => { const used = new Set(msgs.filter(isQuiz).map((m) => m.poll.q)); const pool = QZ.filter((x) => !used.has('🧠 ' + x[0]) || x[0].startsWith('맞춤법')); const P = (pool.length ? pool : QZ)[crypto.getRandomValues(new Uint32Array(1))[0] % (pool.length || QZ.length)];
        const ord = [0, 1, 2, 3].sort(() => crypto.getRandomValues(new Uint8Array(1))[0] - 128); send(P[0], ord.map((i) => P[1][i]), ord.indexOf(P[2])); };
      sh.querySelector('#qz2').onclick = () => {
        sh.querySelector('.mc-sheet').innerHTML = `<h3>✍️ 내가 문제 내기</h3><label>문제</label><input type="text" id="qq" maxlength="100" placeholder="예: 우리 집 강아지 이름은?">${[0, 1, 2, 3].map((i) => `<label style="display:flex;gap:8px;align-items:center"><input type="radio" name="qa" value="${i}" ${i ? '' : 'checked'} style="width:20px;height:20px"> 보기 ${i + 1}${i ? '' : ' (정답에 표시)'}</label><input type="text" class="qo" maxlength="40">`).join('')}<button class="go" id="qgo">퀴즈 올리기</button>`;
        sh.querySelector('#qgo').onclick = () => { const q = sh.querySelector('#qq').value.trim(), os = [...sh.querySelectorAll('.qo')].map((x) => x.value.trim()), a = +sh.querySelector('input[name=qa]:checked').value;
          const keep = os.map((x, i) => [x, i]).filter(([x]) => x); if (!q || keep.length < 2) return c.alert('문제와 보기 두 개 이상을 적어 주세요'); const ai = keep.findIndex(([, i]) => i === a); if (ai < 0) return c.alert('정답으로 표시한 보기를 적어 주세요');
          send(q, keep.map(([x]) => x), ai); };
      };
    }
    function quizView(m) {
      const P = m.poll, V = m.votes || {}, vs = Object.keys(V), my = (V[uid] || [])[0], done = my != null;
      const right = vs.filter((u) => (V[u] || [])[0] === P.ans).map(nm).filter(Boolean);
      return `<div class="mc-poll"><b><span data-noi18n>${esc(P.q)}</span></b>${P.opts.map((x, i) => `<button class="mc-opt ${done && i === P.ans ? 'on' : ''}" data-vote="${esc(m.id)}|${i}" ${done ? 'aria-disabled="true"' : ''} style="${done && i === my && i !== P.ans ? 'border-color:#E57373;background:#FFF5F5' : ''}"><span data-noi18n>${done ? (i === P.ans ? '⭕ ' : i === my ? '❌ ' : '') : ''}${esc(x)}</span>${done ? `<em>${vs.filter((u) => (V[u] || [])[0] === i).length}</em>` : ''}</button>`).join('')}
        <div class="mc-small">${done ? (my === P.ans ? '정답이에요! 🎉' : '아쉬워요 — ⭕ 가 정답이에요') : '하나를 고르면 정답이 보여요'} · ${vs.length}명 참여${done && right.length ? ` · 맞힌 사람: <span data-noi18n>${esc(right.join(', '))}</span>` : ''}</div></div>`;
    }
    // 🧱 블록 쌓기: 혼자 하고, 점수를 방에 올려 겨뤄요
    function blockTool(c) {
      const best = {}; msgs.forEach((m) => { const r = String(m.body || '').match(/^🧱 블록 쌓기 ([\d,]+)점/); if (r) { const v = +r[1].replace(/,/g, ''); if (!best[m.uid] || v > best[m.uid]) best[m.uid] = v; } });
      const top = Object.entries(best).sort((a, b) => b[1] - a[1]).slice(0, 5);
      const W = 10, H = 20, SH = [[[1, 1, 1, 1]], [[1, 1], [1, 1]], [[0, 1, 0], [1, 1, 1]], [[1, 0, 0], [1, 1, 1]], [[0, 0, 1], [1, 1, 1]], [[0, 1, 1], [1, 1, 0]], [[1, 1, 0], [0, 1, 1]]];
      const COL = ['#4FC3F7', '#FFD54F', '#BA68C8', '#64B5F6', '#FFB74D', '#81C784', '#E57373'];
      const v = document.createElement('div'); v.className = 'mc-view'; v.style.cssText = 'position:fixed;inset:0;z-index:2147482990;background:#14202b;color:#fff;display:flex;flex-direction:column;align-items:center;font:15px/1.5 "Noto Sans KR",system-ui,sans-serif;padding-top:max(8px,env(safe-area-inset-top))';
      v.innerHTML = `<div style="display:flex;gap:10px;align-items:center;width:min(360px,94vw);padding:6px 0"><b style="flex:1">🧱 블록 쌓기</b><span id="bs">0점</span><span id="bl" style="opacity:.75">0줄</span><button id="bx" aria-label="닫기" style="border:0;background:#ffffff22;color:#fff;border-radius:10px;min-width:40px;min-height:40px;font-size:18px">×</button></div>
        <canvas id="bc" width="200" height="400" style="background:#0b141c;border-radius:10px;height:min(60vh,520px);aspect-ratio:1/2;touch-action:none"></canvas>
        <div id="bmsg" style="min-height:22px;margin:6px 0;font-size:13.5px;opacity:.85">${top.length ? '🏆 ' + top.map(([u, s], i) => `${i + 1}. ${esc(nm(u) || '참여자')} ${s.toLocaleString()}`).join(' · ') : '줄을 채우면 사라져요 · 화면을 밀어도 움직여요'}</div>
        <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:8px;width:min(360px,94vw);padding-bottom:max(12px,env(safe-area-inset-bottom))">${[['L', '◀'], ['R', '▶'], ['T', '⟳'], ['D', '▼'], ['P', '⤓']].map(([k, t]) => `<button data-k="${k}" style="border:0;background:#ffffff1f;color:#fff;border-radius:14px;min-height:56px;font-size:22px;touch-action:manipulation">${t}</button>`).join('')}</div>`;
      document.body.appendChild(v);
      const cv = v.querySelector('#bc'), g = cv.getContext('2d'), B = 20;
      let grid = Array.from({ length: H }, () => Array(W).fill(0)), cur, x, y, score = 0, lines = 0, over = false, tm = null, bag = [];
      const rnd = () => { if (!bag.length) bag = [0, 1, 2, 3, 4, 5, 6].sort(() => Math.random() - 0.5); const i = bag.pop(); return { s: SH[i].map((r) => r.slice()), c: i + 1 }; };
      const hit = (s, nx, ny) => s.some((r, j) => r.some((q, i) => q && (nx + i < 0 || nx + i >= W || ny + j >= H || (ny + j >= 0 && grid[ny + j][nx + i]))));
      const spawn = () => { cur = rnd(); x = Math.floor((W - cur.s[0].length) / 2); y = -1; if (hit(cur.s, x, y + 1)) end(); };
      const rot = (s) => s[0].map((_, i) => s.map((r) => r[i]).reverse());
      function draw() { g.fillStyle = '#0b141c'; g.fillRect(0, 0, 200, 400);
        const cell = (i, j, k) => { g.fillStyle = COL[k - 1]; g.fillRect(i * B + 1, j * B + 1, B - 2, B - 2); };
        grid.forEach((r, j) => r.forEach((k, i) => k && cell(i, j, k)));
        if (cur && !over) { let gy = y; while (!hit(cur.s, x, gy + 1)) gy++; g.globalAlpha = 0.25; cur.s.forEach((r, j) => r.forEach((q, i) => q && gy + j >= 0 && cell(x + i, gy + j, cur.c))); g.globalAlpha = 1; cur.s.forEach((r, j) => r.forEach((q, i) => q && y + j >= 0 && cell(x + i, y + j, cur.c))); }
        v.querySelector('#bs').textContent = score.toLocaleString() + '점'; v.querySelector('#bl').textContent = lines + '줄'; }
      function lock() { cur.s.forEach((r, j) => r.forEach((q, i) => { if (q && y + j >= 0) grid[y + j][x + i] = cur.c; }));
        if (cur.s.some((r, j) => r.some((q) => q) && y + j < 0)) return end();
        const before = grid.length; grid = grid.filter((r) => r.some((k) => !k)); const n = before - grid.length; while (grid.length < H) grid.unshift(Array(W).fill(0));
        if (n) { lines += n; score += [0, 100, 300, 500, 800][n] * (1 + Math.floor(lines / 10)); }
        spawn(); }
      const lvMs = () => Math.max(110, 700 - Math.floor(lines / 10) * 70);
      function tick() { if (over) return; if (!hit(cur.s, x, y + 1)) y++; else lock(); draw(); tm = setTimeout(tick, lvMs()); }
      function act(k) { if (over || !cur) return;
        if (k === 'L' && !hit(cur.s, x - 1, y)) x--; else if (k === 'R' && !hit(cur.s, x + 1, y)) x++;
        else if (k === 'D') { if (!hit(cur.s, x, y + 1)) { y++; score += 1; } else lock(); }
        else if (k === 'P') { while (!hit(cur.s, x, y + 1)) { y++; score += 2; } lock(); }
        else if (k === 'T') { const r = rot(cur.s); for (const dx of [0, -1, 1, -2, 2]) if (!hit(r, x + dx, y)) { cur.s = r; x += dx; break; } }
        draw(); }
      function end() { over = true; clearTimeout(tm); draw();
        const m = v.querySelector('#bmsg'); m.innerHTML = `끝! <b>${score.toLocaleString()}점</b> · ${lines}줄 <button id="bshare" style="margin-left:6px;border:0;background:#4FC3F7;color:#06202e;border-radius:10px;padding:6px 10px;font-weight:700">방에 점수 올리기</button> <button id="bagain" style="border:0;background:#ffffff22;color:#fff;border-radius:10px;padding:6px 10px">다시</button>`;
        m.querySelector('#bshare').onclick = () => c.post(`🧱 블록 쌓기 ${score.toLocaleString()}점 · ${lines}줄 — 누가 이길까요? (＋ → 🎮 블록 쌓기)`).then(() => { c.toast('방에 올렸어요'); quit(); }).catch(() => c.alert('올리지 못했어요'));
        m.querySelector('#bagain').onclick = () => { grid = Array.from({ length: H }, () => Array(W).fill(0)); score = 0; lines = 0; over = false; m.textContent = ''; spawn(); tick(); }; }
      const keyMap = { ArrowLeft: 'L', ArrowRight: 'R', ArrowUp: 'T', ArrowDown: 'D', ' ': 'P' };
      const onKey = (e) => { const k = keyMap[e.key]; if (k) { e.preventDefault(); act(k); } else if (e.key === 'Escape') quit(); };
      function quit() { over = true; clearTimeout(tm); document.removeEventListener('keydown', onKey); v.remove(); }
      document.addEventListener('keydown', onKey);
      v.querySelector('#bx').onclick = quit;
      v.querySelectorAll('[data-k]').forEach((b) => { let rep = null; const k = b.dataset.k;
        b.addEventListener('pointerdown', (e) => { e.preventDefault(); act(k); if (k === 'L' || k === 'R' || k === 'D') rep = setInterval(() => act(k), 110); });
        ['pointerup', 'pointerleave', 'pointercancel'].forEach((t) => b.addEventListener(t, () => clearInterval(rep))); });
      let sx = 0, sy = 0, st = 0; cv.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; st = Date.now(); });
      cv.addEventListener('pointerup', (e) => { const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.abs(dx) < 12 && Math.abs(dy) < 12 && Date.now() - st < 300) return act('T');
        if (Math.abs(dx) > Math.abs(dy)) { const n = Math.max(1, Math.round(Math.abs(dx) / 24)); for (let i = 0; i < n; i++) act(dx > 0 ? 'R' : 'L'); } else if (dy > 40) act('P'); });
      spawn(); draw(); tm = setTimeout(tick, lvMs());
    }
    const GAMES = [{ icon: '🔤', label: '끝말잇기', run: wordTool }, { icon: '🧠', label: '퀴즈', run: quizTool }, { icon: '🧱', label: '블록 쌓기', run: blockTool }];
    function pollForm() {
      const sh = sheet(`<h3>📊 투표 만들기</h3><label>질문</label><input type="text" id="pq" maxlength="120" placeholder="예: 다음 모임은 언제가 좋을까요?"><label>항목</label><div id="po"></div>
        <button class="it" id="padd">＋ 항목 더하기</button><label style="display:flex;gap:8px;align-items:center;min-height:44px"><input type="checkbox" id="pm" style="width:22px;height:22px"> 여러 개 고를 수 있게</label><button class="go" id="pgo">투표 올리기</button>`, color);
      const po = sh.querySelector('#po'), addO = () => { if (po.children.length >= 8) return; const i = document.createElement('input'); i.type = 'text'; i.maxLength = 60; i.placeholder = '항목 ' + (po.children.length + 1); i.style.marginBottom = '6px'; po.appendChild(i); };
      addO(); addO(); sh.querySelector('#padd').onclick = addO;
      sh.querySelector('#pgo').onclick = async () => { const q = sh.querySelector('#pq').value.trim(), opts = [...po.querySelectorAll('input')].map((x) => x.value.trim()).filter(Boolean);
        if (!q || opts.length < 2) return alertLike('질문과 항목 2개 이상을 적어 주세요');
        try { await put('m' + rid(), { uid, name: me.name || '', body: q, at: new Date().toISOString(), kind: 'poll', poll: { q, opts, multi: sh.querySelector('#pm').checked }, votes: {} }); sh.remove(); atBottom = true; } catch (e) { alertLike('올리지 못했어요'); } };
      setTimeout(() => sh.querySelector('#pq').focus(), 100);
    }
    function evForm() {
      const d = new Date(Date.now() + 86400000); d.setHours(18, 0, 0, 0); const loc = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
      const sh = sheet(`<h3>📅 일정 잡기</h3><label>무엇을</label><input type="text" id="et" maxlength="80" placeholder="예: 송년 모임"><label>언제</label><input type="datetime-local" id="ew" value="${loc}"><label>어디서 (선택)</label><input type="text" id="ep" maxlength="80"><button class="go" id="ego">일정 올리기</button>`, color);
      sh.querySelector('#ego').onclick = async () => { const t = sh.querySelector('#et').value.trim(), w = sh.querySelector('#ew').value; if (!t || !w) return alertLike('무엇을 · 언제를 적어 주세요');
        try { await put('m' + rid(), { uid, name: me.name || '', body: t, at: new Date().toISOString(), kind: 'ev', ev: { title: t, when: new Date(w).toISOString(), place: sh.querySelector('#ep').value.trim() }, rsvp: { [uid]: 'y' } }); sh.remove(); atBottom = true; } catch (e) { alertLike('올리지 못했어요'); } };
      setTimeout(() => sh.querySelector('#et').focus(), 100);
    }

    // ---------- @언급 ----------
    const mp = $('#mc-mp');
    function mentionPick() {
      if (o.anon) return; const c = tx.selectionStart || 0, b = tx.value.slice(0, c), mm = b.match(/(^|\s)@([^\s@]{0,20})$/);
      if (!mm) { mp.hidden = true; return; }
      const q = mm[2], ns = [...new Set(Object.keys(names).filter((u) => u !== uid).map((u) => names[u]).filter(Boolean))].filter((n) => n.includes(q)).slice(0, 8);
      if (!ns.length) { mp.hidden = true; return; }
      mp.innerHTML = ns.map((n) => `<button data-mn="${esc(n)}" data-noi18n>@${esc(n)}</button>`).join(''); mp.hidden = false;
      mp.querySelectorAll('[data-mn]').forEach((x) => x.onclick = () => { const s = b.length - q.length - 1; tx.value = tx.value.slice(0, s) + '@' + x.dataset.mn + ' ' + tx.value.slice(c); mp.hidden = true; fit(); tx.focus(); });
    }

    const unsub = o.listen((l) => {
      all = (l || []).filter(Boolean); names = {};
      reads = {}; typing = []; pins = []; let c = null;
      all.forEach((m) => { const k = m.kind || '';
        if (m.uid && m.name) names[m.uid] = m.name;
        if (k === 'read') reads[m.uid] = m.at; else if (k === 'typing') { if (!callOf(m)) typing.push(m); } else if (k === 'pin') pins.push(m); else if (k === 'cfg') { if (!c || m.at > c.at) c = m; } });
      if (Array.isArray(o.members)) o.members.forEach((x) => { if (x && x.uid && x.name && !names[x.uid]) names[x.uid] = x.name; });
      cfg = { photos: c ? c.photos !== false : true };
      msgs = all.filter((m) => isMsg(m) && !(m.nrep >= 3)).sort((a, b) => String(a.at).localeCompare(String(b.at))).slice(-300);
      draw(); drawTyping(); if (vc) { vc.feed(all); bg._callBar(); }
      if (RICH && !bg._probed) { bg._probed = 1; const top = msgs.length ? msgs[msgs.length - 1].at : '2000-01-01T00:00:00.000Z'; put('_r_' + uid, { uid, name: me.name || '', kind: 'read', body: '', at: reads[uid] && reads[uid] > top ? reads[uid] : top }).catch(() => { }); }
    }, (e) => { list.innerHTML = `<div class="mc-empty">채팅방을 열지 못했어요.<br><small>${esc((e && (e.code || e.message)) || '')}</small></div>`; });
    bg._unsub = unsub; bg._stop = stopTyping;
    if (window.MI18N && MI18N.onChange) MI18N.onChange(() => { if (document.getElementById('mc-bg') === bg) { draw(); drawTyping(); } });
    const fit = () => { tx.style.height = 'auto'; tx.style.height = Math.min(120, tx.scrollHeight) + 'px'; go.disabled = !tx.value.trim(); };
    tx.addEventListener('input', () => { fit(); typed(); mentionPick(); });
    tx.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !/Android|iPhone|iPad/.test(navigator.userAgent)) { e.preventDefault(); send(); } if (e.key === 'Escape') { mp.hidden = true; } });
    tx.addEventListener('paste', (e) => { if (!FILES || !cfg.photos) return; const fs = [...((e.clipboardData && e.clipboardData.files) || [])].filter((f) => /^image\//.test(f.type)); if (fs.length) { e.preventDefault(); sendFiles(fs, false); } });
    go.onclick = () => send();
    let busy = false;
    async function send() {
      const body = tx.value.trim(); if (!body || busy) return;
      if (PII.test(body) && !confirmLike('주민번호 · 전화번호 · 카드번호처럼 보이는 숫자가 있어요. 그대로 보낼까요?')) return;
      busy = true; go.disabled = true; mp.hidden = true;
      try {
        if (editing) { await put(editing.id, Object.assign(strip(editing), { body: body.slice(0, 1000), edited: new Date().toISOString() })); editing = null; }
        else {
          const m = { uid, name: me.name || '', body: body.slice(0, 1000), at: new Date().toISOString() };
          if (replyTo && RICH) m.re = { id: replyTo.id, name: replyTo.name || replyTo.tag || '', body: String(replyTo.body || (replyTo.file && replyTo.file.name) || '').slice(0, 80) };
          if (o.anon) { delete m.uid; delete m.name; }
          if (RICH) await put('m' + rid(), m); else await o.add(m);
          replyTo = null;
        }
        tx.value = ''; fit(); bar(); atBottom = true; tyAt = 0;
      } catch (e) { alertLike('보내지 못했어요 — 연결이나 권한을 확인해 주세요' + (e && e.code ? ` (${e.code})` : '')); }
      busy = false; go.disabled = !tx.value.trim(); tx.focus();
    }
    if (!/Android|iPhone|iPad/.test(navigator.userAgent)) setTimeout(() => tx.focus(), 200);
    return bg;
  }
  function close(fromPop) {
    const b = document.getElementById('mc-bg'); if (!b) return;
    try { b._stop && b._stop(); } catch (e) { }
    try { b._call && b._call.stop(); } catch (e) { } clearInterval(b._vt);
    try { b._unsub && b._unsub(); } catch (e) { }
    clearInterval(b._ty); document.removeEventListener('visibilitychange', b._vis);
    document.querySelectorAll('.mc-sheet-bg,.mc-view').forEach((x) => x.remove());
    window.removeEventListener('popstate', b._pop); b.remove();
    if (!fromPop && b._pushed) try { history.back(); } catch (e) { }
    if (typeof window.MChatOnClose === 'function') try { window.MChatOnClose(); } catch (e) { }
  }

  // ---------- 새 메시지 알림 · 앱 아이콘 숫자 ----------
  async function askNoti() {
    const iOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const homeApp = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
    // 아이폰 · 아이패드: 사파리 창에서는 알림을 켤 수 없어요 — 홈 화면에 추가한 앱에서만 돼요 (iOS 16.4 이상)
    if (iOS && !homeApp) return alertLike('아이폰은 홈 화면에 추가한 앱에서만 알림을 켤 수 있어요.\n\n① 사파리 아래쪽 공유 버튼(네모에 위 화살표) → ‘홈 화면에 추가’ → 추가\n② 홈 화면에 생긴 앱 아이콘으로 다시 열기\n③ 여기서 ‘새 메시지 알림 켜기’ → ‘허용’\n\n(iOS 16.4 이상에서 돼요)');
    if (!('Notification' in window)) return alertLike('이 브라우저는 알림을 지원하지 않아요');
    let p = Notification.permission; if (p === 'default') try { p = await Notification.requestPermission(); } catch (e) { }
    if (p === 'granted') { LS('mc-noti', '1'); toastLike('새 메시지 알림을 켰어요'); }
    else { LS('mc-noti', '0'); alertLike(iOS ? '알림이 꺼져 있어요.\n아이폰 설정 → 알림 → 이 앱 이름(예: 마음 가계부) → ‘알림 허용’을 켜 주세요.' : '알림이 막혀 있어요. 휴대폰 · 브라우저 설정에서 이 사이트의 알림을 허용해 주세요.\n(크롬: 주소창 왼쪽 아이콘 → 권한 → 알림 → 허용)'); }
  }
  const BADGE = {};
  async function notify(key, m, title) {
    const body = `${m.name || m.tag || ''}${m.name || m.tag ? ': ' : ''}${m.kind === 'file' ? '📷 사진 · 파일' : m.kind === 'poll' ? '📊 ' + (m.poll && m.poll.q || '투표') : m.kind === 'ev' ? '📅 ' + (m.ev && m.ev.title || '일정') : String(m.body || '').slice(0, 80)}`;
    const t = (window.MI18N ? MI18N.tr(title || '새 메시지') : title) || '새 메시지', b = window.MI18N ? MI18N.tr(body) : body;
    try { const r = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (r && r.showNotification) { await r.showNotification('💬 ' + t, { body: b, tag: 'mc-' + key, renotify: true, icon: (document.querySelector('link[rel~="icon"]') || {}).href }); return; } } catch (e) { }
    try { const n = new Notification('💬 ' + t, { body: b, tag: 'mc-' + key }); n.onclick = () => { window.focus(); n.close(); }; } catch (e) { }
  }
  // ---------- 📹 앱 어디에 있든 '영상통화 중' 알림 (채팅방 밖에서도) ----------
  const LASTO = {}, RINGL = {};
  const RSTY = `.mc-ring{position:fixed;left:10px;right:10px;top:calc(10px + env(safe-area-inset-top));z-index:2147482960;background:#1F7A4D;color:#fff;border-radius:16px;padding:12px 14px;display:flex;align-items:center;gap:10px;box-shadow:0 6px 24px rgba(0,0,0,.3);font:15px/1.4 'Noto Sans KR','Apple SD Gothic Neo',system-ui,sans-serif;animation:mcr 1.2s ease-in-out infinite alternate}
@keyframes mcr{from{box-shadow:0 6px 24px rgba(31,122,77,.4)}to{box-shadow:0 6px 30px rgba(31,122,77,.9)}}.mc-ring b{flex:1;min-width:0}.mc-ring button{border:0;border-radius:99px;min-height:40px;padding:0 14px;font:inherit;font-weight:700;cursor:pointer}.mc-ring .y{background:#fff;color:#1F7A4D}.mc-ring .n{background:rgba(255,255,255,.2);color:#fff}`;
  let rst = null;
  function ringOff(key) { const e = document.getElementById('mc-ring-' + key); if (e) e.remove(); }
  function ring(list, key, uid) {
    RINGL[key] = { list, uid }; if (!uid || !window.RTCPeerConnection) return;
    const now = Date.now(), mine = (m) => m.uid === uid && jparse(m.body).d === DEV, live = (list || []).filter((m) => m && liveCall(m, now) && !mine(m));
    // 🎥 Google Meet · Jitsi 링크가 방금(5분 안) 올라오면 앱 어디서든 '들어가기' 알림
    if (!live.length) { const lk = (list || []).filter((m) => m && m.uid !== uid && isMsg(m) && now - new Date(m.at).getTime() < 300000 && /https:\/\/(meet\.google\.com|meet\.jit\.si)\//.test(m.body || '')).sort((a, b) => String(b.at).localeCompare(String(a.at)))[0];
      const ob2 = document.getElementById('mc-bg');
      if (lk && !(ob2 && ob2.dataset.key === key) && LS('mc-rx-' + key) !== lk.id) {
        const u = (String(lk.body).match(/https:\/\/(meet\.google\.com|meet\.jit\.si)\/[^\s]+/) || [])[0];
        let e = document.getElementById('mc-ring-' + key); if (e && e.dataset.l !== lk.id) { e.remove(); e = null; }
        if (!e && u) { if (!rst) { rst = document.createElement('style'); rst.textContent = RSTY; document.head.appendChild(rst); }
          e = document.createElement('div'); e.className = 'mc-ring'; e.id = 'mc-ring-' + key; e.dataset.l = lk.id; e.setAttribute('role', 'alert'); e.style.background = '#1a73e8';
          e.innerHTML = `<b data-noi18n></b><button class="y" style="color:#1a73e8">들어가기</button><button class="n" aria-label="닫기">✕</button>`; document.body.appendChild(e);
          e.querySelector('b').textContent = `🎥 ${lk.name || '누군가'}님이 화상회의를 열었어요`;
          try { navigator.vibrate && navigator.vibrate([300, 150, 300]); } catch (x) { }
          e.querySelector('.n').onclick = () => { LS('mc-rx-' + key, lk.id); ringOff(key); };
          e.querySelector('.y').onclick = () => { LS('mc-rx-' + key, lk.id); ringOff(key); const a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); }; }
        return;
      }
    }
    const ob = document.getElementById('mc-bg'), here = ob && ob.dataset.key === key;
    if (!live.length || here || document.querySelector('.mv-bg') || (list || []).some((m) => m && mine(m) && liveCall(m, now))) return ringOff(key);
    const c = jparse(live[0].body).c; if (LS('mc-rx-' + key) === c) return ringOff(key);
    const md = jparse(live[0].body).m === 'a' ? 'a' : 'v', who = live.map((m) => m.name || '참여자'), txt = `${md === 'a' ? '📞' : '📹'} ${who.slice(0, 2).join(', ')}${who.length > 2 ? ' 외' : ''}님이 ${md === 'a' ? '음성통화' : '영상통화'} 중이에요`;
    let e = document.getElementById('mc-ring-' + key);
    if (!e) {
      if (!rst) { rst = document.createElement('style'); rst.textContent = RSTY; document.head.appendChild(rst); }
      e = document.createElement('div'); e.className = 'mc-ring'; e.id = 'mc-ring-' + key; e.setAttribute('role', 'alert');
      e.innerHTML = `<b data-noi18n></b><button class="y">참여</button><button class="n" aria-label="닫기">✕</button>`;
      document.body.appendChild(e);
      try { navigator.vibrate && navigator.vibrate([300, 150, 300]); } catch (x) { }
      if (document.hidden && LS('mc-noti') === '1' && window.Notification && Notification.permission === 'granted') notify(key, { name: who[0], body: (md === 'a' ? '📞 음성통화' : '📹 영상통화') + ' 중이에요 — 눌러서 참여해요' }, LS('mc-title-' + key));
      e.querySelector('.n').onclick = () => { LS('mc-rx-' + key, c); ringOff(key); };
      e.querySelector('.y').onclick = () => { LS('mc-aj-' + key, c); ringOff(key);
        if (LASTO[key]) open(LASTO[key]); else if (typeof window.MChatOpen === 'function') window.MChatOpen(key); else alertLike('채팅방을 열면 바로 영상통화에 들어가요'); };
    }
    e.querySelector('b').textContent = window.MI18N && MI18N.tr ? MI18N.tr(txt) : txt;
  }
  setInterval(() => Object.keys(RINGL).forEach((k) => ring(RINGL[k].list, k, RINGL[k].uid)), 8000);
  function unread(list, key, uid) {
    try { ring(list, key, uid); } catch (e) { }
    const seen = LS('mc-seen-' + key) || '', ms = (list || []).filter(isMsg);
    const n = ms.filter((m) => String(m.at) > seen && (!uid || m.uid !== uid)).length;
    // 앱 아이콘 숫자
    BADGE[key] = n; const tot = Object.values(BADGE).reduce((a, b) => a + b, 0);
    try { if (navigator.setAppBadge) tot ? navigator.setAppBadge(tot) : navigator.clearAppBadge(); } catch (e) { }
    // 새 메시지 알림 (켜 둔 경우 · 그 방을 보고 있지 않을 때)
    try {
      if (ms.length) {
        const top = ms.reduce((a, b) => (String(b.at) > String(a.at) ? b : a)), K = 'mc-nt-' + key, last = LS(K);
        if (last == null || String(top.at) > last) {
          LS(K, String(top.at));
          const open = document.getElementById('mc-bg'), here = open && open.dataset.key === key && !document.hidden;
          if (last != null && LS('mc-noti') === '1' && window.Notification && Notification.permission === 'granted' && !here) {
            const nw = ms.filter((m) => String(m.at) > last && (!uid || m.uid !== uid));
            if (nw.length) notify(key, nw[nw.length - 1], LS('mc-title-' + key));
          }
        }
      }
    } catch (e) { }
    return n;
  }
  const LOC = {};
  function local(key) { // 이 기기 저장 (로그인 없이 시험해 볼 때) — 같은 key는 같은 어댑터
    if (LOC[key]) return LOC[key];
    const K = 'mc-local-' + key, KF = 'mc-localf-' + key, get = (k) => { try { return JSON.parse(LS(k || K) || (k === KF ? '{}' : '[]')); } catch (e) { return k === KF ? {} : []; } }, subs = new Set();
    const emit = () => subs.forEach((f) => f(get()));
    const save = (l) => { try { localStorage.setItem(K, JSON.stringify(l.slice(-400))); } catch (e) { throw new Error('저장 공간이 가득 찼어요'); } emit(); };
    const A = {
      listen: (cb) => { subs.add(cb); setTimeout(() => cb(get()), 0); return () => subs.delete(cb); },
      add: async (m) => { const l = get(), id = rid(); l.push({ id, ...m }); save(l); return id; },
      put: async (id, m) => { const l = get().filter((x) => x.id !== id); l.push({ id, ...m }); save(l); return id; },
      del: async (id) => { save(get().filter((m) => m.id !== id)); },
      fput: async (id, d) => { const f = get(KF); f[id] = d; try { localStorage.setItem(KF, JSON.stringify(f)); } catch (e) { throw new Error('이 기기 저장 공간이 부족해요'); } },
      fget: async (id) => get(KF)[id], fdel: async (id) => { const f = get(KF); delete f[id]; LS(KF, JSON.stringify(f)); },
      members: 1,
    };
    window.addEventListener('storage', (e) => { if (e.key === K) emit(); });
    return (LOC[key] = A);
  }
  window.MChat = { open, close, unread, local, askNoti };
})();
