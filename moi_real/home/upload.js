/* MOI ভিডিও আপলোড: ক্যামেরা → এডিটর → পোস্ট। ভিডিও এখন এই ফোনেই (IndexedDB) জমা হয়; সার্ভার স্টোরেজ পরে। */
(function(){
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const FILTERS={'জনপ্রিয়':[['বিশুদ্ধ','contrast(1.05) saturate(1.1)'],['কোয়ালিটি','contrast(1.15) brightness(1.05)'],['সূর্যোদয়','sepia(.35) saturate(1.4) hue-rotate(-12deg)'],['বুকস্টোর','sepia(.6) contrast(.95)']],
    'পোর্ট্রেট':[['নরম','brightness(1.08) contrast(.92) saturate(1.05)'],['গোলাপি','sepia(.2) saturate(1.5) hue-rotate(-20deg)'],['উজ্জ্বল','brightness(1.2)']],
    'ল্যান্ডস্কেপ':[['সবুজ','saturate(1.5) hue-rotate(10deg)'],['আকাশ','saturate(1.3) hue-rotate(-8deg) contrast(1.1)'],['ঠান্ডা','hue-rotate(15deg) saturate(1.1)']],
    'খাবার':[['গরম','sepia(.3) saturate(1.6)'],['তাজা','saturate(1.4) brightness(1.08)']]};
  const EM='😀 😂 😍 🥰 😎 🤩 😭 😡 👍 👏 🙏 🔥 ❤️ 💖 ✨ 🎉 🌹 👑 💎 🎵 ⭐ 🌙 ☀️ 🌈 🦋 💪 🤝 😘'.split(' ');
  const COL=['#ffffff','#ffd54a','#ff5d8f','#2fd3c1','#7bb0ff','#111111'];
  const FONTS=[['Classic',"700 30px 'Hind Siliguri'",''],['Elegance',"500 30px Georgia,serif",''],['Neon',"700 30px 'Hind Siliguri'",'0 0 8px currentColor,0 0 18px currentColor'],['Retro',"italic 800 30px 'Hind Siliguri'",'3px 3px 0 rgba(0,0,0,.6)']];
  let R,S,stream,rec,chunks,facing='user',mode=15,tmr,t0,cam;
  // ---- IndexedDB ----
  const DB=()=>new Promise((ok,no)=>{const q=indexedDB.open('moi_vid',1);q.onupgradeneeded=()=>q.result.createObjectStore('v',{keyPath:'id'});q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});
  async function dbPut(o){const d=await DB();return new Promise((ok,no)=>{const t=d.transaction('v','readwrite');t.objectStore('v').put(o);t.oncomplete=ok;t.onerror=()=>no(t.error)})}
  async function dbAll(){try{const d=await DB();return await new Promise(ok=>{const q=d.transaction('v').objectStore('v').getAll();q.onsuccess=()=>ok(q.result||[]);q.onerror=()=>ok([])})}catch(e){return[]}}
  function toast(t){const d=document.createElement('div');d.className='u-toast';d.textContent=t;R.appendChild(d);setTimeout(()=>d.remove(),1700)}
  const $=s=>R.querySelector(s);
  let STORY=false;
  function build(){
    if(R)return;
    R=document.createElement('div');R.id='upg';R.hidden=true;
    R.innerHTML=`
    <section class="sc" id="uCam"><video autoplay playsinline muted></video><div class="u-nocam"><i class="fa-solid fa-video-slash" style="font-size:34px"></i><span>ক্যামেরা চালু করা যায়নি।<br>নিচের গ্যালারি বাটন দিয়ে ভিডিও বা ছবি বাছুন।</span></div><div class="u-pg"></div>
      <div class="u-top"><button class="u-ib" data-a="close"><i class="fa-solid fa-xmark"></i></button><div class="u-chip" id="uSnd" hidden></div><span style="width:42px"></span></div>
      <div class="u-side"><button class="u-ib" data-a="flip"><i class="fa-solid fa-camera-rotate"></i></button></div>
      <div class="u-bot"><div class="u-modes"><button data-m="60">৬০ সে</button><button data-m="15" class="on">১৫ সে</button><button data-m="0">ছবি</button></div>
        <div class="u-rec"><button class="u-gal" data-a="gal"><i class="fa-regular fa-images"></i></button><button class="u-shut" data-a="shut"><i></i></button><span class="u-tm">০:০০</span></div></div>
      <input type="file" id="uFile" accept="video/*,image/*" hidden></section>
    <section class="sc" id="uEd"><div class="upv"></div><div class="st"></div>
      <div class="u-top"><button class="u-ib" data-a="back"><i class="fa-solid fa-chevron-left"></i></button><span style="width:42px"></span></div>
      <div class="u-side" style="top:calc(14px + env(safe-area-inset-top,0px))"><button class="u-ib" data-a="set"><i class="fa-solid fa-gear"></i></button><button class="u-ib" data-a="shr"><i class="fa-solid fa-share"></i></button><button class="u-ib" data-a="txt" style="font-weight:700;font-size:17px">Aa</button><button class="u-ib" data-a="stk"><i class="fa-regular fa-face-smile"></i></button><button class="u-ib" data-a="flt"><i class="fa-solid fa-wand-magic-sparkles"></i></button></div>
      <div class="u-del"><i class="fa-solid fa-trash"></i></div><button class="u-next" data-a="next">পরবর্তী</button><button class="u-story" data-a="pubst"><span class="sa"></span><b>আপনার Story</b></button></section>
    <section class="sc" id="uPost"><div class="po-h"><button class="u-ib" data-a="back2"><i class="fa-solid fa-chevron-left"></i></button><b>প্রিভিউ</b><span style="width:42px"></span></div>
      <div class="po-main"><textarea id="uCap" placeholder="বর্ণনা যোগ করুন…"></textarea><div class="po-cv"></div></div>
      <div class="po-tg"><button data-a="hash"># হ্যাশট্যাগ</button><button data-a="men">@ উল্লেখ করুন</button></div>
      <div class="po-rows"><div class="u-row" data-a="set"><i class="fa-solid fa-lock-open l"></i><span class="t">কারা এই পোস্টটি দেখতে পারেন<small id="uVisT">সবাই</small></span><i class="fa-solid fa-chevron-right" style="opacity:.4"></i></div></div>
      <div class="po-bt"><button data-a="pub"><i class="fa-solid fa-arrow-up"></i> পোস্ট করুন</button></div></section>
    <div class="u-ov" id="uSh" hidden><div class="u-sh"><div class="u-sh-h"><span id="uShT"></span><button data-a="shx"><i class="fa-solid fa-xmark"></i></button></div><div class="u-bd" id="uShB"></div></div></div>
    <div id="uTx" hidden><div class="tx-top"><button data-a="tfont">A</button><button data-a="tcol"><i class="fa-solid fa-circle" style="background:conic-gradient(red,yellow,lime,cyan,blue,magenta,red);border-radius:50%;color:transparent;font-size:26px"></i></button><button data-a="tbg" style="border:2px solid #fff;border-radius:6px;font-size:15px;width:30px;height:30px;line-height:1">A</button><button data-a="tal"><i class="fa-solid fa-align-center" style="font-size:20px"></i></button><button class="ok" data-a="tok">সম্পন্ন হয়েছে</button></div><textarea id="uTxIn" placeholder="লিখুন…"></textarea><div class="tx-st">${FONTS.map((f,i)=>`<button data-a="tst" data-i="${i}" class="${i?'':'on'}">${f[0]}</button>`).join('')}</div><div class="tx-mn">@ উল্লেখ</div></div>`;
    document.body.appendChild(R);
    R.addEventListener('click',onClick);
    $('#uFile').addEventListener('change',e=>{const f=e.target.files[0];if(f)load(f);e.target.value=''});
    R.querySelectorAll('.u-modes button').forEach(b=>b.onclick=()=>{mode=+b.dataset.m;R.querySelectorAll('.u-modes button').forEach(x=>x.classList.toggle('on',x===b))});
  }
  function go(id){R.querySelectorAll('.sc').forEach(s=>s.classList.toggle('on',s.id===id))}
  async function startCam(){
    const v=$('#uCam video'),nc=$('.u-nocam');nc.classList.remove('on');
    try{if(stream)stream.getTracks().forEach(t=>t.stop());stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:facing},audio:true});v.srcObject=stream;v.style.transform=facing==='user'?'scaleX(-1)':'';cam=true}
    catch(e){cam=false;nc.classList.add('on')}
  }
  function stopCam(){try{stream&&stream.getTracks().forEach(t=>t.stop())}catch(e){}stream=null}
  function shut(){
    const b=$('.u-shut');
    if(mode===0){if(!cam)return toast('ক্যামেরা চালু নেই');const v=$('#uCam video'),c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;c.getContext('2d').drawImage(v,0,0);c.toBlob(bl=>load(bl),'image/jpeg',.9);return}
    if(rec){rec.stop();return}
    if(!cam)return toast('ক্যামেরা চালু নেই');
    chunks=[];try{rec=new MediaRecorder(stream)}catch(e){return toast('এই ফোনে রেকর্ড চলে না')}
    rec.ondataavailable=e=>e.data.size&&chunks.push(e.data);
    rec.onstop=()=>{clearInterval(tmr);b.classList.remove('rec');$('.u-pg').style.width='0';$('.u-tm').textContent='০:০০';const bl=new Blob(chunks,{type:rec.mimeType||'video/webm'});rec=null;load(bl)};
    rec.start();b.classList.add('rec');t0=Date.now();
    tmr=setInterval(()=>{const s=(Date.now()-t0)/1000;$('.u-pg').style.width=Math.min(100,s/mode*100)+'%';$('.u-tm').textContent='০:'+String(Math.floor(s)).padStart(2,'0');if(s>=mode)rec&&rec.stop()},200);
  }
  function load(blob){
    S=Object.assign({},S&&{sound:S.sound},{blob,type:/^image/.test(blob.type)?'photo':'video',url:URL.createObjectURL(blob),filter:'',ov:[],vis:'all',cm:true,reuse:true,cap:''});
    if(STORY&&S.type!=='photo'){S=null;return toast('স্টোরিতে এখন শুধু ছবি দেওয়া যায়');}
    stopCam();{const a=$('#uEd .sa'),u=(window.user||window.me||{});if(a)a.innerHTML=u.photo?`<img src="${u.photo}">`:'';}const pv=$('#uEd .upv');
    pv.innerHTML=S.type==='photo'?`<img src="${S.url}">`:`<video src="${S.url}" autoplay loop playsinline muted></video>`;
    $('#uEd .st').innerHTML='';applyF();go('uEd');
  }
  function applyF(){const pv=$('#uEd .upv'),m=pv.firstElementChild;if(!m)return;
    if(STORY&&S.type==='photo'){m.style.filter='';let o=pv.querySelector('.fo');if(!o){o=m.cloneNode();o.className='fo';o.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none';pv.appendChild(o)}o.style.filter=S.filter||'';o.style.opacity=S.filter?(S.fi==null?1:S.fi):0}
    else m.style.filter=S.filter||''}
  function sheet(title,html,lt){$('#uShT').textContent=title;$('#uShB').innerHTML=html;$('#uSh .u-sh').classList.toggle('lt',!!lt);$('#uSh').hidden=false}
  function closeSh(){$('#uSh').hidden=true}
  const VIS={all:['সবাই','fa-lock-open'],fr:['বন্ধুরা','fa-user-group'],me:['শুধুমাত্র আপনি','fa-lock']};
  function storySettings(){
    const A=[['all','সবাই','fa-globe'],['contacts','বন্ধুরা','fa-user-group'],['only','শুধুমাত্র আপনি','fa-lock']];
    sheet('সেটিংস',`<div class="u-lb">কারা এই স্টোরি দেখতে পারেন</div><div class="u-card">${A.map(a=>`<div class="u-row ${S.aud===a[0]?'on':''}" data-a="aud" data-k="${a[0]}"><i class="fa-solid ${a[2]} l"></i><span class="t">${a[1]}</span><span class="u-rd"></span></div>`).join('')}</div>`);
  }
  function settings(){
    if(STORY&&window.MOIStoryX)return MOIStoryX.settings();
    if(STORY){S.aud=S.aud||'all';return storySettings()}
    const row=(k,l,s)=>`<div class="u-row ${S.vis===k?'on':''}" data-a="vis" data-k="${k}"><i class="fa-solid ${VIS[k][1]} l"></i><span class="t">${l}${s?`<small>${s}</small>`:''}</span><span class="u-rd"></span></div>`;
    const sw=(k,ic,l,s)=>`<div class="u-row" data-a="tog" data-k="${k}"><i class="fa-regular ${ic} l"></i><span class="t">${l}${s?`<small>${s}</small>`:''}</span><span class="u-sw ${S[k]?'on':''}"></span></div>`;
    sheet('সেটিংস',`<div class="u-lb">কারা এই পোস্টটি দেখতে পারেন</div><div class="u-card">${row('all','সবাই')}${row('fr','বন্ধুরা','আপনিও অনুসরণ করেন এমন অনুসরণকারী')}${row('me','শুধুমাত্র আপনি')}</div><div class="u-lb">ভিডিও গোপনীয়তা</div><div class="u-card">${sw('cm','fa-comment-dots','মন্তব্য করাকে অনুমতি দিন')}${sw('reuse','fa-square-caret-right','কন্টেন্ট পুনরায় ব্যবহার করার অনুমতি দিন','ডুয়েট, স্টিচ, স্টিকার তৈরি করুন ও স্টোরিতে যোগ করুন')}</div>`);
    $('#uVisT').textContent=VIS[S.vis][0];
  }
  function share(){
    if(STORY&&window.MOIStoryX)return MOIStoryX.share();
    let fr=[];try{if(typeof myFriends!=='undefined'&&typeof allUsers!=='undefined')fr=Object.keys(myFriends).map(u=>allUsers[u]&&allUsers[u].name).filter(Boolean)}catch(e){}
    if(!fr.length)fr=['তানভীর','নুসরাত','ফাহিম','সুমাইয়া'];
    sheet('শেয়ার করুন',`<div class="u-card"><div class="u-row" data-a="save"><i class="fa-solid fa-download l"></i><span class="t">ডিভাইসে সেভ করুন<small>এডিট করা ভিডিও আপনার ফোনে নামবে</small></span></div></div><div class="u-card">${fr.map(n=>`<div class="u-pf"><div class="a">${esc(n[0])}</div><b>${esc(n)}</b><button data-a="snd">পাঠান</button></div>`).join('')}</div>`);
  }
  function filters(cat){
    if(STORY&&window.MOIStoryX)return MOIStoryX.filters(cat);
    cat=cat||'জনপ্রিয়';const th=S.type==='photo'||true?S.url:'';
    sheet('',`<div class="fl-cat">${Object.keys(FILTERS).map(c=>`<span data-a="fcat" data-c="${c}" class="${c===cat?'on':''}">${c}</span>`).join('')}</div><div class="fl-l"><div data-a="fl" data-f="" class="${S.filter===''?'on':''}"><i style="background:#2a1d52;display:grid;place-items:center;font-size:26px">🚫</i>কোনোটি নয়</div>${FILTERS[cat].map(f=>`<div data-a="fl" data-f="${f[1]}" class="${S.filter===f[1]?'on':''}"><i style="background-image:url(${S.type==='photo'?S.url:''});background-color:#4a3a8a;filter:${f[1]};overflow:hidden">${S.type==='photo'?'':`<video src="${S.url}#t=0.5" muted playsinline style="width:100%;height:100%;object-fit:cover"></video>`}</i>${f[0]}</div>`).join('')}</div>`,1);
  }
  function stickers(){
    if(STORY&&window.MOIStoryX)return MOIStoryX.stickers();
    sheet('স্টিকার',`<div class="sk-ch"><button data-a="sk" data-t="🕒 ${new Date().toLocaleTimeString('bn-BD',{hour:'2-digit',minute:'2-digit'})}">🕒 সময়</button><button data-a="sk" data-t="📍 অবস্থান">📍 অবস্থান</button><button data-a="sk" data-t="@ উল্লেখ">@ উল্লেখ করুন</button><button data-a="sk" data-t="# হ্যাশট্যাগ">#হ্যাশট্যাগ</button><button data-a="sk" data-t="📊 পোল">📊 পোল</button></div><div class="sk-g">${EM.map(e=>`<span data-a="em" data-e="${e}">${e}</span>`).join('')}</div>`);
  }
  function addOv(txt,cls,style){
    const d=document.createElement('div');d.className='ov '+(cls||'');d.textContent=txt;if(style)d.style.cssText+=style;$('#uEd .st').appendChild(d);
    let sx,sy,ox,oy,mv=0;const del=$('.u-del');
    d.addEventListener('pointerdown',e=>{d.setPointerCapture(e.pointerId);sx=e.clientX;sy=e.clientY;const r=d.getBoundingClientRect(),p=$('#uEd').getBoundingClientRect();ox=r.left+r.width/2-p.left;oy=r.top+r.height/2-p.top;mv=0;d.classList.add('sel');del.classList.add('on')});
    d.addEventListener('pointermove',e=>{if(!d.hasPointerCapture(e.pointerId))return;mv=1;d.style.left=(ox+e.clientX-sx)+'px';d.style.top=(oy+e.clientY-sy)+'px';const r=del.getBoundingClientRect();d.dataset.del=(e.clientY>r.top-20)?1:''});
    d.addEventListener('pointerup',()=>{d.classList.remove('sel');del.classList.remove('on');if(d.dataset.del)d.remove()});
    S.ov.push(d);return d;
  }
  let tf=0,tc=0,tb=0,ta=1,tst=0,edit=null;
  function openTx(){const i=$('#uTxIn');i.value='';tf=0;tc=0;tb=0;ta=1;tst=0;styleTx();$('#uTx').hidden=false;setTimeout(()=>i.focus(),50)}
  function styleTx(){const i=$('#uTxIn'),f=FONTS[tst];i.style.font=f[1];i.style.textShadow=f[2];i.style.color=COL[tc];i.style.textAlign=['left','center','right'][ta];i.style.background=tb?'rgba(255,255,255,.12)':'none';R.querySelectorAll('.tx-st button').forEach((b,k)=>b.classList.toggle('on',k===tst))}
  function done(){const v=$('#uTxIn').value.trim();$('#uTx').hidden=true;if(!v)return;const f=FONTS[tst];addOv(v,'',`font:${f[1].replace('30px',((window.MOIStoryX&&MOIStoryX.tsz)||28)+'px')};color:${COL[tc]};text-shadow:${f[2]||'none'};${tb?'background:rgba(0,0,0,.55);padding:6px 12px;border-radius:10px;':''}`)}
  function toPost(){
    const cv=$('.po-cv');cv.innerHTML=S.type==='photo'?`<img src="${S.url}" style="filter:${S.filter}">`:`<video src="${S.url}" muted playsinline style="filter:${S.filter}"></video><span>কভার</span>`;
    $('#uVisT').textContent=VIS[S.vis][0];go('uPost');
  }
  function cloudCfg(){let c=window.MOI_CLOUD||{};try{c=Object.assign({},JSON.parse(localStorage.getItem('moi_cloud')||'{}'),c.cloud?c:{})}catch(e){}return c.cloud&&c.preset?c:null}
  function cloudUp(blob,type,on){
    return new Promise((ok,no)=>{const c=cloudCfg(),f=new FormData();f.append('file',blob);f.append('upload_preset',c.preset);
      const x=new XMLHttpRequest();x.open('POST','https://api.cloudinary.com/v1_1/'+c.cloud+'/'+(type==='photo'?'image':'video')+'/upload');
      x.upload.onprogress=e=>{if(e.lengthComputable)on(Math.round(e.loaded/e.total*100))};
      x.onload=()=>{try{const j=JSON.parse(x.responseText);j.secure_url?ok(j.secure_url):no(j.error&&j.error.message)}catch(e){no('bad')}};x.onerror=()=>no('net');x.send(f)});
  }
  async function pub(){
    const cap=$('#uCap').value.trim();
    const ov=S.ov.filter(d=>d.isConnected).map(d=>({t:d.textContent,s:d.getAttribute('style')||'',c:d.className.replace(/ ?sel/,'')}));
    const u=window.user||window.me||{},uid=u.uid||'me',nm=u.name||'আমি',db=window.MOIFB&&MOIFB.db;
    const rec={id:'m'+Date.now(),uid,name:nm,cap,vis:S.vis,cm:S.cm,reuse:S.reuse,filter:S.filter,ov,type:S.type,blob:S.blob,ts:Date.now(),likes:0,cmn:0,sh:0};
    const btn=$('#uPost .u-pubbtn')||$('[data-a=pub]');if(btn)btn.disabled=true;
    let msg='';
    try{
      if(!db||!u.uid)throw 'login';
      const doc={uid,name:nm,cap,vis:S.vis||'all',cm:S.cm!==false,reuse:S.reuse!==false,ts:rec.ts,lc:0,cc:0,sc:0,svc:0,likers:[]};
      if(S.type==='photo'&&window.MOIStoryX){
        go('uEd');await new Promise(r=>setTimeout(r,80));const d=await MOIStoryX.flatten(S.url,S,true);go('uPost');if(!d)throw 'img';
        doc.photo=true;doc.url=d;doc.ov=[];doc.filter='';
      }else if(cloudCfg()){
        toast('আপলোড হচ্ছে… ০%');
        doc.url=await cloudUp(S.blob,S.type,p=>toast('আপলোড হচ্ছে… '+p+'%'));doc.ov=ov;doc.filter=S.filter||'';doc.photo=false;
      }else throw 'nostore';
      await db.collection('videos').doc(rec.id).set(doc);rec.pub=1;msg='পোস্ট হয়েছে — সবাই দেখতে পাবে';
    }catch(e){
      msg=e==='nostore'?'ভিডিও সার্ভারে আপলোডের স্টোরেজ এখনো সেট করা নেই — আপাতত শুধু আপনি দেখছেন':e==='login'?'লগইন ছাড়া পোস্ট শুধু এই ফোনে থাকবে':'সার্ভারে পাঠানো যায়নি — আপাতত শুধু আপনি দেখছেন';
    }
    try{await dbPut(rec)}catch(e){if(!rec.pub){if(btn)btn.disabled=false;return toast('সেভ করা গেল না')}}
    if(btn)btn.disabled=false;close();toast(msg);if(window.MOIVideo)MOIVideo.reload&&MOIVideo.reload(true);
  }
  function flatStory(){
    return new Promise(res=>{
      const W=540,H=960,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
      const pr=$('#uEd').getBoundingClientRect(),k=W/pr.width;
      const im=new Image();im.onload=()=>{
        const z=Math.max(W/im.width,H/im.height),w=im.width*z,h=im.height*z;
        try{g.filter=S.filter||'none'}catch(e){}g.drawImage(im,(W-w)/2,(H-h)/2,w,h);g.filter='none';
        S.ov.filter(d=>d.isConnected).forEach(d=>{
          const r=d.getBoundingClientRect(),cs=getComputedStyle(d),x=(r.left-pr.left)*k,y=(r.top-pr.top)*(H/pr.height),rw=r.width*k,rh=r.height*(H/pr.height);
          if(cs.backgroundColor&&!/rgba?\(0, 0, 0, 0\)/.test(cs.backgroundColor)){g.fillStyle=cs.backgroundColor;g.beginPath();(g.roundRect?g.roundRect(x,y,rw,rh,12*k):g.rect(x,y,rw,rh));g.fill()}
          g.font=`${cs.fontWeight} ${parseFloat(cs.fontSize)*k}px sans-serif`;g.fillStyle=cs.color;g.textAlign='center';g.textBaseline='middle';
          if(cs.textShadow&&cs.textShadow!=='none'){g.shadowColor='rgba(0,0,0,.6)';g.shadowBlur=6}
          g.fillText(d.textContent,x+rw/2,y+rh/2);g.shadowBlur=0});
        let q=.85,d=c.toDataURL('image/jpeg',q);while(d.length>135000&&q>.3){q-=.1;d=c.toDataURL('image/jpeg',q)}res(d)};
      im.onerror=()=>res(null);im.src=S.url});
  }
  async function pubStory(){
    const u=window.user||window.me||{},db=window.MOIFB&&MOIFB.db;if(!u.uid||!db)return toast('লগইন লাগবে');
    const b=$('.u-story');b.disabled=true;toast('আপলোড হচ্ছে…');
    try{const d=await flatStory();if(!d)throw 0;const now=Date.now(),DAY=3*864e5;
      const it={id:'s'+now.toString(36),t:now,exp:now+DAY,type:'photo',music:'',aud:S.aud||'all',pick:[],img:d};
      const ref=db.collection('stories').doc(u.uid),old=await ref.get(),cur=((old.exists&&old.data().items)||[]).filter(x=>x.exp>now);
      cur.push(it);await ref.set({items:cur.slice(-6),updated:now});
      close();if(window.MOIVProfile&&MOIVProfile.storyDone)MOIVProfile.storyDone();
    }catch(e){toast('স্টোরি পাঠানো যায়নি');b.disabled=false}
  }
  function onClick(e){
    const el=e.target.closest('[data-a]');if(!el)return;const a=el.dataset.a;
    if(a==='close'){close()}
    else if(a==='flip'){facing=facing==='user'?'environment':'user';startCam()}
    else if(a==='gal')$('#uFile').click();
    else if(a==='shut')shut();
    else if(a==='back'){S=S&&{sound:S.sound};if(STORY&&window.MOIStoryX)MOIStoryX.pick();else{go('uCam');startCam()}}
    else if(a==='back2')go('uEd');
    else if(a==='next')toPost();
    else if(a==='set')settings();
    else if(a==='shr')share();
    else if(a==='txt')openTx();
    else if(a==='stk')stickers();
    else if(a==='flt')filters();
    else if(a==='shx')closeSh();
    else if(a==='aud'){S.aud=el.dataset.k;storySettings()}
    else if(a==='pubst'){if(window.MOIStoryX)MOIStoryX.publish();else pubStory()}
    else if(a==='vis'){S.vis=el.dataset.k;settings()}
    else if(a==='tog'){S[el.dataset.k]=!S[el.dataset.k];el.querySelector('.u-sw').classList.toggle('on',S[el.dataset.k])}
    else if(a==='fcat')filters(el.dataset.c);
    else if(a==='fl'){S.filter=el.dataset.f;applyF();R.querySelectorAll('.fl-l div').forEach(d=>d.classList.toggle('on',d===el))}
    else if(a==='sk'){closeSh();addOv(el.dataset.t,'chip')}
    else if(a==='em'){closeSh();addOv(el.dataset.e,'emoji')}
    else if(a==='save'){const x=document.createElement('a');x.href=S.url;x.download='moi-video.'+(S.type==='photo'?'jpg':'webm');x.click();toast('সেভ হচ্ছে')}
    else if(a==='snd'){el.textContent='পাঠানো হয়েছে';el.classList.add('d')}
    else if(a==='tfont'){tst=(tst+1)%FONTS.length;styleTx()}
    else if(a==='tst'){tst=+el.dataset.i;styleTx()}
    else if(a==='tcol'){tc=(tc+1)%COL.length;styleTx()}
    else if(a==='tbg'){tb=tb?0:1;styleTx()}
    else if(a==='tal'){ta=(ta+1)%3;styleTx()}
    else if(a==='tok')done();
    else if(a==='hash'){const t=$('#uCap');t.value+=(t.value&&!/\s$/.test(t.value)?' ':'')+'#';t.focus()}
    else if(a==='men'){const t=$('#uCap');t.value+=(t.value&&!/\s$/.test(t.value)?' ':'')+'@';t.focus()}
    else if(a==='pub')pub();
  }
  function open(o){build();STORY=!!(o&&o.story);R.classList.toggle('story',STORY);$('#uFile').accept=STORY?'image/*':'video/*,image/*';S={sound:o&&o.sound};const c=$('#uSnd');c.hidden=!S.sound;if(S.sound)c.textContent='♪ '+S.sound;R.hidden=false;$('.u-modes button[data-m="'+(STORY?0:15)+'"]').click();(STORY&&window.MOIStoryX)?MOIStoryX.pick():(go('uCam'),startCam())}
  function close(){stopCam();if(R)R.hidden=true}
  window.MOIUpload={open,close,all:dbAll,_i:{get S(){return S},set S(v){S=v},sheet,closeSh,toast,go,load,applyF,addOv,openTx,startCam,close,FILTERS,EM,FONTS}};
})();
