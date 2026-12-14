/* MOI ভিডিও পেজ (ডিজাইন) — ডেমো ডাটা; আসল ভিডিও আপলোডের পর Firestore থেকে আসবে */
(function(){
  const J=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}};
  const me=()=>{try{return (window.me&&window.me.uid)||J('moi_me',{}).uid||'me'}catch(e){return 'me'}};
  const DEMO=[
   {id:'d1',uid:'u_rima',name:'রিমা',cap:'আজকের সন্ধ্যাটা এমনই ছিল ✨ #সন্ধ্যা #বাংলাদেশ #মন_ভালো',likes:1284,cm:86,sh:41,bg:'linear-gradient(160deg,#ff9d3d,#ff5d8f 45%,#3b1d7a)'},
   {id:'d3',uid:'u_nila',name:'নীলা',cap:'বৃষ্টির দিনে চা আর গান ☔ #বৃষ্টি #চা #গান',likes:2410,cm:132,sh:90,bg:'linear-gradient(160deg,#5b8cff,#7b5cff 45%,#0d0a2b)'},
   {id:'d4',uid:'u_tamim',name:'তামিম',cap:'ফুটবল মাঠের সেরা মুহূর্ত ⚽ #ফুটবল #খেলা',likes:640,cm:22,sh:9,bg:'linear-gradient(160deg,#1fc35a,#0e7f6e 50%,#06151a)'},
   {id:'d2',uid:'u_sakib',name:'সাকিব',cap:'নতুন ট্রিক শিখলাম, দেখো কেমন হলো? #ট্রিক #মজা',likes:932,cm:54,sh:17,bg:'linear-gradient(160deg,#2fd3c1,#3b6bff 50%,#150a3a)'}
  ];
  const CM=[
   {n:'তানভীর',t:'দারুণ হয়েছে! 🔥',tm:'২ ঘ',l:12},
   {n:'নুসরাত',t:'কোথায় তুললেন ভিডিওটা?',tm:'১ ঘ',l:3,rp:[{n:'রিমা',t:'আমার বাসার ছাদে 😊',tm:'৪৫ মি',l:1}]},
   {n:'ফাহিম',t:'গানটার নাম কী?',tm:'৩০ মি',l:0}
  ];
  let MINE=[];
  const ALL=()=>MINE.concat(DEMO);
  async function loadMine(){try{const a=await MOIUpload.all();MINE.forEach(m=>m.src&&URL.revokeObjectURL(m.src));MINE=a.sort((x,y)=>y.ts-x.ts).map(r=>({id:r.id,uid:r.uid,name:r.name,cap:r.cap||'',likes:r.likes,cm:r.cmn,sh:r.sh,bg:'#120a2a',src:URL.createObjectURL(r.blob),photo:r.type==='photo',filter:r.filter,ov:r.ov,mine:1}))}catch(e){}}
  const ini=s=>(s||'?').trim()[0];
  const fmt=n=>n>=1e6?(n/1e6).toFixed(1)+'M':n>=1e3?(n/1e3).toFixed(1).replace('.0','')+'K':n;
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const tags=s=>esc(s).replace(/#[^\s#]+/g,m=>'<span class="tg">'+m+'</span>');
  const flw=()=>J('moi_follow_'+me()+'_following',{});
  const isF=u=>{const f=flw();return Array.isArray(f)?f.includes(u):!!f[u]};
  const setF=u=>{const f=flw();try{if(Array.isArray(f)){if(!f.includes(u))f.push(u)}else f[u]=Date.now();localStorage.setItem('moi_follow_'+me()+'_following',JSON.stringify(f))}catch(e){}};
  const liked=J('moi_vlikes',{});
  let root,cur=0,tab='fy';
  function toast(t){const d=document.createElement('div');d.className='vp-toast';d.textContent=t;root.appendChild(d);setTimeout(()=>d.remove(),1600)}
  function item(v){
    const f=isF(v.uid);
    return `<section class="vp-it" data-i="${v.id}"><div class="vp-bg" style="background:${v.bg}"></div>${v.src?(v.photo?`<img class="vp-ph" src="${v.src}" style="filter:${v.filter||''}">`:`<video src="${v.src}" loop playsinline autoplay muted style="filter:${v.filter||''}"></video>`):''}${(v.ov||[]).map(o=>`<div class="${esc(o.c)}" style="${esc(o.s)}">${esc(o.t)}</div>`).join('')}<div class="vp-sh"></div><div class="vp-play"><i class="fa-solid fa-play"></i></div>
    <div class="vp-rail">
      <div class="vp-av" data-a="prof"><div class="ph">${ini(v.name)}</div><span class="vp-fl ${f?'done':''}" ${v.mine?'hidden':''} data-a="fl"><i class="fa-solid fa-${f?'check':'plus'}"></i></span></div>
      <button class="vp-b ${liked[v.id]?'on':''}" data-a="lk"><span class="ic"><i class="fa-solid fa-heart"></i></span><b>${fmt(v.likes+(liked[v.id]?1:0))}</b></button>
      <button class="vp-b" data-a="cm"><span class="ic"><i class="fa-solid fa-comment-dots"></i></span><b>${fmt(v.cm)}</b></button>
      <button class="vp-b" data-a="sh"><span class="ic"><i class="fa-solid fa-paper-plane"></i></span><b>${fmt(v.sh)}</b></button>
      <button class="vp-disc" data-a="snd"><i>${ini(v.name)}</i></button>
    </div>
    <div class="vp-info"><div class="vp-nm" data-a="prof">@${esc(v.name)}</div><div class="vp-cap" data-a="cap">${tags(v.cap)}</div><div class="vp-snd"><i class="fa-solid fa-music"></i><span>${esc(v.name)} · মূল শব্দ</span></div></div>
    <div class="vp-pg"><i></i></div></section>`;
  }
  function build(){
    if(root)return;
    root=document.createElement('div');root.id='vpg';root.hidden=true;
    root.innerHTML=`<button class="vp-up" data-a="up"><i class="fa-solid fa-circle-plus"></i></button><div class="vp-top"><div class="vp-tabs"><button data-a="tab" data-t="fo">ফলোইং</button><button data-a="tab" data-t="fy" class="on">ফর ইউ</button><i></i></div></div><div class="vp-feed"></div><div class="vp-empty" hidden><div class="e1"><i class="fa-solid fa-user-plus"></i></div><b>কাউকে ফলো করা হয়নি</b><p>যাদের ফলো করবেন তাদের ভিডিও এখানে দেখা যাবে</p><button data-a="goFy">ফর ইউ দেখুন</button></div>
    <div class="vp-sp" id="vpSp" hidden></div><div class="vp-ov" id="vpCm" hidden><div class="vp-sheet"><div class="vp-sh-h"><span id="vpCmT"></span><button data-a="x"><i class="fa-solid fa-xmark"></i></button></div><div class="vp-cl" id="vpCl"></div><div class="vp-in"><input placeholder="মন্তব্য লিখুন…"><button><i class="fa-regular fa-face-smile"></i></button><button><i class="fa-regular fa-image"></i></button><button class="snd"><i class="fa-solid fa-arrow-up"></i></button></div></div></div>
    <div class="vp-ov" id="vpSh" hidden><div class="vp-sheet"><div class="vp-sh-h">এতে পাঠান<button data-a="x"><i class="fa-solid fa-xmark"></i></button></div><div class="sh-row" id="vpFr"></div><div class="sh-t">অন্যভাবে শেয়ার</div><div class="sh-row"><button class="sh-p act" data-a="story"><span class="ic"><i class="fa-solid fa-circle-plus"></i></span><span>আমার স্টোরি</span></button><button class="sh-p act" data-a="dl"><span class="ic"><i class="fa-solid fa-download"></i></span><span>ডাউনলোড</span></button><button class="sh-p act" data-a="link"><span class="ic"><i class="fa-solid fa-link"></i></span><span>লিংক</span></button><button class="sh-p act" data-a="rep"><span class="ic"><i class="fa-solid fa-flag"></i></span><span>রিপোর্ট</span></button></div></div></div>`;
    document.body.appendChild(root);
    root.addEventListener('click',onClick);render();
    let sx=0,sy=0;root.addEventListener('touchstart',e=>{sx=e.touches[0].clientX;sy=e.touches[0].clientY},{passive:true});
    root.addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;if(Math.abs(dx)>70&&Math.abs(dx)>Math.abs(dy)*1.6)setTab(dx<0?'fo':'fy')});
    const feed=root.querySelector('.vp-feed');
    feed.addEventListener('scroll',()=>{cur=Math.round(feed.scrollTop/feed.clientHeight)},{passive:true});
    let last=0;feed.addEventListener('click',e=>{if(e.target.closest('[data-a]'))return;const it=e.target.closest('.vp-it');const t=Date.now();
      if(t-last<300){heart(it,e);if(!liked[it.dataset.i])like(it)}else{const vd=it.querySelector('video');if(vd){vd.paused?vd.play():vd.pause();it.classList.toggle('pause',vd.paused)}}last=t});
  }
  function heart(it,e){const h=document.createElement('div');h.className='vp-heart';h.textContent='❤️';h.style.left=(e.clientX-45)+'px';h.style.top=(e.clientY-45)+'px';root.appendChild(h);setTimeout(()=>h.remove(),800)}
  function list(){return tab==='fo'?ALL().filter(v=>isF(v.uid)):ALL()}
  function render(){const f=root.querySelector('.vp-feed'),L=list();f.innerHTML=L.map(item).join('');f.scrollTop=0;cur=0;
    root.querySelector('.vp-empty').hidden=L.length>0;f.hidden=!L.length;
    root.querySelectorAll('.vp-tabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===tab));root.querySelector('.vp-tabs').dataset.t=tab}
  function setTab(t){if(t===tab)return;tab=t;render()}
  const V=id=>ALL().find(x=>x.id===id);
  function like(it){const v=V(it.dataset.i);liked[v.id]=!liked[v.id];try{localStorage.setItem('moi_vlikes',JSON.stringify(liked))}catch(e){}
    const b=it.querySelector('[data-a=lk]');b.classList.toggle('on',!!liked[v.id]);b.querySelector('b').textContent=fmt(v.likes+(liked[v.id]?1:0))}
  function friends(){ // বন্ধুতালিকা: চ্যাটের একই ডাটা
    let out=[];try{if(typeof myFriends!=='undefined'&&typeof allUsers!=='undefined')out=Object.keys(myFriends).map(u=>allUsers[u]&&{uid:u,name:allUsers[u].name}).filter(Boolean)}catch(e){}
    if(!out.length)out=[{uid:'f1',name:'তানভীর'},{uid:'f2',name:'নুসরাত'},{uid:'f3',name:'ফাহিম'},{uid:'f4',name:'সুমাইয়া'},{uid:'f5',name:'রাকিব'},{uid:'f6',name:'মিম'}];
    return out;
  }
  function onClick(e){
    const el=e.target.closest('[data-a]');if(!el)return;const a=el.dataset.a;const it=el.closest('.vp-it')||root.querySelectorAll('.vp-it')[cur];const v=it&&V(it.dataset.i);
    if(a==='prof'){if(v)MOIVProfile.open(v);return}
    if(a==='up'){MOIUpload.open();return}
    if(a==='tab')setTab(el.dataset.t);else if(a==='goFy')setTab('fy');
    if(!it||!v)return;
    if(a==='lk')like(it);
    else if(a==='fl'){setF(v.uid);el.classList.add('done');el.innerHTML='<i class="fa-solid fa-check"></i>';toast(v.name+' কে ফলো করা হয়েছে')}
    else if(a==='snd'){const same=DEMO.filter(x=>x.uid===v.uid||x.id===v.id);const sp=document.getElementById('vpSp');
      sp.innerHTML=`<div class="sp-h"><button data-a="spx"><i class="fa-solid fa-arrow-left"></i></button></div><div class="sp-c" style="background:${v.bg}"><i>${ini(v.name)}</i></div><h3>${esc(v.name)} এর শব্দ</h3><p>${same.length+3}টি ভিডিওতে ব্যবহার হয়েছে</p><div class="sp-g">${same.concat(DEMO.slice(0,5)).slice(0,6).map(x=>`<div style="background:${x.bg}"><span><i class="fa-solid fa-heart"></i> ${fmt(x.likes)}</span></div>`).join('')}</div><div class="sp-f"><button data-a="spuse"><i class="fa-solid fa-video"></i> এই শব্দে ভিডিও বানান</button></div>`;sp.hidden=false}
    else if(a==='spx'){document.getElementById('vpSp').hidden=true}
    else if(a==='spuse'){toast('আপলোডের কাজ পরে যোগ হবে')}
    else if(a==='cap')el.classList.toggle('open');
    else if(a==='cm'){document.getElementById('vpCmT').textContent=v.cm+'টি মন্তব্য';
      const row=(c,r)=>`<div class="cm ${r?'rp':''}"><div class="a">${ini(c.n)}</div><div class="b"><div class="n">${c.n} · ${c.tm}</div>${c.t}<div class="r"><span>উত্তর দিন</span></div></div><button class="lk"><i class="fa-regular fa-heart"></i>${c.l||''}</button></div>`;
      document.getElementById('vpCl').innerHTML=CM.map(c=>row(c)+(c.rp||[]).map(x=>row(x,1)).join('')).join('');document.getElementById('vpCm').hidden=false;document.body.classList.add('vp-sheet')}
    else if(a==='sh'){document.getElementById('vpFr').innerHTML=friends().map(f=>`<button class="sh-p" data-a="send" data-u="${f.uid}"><span class="ic">${ini(f.name)}</span><span>${esc(f.name)}</span></button>`).join('');document.getElementById('vpSh').hidden=false;document.body.classList.add('vp-sheet')}
    else if(a==='send'){el.classList.add('sent')}
    else if(a==='story'){toast('আপনার স্টোরিতে যোগ হয়েছে')}
    else if(a==='dl'){toast('ডাউনলোড শুরু হয়েছে')}
    else if(a==='link'){toast('লিংক কপি হয়েছে')}
    else if(a==='rep'){toast('রিপোর্ট পাঠানো হয়েছে')}
    else if(a==='x'){el.closest('.vp-ov').hidden=true;document.body.classList.remove('vp-sheet')}
  }
  window.MOIVideo={reload:async function(go){await loadMine();build();if(go){root.hidden=false;tab='fy'}render()},show(){build();root.hidden=false;loadMine().then(render)},hide(){if(root)root.hidden=true;document.body.classList.remove('vp-sheet')}};
})();
