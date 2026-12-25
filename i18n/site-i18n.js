/* maumm site language switch — translations are bundled; nothing is sent anywhere */
(function(){
  var LANGS=[['ko','한'],['en','EN'],['ja','日'],['de','DE'],['fr','FR'],['zh','中']];
  var D=window.MSITE_DICT||{}, store=[], attrs=[], titleKo=document.title;
  function pick(){var q=(location.search.match(/[?&]lang=(ko|en|ja|de|fr|zh)/)||[])[1];if(q)return q;try{return localStorage.getItem('maumm-lang')||'ko'}catch(e){return 'ko'}}
  function collect(){
    var w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,{acceptNode:function(n){var p=n.parentNode&&n.parentNode.nodeName;if(p==='SCRIPT'||p==='STYLE')return 2;return /[가-힣]/.test(n.nodeValue)?1:2}});
    var n;while(n=w.nextNode())store.push([n,n.nodeValue]);
    ['aria-label','alt'].forEach(function(a){document.querySelectorAll('['+a+']').forEach(function(e){if(/[가-힣]/.test(e.getAttribute(a)))attrs.push([e,a,e.getAttribute(a)])})});
    var md=document.querySelector('meta[name="description"]');if(md)attrs.push([md,'content',md.getAttribute('content')]);
  }
  function tr(ko,L){if(L==='ko')return ko;var k=ko.trim(),t=(D[L]||{})[k];if(t==null)return ko;var a=ko.match(/^\s*/)[0],b=ko.match(/\s*$/)[0];return a+t+b}
  function apply(L){
    store.forEach(function(s){s[0].nodeValue=tr(s[1],L)});
    attrs.forEach(function(s){s[0].setAttribute(s[1],tr(s[2],L))});
    document.title=tr(titleKo,L);document.documentElement.lang=L;
    document.querySelectorAll('.mlang button').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.l===L)});
    try{localStorage.setItem('maumm-lang',L)}catch(e){}
  }
  function ui(){
    var st=document.createElement('style');
    st.textContent='.mlang{position:fixed;right:14px;bottom:14px;z-index:50;display:flex;gap:2px;padding:4px;border-radius:999px;background:rgba(255,255,255,.92);box-shadow:0 1px 3px rgba(0,0,0,.18);font:600 13px/1 system-ui,sans-serif}.mlang button{border:0;background:none;color:#333;padding:7px 10px;border-radius:999px;cursor:pointer;font:inherit}.mlang button[aria-pressed=true]{background:#222;color:#fff}.mlang button:focus-visible{outline:2px solid #222;outline-offset:1px}@media print{.mlang{display:none}}html:lang(ja) body, html:lang(ja) body *,html:lang(zh) body, html:lang(zh) body *{word-break:normal!important;line-break:strict;overflow-wrap:anywhere}html:lang(de) body *,html:lang(fr) body *{hyphens:auto;-webkit-hyphens:auto;overflow-wrap:break-word}';
    document.head.appendChild(st);
    var box=document.createElement('div');box.className='mlang';box.setAttribute('role','group');box.setAttribute('aria-label','Language');
    LANGS.forEach(function(l){var b=document.createElement('button');b.type='button';b.dataset.l=l[0];b.textContent=l[1];b.lang=l[0];b.onclick=function(){apply(l[0])};box.appendChild(b)});
    document.body.appendChild(box);
  }
  function go(){collect();ui();apply(pick())}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
})();
