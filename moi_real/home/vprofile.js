/* ভিডিও থেকে ইউজারের প্রোফাইল (ডিজাইন; ডেমো ডাটা) — মি/রুম প্রোফাইলের একই তথ্য: ফ্রেম, লেভেল, ID, ব্যাজ, ফলো সংখ্যা */
(function(){
  let el;
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const J=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}};
  const me=()=>{try{return (window.me&&window.me.uid)||'me'}catch(e){return 'me'}};
  const isF=u=>{const f=J('moi_follow_'+me()+'_following',[]);return Array.isArray(f)?f.includes(u):!!f[u]};
  const BG=['linear-gradient(160deg,#ff9d3d,#ff5d8f 45%,#3b1d7a)','linear-gradient(160deg,#2fd3c1,#3b6bff 50%,#150a3a)','linear-gradient(160deg,#5b8cff,#7b5cff 45%,#0d0a2b)','linear-gradient(160deg,#1fc35a,#0e7f6e 50%,#06151a)'];
  function open(v,cb){ v=Object.assign({},v); if(!/^linear/.test(v.bg||'')) v.bg=BG[0];
    if(!el){el=document.createElement('div');el.id='vpf';document.body.appendChild(el);el.addEventListener('click',on)}
    const f=isF(v.uid);
    el.innerHTML=`<div class="pf-cv" style="background:${v.bg}"><div class="pf-tb"><button data-a="pback"><i class="fa-solid fa-arrow-left"></i></button><button data-a="pshare"><i class="fa-solid fa-share-nodes"></i></button></div></div>
    <div class="pf-hd"><div class="pf-av"><div class="ph" style="background:${v.bg}">${esc(v.name[0])}</div><span class="on"></span></div>
      <div class="pf-nm"><h1>${esc(v.name)} <span class="pf-ch"><span style="color:#ff7ab6">♀</span> ২২</span> <span class="pf-ch">🇧🇩 BD</span></h1>
      <div class="pf-id"><span class="pf-idp">ID ${esc(v.moiId||'100245')}</span><span class="pf-lv">🛡️ লেভেল ${v.lv||18}</span><span class="pf-ch on">● অনলাইন</span></div></div></div>
    <div class="pf-bio">${esc(v.bio||'গান আর গল্প ভালোবাসি 🎧 ভয়েস ক্লাবে দেখা হবে!')}</div>
    <div class="pf-st"><div><b>৬০</b><span>অনুসরণ করছেন</span></div><div><b>৮৬২</b><span>অনুসরণকারী</span></div><div><b>২,৯৩৩</b><span>লাইক</span></div></div>
    <div class="pf-bt">${v.mine?`<button class="pf-fo" data-a="pedit"><i class="fa-solid fa-pen"></i> প্রোফাইল এডিট</button><button class="pf-ms" data-a="pmyroom">আমার রুম</button>`:`<button class="pf-fo ${f?'done':''}" data-a="pfo" data-u="${esc(v.uid)}">${f?'অনুসরণ করছেন':'অনুসরণ করুন'}</button><button class="pf-ms" data-a="pms"><i class="fa-solid fa-paper-plane"></i> বার্তা</button>`}</div>
    <div class="pf-bd"><small>ব্যাজ</small><i>👑</i><i>💎</i><i>🎖️</i><i>🔥</i></div>
    <div class="pf-rm"><div class="cv">🎙️</div><div class="tx"><b>${v.mine?'আমার ভয়েস ক্লাব':esc(v.name)+' এর ভয়েস ক্লাব'}</b><div class="lv">লাইভ চলছে · ১২ জন</div><div class="sa"><i style="background:#7b5cff">র</i><i style="background:#2fd3c1">স</i><i style="background:#ff5d8f">ত</i><i style="background:#ff9d3d">ফ</i></div></div>${v.mine?'':'<button data-a="proom">রুমে যান</button>'}</div>
    <div class="pf-tabs"><button class="on">ভিডিও</button><button>লাইক</button></div>
    <div class="pf-gr">${[0,1,2,3,0,1].map((k,i)=>`<div style="background:${BG[(k+i)%4]}"><span>▶ ${[494,1200,635,'১৪ হা',86,34][i]}</span></div>`).join('')}</div>`;
    el.hidden=false;el.scrollTop=0;
  }
  function on(e){const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
    if(a==='pback')el.hidden=true;
    else if(a==='pfo'){const k='moi_follow_'+me()+'_following';let f=J(k,[]);if(Array.isArray(f)){if(f.includes(b.dataset.u))f=f.filter(x=>x!==b.dataset.u);else f.push(b.dataset.u);try{localStorage.setItem(k,JSON.stringify(f))}catch(x){}}b.classList.toggle('done');b.textContent=b.classList.contains('done')?'অনুসরণ করছেন':'অনুসরণ করুন'}
  }
  window.MOIVProfile={open,close(){if(el)el.hidden=true}};
})();
