/* MOI ভিডিও পেজ — আসল ডাটা: Firestore `videos` (+ এই ফোনের অপ্রকাশিত ভিডিও)। কোনো ডেমো নেই। */
(function(){
  const J=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}};
  const SY=()=>window.MOISync, FB=()=>window.MOIFB&&MOIFB.db;
  const meU=()=>{try{return window.user||window.me||{}}catch(e){return {}}};
  const me=()=>meU().uid||'';
  const uinfo=uid=>{let u=null;try{u=window.getUser&&getUser(uid)}catch(e){}return u||{}};
  const nameOf=uid=>uinfo(uid).name||'ইউজার';
  const photoOf=uid=>uinfo(uid).photo||uinfo(uid).avatar||'';
  const arr=x=>Array.isArray(x)?x:(x&&typeof x==='object'?Object.keys(x):[]);
  const lst=t=>{try{return arr(SY()?SY().get('moi_follow_'+me()+'_'+t,[]):J('moi_follow_'+me()+'_'+t,[]))}catch(e){return[]}};
  const isF=u=>lst('following').includes(u);
  function toggleF(u){const k='moi_follow_'+me()+'_following';let a=lst('following');const had=a.includes(u);a=had?a.filter(x=>x!==u):a.concat(u);try{SY()?SY().set(k,a):localStorage.setItem(k,JSON.stringify(a))}catch(e){}return !had}
  const ini=s=>(s||'?').trim()[0]||'?';
  const fmt=n=>{n=+n||0;return n>=1e6?(n/1e6).toFixed(1)+'M':n>=1e3?(n/1e3).toFixed(1).replace('.0','')+'K':n};
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const tags=s=>esc(s).replace(/#[^\s#]+/g,m=>'<span class="tg">'+m+'</span>').replace(/@[^\s@#]+/g,m=>'<span class="tg">'+m+'</span>');
  const BN='০১২৩৪৫৬৭৮৯';const bn=n=>String(n).replace(/\d/g,d=>BN[d]);
  const ago=t=>{const s=(Date.now()-t)/1000;if(s<60)return'এখনই';if(s<3600)return bn(Math.floor(s/60))+' মি';if(s<86400)return bn(Math.floor(s/3600))+' ঘ';if(s<2592000)return bn(Math.floor(s/86400))+' দিন';return bn(Math.floor(s/2592000))+' মাস'};
  let root,cur=0,tab='fy',ITEMS=[],OBJ=[];
  const liked=J('moi_vlikes',{});const saved=J('moi_vsaved',{});
  function toast(t){const d=document.createElement('div');d.className='vp-toast';d.textContent=t;root.appendChild(d);setTimeout(()=>d.remove(),1700)}
  const V=id=>ITEMS.find(x=>x.id===id);

  /* ---------- ডাটা ---------- */
  function friendIds(){try{return arr(SY().get('moi_friends_'+me(),{}))}catch(e){return[]}}
  function canSee(v){const m=me();if(v.uid===m||v.vis==='all'||!v.vis)return true;if(v.vis==='fr')return friendIds().includes(v.uid)||(isF(v.uid)&&arr(SY()&&SY().get('moi_follow_'+m+'_followers',{})).includes(v.uid));return false}
  async function load(){
    OBJ.forEach(u=>{try{URL.revokeObjectURL(u)}catch(e){}});OBJ=[];
    let L=[];
    if(FB()){try{const s=await FB().collection('videos').orderBy('ts','desc').limit(40).get();s.forEach(d=>{const x=d.data();if(x&&x.url)L.push(Object.assign({},x,{id:d.id,fs:1,likers:x.likers||[],lc:x.lc||0,cc:x.cc||0,sc:x.sc||0,svc:x.svc||0}))})}catch(e){}}
    let loc=[];try{loc=await MOIUpload.all()}catch(e){}
    loc.filter(r=>!r.pub).forEach(r=>{const u=URL.createObjectURL(r.blob);OBJ.push(u);L.push({id:r.id,uid:r.uid,cap:r.cap||'',url:u,photo:r.type==='photo',filter:r.filter,ov:r.ov,vis:r.vis,cm:r.cm,ts:r.ts,likers:[],lc:0,cc:0,sc:0,svc:0,local:1})});
    L.sort((a,b)=>(b.ts||0)-(a.ts||0));
    ITEMS=L.filter(canSee);
  }
  /* কমেন্ট: Firestore (ভিডিও সার্ভারে থাকলে) নাহলে এই ফোনে */
  const cmKey=id=>'moi_vcm_'+id;
  async function cmList(v){
    let L=[];
    if(v.fs&&FB()){try{const s=await FB().collection('videos').doc(v.id).collection('comments').orderBy('ts','asc').get();s.forEach(d=>L.push(Object.assign({id:d.id},d.data())))}catch(e){}}
    else L=J(cmKey(v.id),[]);
    return L;
  }
  async function cmAdd(v,c){
    c.ts=Date.now();c.lk=[];
    if(v.fs&&FB()){const r=await FB().collection('videos').doc(v.id).collection('comments').add(c);c.id=r.id;try{FB().collection('videos').doc(v.id).update({cc:firebase.firestore.FieldValue.increment(1)})}catch(e){}}
    else{c.id='c'+Date.now();const L=J(cmKey(v.id),[]);L.push(c);try{localStorage.setItem(cmKey(v.id),JSON.stringify(L))}catch(e){}}
    v.cc=(v.cc||0)+1;return c;
  }
  async function cmLike(v,c){
    const i=c.lk.indexOf(me());if(i<0)c.lk.push(me());else c.lk.splice(i,1);
    if(v.fs&&FB()){try{FB().collection('videos').doc(v.id).collection('comments').doc(c.id).update({lk:c.lk})}catch(e){}}
    else{const L=J(cmKey(v.id),[]);const x=L.find(y=>y.id===c.id);if(x){x.lk=c.lk;try{localStorage.setItem(cmKey(v.id),JSON.stringify(L))}catch(e){}}}
  }
  async function cmDel(v,c,all){
    const ids=all.filter(x=>x.id===c.id||x.parent===c.id).map(x=>x.id);
    if(v.fs&&FB()){for(const id of ids){try{await FB().collection('videos').doc(v.id).collection('comments').doc(id).delete()}catch(e){}}try{FB().collection('videos').doc(v.id).update({cc:firebase.firestore.FieldValue.increment(-ids.length)})}catch(e){}}
    else{const L=J(cmKey(v.id),[]).filter(x=>!ids.includes(x.id));try{localStorage.setItem(cmKey(v.id),JSON.stringify(L))}catch(e){}}
    v.cc=Math.max(0,(v.cc||0)-ids.length);
  }
  function likeVideo(v){
    const m=me(),was=v.likers.includes(m);
    v.likers=was?v.likers.filter(x=>x!==m):v.likers.concat(m);v.lc=Math.max(0,(v.lc||0)+(was?-1:1));
    liked[v.id]=!was;try{localStorage.setItem('moi_vlikes',JSON.stringify(liked))}catch(e){}
    if(v.fs&&FB()){const F=firebase.firestore.FieldValue;try{FB().collection('videos').doc(v.id).update({likers:was?F.arrayRemove(m):F.arrayUnion(m),lc:F.increment(was?-1:1)})}catch(e){}}
    return !was;
  }

  /* ---------- UI ---------- */
  function item(v){
    const f=isF(v.uid),ph=photoOf(v.uid),nm=nameOf(v.uid),lk=v.likers.includes(me());
    const media=v.photo?`<img class="vp-ph" src="${esc(v.url)}" style="filter:${esc(v.filter||'')}">`:`<video src="${esc(v.url)}" loop playsinline autoplay muted style="filter:${esc(v.filter||'')}"></video>`;
    return `<section class="vp-it" data-i="${esc(v.id)}"><div class="vp-bg"></div>${media}${(v.ov||[]).map(o=>`<div class="${esc(o.c)}" style="${esc(o.s)}">${esc(o.t)}</div>`).join('')}<div class="vp-sh"></div><div class="vp-play"><i class="fa-solid fa-play"></i></div>
    <div class="vp-rail">
      <div class="vp-av" data-a="prof">${ph?`<img src="${esc(ph)}" alt="">`:`<div class="ph">${esc(ini(nm))}</div>`}<span class="vp-fl ${f?'done':''}" data-a="fl" ${v.uid===me()?'hidden':''}><i class="fa-solid fa-${f?'check':'plus'}"></i></span></div>
      <button class="vp-b ${lk?'on':''}" data-a="lk"><span class="ic"><i class="fa-solid fa-heart"></i></span><b>${fmt(v.lc)}</b></button>
      ${v.cm===false?'':`<button class="vp-b" data-a="cm"><span class="ic"><i class="fa-solid fa-comment-dots"></i></span><b>${fmt(v.cc)}</b></button>`}
      <button class="vp-b ${saved[v.id]?'on sv':''}" data-a="bk"><span class="ic"><i class="fa-solid fa-bookmark"></i></span><b>${fmt(v.svc)}</b></button>
      <button class="vp-b" data-a="sh"><span class="ic"><i class="fa-solid fa-share"></i></span><b>${fmt(v.sc)}</b></button>
      <button class="vp-disc" data-a="snd"><i>${esc(ini(nm))}</i></button>
    </div>
    <div class="vp-info"><div class="vp-nm" data-a="prof">@${esc(nm)}${v.local?' <small>· শুধু আপনি দেখছেন (আপলোড বাকি)</small>':''}</div><div class="vp-cap" data-a="cap">${tags(v.cap||'')}</div><div class="vp-snd"><i class="fa-solid fa-music"></i><span>${esc(nm)} · মূল শব্দ</span></div></div>
    <div class="vp-pg"><i></i></div></section>`;
  }
  function list(){return tab==='fo'?ITEMS.filter(v=>isF(v.uid)):ITEMS}
  function render(){
    const f=root.querySelector('.vp-feed'),L=list();f.innerHTML=L.map(item).join('');f.scrollTop=0;cur=0;
    const em=root.querySelector('.vp-empty');em.hidden=L.length>0;f.hidden=!L.length;
    em.querySelector('b').textContent=tab==='fo'?'কাউকে ফলো করা হয়নি':'এখনো কোনো ভিডিও নেই';
    em.querySelector('p').textContent=tab==='fo'?'যাদের ফলো করবেন তাদের ভিডিও এখানে দেখা যাবে':'প্রথম ভিডিওটা আপনিই ছাড়ুন! উপরের + বাটনে চাপুন';
    em.querySelector('[data-a=goFy]').hidden=tab!=='fo';
    if(window.IntersectionObserver){if(render.io)render.io.disconnect();render.io=new IntersectionObserver(es=>es.forEach(e=>{const v=e.target.querySelector('video');if(!v)return;if(e.isIntersecting&&e.intersectionRatio>.6){v.play().catch(()=>{})}else{v.pause()}}),{root:f,threshold:[0,.6,1]});f.querySelectorAll('.vp-it').forEach(it=>render.io.observe(it))}
    root.querySelectorAll('.vp-tabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===tab));root.querySelector('.vp-tabs').dataset.t=tab;
  }
  function setTab(t){if(t===tab)return;tab=t;render()}
  function build(){
    if(root)return;
    root=document.createElement('div');root.id='vpg';root.hidden=true;
    root.innerHTML=`<button class="vp-me" data-a="meprof"><i class="fa-solid fa-user"></i></button><button class="vp-up" data-a="up"><i class="fa-solid fa-circle-plus"></i></button><div class="vp-top"><div class="vp-tabs"><button data-a="tab" data-t="fo">ফলোইং</button><button data-a="tab" data-t="fy" class="on">ফর ইউ</button><i></i></div></div><div class="vp-feed"></div><div class="vp-empty" hidden><div class="e1"><i class="fa-solid fa-film"></i></div><b></b><p></p><button data-a="goFy">ফর ইউ দেখুন</button></div>
    <div class="vp-ov" id="vpCm" hidden><div class="vp-sheet"><div class="vp-sh-h"><span id="vpCmT"></span><button data-a="x"><i class="fa-solid fa-xmark"></i></button></div><div class="vp-cl" id="vpCl"></div>
      <div class="vp-rb" id="vpRb" hidden><span id="vpRbT"></span><button data-a="rbx">✕</button></div><div class="vp-mn" id="vpMn" hidden></div>
      <div class="vp-pv" id="vpPv" hidden><img alt=""><button data-a="pvx">✕</button></div>
      <div class="vp-in"><input id="vpCi" placeholder="মন্তব্য লিখুন…" enterkeyhint="send"><button data-a="emo"><i class="fa-regular fa-face-smile"></i></button><button data-a="gal"><i class="fa-regular fa-image"></i></button><button class="snd" data-a="csend"><i class="fa-solid fa-arrow-up"></i></button><input type="file" id="vpGf" accept="image/*" hidden></div>
      <div class="vp-em" id="vpEm" hidden></div></div></div>
    <div class="vp-ov" id="vpSh" hidden><div class="vp-sheet"><div class="vp-sh-h">এতে পাঠান<button data-a="x"><i class="fa-solid fa-xmark"></i></button></div><div class="sh-row" id="vpFr"></div><div class="sh-row sh-ap" id="vpAp"></div><div class="sh-t">আরও কাজ</div><div class="sh-row" id="vpAc"></div></div></div>`;
    document.body.appendChild(root);
    root.addEventListener('click',onClick);
    const feed=root.querySelector('.vp-feed');
    feed.addEventListener('scroll',()=>{cur=Math.round(feed.scrollTop/feed.clientHeight)},{passive:true});
    let last=0;feed.addEventListener('click',e=>{if(e.target.closest('[data-a]'))return;const it=e.target.closest('.vp-it');if(!it)return;const t=Date.now();const v=V(it.dataset.i);
      if(t-last<300){heart(it,e);if(v&&!v.likers.includes(me())){likeVideo(v);const b=it.querySelector('[data-a=lk]');b.classList.add('on');b.querySelector('b').textContent=fmt(v.lc)}}else{const vd=it.querySelector('video');if(vd){vd.paused?vd.play():vd.pause();it.classList.toggle('pause',vd.paused)}}last=t});
    let sx=0,sy=0;root.addEventListener('touchstart',e=>{sx=e.touches[0].clientX;sy=e.touches[0].clientY},{passive:true});
    root.addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;if(Math.abs(dx)>70&&Math.abs(dx)>Math.abs(dy)*1.6&&!e.target.closest('.vp-ov'))setTab(dx<0?'fo':'fy')});
    const ci=root.querySelector('#vpCi');ci.addEventListener('input',mention);ci.addEventListener('keydown',e=>{if(e.key==='Enter')send()});
    root.querySelector('#vpGf').addEventListener('change',pickImg);
  }
  function heart(it,e){const h=document.createElement('div');h.className='vp-heart';h.textContent='❤️';h.style.left=(e.clientX-45)+'px';h.style.top=(e.clientY-45)+'px';root.appendChild(h);setTimeout(()=>h.remove(),800)}

  /* কমেন্ট শিট */
  let CV=null,CL=[],REP=null,IMG=null;
  function cmHtml(c,r){
    const mine=c.uid===me(),lk=(c.lk||[]).includes(me());
    const ph=c.photo||photoOf(c.uid),nm=nameOf(c.uid)!=='ইউজার'?nameOf(c.uid):(c.name||'ইউজার');
    return `<div class="cm ${r?'rp':''}" data-c="${esc(c.id)}"><div class="a" data-a="cprof" data-u="${esc(c.uid)}">${ph?`<img src="${esc(ph)}">`:esc(ini(nm))}</div><div class="b" data-a="crep" data-c="${esc(c.id)}"><div class="n"><span data-a="cprof" data-u="${esc(c.uid)}">${esc(nm)}</span> · ${ago(c.ts)}${CV&&c.uid===CV.uid?' <em class="cr">লেখক</em>':''}</div>${c.text?`<div class="tx">${tags(c.text)}</div>`:''}${c.img?`<img class="ci" src="${esc(c.img)}">`:''}<div class="r"><span data-a="crep" data-c="${esc(c.id)}">উত্তর দিন</span>${mine?`<span data-a="cdel" data-c="${esc(c.id)}">মুছুন</span>`:''}</div></div><button class="lk ${lk?'on':''}" data-a="clk" data-c="${esc(c.id)}"><i class="fa-${lk?'solid':'regular'} fa-heart"></i>${(c.lk||[]).length||''}</button></div>`;
  }
  function cmDraw(){
    const tops=CL.filter(c=>!c.parent).sort((a,b)=>((b.lk||[]).length-(a.lk||[]).length)||(b.ts-a.ts));
    document.getElementById('vpCl').innerHTML=tops.length?tops.map(c=>cmHtml(c)+CL.filter(r=>r.parent===c.id).sort((a,b)=>a.ts-b.ts).map(r=>cmHtml(r,1)).join('')).join(''):'<div class="cm-e">এখনো কোনো মন্তব্য নেই। প্রথম মন্তব্যটা আপনি করুন!</div>';
    document.getElementById('vpCmT').textContent=bn(CL.length)+'টি মন্তব্য';
  }
  async function openCm(v){
    CV=v;REP=null;IMG=null;document.getElementById('vpCmT').textContent='…';document.getElementById('vpCl').innerHTML='';
    document.getElementById('vpCm').hidden=false;document.body.classList.add('vp-sheet');
    document.getElementById('vpRb').hidden=true;document.getElementById('vpPv').hidden=true;document.getElementById('vpEm').hidden=true;document.getElementById('vpCi').value='';
    CL=await cmList(v);cmDraw();
  }
  function setRep(c){REP=c;const rb=document.getElementById('vpRb');rb.hidden=!c;if(c){const n=nameOf(c.uid)!=='ইউজার'?nameOf(c.uid):(c.name||'ইউজার');document.getElementById('vpRbT').textContent=n+' কে উত্তর দিচ্ছেন';const i=document.getElementById('vpCi');i.value='@'+n.replace(/\s+/g,'_')+' ';i.focus()}}
  function mention(){
    const i=document.getElementById('vpCi'),m=i.value.match(/@([^\s@]*)$/),box=document.getElementById('vpMn');
    if(!m){box.hidden=true;return}
    const q=m[1].toLowerCase();const ids=new Set([...friendIds(),...lst('following'),...CL.map(c=>c.uid)]);ids.delete(me());
    const L=[...ids].map(u=>({u,n:nameOf(u)!=='ইউজার'?nameOf(u):((CL.find(c=>c.uid===u)||{}).name||'')})).filter(x=>x.n&&x.n.toLowerCase().replace(/\s+/g,'_').includes(q)).slice(0,6);
    box.innerHTML=L.map(x=>`<div data-a="mpick" data-n="${esc(x.n.replace(/\s+/g,'_'))}"><span>${esc(ini(x.n))}</span>${esc(x.n)}</div>`).join('');box.hidden=!L.length;
  }
  function pickImg(e){
    const f=e.target.files[0];e.target.value='';if(!f)return;const r=new FileReader();
    r.onload=()=>{const im=new Image();im.onload=()=>{const k=Math.min(1,520/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*k;c.height=im.height*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);IMG=c.toDataURL('image/jpeg',.6);const p=document.getElementById('vpPv');p.querySelector('img').src=IMG;p.hidden=false};im.src=r.result};r.readAsDataURL(f);
  }
  async function send(){
    const i=document.getElementById('vpCi'),t=i.value.trim();if(!CV||(!t&&!IMG))return;
    if(!me())return toast('লগইন লাগবে');
    const u=meU();const c={uid:me(),name:u.name||'',photo:u.photo||'',text:t,parent:REP?(REP.parent||REP.id):null};if(IMG)c.img=IMG;
    i.value='';IMG=null;document.getElementById('vpPv').hidden=true;document.getElementById('vpMn').hidden=true;
    const rp=REP;setRep(null);i.value='';
    try{await cmAdd(CV,c);CL.push(c);cmDraw();document.querySelectorAll('.vp-it').forEach(it=>{if(it.dataset.i===CV.id){const b=it.querySelector('[data-a=cm] b');if(b)b.textContent=fmt(CV.cc)}})}catch(e){toast('পাঠানো যায়নি, আবার চেষ্টা করুন')}
  }
  function emoPanel(){
    const p=document.getElementById('vpEm');if(!p.hidden){p.hidden=true;return}
    const cats=(typeof EMOJI_CATS!=='undefined'?EMOJI_CATS:[]);
    p.innerHTML=cats.map(c=>`<div class="em-h">${esc(c.name)}</div><div class="em-g">${c.list.map(x=>`<span data-a="emo1" data-e="${x}">${x}</span>`).join('')}</div>`).join('');p.hidden=false;
  }

  /* শেয়ার শিট */
  const linkOf=v=>'https://moi-api.mohazme2026.workers.dev/v/'+encodeURIComponent(v.id);
  function frList(){const ids=friendIds().filter(u=>u!==me());return ids.map(u=>({u,n:nameOf(u),p:photoOf(u)}))}
  function openSh(v){
    const fr=frList();
    document.getElementById('vpFr').innerHTML=fr.length?fr.map(f=>`<button class="sh-p" data-a="send" data-u="${esc(f.u)}" data-n="${esc(f.n)}"><span class="ic">${f.p?`<img src="${esc(f.p)}">`:esc(ini(f.n))}</span><span>${esc(f.n)}</span></button>`).join(''):'<div class="sh-no">বন্ধু যোগ করলে এখানে দেখা যাবে</div>';
    const AP=[['fb','Facebook','#1877f2','fa-brands fa-facebook-f','https://www.facebook.com/sharer/sharer.php?u='],['wa','WhatsApp','#25d366','fa-brands fa-whatsapp','https://wa.me/?text='],['ms','Messenger','#0a7cff','fa-brands fa-facebook-messenger','fb-messenger://share?link='],['tg','Telegram','#2aabee','fa-brands fa-telegram','https://t.me/share/url?url='],['sms','SMS','#34a853','fa-solid fa-message','sms:?body='],['em','Email','#0ea5e9','fa-solid fa-envelope','mailto:?body='],['more','আরও','#4b5563','fa-solid fa-ellipsis','']];
    document.getElementById('vpAp').innerHTML=AP.map(a=>`<button class="sh-p" data-a="app" data-k="${a[0]}" data-h="${esc(a[4])}"><span class="ic" style="background:${a[2]}"><i class="${a[3]}"></i></span><span>${a[1]}</span></button>`).join('');
    document.getElementById('vpAc').innerHTML=[['dl','ডাউনলোড','fa-download'],['story','আমার স্টোরি','fa-circle-plus'],['link','লিংক কপি','fa-link'],['rep','রিপোর্ট','fa-flag']].map(a=>`<button class="sh-p act" data-a="${a[0]}"><span class="ic"><i class="fa-solid ${a[2]}"></i></span><span>${a[1]}</span></button>`).join('');
    document.getElementById('vpSh').hidden=false;document.body.classList.add('vp-sheet');
  }
  function bump(v){v.sc=(v.sc||0)+1;if(v.fs&&FB()){try{FB().collection('videos').doc(v.id).update({sc:firebase.firestore.FieldValue.increment(1)})}catch(e){}}document.querySelectorAll('.vp-it').forEach(it=>{if(it.dataset.i===v.id){const b=it.querySelector('[data-a=sh] b');if(b)b.textContent=fmt(v.sc)}})}
  async function nativeShare(v){const d={title:'MOI ভিডিও',text:(v.cap||'MOI-তে ভিডিও দেখুন'),url:linkOf(v)};try{if(window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.Share){await Capacitor.Plugins.Share.share(d);return true}if(navigator.share){await navigator.share(d);return true}}catch(e){return true}return false}
  async function copy(t){try{await navigator.clipboard.writeText(t);return true}catch(e){const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();try{document.execCommand('copy')}catch(x){}a.remove();return true}}
  async function download(v){try{const r=await fetch(v.url);const b=await r.blob();const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='moi-video.'+(v.photo?'jpg':'mp4');document.body.appendChild(a);a.click();a.remove();toast('ডাউনলোড শুরু হয়েছে')}catch(e){toast('ডাউনলোড করা যায়নি')}}
  async function addStory(v){
    const u=meU();if(!u.uid||!FB()||!v.fs)return toast(v.fs?'লগইন লাগবে':'আগে ভিডিওটা সার্ভারে আপলোড হতে হবে');
    try{await FB().collection('stories').doc(u.uid).set({uid:u.uid,name:u.name||'',photo:u.photo||'',ts:Date.now(),items:firebase.firestore.FieldValue.arrayUnion({type:v.photo?'image':'video',url:v.url,ts:Date.now(),cap:v.cap||''})},{merge:true});toast('আপনার স্টোরিতে যোগ হয়েছে')}catch(e){toast('স্টোরিতে যোগ করা যায়নি')}
  }
  function report(v){
    const reasons=['অশালীন কনটেন্ট','স্প্যাম','হয়রানি','ভুল তথ্য','অন্য কিছু'];
    const b=document.getElementById('vpFr');document.getElementById('vpAp').innerHTML='';document.getElementById('vpAc').innerHTML='';
    b.className='sh-rp';document.querySelectorAll('#vpSh .sh-t').forEach((x,i)=>{if(i)x.remove()});b.innerHTML='<div class="sh-t">রিপোর্টের কারণ বাছুন</div>'+reasons.map(r=>`<button data-a="rpick" data-r="${esc(r)}">${r}</button>`).join('');
  }
  async function doReport(v,r){
    try{if(FB())await FB().collection('video_reports').add({vid:v.id,by:me(),owner:v.uid,reason:r,ts:Date.now()});toast('রিপোর্ট পাঠানো হয়েছে, ধন্যবাদ')}catch(e){toast('পাঠানো যায়নি')}
    closeSheets();
  }
  function closeSheets(){document.querySelectorAll('#vpg .vp-ov').forEach(o=>o.hidden=true);document.body.classList.remove('vp-sheet');const fr=document.getElementById('vpFr');if(fr)fr.className='sh-row'}
  async function sendTo(v,u,n,btn){
    try{localStorage.setItem('moi_pending_share',JSON.stringify({to:u,vid:v.id,cap:v.cap||'',by:v.uid,url:linkOf(v),ts:Date.now()}))}catch(e){}
    bump(v);btn.classList.add('sent');
    if(typeof window.openChat==='function'){closeSheets();window.openChat(u,n)}else toast('বার্তা পাঠানো হয়েছে')
  }

  function onClick(e){
    const el=e.target.closest('[data-a]');if(!el)return;const a=el.dataset.a;
    const it=el.closest('.vp-it')||root.querySelectorAll('.vp-it')[cur];const v=a==='send'||a==='app'||['dl','story','link','rep','rpick','csend','clk','crep','cdel','cprof','mpick','emo','emo1','gal','rbx','pvx'].includes(a)?CV:(it&&V(it.dataset.i));
    if(a==='tab')return setTab(el.dataset.t);
    if(a==='goFy')return setTab('fy');
    if(a==='up')return MOIUpload.open();
    if(a==='meprof'){if(window.MOIVProfile)MOIVProfile.open({uid:me(),items:ITEMS});return}
    if(a==='x'){closeSheets();return}
    if(!v&&!['x'].includes(a))return;
    if(a==='bk'){const was=!!saved[v.id];if(was)delete saved[v.id];else saved[v.id]=1;try{localStorage.setItem('moi_vsaved',JSON.stringify(saved))}catch(x){}v.svc=Math.max(0,(v.svc||0)+(was?-1:1));el.classList.toggle('on',!was);el.classList.toggle('sv',!was);el.querySelector('b').textContent=fmt(v.svc);if(v.fs&&FB()){try{FB().collection('videos').doc(v.id).update({svc:firebase.firestore.FieldValue.increment(was?-1:1)})}catch(x){}}toast(was?'সেভ থেকে সরানো হয়েছে':'ভিডিও সেভ হয়েছে')}
    else if(a==='lk'){const on=likeVideo(v);el.classList.toggle('on',on);el.querySelector('b').textContent=fmt(v.lc)}
    else if(a==='fl'){const on=toggleF(v.uid);el.classList.toggle('done',on);el.innerHTML='<i class="fa-solid fa-'+(on?'check':'plus')+'"></i>';toast(on?nameOf(v.uid)+' কে ফলো করা হয়েছে':'ফলো বাতিল')}
    else if(a==='cap')el.classList.toggle('open');
    else if(a==='prof'){if(window.MOIVProfile)MOIVProfile.open({uid:v.uid,items:ITEMS})}
    else if(a==='snd'){if(window.MOIVProfile)MOIVProfile.open({uid:v.uid,items:ITEMS})}
    else if(a==='cm'){CV=v;openCm(v)}
    else if(a==='sh'){CV=v;openSh(v)}
    else if(a==='csend')send();
    else if(a==='clk'){const c=CL.find(x=>x.id===el.dataset.c);if(c){cmLike(CV,c);cmDraw()}}
    else if(a==='crep'){const c=CL.find(x=>x.id===el.dataset.c);if(c)setRep(c)}
    else if(a==='cdel'){const c=CL.find(x=>x.id===el.dataset.c);if(c)cmDel(CV,c,CL).then(()=>{CL=CL.filter(x=>x.id!==c.id&&x.parent!==c.id);cmDraw()})}
    else if(a==='cprof'){if(window.MOIVProfile)MOIVProfile.open({uid:el.dataset.u,items:ITEMS})}
    else if(a==='mpick'){const i=document.getElementById('vpCi');i.value=i.value.replace(/@[^\s@]*$/,'@'+el.dataset.n+' ');document.getElementById('vpMn').hidden=true;i.focus()}
    else if(a==='emo')emoPanel();
    else if(a==='emo1'){const i=document.getElementById('vpCi');i.value+=el.dataset.e}
    else if(a==='gal')document.getElementById('vpGf').click();
    else if(a==='rbx')setRep(null);
    else if(a==='pvx'){IMG=null;document.getElementById('vpPv').hidden=true}
    else if(a==='send')sendTo(CV,el.dataset.u,el.dataset.n,el);
    else if(a==='app'){const k=el.dataset.k;bump(CV);if(k==='more'){nativeShare(CV)}else window.open(el.dataset.h+encodeURIComponent(linkOf(CV)),'_blank')}
    else if(a==='dl')download(CV);
    else if(a==='story')addStory(CV);
    else if(a==='link')copy(linkOf(CV)).then(()=>toast('লিংক কপি হয়েছে'));
    else if(a==='rep')report(CV);
    else if(a==='rpick')doReport(CV,el.dataset.r);
  }
  async function refresh(go){await load();build();if(go){root.hidden=false;tab='fy'}render()}
  window.MOIVideo={reload:refresh,show(){build();root.hidden=false;load().then(render)},hide(){if(root)root.hidden=true;document.body.classList.remove('vp-sheet')},open(id){build();root.hidden=false;load().then(()=>{tab='fy';render();const i=ITEMS.findIndex(x=>x.id===id);if(i>0)root.querySelector('.vp-feed').scrollTo(0,i*root.querySelector('.vp-feed').clientHeight)})},items:()=>ITEMS,saved:()=>saved};
})();
