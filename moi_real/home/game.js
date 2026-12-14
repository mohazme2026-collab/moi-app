/* গেম পেইজ: গেমের ঘর (ছবি পরে বসবে) + গেম রুম লিস্ট (এখন পিকে ও লাকি বক্স) */
(function(){
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  /* নতুন গেম বানালে এখানে একটা লাইন যোগ করলেই ঘর ভরে যাবে; ছবি: assets/games/<id>.png */
  const GAMES=[{id:'g1',n:'',big:1},{id:'g2',n:'',big:1},{id:'g3',n:''},{id:'g4',n:''},{id:'g5',n:''},{id:'g6',n:''},{id:'g7',n:''},{id:'g8',n:''}];
  const KINDS=[['all','সব'],['pk','পিকে'],['lb','লাকি বক্স']];
  let el,kind='all';
  function toast(t){const d=document.createElement('div');d.className='gp-toast';d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.remove(),1700)}
  function lbActive(id){try{const l=ls_get('moi_luckybox_'+id,[])||[];const a=Array.isArray(l)?l:Object.values(l);return a.some(b=>b&&b.expiresAt>Date.now())}catch(e){return false}}
  function rooms(){
    let all=[];try{all=window.allRooms?allRooms():[]}catch(e){}
    return all.map(r=>({r,k:r.pk?'pk':(lbActive(r.id)?'lb':'')})).filter(x=>x.k).filter(x=>kind==='all'||x.k===kind);
  }
  function build(){
    if(el)return;el=document.createElement('div');el.id='gpg';el.hidden=true;document.body.appendChild(el);
    el.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
      if(a==='slot')toast(b.dataset.n?b.dataset.n+' — শীঘ্রই আসছে':'গেম শীঘ্রই আসছে');
      else if(a==='kind'){kind=b.dataset.k;render()}
      else if(a==='start'){let my=null;try{my=allRooms().find(r=>r.ownerUid===window.user.uid)}catch(x){}if(my)enterRoom(my.id);else toast('আগে নিজের রুম বানান')}
      else if(a==='room')enterRoom(b.dataset.id)});
  }
  function render(){
    let me={};try{me=getUser(window.user.uid)||{}}catch(e){}
    let dm=0;try{dm=window.user.diamonds||0}catch(e){}
    const L=rooms();
    el.innerHTML=`<div class="gp-ban"><img src="../assets/games/banner.png" onerror="this.remove()"><div class="gp-me"><div class="a" style="${me.photo?`background-image:url(${esc(me.photo)})`:''}">${me.photo?'':esc((me.name||'?')[0])}</div><div class="d">💎 ${dm}</div></div><div class="gp-ti"><b>গেম</b><span>বন্ধুদের সাথে খেলুন</span></div></div>
    <div class="gp-g">${GAMES.map(g=>`<div class="gp-s ${g.big?'big':''}" data-a="slot" data-n="${esc(g.n)}"><img src="../assets/games/${g.id}.png" onerror="this.remove()"><i class="fa-solid fa-gamepad"></i><span>${g.n?esc(g.n):'শীঘ্রই আসছে'}</span></div>`).join('')}</div>
    <div class="gp-h"><b>গেম রুম</b></div>
    <div class="gp-ch">${KINDS.map(k=>`<button data-a="kind" data-k="${k[0]}" class="${k[0]===kind?'on':''}">${k[0]==='all'?'':`<img src="../room/menu/btn/${k[0]==='pk'?'pk':'luckybox'}.webp" alt="">`}${k[1]}</button>`).join('')}</div>
    <div class="gp-l">${L.length?L.map(({r,k})=>`<div class="gp-r" data-a="room" data-id="${esc(r.id)}"><div class="c" style="${r.logo?`background-image:url(${esc(r.logo)})`:''}">${r.logo?'':esc(r.name[0])}</div><div class="t"><b>${esc(r.name)}</b><small>${esc(r.country||'')} ${esc(r.topic||'')}</small></div><img class="gi" src="../room/menu/btn/${k==='pk'?'pk':'luckybox'}.webp" alt=""></div>`).join(''):`<div class="gp-em"><img src="../assets/games/empty.png" onerror="this.outerHTML='<div class=m>🎲</div>'"><p>এখন কোনো গেম রুম চলছে না</p></div>`}</div>`;
  }
  window.MOIGame={show(){build();el.hidden=false;render();if(!el._t)el._t=setInterval(()=>{if(!el.hidden)render()},8000)},hide(){if(el)el.hidden=true}};
})();
