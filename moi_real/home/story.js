/* MOI স্টোরি বানানো (প্রোফাইলের "+"): গ্যালারি-পেজ → এডিটর (৮টা টুল) → "আপনার Story" → আপলোড বার।
   upload.js-এর এডিটরের উপর বসে; সংরক্ষণ আগের মতোই Firestore stories/<uid> (৩ দিন)। */
(function(){
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const I=()=>MOIUpload._i, $=s=>document.querySelector('#upg '+s), $$=s=>[...document.querySelectorAll('#upg '+s)];
  const me=()=>window.user||window.me||{}, SY=()=>window.MOISync, FB=()=>window.MOIFB&&MOIFB.db;
  const arr=x=>Array.isArray(x)?x:(x&&typeof x==='object'?Object.keys(x):[]);
  const BN='০১২৩৪৫৬৭৮৯',bn=n=>String(n).replace(/\d/g,d=>BN[d]);
  const J=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}};
  const W=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
  const MUS=['শান্ত সকাল','ভালোবাসার সুর','বৃষ্টির দিন','পার্টি মুড','লো-ফাই চিল','ইসলামিক নাশিদ','দেশের গান','রোমান্টিক বিট','সকালের হাওয়া','রাতের আকাশ'];
  const BGS=['linear-gradient(160deg,#7b5cff,#3d8bff)','linear-gradient(160deg,#ff7a45,#ff3d5a)','linear-gradient(160deg,#00c2a8,#2fd17a)','linear-gradient(160deg,#ffb020,#ff6a00)','linear-gradient(160deg,#232526,#414345)'];
  const X={tsz:28};let MUL=false,PTAB='all',PALB='r',built=false,CR=null;
  function friends(){let ids=[];try{ids=arr(SY().get('moi_friends_'+me().uid,{}))}catch(e){}return ids.map(u=>{const x=(window.getUser&&getUser(u))||{};return{u,n:x.name||'ইউজার',p:x.photo||''}})}
  const av=f=>f.p?`<img src="${esc(f.p)}">`:esc((f.n||'?')[0]);

  /* ---------- HTML বসানো ---------- */
  function build(){
    if(built&&$('#uPick'))return;built=true;const R=document.getElementById('upg');
    R.insertAdjacentHTML('beforeend',`
    <section class="sc" id="uPick"><div class="pk-h"><button data-a="close"><i class="fa-solid fa-xmark"></i></button><b>Story-তে যোগ করুন</b><span></span></div>
      <div class="pk-t"><button data-a="pk_cam"><span class="ic"><i class="fa-solid fa-camera"></i></span><em>ক্যামেরা</em></button><button data-a="pk_txt"><span class="ic">Aa</span><em>পাঠ্য</em></button><button data-a="pk_arc"><span class="ic"><i class="fa-solid fa-box-archive"></i></span><em>আর্কাইভ করুন</em></button></div>
      <div class="pk-r"><button data-a="pk_alb" id="pkAlb">সাম্প্রতিক <i class="fa-solid fa-chevron-down"></i></button><button data-a="pk_mul" id="pkMul"><i class="ck"></i> একাধিক নির্বাচন করুন</button></div>
      <div class="pk-tabs"><button class="on" data-a="pk_tab" data-k="all">সব</button><button data-a="pk_tab" data-k="ph">ফটোগুলি</button><button data-a="pk_tab" data-k="vd">ভিডিও</button></div>
      <div class="pk-g" id="pkG"></div><input type="file" id="pkFile" accept="image/*" hidden></section>
    <section class="sc" id="uCrop"><div class="cr-top"><button data-a="cr_reset"><i class="fa-solid fa-rotate-left"></i></button><span></span><button data-a="cr_flip"><i class="fa-solid fa-left-right"></i></button><button data-a="cr_rot"><i class="fa-solid fa-rotate-right"></i></button></div>
      <div class="cr-st"><div class="cr-fr" id="crFr"><img id="crImg" alt=""></div></div>
      <div class="cr-rt"><button data-a="cr_r" data-r="orig" class="on"><i class="fa-regular fa-image"></i>মূল</button><button data-a="cr_r" data-r="free"><i class="fa-solid fa-expand"></i>Freeform</button><button data-a="cr_r" data-r="3:4"><i class="fa-regular fa-square" style="transform:scaleX(.8)"></i>3:4</button><button data-a="cr_r" data-r="9:16"><i class="fa-regular fa-square" style="transform:scaleX(.6)"></i>9:16</button><button data-a="cr_r" data-r="1:1"><i class="fa-regular fa-square"></i>1:1</button></div>
      <div class="cr-bt"><button data-a="cr_x">বাতিল করুন</button><button data-a="cr_ok">সংরক্ষণ করুন</button></div></section>`);
    $('#uEd').insertAdjacentHTML('beforeend',`<div class="u-chip" id="stMus" hidden style="position:absolute;top:calc(20px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);z-index:7"></div>
      <div class="u-side2" id="uSide2"><button data-a="s_set"><em>সেটিংস</em><i class="fa-solid fa-gear"></i></button><button data-a="s_txt"><em>পাঠ্য</em><b>Aa</b></button><button data-a="s_stk"><em>স্টিকার</em><i class="fa-regular fa-face-smile"></i></button><button data-a="s_mus"><em>শব্দসমূহ</em><i class="fa-solid fa-music"></i><u></u></button><button data-a="s_flt"><em>ফিল্টার</em><i class="fa-solid fa-wand-magic-sparkles"></i></button><button class="mr" data-a="s_crp"><em>ক্রপ করুন</em><i class="fa-solid fa-crop-simple"></i></button><button class="mr" data-a="s_tpl"><em>টেমপ্লেট</em><i class="fa-regular fa-rectangle-list"></i></button><button class="mr" data-a="s_shr"><em>শেয়ার করুন</em><i class="fa-solid fa-share"></i></button><button data-a="s_chev"><i class="fa-solid fa-chevron-down"></i></button></div>
      <div class="u-fnm" id="uFnm" hidden></div>`);
    $('#uTx').insertAdjacentHTML('beforeend',`<input type="range" id="uTxSz" min="16" max="56" value="28" class="tx-sz"><button class="tx-men" data-a="s_tmen"><b>@</b> উল্লেখ</button>`);
    $('#uTxSz').addEventListener('input',e=>{X.tsz=+e.target.value;const i=$('#uTxIn');if(i)i.style.fontSize=X.tsz+'px'});
    $('#pkFile').addEventListener('change',pkPicked);
    R.addEventListener('click',onClick);
  }
  X.tsz=28;

  /* ---------- গ্যালারি-পেজ ---------- */
  function pick(){build();I().go('uPick');I().S=null;pkDraw()}
  X.pick=pick;
  function recents(){return J('moi_st_recent_'+me().uid,[])}
  function archive(){return J('moi_st_arch_'+me().uid,[])}
  function pkDraw(){
    const L=PALB==='a'?archive():recents();
    $('#pkAlb').firstChild.textContent=(PALB==='a'?'আর্কাইভ ':'সাম্প্রতিক ');
    $('#pkMul').classList.toggle('on',MUL);
    $$('.pk-tabs button').forEach(b=>b.classList.toggle('on',b.dataset.k===PTAB));
    const g=$('#pkG');
    if(PTAB==='vd'){g.innerHTML='<div class="pk-no"><i class="fa-solid fa-film"></i><p>স্টোরিতে এখন শুধু ছবি দেওয়া যায়</p></div>';return}
    g.innerHTML=`<button class="pk-c cam" data-a="pk_cam"><i class="fa-solid fa-camera"></i></button><button class="pk-c gal" data-a="pk_gal"><i class="fa-regular fa-images"></i><span>গ্যালারি থেকে বাছুন</span></button>`+L.map((d,i)=>`<button class="pk-c" data-a="pk_use" data-i="${i}" style="background-image:url(${d})"></button>`).join('');
  }
  function remember(dataUrl){
    const im=new Image();im.onload=()=>{const c=document.createElement('canvas'),k=Math.min(1,480/Math.max(im.width,im.height));c.width=im.width*k;c.height=im.height*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);
      const d=c.toDataURL('image/jpeg',.55);let L=recents().filter(x=>x!==d);L.unshift(d);W('moi_st_recent_'+me().uid,L.slice(0,8))};im.src=dataUrl;
  }
  function pkPicked(e){
    const fs=[...e.target.files];e.target.value='';if(!fs.length)return;
    const rd=f=>new Promise(r=>{const x=new FileReader();x.onload=()=>r(x.result);x.readAsDataURL(f)});
    if(MUL&&fs.length>1){batch(fs,rd);return}
    I().load(fs[0]);rd(fs[0]).then(remember);
  }
  async function batch(fs,rd){
    const out=[];for(const f of fs){const d=await rd(f);remember(d);out.push(d)}
    I().closeSh();I().close();await publishMany(out.map(u=>({url:u})));
  }
  function textStory(){
    const c=document.createElement('canvas');c.width=540;c.height=960;const g=c.getContext('2d'),k=Math.floor(Math.random()*BGS.length);
    const A=[['#7b5cff','#3d8bff'],['#ff7a45','#ff3d5a'],['#00c2a8','#2fd17a'],['#ffb020','#ff6a00'],['#232526','#414345']][k],gr=g.createLinearGradient(0,0,540,960);gr.addColorStop(0,A[0]);gr.addColorStop(1,A[1]);g.fillStyle=gr;g.fillRect(0,0,540,960);
    c.toBlob(b=>{I().load(b);setTimeout(()=>I().openTx(),300)},'image/jpeg',.9);
  }
  function archSheet(){
    const L=archive();
    I().sheet('আর্কাইভ',L.length?`<div class="pk-ag">${L.map((d,i)=>`<button data-a="pk_use" data-i="${i}" data-arc="1" style="background-image:url(${d})"></button>`).join('')}</div>`:'<div class="pk-no"><i class="fa-solid fa-box-archive"></i><p>আর্কাইভে এখনো কিছু নেই।<br>পোস্ট করা স্টোরি এখানে জমা হবে।</p></div>');
  }
  function albSheet(){
    I().sheet('অ্যালবাম',`<div class="u-card"><div class="u-row ${PALB==='r'?'on':''}" data-a="pk_alb2" data-k="r"><i class="fa-regular fa-clock l"></i><span class="t">সাম্প্রতিক<small>সম্প্রতি বাছা ছবি</small></span><span class="u-rd"></span></div><div class="u-row ${PALB==='a'?'on':''}" data-a="pk_alb2" data-k="a"><i class="fa-solid fa-box-archive l"></i><span class="t">আর্কাইভ<small>আগের পোস্ট করা স্টোরি</small></span><span class="u-rd"></span></div></div>`);
  }

  /* ---------- সেটিংস ---------- */
  X.settings=function(){
    const S=I().S;S.aud=S.aud||'all';if(S.reuse==null)S.reuse=true;
    const row=(k,l,sub,ic)=>`<div class="u-row ${S.aud===k?'on':''}" data-a="s_aud" data-k="${k}"><i class="fa-solid ${ic} l"></i><span class="t">${l}${sub?`<small>${sub}</small>`:''}</span><span class="u-rd"></span></div>`;
    I().sheet('সেটিংস',`<div class="u-lb">কারা এই পোস্টটি দেখতে পারেন</div><div class="u-card">${row('all','সবাই','','fa-lock-open')}${row('contacts','বন্ধুরা',`আপনিও অনুসরণ করেন এমন অনুসরণকারী · ${bn(friends().length)} জন বন্ধু`,'fa-user-group')}${row('only','শুধুমাত্র আপনি','','fa-lock')}</div>
      <div class="u-lb">ভিডিও গোপনীয়তা</div><div class="u-card"><div class="u-row" data-a="s_reuse"><i class="fa-solid fa-clone l"></i><span class="t">কন্টেন্ট পুনরায় ব্যবহার করার অনুমতি দিন<small>অন্যরা আপনার স্টোরি থেকে নিজের স্টোরি/স্টিকার বানাতে পারবে</small></span><span class="u-sw ${S.reuse?'on':''}"></span></div></div>
      <div class="u-card"><div class="u-row" data-a="s_adv"><span class="t">উন্নত সেটিংস</span><i class="fa-solid fa-chevron-right" style="opacity:.4"></i></div></div>`);
  };

  /* ---------- শেয়ার ---------- */
  X.share=function(){
    const fr=friends();
    I().sheet('শেয়ার করুন',`<div class="u-card"><div class="u-row" data-a="s_dl"><i class="fa-solid fa-download l"></i><span class="t">ডাউনলোড করুন<small>এডিট করা ছবি আপনার ফোনে নামবে</small></span></div></div><div class="u-card">${fr.length?fr.map(f=>`<div class="u-pf"><div class="a">${av(f)}</div><b>${esc(f.n)}</b><button data-a="s_send" data-u="${esc(f.u)}" data-n="${esc(f.n)}">পাঠান</button></div>`).join(''):'<div style="padding:16px;opacity:.6;font-size:14px">বন্ধু যোগ করলে এখানে দেখা যাবে</div>'}</div>`);
  };

  /* ---------- ফিল্টার ---------- */
  let fcat='জনপ্রিয়';
  X.filters=function(cat){
    fcat=cat||fcat;const S=I().S,F=I().FILTERS;
    I().sheet('',`<div class="fl-cat"><span style="opacity:.6">⃠</span>${Object.keys(F).map(c=>`<span data-a="fcat" data-c="${c}" class="${c===fcat?'on':''}">${c}</span>`).join('')}</div>
    ${S.filter?`<div class="fl-int"><input type="range" id="fInt" min="0" max="100" value="${Math.round((S.fi==null?1:S.fi)*100)}"></div>`:''}
    <div class="fl-l"><div data-a="s_fl" data-f="" class="${!S.filter?'on':''}"><i style="background:#2a1d52;display:grid;place-items:center;font-size:26px">🚫</i>কোনোটি নয়</div>${F[fcat].map(f=>`<div data-a="s_fl" data-f="${f[1]}" data-n="${f[0]}" class="${S.filter===f[1]?'on':''}"><i style="background-image:url(${S.url});background-size:cover;filter:${f[1]};overflow:hidden"></i>${f[0]}</div>`).join('')}</div>`,1);
    const r=document.getElementById('fInt');if(r)r.oninput=e=>{S.fi=e.target.value/100;I().applyF()};
  };
  function fname(t){const n=document.getElementById('uFnm');n.textContent=t;n.hidden=false;n.classList.remove('go');void n.offsetWidth;n.classList.add('go');clearTimeout(fname.t);fname.t=setTimeout(()=>n.hidden=true,1200)}

  /* ---------- স্টিকার ---------- */
  let stab='s';
  X.stickers=function(t,q){
    stab=t||stab;q=(q||'').trim();
    const ch=[['🕒 '+new Date().toLocaleTimeString('bn-BD',{hour:'2-digit',minute:'2-digit'}),'🕒 সময়'],['📍 অবস্থান','📍 অবস্থান'],['@ উল্লেখ','@ উল্লেখ করুন'],['# হ্যাশট্যাগ','#হ্যাশট্যাগ'],['📊 পোল','📊 পোল']].filter(c=>!q||c[1].includes(q));
    const rec=J('moi_st_emrec',[]);const EM=I().EM;
    const body=stab==='r'?(rec.length?`<div class="sk-g">${rec.map(e=>`<span data-a="s_em" data-e="${e}">${e}</span>`).join('')}</div>`:'<div class="pk-no"><p>সম্প্রতি ব্যবহার করা কিছু নেই</p></div>'):stab==='e'?`<div class="sk-g">${EM.map(e=>`<span data-a="s_em" data-e="${e}">${e}</span>`).join('')}</div>`:`<div class="sk-t">সুপারিশকৃত</div><div class="sk-ch">${ch.map(c=>`<button data-a="s_sk" data-t="${esc(c[0])}">${c[1]}</button>`).join('')}</div>`;
    I().sheet('',`<div class="sk-s"><i class="fa-solid fa-magnifying-glass"></i><input id="skQ" placeholder="স্টিকার অনুসন্ধান করুন" value="${esc(q)}"></div><div class="sk-tabs"><button data-a="s_stab" data-t="r" class="${stab==='r'?'on':''}"><i class="fa-regular fa-star"></i></button><button data-a="s_stab" data-t="s" class="${stab==='s'?'on':''}"><i class="fa-regular fa-note-sticky"></i></button><button data-a="s_stab" data-t="e" class="${stab==='e'?'on':''}"><i class="fa-regular fa-face-smile"></i></button></div>${body}`,0);
    const i=document.getElementById('skQ');if(i)i.oninput=e=>{const v=e.target.value;X.stickers(stab,v);const n=document.getElementById('skQ');n.focus();n.setSelectionRange(v.length,v.length)};
  };

  /* ---------- শব্দ ---------- */
  let mtab='f',mq='';
  function musSheet(){
    const fav=J('moi_st_musfav',[]),rec=J('moi_st_musrec',[]),S=I().S;
    let L=mtab==='b'?fav:mtab==='r'?rec:mtab==='y'?MUS.slice().reverse():MUS;
    if(mq)L=L.filter(x=>x.includes(mq));
    I().sheet('',`<div class="ms-t"><button data-a="s_mtab" data-t="f" class="${mtab==='f'?'on':''}">বিখ্যাত</button><button data-a="s_mtab" data-t="y" class="${mtab==='y'?'on':''}">আপনার জন্য</button><button data-a="s_mtab" data-t="b" class="${mtab==='b'?'on':''}">পছন্দসই</button><button data-a="s_mtab" data-t="r" class="${mtab==='r'?'on':''}">সাম্প্রতিক</button><button data-a="s_msr"><i class="fa-solid fa-magnifying-glass"></i></button></div>
    <div class="ms-s" id="msS" ${mq?'':'hidden'}><input id="msQ" placeholder="শব্দ খুঁজুন" value="${esc(mq)}"></div>
    <div class="ms-l">${L.length?L.map((m,i)=>`<div class="ms-r ${S.music===m?'on':''}" data-a="s_msel" data-m="${esc(m)}"><div class="cv" style="background:${BGS[MUS.indexOf(m)%BGS.length]}">♪</div><div class="tx"><b>${esc(m)}</b><small>MOI লাইব্রেরি · ০০:${String(15+MUS.indexOf(m)*3).padStart(2,'0')}</small></div><button data-a="s_mtrim"><i class="fa-solid fa-scissors"></i></button><button data-a="s_mfav" data-m="${esc(m)}" class="${fav.includes(m)?'on':''}"><i class="fa-${fav.includes(m)?'solid':'regular'} fa-bookmark"></i></button></div>`).join(''):'<div class="pk-no"><p>এখানে কিছু নেই</p></div>'}</div>
    <div class="ms-b"><button data-a="s_mnone"><i class="fa-solid fa-music"></i><span>শব্দ</span></button><label><i class="fa-solid fa-volume-high"></i><span>ভলিউম</span><input type="range" min="0" max="100" value="${S.vol==null?60:S.vol}" id="msV"></label></div>`);
    const q=document.getElementById('msQ');if(q)q.oninput=e=>{mq=e.target.value.trim();const p=e.target.selectionStart;musSheet();const n=document.getElementById('msQ');n.focus();n.setSelectionRange(p,p)};
    const v=document.getElementById('msV');if(v)v.oninput=e=>{S.vol=+e.target.value};
  }
  function setMus(m){
    const S=I().S;S.music=m||'';const c=document.getElementById('stMus');c.hidden=!m;c.textContent='♪ '+m;
    const u=$('#uSide2 [data-a=s_mus] u');if(u)u.style.display=m?'block':'none';
    if(m){let r=J('moi_st_musrec',[]).filter(x=>x!==m);r.unshift(m);W('moi_st_musrec',r.slice(0,8))}
  }

  /* ---------- ক্রপ ---------- */
  function crOpen(){
    const S=I().S;CR={rot:0,flip:1,r:'orig',src:S.url};
    $('#crImg').src=S.url;$$('.cr-rt button').forEach(b=>b.classList.toggle('on',b.dataset.r==='orig'));crView();I().go('uCrop');
  }
  function crView(){
    const im=$('#crImg'),fr=$('#crFr'),R={orig:'',free:'',  '3:4':'3/4','9:16':'9/16','1:1':'1/1'}[CR.r];
    fr.style.aspectRatio=R||'';fr.style.width=R?(CR.r==='1:1'?'78%':CR.r==='3:4'?'70%':'54%'):'72%';
    const rot=CR.rot%180!==0;
    if(rot){const w=fr.clientWidth,h=fr.clientHeight;im.style.width=h+'px';im.style.height=w+'px'}else{im.style.width='100%';im.style.height='100%'}
    im.style.flex='none';im.style.transform=`rotate(${CR.rot}deg) scaleX(${CR.flip})`;
    fr.classList.toggle('free',CR.r==='free');if(rot){const w=fr.clientWidth,h=fr.clientHeight;im.style.width=h+'px';im.style.height=w+'px'}
  }
  function crSave(){
    const S=I().S,im=new Image();
    im.onload=()=>{
      const rot=CR.rot%180!==0,w0=rot?im.height:im.width,h0=rot?im.width:im.height;
      const c=document.createElement('canvas');c.width=w0;c.height=h0;const g=c.getContext('2d');
      g.translate(w0/2,h0/2);g.rotate(CR.rot*Math.PI/180);g.scale(CR.flip,1);g.drawImage(im,-im.width/2,-im.height/2);
      let cw=w0,ch=h0;const rt={'3:4':3/4,'9:16':9/16,'1:1':1}[CR.r];
      if(rt){if(w0/h0>rt)cw=h0*rt;else ch=w0/rt}
      const o=document.createElement('canvas');o.width=cw;o.height=ch;o.getContext('2d').drawImage(c,(w0-cw)/2,(h0-ch)/2,cw,ch,0,0,cw,ch);
      o.toBlob(b=>{S.url=URL.createObjectURL(b);S.blob=b;const pv=$('#uEd .upv');pv.innerHTML=`<img src="${S.url}">`;I().applyF();I().go('uEd')},'image/jpeg',.92);
    };im.src=CR.src;
  }

  /* ---------- ছবি বানানো (ফিল্টার+লেখা সহ) ---------- */
  function flatten(url,S,withOv){
    return new Promise(res=>{
      const Wd=540,H=960,c=document.createElement('canvas');c.width=Wd;c.height=H;const g=c.getContext('2d');
      const im=new Image();im.onload=()=>{
        const z=Math.max(Wd/im.width,H/im.height),w=im.width*z,h=im.height*z,x=(Wd-w)/2,y=(H-h)/2;
        g.drawImage(im,x,y,w,h);
        if(S&&S.filter){try{g.save();g.globalAlpha=S.fi==null?1:S.fi;g.filter=S.filter;g.drawImage(im,x,y,w,h);g.restore()}catch(e){}}
        if(withOv){const pr=$('#uEd').getBoundingClientRect();
          S.ov.filter(d=>d.isConnected).forEach(d=>{
            const r=d.getBoundingClientRect(),cs=getComputedStyle(d),k=Wd/pr.width,rx=(r.left-pr.left)*k,ry=(r.top-pr.top)*(H/pr.height),rw=r.width*k,rh=r.height*(H/pr.height);
            if(cs.backgroundColor&&!/rgba\(0, 0, 0, 0\)/.test(cs.backgroundColor)){g.fillStyle=cs.backgroundColor;g.beginPath();g.roundRect?g.roundRect(rx,ry,rw,rh,12*k):g.rect(rx,ry,rw,rh);g.fill()}
            g.font=`${cs.fontWeight} ${parseFloat(cs.fontSize)*k}px sans-serif`;g.fillStyle=cs.color;g.textAlign='center';g.textBaseline='middle';
            if(cs.textShadow&&cs.textShadow!=='none'){g.shadowColor='rgba(0,0,0,.6)';g.shadowBlur=6}
            g.fillText(d.textContent,rx+rw/2,ry+rh/2);g.shadowBlur=0});}
        let q=.85,d=c.toDataURL('image/jpeg',q);while(d.length>135000&&q>.3){q-=.1;d=c.toDataURL('image/jpeg',q)}res(d)};
      im.onerror=()=>res(null);im.src=url;
    });
  }

  /* ---------- আপলোড বার ---------- */
  function bar(p,done,fail){
    let b=document.getElementById('stProg');if(!b){b=document.createElement('div');b.id='stProg';document.body.appendChild(b)}
    b.className=done?'ok':fail?'bad':'';b.innerHTML=done?'✔ আপনার Story আপলোড করা হয়েছে!':fail?'Story আপলোড করা যায়নি':`<span>${bn(p)}% আপলোড হচ্ছে…</span><em class="pb" style="width:${p}%"></em>`;
    clearTimeout(bar.t);if(done||fail)bar.t=setTimeout(()=>b.remove(),2600);
  }
  async function save(items){
    const u=me(),db=FB();if(!u.uid||!db)throw 0;const now=Date.now();
    const ref=db.collection('stories').doc(u.uid);bar(55);
    const old=await ref.get();bar(75);
    const cur=((old.exists&&old.data().items)||[]).filter(x=>x.exp>now);
    items.forEach((it,i)=>cur.push(Object.assign({id:'s'+(now+i).toString(36),t:now+i,exp:now+3*864e5,type:'photo',music:'',aud:'all',pick:[]},it)));
    await ref.set({items:cur.slice(-6),updated:now});bar(99);
  }
  function archiveAdd(d){
    const im=new Image();im.onload=()=>{const c=document.createElement('canvas'),k=Math.min(1,360/im.width);c.width=im.width*k;c.height=im.height*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);
      const a=archive();a.unshift(c.toDataURL('image/jpeg',.5));W('moi_st_arch_'+me().uid,a.slice(0,10))};im.src=d;
  }
  X.publish=async function(){
    const S=I().S,b=$('.u-story');if(b)b.disabled=true;
    I().close();if(b)b.disabled=false;bar(10);
    try{const d=await flatten(S.url,S,true);if(!d)throw 0;bar(30);
      await save([{img:d,aud:S.aud||'all',music:S.music||'',reuse:S.reuse!==false}]);
      archiveAdd(d);bar(100,1);done();
    }catch(e){bar(0,0,1)}
  };
  async function publishMany(L){
    bar(5);try{const out=[];for(let i=0;i<L.length;i++){const d=await flatten(L[i].url,{},false);if(d)out.push({img:d});bar(5+Math.round((i+1)/L.length*25))}
      await save(out);out.forEach(o=>archiveAdd(o.img));bar(100,1);done()}catch(e){bar(0,0,1)}
  }
  function done(){try{if(window.MOIVProfile&&MOIVProfile.storyDone)MOIVProfile.storyDone(true);if(window.Story&&Story.load)Story.load(true)}catch(e){}}

  /* ---------- বন্ধু বাছা (উল্লেখ) ---------- */
  function mentionSheet(cb,title){
    const fr=friends(),sel=new Set();
    I().sheet(title||'উল্লেখ',`<div class="mn-s"><i class="fa-solid fa-magnifying-glass"></i><input id="mnQ" placeholder="অনুসন্ধান করুন"></div><div class="mn-l" id="mnL"></div><button class="mn-ok" id="mnOk" disabled>উল্লেখ করুন</button>`);
    const draw=()=>{const q=(document.getElementById('mnQ').value||'').toLowerCase();document.getElementById('mnL').innerHTML=fr.filter(f=>!q||f.n.toLowerCase().includes(q)).map(f=>`<div class="mn-r" data-u="${esc(f.u)}"><div class="a">${av(f)}</div><b>${esc(f.n)}</b><span class="rd ${sel.has(f.u)?'on':''}"></span></div>`).join('')||'<div class="pk-no"><p>কেউ নেই</p></div>';
      const ok=document.getElementById('mnOk');ok.disabled=!sel.size;ok.textContent=sel.size?`উল্লেখ করুন (${bn(sel.size)} জন)`:'উল্লেখ করুন'};
    document.getElementById('mnQ').oninput=draw;
    document.getElementById('mnL').onclick=e=>{const r=e.target.closest('.mn-r');if(!r)return;const u=r.dataset.u;sel.has(u)?sel.delete(u):sel.add(u);draw()};
    document.getElementById('mnOk').onclick=()=>{cb(fr.filter(f=>sel.has(f.u)));I().closeSh()};draw();
  }
  X.mentionSheet=mentionSheet;X.friends=friends;

  /* ---------- ক্লিক ---------- */
  function onClick(e){
    const el=e.target.closest('[data-a]');if(!el)return;const a=el.dataset.a;if(!/^(pk_|s_|cr_|fcat)/.test(a))return;const i=I();
    if(a==='pk_cam'){i.go('uCam');i.startCam();$$('.u-modes button').forEach(b=>b.classList.toggle('on',b.dataset.m==='0'))}
    else if(a==='pk_gal'){const f=document.getElementById('pkFile');f.multiple=MUL;f.click()}
    else if(a==='pk_txt')textStory();
    else if(a==='pk_arc')archSheet();
    else if(a==='pk_alb')albSheet();
    else if(a==='pk_alb2'){PALB=el.dataset.k;i.closeSh();pkDraw()}
    else if(a==='pk_mul'){MUL=!MUL;pkDraw()}
    else if(a==='pk_tab'){PTAB=el.dataset.k;pkDraw()}
    else if(a==='pk_use'){const L=el.dataset.arc||PALB==='a'?archive():recents();const d=L[+el.dataset.i];if(d){i.closeSh();fetch(d).then(r=>r.blob()).then(b=>i.load(b))}}
    else if(a==='s_set')i.S&&X.settings();
    else if(a==='s_aud'){i.S.aud=el.dataset.k;X.settings()}
    else if(a==='s_reuse'){i.S.reuse=!i.S.reuse;el.querySelector('.u-sw').classList.toggle('on',i.S.reuse)}
    else if(a==='s_adv')i.toast('উন্নত সেটিংস শীঘ্রই আসছে');
    else if(a==='s_txt')i.openTx();
    else if(a==='s_stk')X.stickers();
    else if(a==='s_stab')X.stickers(el.dataset.t);
    else if(a==='s_sk'){i.closeSh();i.addOv(el.dataset.t,'chip')}
    else if(a==='s_em'){const e2=el.dataset.e;let r=J('moi_st_emrec',[]).filter(x=>x!==e2);r.unshift(e2);W('moi_st_emrec',r.slice(0,16));i.closeSh();i.addOv(e2,'emoji')}
    else if(a==='s_mus'){musSheet()}
    else if(a==='s_mtab'){mtab=el.dataset.t;musSheet()}
    else if(a==='s_msr'){const s=document.getElementById('msS');s.hidden=!s.hidden;if(!s.hidden)document.getElementById('msQ').focus()}
    else if(a==='s_msel'){if(e.target.closest('[data-a=s_mfav],[data-a=s_mtrim]'))return;setMus(el.dataset.m);i.closeSh()}
    else if(a==='s_mfav'){let f=J('moi_st_musfav',[]);f=f.includes(el.dataset.m)?f.filter(x=>x!==el.dataset.m):f.concat(el.dataset.m);W('moi_st_musfav',f);musSheet()}
    else if(a==='s_mtrim')i.toast('কাটার সুবিধা শীঘ্রই আসছে');
    else if(a==='s_mnone'){setMus('');musSheet()}
    else if(a==='s_flt')X.filters();
    else if(a==='fcat')X.filters(el.dataset.c);
    else if(a==='s_fl'){const S=i.S;S.filter=el.dataset.f;if(S.fi==null)S.fi=1;i.applyF();X.filters();if(el.dataset.n)fname(el.dataset.n)}
    else if(a==='s_crp')crOpen();
    else if(a==='cr_rot'){CR.rot=(CR.rot+90)%360;crView()}
    else if(a==='cr_flip'){CR.flip*=-1;crView()}
    else if(a==='cr_reset'){CR.rot=0;CR.flip=1;CR.r='orig';$$('.cr-rt button').forEach(b=>b.classList.toggle('on',b.dataset.r==='orig'));crView()}
    else if(a==='cr_r'){CR.r=el.dataset.r;$$('.cr-rt button').forEach(b=>b.classList.toggle('on',b===el));crView()}
    else if(a==='cr_x')i.go('uEd');
    else if(a==='cr_ok')crSave();
    else if(a==='s_tpl')i.toast('টেমপ্লেট শীঘ্রই আসছে');
    else if(a==='s_shr')X.share();
    else if(a==='s_dl')flatten(i.S.url,i.S,true).then(d=>{if(!d)return;const x=document.createElement('a');x.href=d;x.download='moi-story.jpg';document.body.appendChild(x);x.click();x.remove();i.toast('ডাউনলোড শুরু হয়েছে')});
    else if(a==='s_send'){const u=el.dataset.u;el.textContent='পাঠানো হচ্ছে…';flatten(i.S.url,i.S,true).then(d=>{try{localStorage.setItem('moi_pending_share',JSON.stringify({to:u,kind:'img',data:d,ts:Date.now()}))}catch(x){}el.textContent='পাঠানো হয়েছে';el.classList.add('d');i.toast('চ্যাটে পাঠানো হচ্ছে…');i.closeSh();i.close();if(window.openChat)openChat(u,el.dataset.n)})}
    else if(a==='s_chev'){$('#uSide2').classList.toggle('exp');el.querySelector('i').className='fa-solid fa-chevron-'+($('#uSide2').classList.contains('exp')?'up':'down')}
    else if(a==='s_tmen'){mentionSheet(L=>{const t=$('#uTxIn');t.value+=(t.value&&!/\s$/.test(t.value)?' ':'')+L.map(f=>'@'+f.n.replace(/\s+/g,'_')).join(' ')+' ';},'উল্লেখ')}
  }
  X.flatten=flatten;window.MOIStoryX=X;
})();
