/* রুমের প্রোফাইল কার্ডে নতুন "ভিডিও" লাইন — আগের ডিজাইন অপরিবর্তিত; ভিডিও না থাকলে লাইন দেখায় না */
(function(){
  function css(){ if(document.getElementById('pvidCss')) return; const s=document.createElement('style'); s.id='pvidCss'; s.textContent=
  '#pvStrip{margin:14px 16px 0}#pvStrip h4{margin:0 0 8px;font-size:14px;color:#f3d98d;display:flex;justify-content:space-between}#pvStrip h4 span{font-weight:400;font-size:12.5px;opacity:.7}'+
  '#pvStrip .r{display:flex;gap:7px}#pvStrip .r div{flex:0 0 calc(25% - 6px);aspect-ratio:9/13;border-radius:12px;position:relative;overflow:hidden;background:#123}#pvStrip video{width:100%;height:100%;object-fit:cover}'+
  '#pvStrip .r span{position:absolute;left:6px;bottom:4px;font-size:11px;font-weight:600;text-shadow:0 1px 3px #000;color:#fff}'+
  '#pvPlay{position:fixed;inset:0;z-index:99999;background:#000;display:none}#pvPlay.on{display:block}#pvPlay video{width:100%;height:100%;object-fit:contain}#pvPlay b{position:absolute;top:14px;left:14px;width:40px;height:40px;border-radius:14px;background:rgba(0,0,0,.5);color:#fff;display:grid;place-items:center}';
  document.head.appendChild(s); }
  function all(){ return new Promise(ok=>{ try{ const q=indexedDB.open('moi_vid',1); q.onupgradeneeded=()=>q.result.createObjectStore('v',{keyPath:'id'}); q.onsuccess=()=>{ const r=q.result.transaction('v').objectStore('v').getAll(); r.onsuccess=()=>ok(r.result||[]); r.onerror=()=>ok([]); }; q.onerror=()=>ok([]); }catch(e){ ok([]); } }); }
  async function render(uid){
    css(); const old=document.getElementById('pvStrip'); if(old) old.remove();
    const L=(await all()).filter(v=>v.uid===uid && v.type!=='photo' && v.vis!=='me').sort((a,b)=>b.ts-a.ts).slice(0,4);
    if(!L.length) return;
    const host=document.querySelector('#userProfileModal .profile-actions'); if(!host) return;
    const d=document.createElement('div'); d.id='pvStrip';
    d.innerHTML='<h4>ভিডিও <span>'+L.length+'টি</span></h4><div class="r">'+L.map((v,i)=>'<div data-i="'+i+'"><video muted playsinline preload="metadata" src="'+URL.createObjectURL(v.blob)+'#t=0.3"></video></div>').join('')+'</div>';
    host.insertAdjacentElement('afterend',d);
    d.querySelectorAll('.r div').forEach(el=>el.onclick=()=>{ let p=document.getElementById('pvPlay'); if(!p){ p=document.createElement('div'); p.id='pvPlay'; p.innerHTML='<video autoplay loop playsinline></video><b><i class="fa-solid fa-arrow-left"></i></b>'; document.body.appendChild(p); p.querySelector('b').onclick=()=>{ p.classList.remove('on'); p.querySelector('video').pause(); }; }
      p.querySelector('video').src=URL.createObjectURL(L[+el.dataset.i].blob); p.classList.add('on'); });
  }
  const o=window.openUserProfile;
  if(typeof o==='function'){ window.openUserProfile=function(uid){ const r=o.apply(this,arguments); try{ render(uid); }catch(e){} try{ const m=(window.me||window.user||window.currentUser||{}), f=window.MOIFB&&MOIFB.db; if(f&&m.uid&&uid&&uid!==m.uid) f.collection('pvisits').doc(uid+'_'+m.uid).set({target:uid,visitor:m.uid,ts:Date.now()}); }catch(e){} return r; }; }
})();
