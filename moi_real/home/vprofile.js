/* ভিডিও থেকে ইউজারের প্রোফাইল — সব আসল ডাটা (getUser, ফলো লিস্ট, আসল ভিডিও, আসল রুম) */
(function(){
  let el,U=null,ITEMS=[],TAB='v';
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const meU=()=>{try{return window.user||window.me||{}}catch(e){return{}}};
  const me=()=>meU().uid||'';
  const SY=()=>window.MOISync;
  const arr=x=>Array.isArray(x)?x:(x&&typeof x==='object'?Object.keys(x):[]);
  const get=(k)=>{try{return arr(SY()?SY().get(k,[]):JSON.parse(localStorage.getItem(k)))}catch(e){return[]}};
  const BN='০১২৩৪৫৬৭৮৯',bn=n=>String(n).replace(/\d/g,d=>BN[d]);
  const fmt=n=>{n=+n||0;return bn(n>=1e6?(n/1e6).toFixed(1)+'M':n>=1e3?(n/1e3).toFixed(1).replace('.0','')+'K':n)};
  const BG='linear-gradient(160deg,#2fd3c1,#3b6bff 50%,#150a3a)';
  const info=uid=>{let u=null;try{u=window.getUser&&getUser(uid)}catch(e){}return u||{}};
  const isF=u=>get('moi_follow_'+me()+'_following').includes(u);
  function open(o){
    U=o.uid;TAB='v';ITEMS=o.items||(window.MOIVideo&&MOIVideo.items?MOIVideo.items():[]);
    if(!el){el=document.createElement('div');el.id='vpf';document.body.appendChild(el);el.addEventListener('click',on)}
    draw();el.hidden=false;
    if(U===me()){loadVis();loadSt()}else{visit(U);STS=[];loadSt()}el.scrollTop=0;
  }
  function visit(t){if(!FB()||!me()||t===me())return;try{FB().collection('pvisits').doc(t+'_'+me()).set({target:t,visitor:me(),ts:Date.now()})}catch(e){}}
  window.MOIVisit=visit;
  function grid(L){return L.length?`<div class="pf-gr">${L.map(v=>`<div data-a="pplay" data-v="${esc(v.id)}" style="background:#1d1540">${v.photo?`<img src="${esc(v.url)}" style="width:100%;height:100%;object-fit:cover">`:`<video src="${esc(v.url)}#t=0.1" muted playsinline preload="metadata" style="width:100%;height:100%;object-fit:cover;pointer-events:none"></video>`}<span>♥ ${fmt(v.lc)}</span></div>`).join('')}</div>`:'<div style="text-align:center;opacity:.6;padding:40px 0;font-size:14px">এখনো কিছু নেই</div>'}
  let STS=[];
  let OWN=null;
  async function loadSt(){
    const d=FB();OWN=U;if(!d||!me())return;
    try{const x=await d.collection('stories').doc(U).get();const now=Date.now();STS=x.exists?((x.data().items)||[]).filter(i=>i.exp>now):[];
      if(el&&!el.hidden&&(el.classList.contains('mine')||el.classList.contains('oth'))&&!el.querySelector('.vs-pg')&&!el.querySelector('.sv-ov'))draw()}catch(e){}
  }
  let VW={};
  async function loadViews(it){
    const d=FB();if(!d)return[];
    try{const q=await d.collection('storyviews').where('owner','==',me()).get();const L=[];q.forEach(x=>{const v=x.data();if(v.sid===it.id)L.push(v)});L.sort((a,b)=>b.ts-a.ts);return L}catch(e){return[]}
  }
  function stView(i){
    i=Math.max(0,i);if(i>=STS.length){const o=el.querySelector('.sv-ov');if(o)o.remove();document.body.classList.remove('vp-sheet');return}
    document.body.classList.add('vp-sheet');
    const it=STS[i],u=info(OWN||me()),AL={all:'সবাই',contacts:'বন্ধুরা',only:'শুধুমাত্র আপনি'};
    let o=el.querySelector('.sv-ov');if(o)o.remove();o=document.createElement('div');o.className='sv-ov';
    const mn=(it.mentions||[]).map(x=>info(x).name||'ইউজার');
    o.innerHTML=`<div class="sv-bars">${STS.map((_,k)=>`<i class="${k<i?'d':''}"><b class="${k===i?'p':''}"></b></i>`).join('')}</div><div class="sv-hd"><div class="sv-a">${u.photo?`<img src="${esc(u.photo)}">`:''}</div><b>${esc(u.name||'আমি')}</b><span>${ago(it.t)}${it.music?' · ♪ '+esc(it.music):''}</span><button data-a="svx">✕</button></div><img class="sv-im" src="${esc(it.img)}"><div class="sv-tap"><i data-a="svp"></i><i data-a="svn"></i></div>${mn.length?`<div class="sv-mn">${esc(mn.join(', '))} কে উল্লেখ করা হয়েছে</div>`:''}<div class="sv-ft">${OWN===me()?`<button class="sv-vw" data-a="svv" data-i="${i}"><i class="fa-solid fa-eye"></i> দর্শক <b id="svVc">০</b></button><span style="flex:1"></span><button data-a="svhl" data-i="${i}" class="${it.hl?'on':''}"><i class="fa-${it.hl?'solid':'regular'} fa-star"></i></button><button data-a="svm" data-i="${i}"><i class="fa-solid fa-ellipsis"></i></button>`:`<span style="flex:1"></span><button data-a="svlk"><i class="fa-regular fa-heart"></i></button>`}</div>`;
    o.dataset.i=i;el.appendChild(o);clearTimeout(stT);stT=setTimeout(()=>stView(i+1),5000);
    if(OWN===me())loadViews(it).then(L=>{VW[it.id]=L;const c=document.getElementById('svVc');if(c)c.textContent=bn(L.length)});
  }
  function svSheet(h){clearTimeout(stT);const o=el.querySelector('.sv-ov');let m=o.querySelector('.sv-m');if(m)m.remove();m=document.createElement('div');m.className='sv-m';m.innerHTML=`<div class="sv-mc">${h}</div>`;m.addEventListener('click',e=>{if(e.target===m)svClose()});o.appendChild(m)}
  function svClose(){const o=el.querySelector('.sv-ov');if(!o)return;const m=o.querySelector('.sv-m');if(m)m.remove();stView(+o.dataset.i)}
  function curIt(){const o=el.querySelector('.sv-ov');return STS[+o.dataset.i]}
  function svSave(){const d=FB();if(!d)return Promise.resolve();return d.collection('stories').doc(me()).set({items:STS,updated:Date.now()})}
  function svMore(){
    const fr=(window.MOIStoryX?MOIStoryX.friends():[]);
    const A=[['wa','WhatsApp','#25d366','fa-brands fa-whatsapp'],['lk','লিঙ্ক কপি করুন','#3b6bff','fa-solid fa-link'],['ms','Messenger','#0a7cff','fa-brands fa-facebook-messenger'],['fb','Facebook','#1877f2','fa-brands fa-facebook-f'],['sms','SMS','#34a853','fa-solid fa-message']];
    const B=[['mn','উল্লেখ','fa-at'],['cast','কাস্ট','fa-tv'],['set','সেটিংস','fa-lock'],['dl','ডাউনলোড করুন','fa-download'],['del','মুছে ফেলুন','fa-trash-can']];
    svSheet(`<div class="sv-h"><b>এতে পাঠান</b><button data-a="svc">✕</button></div><div class="sv-row">${fr.length?fr.map(f=>`<button data-a="svsend" data-u="${esc(f.u)}" data-n="${esc(f.n)}"><span class="sa">${f.p?`<img src="${esc(f.p)}">`:esc(f.n[0])}</span><em>${esc(f.n)}</em></button>`).join(''):'<div class="sv-no">বন্ধু যোগ করলে এখানে দেখা যাবে</div>'}</div><div class="sv-row">${A.map(a=>`<button data-a="svapp" data-k="${a[0]}"><span class="sa" style="background:${a[2]};color:#fff"><i class="${a[3]}"></i></span><em>${a[1]}</em></button>`).join('')}</div><div class="sv-row">${B.map(a=>`<button data-a="sv${a[0]}"><span class="sa g"><i class="fa-solid ${a[2]}"></i></span><em>${a[1]}</em></button>`).join('')}</div>`);
  }
  const stLink=()=>'https://moi-api.mohazme2026.workers.dev/v/s-'+me();
  let stT=null;
  function stDel(i){
    const d=FB();if(!d)return;const rest=STS.filter((_,k)=>k!==i);
    d.collection('stories').doc(me()).set({items:rest,updated:Date.now()}).then(()=>{STS=rest;document.body.classList.remove('vp-sheet');const o=el.querySelector('.sv-ov');if(o)o.remove();clearTimeout(stT);draw();toast('স্টোরি মুছে ফেলা হয়েছে')}).catch(()=>toast('মোছা যায়নি'));
  }
  let VIS=[];
  const FB=()=>window.MOIFB&&MOIFB.db;
  async function loadVis(){
    if(!FB())return;
    try{const q=await FB().collection('pvisits').where('target','==',me()).get();const L=[];q.forEach(d=>L.push(d.data()));L.sort((a,b)=>b.ts-a.ts);VIS=L;
      if(el&&!el.hidden&&el.classList.contains('mine')&&!el.querySelector('.vs-pg'))refreshVis()}catch(e){}
  }
  function refreshVis(){const t=el.querySelector('.mp-top');if(t){const h=t.querySelector('.mp-vis');if(h)h.outerHTML=visBtn()}}
  function ago(t){const s=(Date.now()-t)/1000;if(s<60)return'এইমাত্র';if(s<3600)return bn(Math.floor(s/60))+' মিনিট আগে';if(s<86400)return bn(Math.floor(s/3600))+' ঘণ্টা আগে';return bn(Math.floor(s/86400))+' দিন আগে'}
  function visBtn(){
    if(!VIS.length)return '<button class="mp-vis empty" data-a="vis" title="প্রোফাইল দর্শক"><i class="fa-solid fa-shoe-prints"></i></button>';
    const u=info(VIS[0].visitor);
    return `<button class="mp-vis" data-a="vis"><b>${bn(VIS.length)}</b>${u.photo?`<img src="${esc(u.photo)}">`:`<i class="fa-solid fa-user"></i>`}</button>`;
  }
  function drawVis(){
    const row=v=>{const u=info(v.visitor),f=isF(v.visitor);return `<div class="vs-r"><div class="vs-a" data-a="vprof" data-u="${esc(v.visitor)}">${u.photo?`<img src="${esc(u.photo)}">`:esc((u.name||'?')[0])}</div><div class="vs-n" data-a="vprof" data-u="${esc(v.visitor)}"><b>${esc(u.name||'ইউজার')}</b><span>${ago(v.ts)} দেখেছেন</span></div><button class="vs-b ${f?'done':''}" data-a="vfo" data-u="${esc(v.visitor)}">${f?'অনুসরণ করছেন':'অনুসরণ করুন'}</button></div>`};
    el.classList.add('mine');
    el.innerHTML=`<div class="vs-pg"><div class="vs-h"><button data-a="vback"><i class="fa-solid fa-arrow-left"></i></button><b>প্রোফাইল দর্শন হয়েছে</b><span></span></div>${VIS.length?VIS.map(row).join(''):'<div class="vs-e"><i class="fa-solid fa-shoe-prints"></i><p>এখনো কেউ আপনার প্রোফাইল দেখেনি</p></div>'}</div>`;
  }
  function drawMine(){
    el.classList.add('mine');el.classList.remove('oth');
    const u=info(U),nm=u.name||'আমি';
    const fo=get('moi_follow_'+U+'_following').length,fr=get('moi_follow_'+U+'_followers').length;
    const mine=ITEMS.filter(v=>v.uid===U),lk=ITEMS.filter(v=>(v.likers||[]).includes(U));
    const likes=mine.reduce((a,v)=>a+(v.lc||0),0);
    const sv=window.MOIVideo&&MOIVideo.saved?MOIVideo.saved():{};const T={v:mine,l:lk,p:mine.filter(v=>v.vis==='me'),r:[],s:ITEMS.filter(v=>sv[v.id])};
    const tb=(t,ic)=>`<button data-a="mtab" data-t="${t}" class="${TAB===t?'on':''}"><i class="${ic}"></i></button>`;
    el.innerHTML=`<div class="mp-top"><div class="mp-sp"></div>${visBtn()}</div>
    <div class="mp-hd"><div class="mp-l"><h1 data-a="soon" data-n="নাম বদল">${esc(nm)} <i class="fa-solid fa-caret-down"></i></h1>${u.moiId?`<div class="mp-id">@${esc(u.moiId)}${u.level?' · লেভেল '+bn(u.level):''}</div>`:''}
      <div class="mp-st"><div data-a="fol" data-t="following"><b>${fmt(fo)}</b><span>অনুসরণ করছেন</span></div><div data-a="fol" data-t="followers"><b>${fmt(fr)}</b><span>অনুসরণকারী</span></div><div data-a="likes"><b>${fmt(likes)}</b><span>লাইক</span></div></div></div>
      <div class="mp-avw"><div class="mp-note" data-a="soon" data-n="নোট">কী ভাবছেন…</div><div class="mp-av ${STS.length?'ring':''}" data-a="${STS.length?'stview':'stadd'}">${u.photo?`<img src="${esc(u.photo)}">`:`<div>${esc(nm[0])}</div>`}</div><span class="mp-plus" data-a="stadd"><i class="fa-solid fa-plus"></i></span></div></div>
    ${u.bio?`<div class="mp-bio" data-a="soon" data-n="বায়ো">${esc(u.bio)}</div>`:`<button class="mp-chip" data-a="soon" data-n="জীবনবৃত্তান্ত">+ জীবনবৃত্তান্ত যোগ করুন</button>`}
    <div class="mp-tabs">${tb('v','fa-solid fa-table-cells')}${tb('p','fa-solid fa-lock')}${tb('r','fa-solid fa-retweet')}${tb('s','fa-regular fa-bookmark')}${tb('l','fa-regular fa-heart')}</div>
    <div class="mp-ban" id="mpBan"><i class="fa-solid fa-clock-rotate-left"></i><span>মেয়াদোত্তীর্ণ স্টোরিগুলো দেখুন</span><button data-a="mpx">✕</button></div>
    ${grid(T[TAB]||[])}
    <button class="mp-back" data-a="pback"><i class="fa-solid fa-arrow-left"></i></button>`;
  }
  function drawOther(){
    el.classList.add('mine','oth');
    const u=info(U),nm=u.name||'ইউজার',f=isF(U);
    const fo=get('moi_follow_'+U+'_following').length,fr=get('moi_follow_'+U+'_followers').length;
    const vids=ITEMS.filter(v=>v.uid===U&&v.vis!=='me'),lk=ITEMS.filter(v=>(v.likers||[]).includes(U));
    const likes=vids.reduce((a,v)=>a+(v.lc||0),0);
    const fan=get('moi_follow_'+me()+'_followers').includes(U);
    const tb=(t,ic)=>`<button data-a="mtab" data-t="${t}" class="${TAB===t?'on':''}"><i class="${ic}"></i></button>`;
    const g=u.gender?(/f|ম|নারী|female/i.test(u.gender)&&!/^male$/i.test(u.gender)?'♀':'♂'):'';
    el.innerHTML=`<div class="mp-top"><button data-a="pback"><i class="fa-solid fa-arrow-left"></i></button><b class="mp-tt">${esc(nm)}</b><button data-a="omore"><i class="fa-solid fa-ellipsis"></i></button></div>
    <div class="mp-hd"><div class="mp-l"><h1>${esc(nm)}</h1>${u.moiId?`<div class="mp-id">@${esc(u.moiId)}${u.level?' · লেভেল '+bn(u.level):''}</div>`:''}
      <div class="mp-st"><div><b>${fmt(fo)}</b><span>অনুসরণ করছেন</span></div><div><b>${fmt(fr)}</b><span>অনুসরণকারী</span></div><div data-a="olikes"><b>${fmt(likes)}</b><span>লাইক</span></div></div></div>
      <div class="mp-avw"><div class="mp-av ${STS.length?'ring':''}" data-a="${STS.length?'stview':'noop'}">${u.photo?`<img src="${esc(u.photo)}">`:`<div>${esc(nm[0])}</div>`}</div></div></div>
    ${(g||u.country||u.age)?`<div class="mo-chips">${g?`<span>${g}${u.age?' '+bn(u.age):''}</span>`:''}${u.country?`<span>${esc(u.country)}</span>`:''}</div>`:''}
    ${u.bio?`<div class="mp-bio">${esc(u.bio)}</div>`:''}
    <div class="mo-bt"><button class="mo-fo ${f?'done':''}" data-a="pfo">${f?'অনুসরণ করছেন':(fan?'ফলো ব্যাক':'অনুসরণ করুন')}</button><button class="mo-ms" data-a="pms"><i class="fa-regular fa-paper-plane"></i> বার্তা</button></div>
    <div class="mp-tabs">${tb('v','fa-solid fa-table-cells')}${tb('l','fa-regular fa-heart')}</div>
    ${grid(TAB==='l'?lk:vids)}`;
  }
  function draw(){
    el.classList.remove('mine','oth');
    if(U===me())return drawMine();
    return drawOther();
    const u=info(U),mine=U===me(),nm=u.name||'ইউজার',f=isF(U);
    const fo=get('moi_follow_'+U+'_following').length,fr=get('moi_follow_'+U+'_followers').length;
    const vids=ITEMS.filter(v=>v.uid===U);
    const likes=vids.reduce((s,v)=>s+(v.lc||0),0);
    let room=null;try{room=(typeof allRooms==='function'?allRooms():[]).find(r=>r.owner===U||r.ownerUid===U||r.uid===U)}catch(e){}
    const g=u.gender?(/f|ম|নারী|female/i.test(u.gender)&&!/^male$/i.test(u.gender)?'♀':'♂'):'';
    const chips=[g?`<span class="pf-ch"><span style="color:${g==='♀'?'#ff7ab6':'#5b8cff'}">${g}</span>${u.age?' '+bn(u.age):''}</span>`:'',u.country?`<span class="pf-ch">${esc(u.country)}</span>`:''].join('');
    el.innerHTML=`<div class="pf-cv" style="background:${BG}"><div class="pf-tb"><button data-a="pback"><i class="fa-solid fa-arrow-left"></i></button></div></div>
    <div class="pf-hd"><div class="pf-av">${u.photo?`<img src="${esc(u.photo)}" style="width:100%;height:100%;border-radius:inherit;object-fit:cover">`:`<div class="ph" style="background:${BG}">${esc(nm[0])}</div>`}</div>
      <div class="pf-nm"><h1>${esc(nm)} ${chips}</h1>
      <div class="pf-id">${u.moiId?`<span class="pf-idp">ID ${esc(u.moiId)}</span>`:''}${u.level?`<span class="pf-lv">লেভেল ${bn(u.level)}</span>`:''}</div></div></div>
    ${u.bio?`<div class="pf-bio">${esc(u.bio)}</div>`:''}
    <div class="pf-st"><div><b>${fmt(fo)}</b><span>অনুসরণ করছেন</span></div><div><b>${fmt(fr)}</b><span>অনুসরণকারী</span></div><div><b>${fmt(likes)}</b><span>লাইক</span></div></div>
    <div class="pf-bt">${mine?`<button class="pf-fo" data-a="pedit"><i class="fa-solid fa-pen"></i> প্রোফাইল এডিট</button>`:`<button class="pf-fo ${f?'done':''}" data-a="pfo">${f?'অনুসরণ করছেন':'অনুসরণ করুন'}</button><button class="pf-ms" data-a="pms"><i class="fa-solid fa-paper-plane"></i> বার্তা</button>`}</div>
    ${room?`<div class="pf-rm"><div class="cv">🎙️</div><div class="tx"><b>${esc(room.name||'ভয়েস ক্লাব')}</b></div><button data-a="proom" data-r="${esc(room.id)}">রুমে যান</button></div>`:''}
    <div class="pf-tabs"><button class="on">ভিডিও</button></div>
    ${vids.length?`<div class="pf-gr">${vids.map(v=>`<div data-a="pplay" data-v="${esc(v.id)}" style="background:#1d1540">${v.photo?`<img src="${esc(v.url)}" style="width:100%;height:100%;object-fit:cover">`:`<video src="${esc(v.url)}#t=0.1" muted playsinline preload="metadata" style="width:100%;height:100%;object-fit:cover;pointer-events:none"></video>`}<span>♥ ${fmt(v.lc)}</span></div>`).join('')}</div>`:'<div style="text-align:center;opacity:.6;padding:40px 0;font-size:14px">এখনো কোনো ভিডিও নেই</div>'}`;
  }
  function toast(t){const d=document.createElement('div');d.className='mp-toast';d.textContent=t;el.appendChild(d);setTimeout(()=>d.remove(),1500)}
  function on(e){const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
    if(a==='pback')el.hidden=true;
    else if(a==='likes'){const n=ITEMS.filter(v=>v.uid===U).reduce((x,v)=>x+(v.lc||0),0),u=info(U);
      const d=document.createElement('div');d.className='lk-ov';d.innerHTML=`<div class="lk-c"><svg viewBox="0 0 200 150" class="lk-sv"><defs><linearGradient id="lkg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff9d3d"/><stop offset="1" stop-color="#ff3d7f"/></linearGradient></defs><circle cx="100" cy="78" r="58" fill="#fff4e6"/><path d="M100 124C58 96 46 72 56 52c9-17 32-17 44 2 12-19 35-19 44-2 10 20-2 44-44 72z" fill="url(#lkg)"/><path d="M72 58c3-7 10-9 16-5" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".7"/><g stroke="#2fd3c1" stroke-width="5" stroke-linecap="round"><path d="M36 38l10 8M30 62h13M158 40l-9 9"/></g><g fill="#7b5cff"><circle cx="160" cy="92" r="5"/><circle cx="42" cy="100" r="4"/></g><path d="M150 24l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#ffb061"/></svg><h2>মোট লাইকসমূহ</h2><p><b>${esc(u.name||'আপনি')}</b>, সব ভিডিওতে মোট <b>${bn(n)}</b>টি লাইক পেয়েছেন</p><button data-a="lkx">ঠিক আছে</button></div>`;el.appendChild(d)}
    else if(a==='lkx'){b.closest('.lk-ov').remove()}
    else if(a==='fol'){if(window.MOIFollow)MOIFollow.open(b.dataset.t)}
    else if(a==='stadd'){if(window.MOIUpload)MOIUpload.open({story:true})}
    else if(a==='stview'){stView(0)}
    else if(a==='svx'){clearTimeout(stT);document.body.classList.remove('vp-sheet');const o=el.querySelector('.sv-ov');if(o)o.remove()}
    else if(a==='svn'){stView((+el.querySelector('.sv-ov').dataset.i)+1)}
    else if(a==='svp'){stView((+el.querySelector('.sv-ov').dataset.i)-1)}
    else if(a==='svlk'){b.querySelector('i').className='fa-solid fa-heart';b.style.color='#ff3d7f';toast('লাইক দেওয়া হয়েছে')}
    else if(a==='svm'){svMore()}
    else if(a==='svc'||a==='svmx'){svClose()}
    else if(a==='svv'){const it=curIt(),L=VW[it.id]||[];svSheet(`<div class="sv-h"><b>দর্শক (${bn(L.length)})</b><button data-a="svc">✕</button></div><div class="sv-vl">${L.length?L.map(v=>{const x=info(v.viewer);return `<div class="sv-vr"><span class="sa">${x.photo?`<img src="${esc(x.photo)}">`:esc((x.name||'?')[0])}</span><b>${esc(x.name||'ইউজার')}</b><small>${ago(v.ts)}</small></div>`}).join(''):'<div class="sv-no" style="padding:30px">এখনো কেউ দেখেনি</div>'}</div>`)}
    else if(a==='svhl'){const it=curIt();it.hl=!it.hl;svSave();b.classList.toggle('on',it.hl);b.innerHTML=`<i class="fa-${it.hl?'solid':'regular'} fa-star"></i>`;toast(it.hl?'হাইলাইটে যোগ হয়েছে':'হাইলাইট থেকে সরানো হয়েছে')}
    else if(a==='svsend'){const it=curIt();try{localStorage.setItem('moi_pending_share',JSON.stringify({to:b.dataset.u,kind:'img',data:it.img,ts:Date.now()}))}catch(x){}el.querySelector('.sv-ov').remove();document.body.classList.remove('vp-sheet');if(window.openChat)openChat(b.dataset.u,b.dataset.n)}
    else if(a==='svapp'){const k=b.dataset.k,u=encodeURIComponent(stLink());if(k==='lk'){navigator.clipboard&&navigator.clipboard.writeText(stLink()).catch(()=>{});toast('লিংক কপি হয়েছে')}else window.open({wa:'https://wa.me/?text=',ms:'fb-messenger://share?link=',fb:'https://www.facebook.com/sharer/sharer.php?u=',sms:'sms:?body='}[k]+u,'_blank')}
    else if(a==='svmn'){const it=curIt(),fr=window.MOIStoryX?MOIStoryX.friends():[],sel=new Set(it.mentions||[]);
      const draw=()=>{const q=(document.getElementById('svQ')||{}).value||'';svSheet(`<div class="sv-h"><b>উল্লেখ</b><button data-a="svc">✕</button></div><input id="svQ" class="sv-q" placeholder="অনুসন্ধান করুন" value="${esc(q)}"><div class="sv-vl">${fr.filter(f=>!q||f.n.toLowerCase().includes(q.toLowerCase())).map(f=>`<div class="sv-vr" data-a="svpick" data-u="${esc(f.u)}"><span class="sa">${f.p?`<img src="${esc(f.p)}">`:esc(f.n[0])}</span><b>${esc(f.n)}</b><span class="rdx ${sel.has(f.u)?'on':''}"></span></div>`).join('')||'<div class="sv-no" style="padding:20px">কেউ নেই</div>'}</div><button class="sv-ok" data-a="svmok" ${sel.size?'':'disabled'}>${sel.size?`উল্লেখ করুন (${bn(sel.size)} জন)`:'উল্লেখ করুন'}</button>`);const i=document.getElementById('svQ');i.oninput=()=>{const v=i.value;draw();const n=document.getElementById('svQ');n.focus();n.setSelectionRange(v.length,v.length)}};
      window.__svPick=(u)=>{sel.has(u)?sel.delete(u):sel.add(u);draw()};window.__svMok=async()=>{it.mentions=[...sel];await svSave();toast(fr.filter(f=>sel.has(f.u)).map(f=>f.n).join(', ')+' কে উল্লেখ করা হয়েছে');svClose()};draw()}
    else if(a==='svpick'){window.__svPick(b.dataset.u)}
    else if(a==='svmok'){window.__svMok()}
    else if(a==='svcast')toast('এই ফোনে কাস্ট চালু নেই');
    else if(a==='svset'){const it=curIt();const A=[['all','সবাই','fa-lock-open'],['contacts','বন্ধুরা','fa-user-group'],['only','শুধুমাত্র আপনি','fa-lock']];svSheet(`<div class="sv-h"><b>সেটিংস</b><button data-a="svc">✕</button></div><div class="sv-lb">কারা এই পোস্টটি দেখতে পারেন</div>${A.map(x=>`<button class="sv-o ${(it.aud||'all')===x[0]?'on':''}" data-a="svaud" data-k="${x[0]}"><i class="fa-solid ${x[2]}"></i>${x[1]}<span class="rd"></span></button>`).join('')}`)}
    else if(a==='svaud'){const it=curIt();it.aud=b.dataset.k;svSave().then(()=>{toast('সেটিংস সেভ হয়েছে');svClose()})}
    else if(a==='svdl'){const it=curIt(),x=document.createElement('a');x.href=it.img;x.download='moi-story.jpg';document.body.appendChild(x);x.click();x.remove();toast('ডাউনলোড শুরু হয়েছে')}
    else if(a==='svdel'){svSheet(`<div class="sv-h"><b>মুছে ফেলুন</b><button data-a="svc">✕</button></div><button class="sv-o" data-a="svre"><i class="fa-solid fa-pen"></i>মুছে ফেলুন এবং পুনরায় সম্পাদনা করুন</button><button class="sv-o red" data-a="svdel2"><i class="fa-regular fa-trash-can"></i>মুছে ফেলুন</button>`)}
    else if(a==='svdel2'){stDel(+el.querySelector('.sv-ov').dataset.i)}
    else if(a==='svre'){const it=curIt(),i=+el.querySelector('.sv-ov').dataset.i;stDel(i);if(window.MOIUpload){MOIUpload.open({story:true});fetch(it.img).then(r=>r.blob()).then(bl=>setTimeout(()=>MOIUpload._i.load(bl),400))}}
    else if(a==='vis'){drawVis()}
    else if(a==='vback'){draw()}
    else if(a==='vprof'){open({uid:b.dataset.u,items:ITEMS})}
    else if(a==='vfo'){const u=b.dataset.u,k='moi_follow_'+me()+'_following';let f=get(k);f=f.includes(u)?f.filter(x=>x!==u):f.concat(u);try{SY()?SY().set(k,f):localStorage.setItem(k,JSON.stringify(f))}catch(x){}b.classList.toggle('done');b.textContent=b.classList.contains('done')?'অনুসরণ করছেন':'অনুসরণ করুন'}
    else if(a==='soon'){toast((b.dataset.n||'এই বাটন')+' — কাজ শীঘ্রই যোগ হবে')}
    else if(a==='mpx'){document.getElementById('mpBan').remove()}
    else if(a==='olikes'){const n=ITEMS.filter(v=>v.uid===U&&v.vis!=='me').reduce((x,v)=>x+(v.lc||0),0),u=info(U);const d=document.createElement('div');d.className='lk-ov';d.innerHTML=`<div class="lk-c"><svg viewBox="0 0 200 150" class="lk-sv"><defs><linearGradient id="lkg2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff9d3d"/><stop offset="1" stop-color="#ff3d7f"/></linearGradient></defs><circle cx="100" cy="78" r="58" fill="#fff4e6"/><path d="M100 124C58 96 46 72 56 52c9-17 32-17 44 2 12-19 35-19 44-2 10 20-2 44-44 72z" fill="url(#lkg2)"/></svg><h2>মোট লাইকসমূহ</h2><p><b>${esc(u.name||'ইউজার')}</b> সব ভিডিওতে মোট <b>${bn(n)}</b>টি লাইক পেয়েছেন</p><button data-a="lkx">ঠিক আছে</button></div>`;el.appendChild(d)}
    else if(a==='omore'){const m=document.createElement('div');m.className='sv-ov o-m';m.style.background='#0008';m.innerHTML=`<div class="sv-m" style="display:flex"><div class="sv-mc"><div class="sv-h"><b>আরও</b><button data-a="omx">✕</button></div><button class="sv-o" data-a="olk"><i class="fa-solid fa-link"></i>প্রোফাইল লিংক কপি করুন</button><button class="sv-o red" data-a="orep"><i class="fa-regular fa-flag"></i>রিপোর্ট করুন</button></div></div>`;el.appendChild(m);document.body.classList.add('vp-sheet')}
    else if(a==='omx'){b.closest('.o-m').remove();document.body.classList.remove('vp-sheet')}
    else if(a==='olk'){navigator.clipboard&&navigator.clipboard.writeText('https://moi-api.mohazme2026.workers.dev/v/u-'+U).catch(()=>{});b.closest('.o-m').remove();document.body.classList.remove('vp-sheet');toast('লিংক কপি হয়েছে')}
    else if(a==='orep'){try{FB()&&FB().collection('user_reports').add({target:U,by:me(),ts:Date.now()})}catch(x){}b.closest('.o-m').remove();document.body.classList.remove('vp-sheet');toast('রিপোর্ট পাঠানো হয়েছে, ধন্যবাদ')}
    else if(a==='noop'){}
    else if(a==='mtab'){TAB=b.dataset.t;draw()}
    else if(a==='pfo'){const k='moi_follow_'+me()+'_following';let f=get(k);f=f.includes(U)?f.filter(x=>x!==U):f.concat(U);try{SY()?SY().set(k,f):localStorage.setItem(k,JSON.stringify(f))}catch(x){}draw()}
    else if(a==='pms'){el.hidden=true;if(window.MOIVideo)MOIVideo.hide();if(window.openChat)openChat(U,info(U).name||'')}
    else if(a==='proom'){if(window.enterRoom)enterRoom(b.dataset.r)}
    else if(a==='pplay'){el.hidden=true;if(window.MOIVideo)MOIVideo.open(b.dataset.v)}
    else if(a==='pedit'){el.hidden=true;if(window.MOIVideo)MOIVideo.hide();const n=document.getElementById('navMe');if(n)n.click()}
  }
  window.MOIVProfile={storyDone(){toast('আপনার Story আপলোড করা হয়েছে');loadSt()},open,close(){if(el)el.hidden=true}};
})();
