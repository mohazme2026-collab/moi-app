/* ভিডিও থেকে ইউজারের প্রোফাইল — সব আসল ডাটা (getUser, ফলো লিস্ট, আসল ভিডিও, আসল রুম) */
(function(){
  let el,U=null,ITEMS=[];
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
    U=o.uid;ITEMS=o.items||(window.MOIVideo&&MOIVideo.items?MOIVideo.items():[]);
    if(!el){el=document.createElement('div');el.id='vpf';document.body.appendChild(el);el.addEventListener('click',on)}
    draw();el.hidden=false;el.scrollTop=0;
  }
  function draw(){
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
  function on(e){const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
    if(a==='pback')el.hidden=true;
    else if(a==='pfo'){const k='moi_follow_'+me()+'_following';let f=get(k);f=f.includes(U)?f.filter(x=>x!==U):f.concat(U);try{SY()?SY().set(k,f):localStorage.setItem(k,JSON.stringify(f))}catch(x){}draw()}
    else if(a==='pms'){el.hidden=true;if(window.MOIVideo)MOIVideo.hide();if(window.openChat)openChat(U,info(U).name||'')}
    else if(a==='proom'){if(window.enterRoom)enterRoom(b.dataset.r)}
    else if(a==='pplay'){el.hidden=true;if(window.MOIVideo)MOIVideo.open(b.dataset.v)}
    else if(a==='pedit'){el.hidden=true;if(window.MOIVideo)MOIVideo.hide();if(window.showTab)showTab('me')}
  }
  window.MOIVProfile={open,close(){if(el)el.hidden=true}};
})();
