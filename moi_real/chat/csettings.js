/* chat/csettings.js — ⋮ চ্যাট সেটিংস (গ্রুপে যোগ, খুঁজুন, মিডিয়া, মূক, ওয়ালপেপার, প্রোফাইল, ব্লক, রিপোর্ট, ইতিহাস মুছুন) */
(function(){
'use strict';
const $ = s => document.querySelector(s);
const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => window.currentChatUid;
const user = () => window.currentChatUser || {};
const wpKey = u => 'moi_chat_wp_' + (window.me ? window.me.uid : '') + '_' + u;
const ls = { g: k => { try { return localStorage.getItem(k); } catch(e){ return null; } }, s: (k, v) => { try { localStorage.setItem(k, v); return true; } catch(e){ return false; } }, d: k => { try { localStorage.removeItem(k); } catch(e){} } };
const WP = ['linear-gradient(160deg,#a044ff,#3d8bff)', 'linear-gradient(160deg,#ff7a45,#ff3d5a)', 'linear-gradient(160deg,#00c2a8,#2fd17a)', 'linear-gradient(160deg,#232526,#414345)'];
const mt = () => { try { return (chatMetas[uid()] = chatMetas[uid()] || {}); } catch(e){ return {}; } };
let cur = null;

function row(ic, t, sub, act, extra){ return `<div class="cs-r ${extra || ''}" onclick="${act}"><i class="${ic}"></i><div class="t">${t}${sub ? '<small>' + sub + '</small>' : ''}</div><i class="fa-solid fa-chevron-right ch"></i></div>`; }
function open(){
    close(); const u = user(), m = mt();
    const o = document.createElement('div'); o.id = 'csOv';
    o.innerHTML = `<div class="pl-hd"><button onclick="CSet.close()"><i class="fa-solid fa-arrow-left"></i></button><h2>চ্যাট সেটিংস</h2></div>
    <div class="cs-body">
      <div class="cs-card"><div class="cs-prof" onclick="CSet.go(cxProfile)"><img src="${E(u.photo || '')}" onerror="this.src='${window.GUEST_AVATAR || ''}'"><div><b>${E(u.name || '')}</b><br><small style="opacity:.6">প্রোফাইল দেখুন</small></div></div>
</div>
      <div class="cs-card">
        <div class="cs-r" onclick="CSet.mute()"><i class="fa-solid fa-bell-slash"></i><div class="t">মূক</div><span class="cs-tg ${m.muted ? 'on' : ''}" id="csMute"></span></div>
        <div class="cs-r" onclick="CSet.wall()"><i class="fa-solid fa-palette"></i><div class="t">ওয়ালপেপার</div><i class="fa-solid fa-chevron-right ch"></i></div>
        <div class="cs-r" onclick="CSet.pin()"><i class="fa-solid fa-thumbtack"></i><div class="t">চ্যাট উপরে রাখুন</div><span class="cs-tg ${m.pinned ? 'on' : ''}" id="csPin"></span></div></div>
      <div class="cs-card">
        <div class="cs-r" onclick="CSet.go(cxGiftSheet)"><i class="fa-solid fa-gift"></i><div class="t">ডায়মন্ড উপহার</div><i class="fa-solid fa-chevron-right ch"></i></div>
        <div class="cs-r" onclick="CSet.go(cxBlock)"><i class="fa-solid fa-ban"></i><div class="t">${(typeof myBlocked !== 'undefined' && myBlocked[uid()]) ? 'আনব্লক' : 'ব্লক'}</div></div>
        <div class="cs-r" onclick="CSet.go(cxReport)"><i class="fa-regular fa-flag"></i><div class="t">রিপোর্ট</div></div></div>
      <div class="cs-card"><div class="cs-r" onclick="CSet.clear()"><i class="fa-solid fa-broom"></i><div class="t">চ্যাটের ইতিহাস মুছুন</div></div></div>
    </div>`;
    document.body.appendChild(o);
}
function close(){ const o = $('#csOv'); if (o) o.remove(); const w = $('#cwOv'); if (w) w.remove(); }
function go(fn){ close(); setTimeout(fn, 60); }
function search(){ close(); setTimeout(() => { try { cxSearchToggle(); } catch(e){} }, 60); }
function group(){ close(); setTimeout(() => { Plus.group(); }, 60); }
function mute(){ const m = mt(); m.muted = !m.muted; try { saveFriendsData(); updateFriendStatus(); } catch(e){} $('#csMute').classList.toggle('on', !!m.muted); (window.MOI && MOI.toast || (() => {}))(m.muted ? 'মূক করা হয়েছে' : 'মূক খোলা হয়েছে'); }
function pin(){ const m = mt(); m.pinned = !m.pinned; m.pinnedAt = m.pinned ? Date.now() : 0; try { saveFriendsData(); renderList(); } catch(e){} $('#csPin').classList.toggle('on', !!m.pinned); }
function clear(){
    const d = document.createElement('div'); d.className = 'cs-dlg';
    d.innerHTML = `<div><p>${E(user().name || '')} দিয়ে চ্যাট হিস্ট্রি মুছে ফেলবেন?</p><div class="b"><span style="color:#1a9bff" onclick="this.closest('.cs-dlg').remove()">বাতিল করুন</span><span style="color:#ff3d4a" onclick="CSet.doClear()">মুছে ফেলুন</span></div></div>`;
    $('#csOv').appendChild(d);
}
function doClear(){
    const hk = 'moi_chat_hidden_' + window.me.uid;
    try { const h = JSON.parse(ls.g(hk) || '{}'); loadMessages().forEach(x => { h[x.id] = 1; }); ls.s(hk, JSON.stringify(h)); } catch(e){}
    try { renderAllMessages(); const m = mt(); m.lastMessage = ''; m.lastTime = 0; saveFriendsData(); renderList(); } catch(e){}
    close(); (window.MOI && MOI.toast || (() => {}))('চ্যাট মুছে গেছে', '🧹');
}
/* মিডিয়া */
function media(tab){
    const ms = (typeof loadMessages === 'function') ? loadMessages() : [];
    const hk = 'moi_chat_hidden_' + window.me.uid; let h = {}; try { h = JSON.parse(ls.g(hk) || '{}'); } catch(e){}
    const vis = ms.filter(x => !h[x.id]);
    const img = vis.filter(x => (x.type === 'image' || x.type === 'video') && (x.src || x.content || x.url));
    const aud = vis.filter(x => x.type === 'audio' || x.type === 'voice');
    const src = x => x.src || x.content || x.url;
    const body = tab === 0 ? (img.length ? `<div class="cs-mg">${img.map(x => x.type === 'video' ? `<video src="${E(src(x))}"></video>` : `<img src="${E(src(x))}">`).join('')}</div>` : '<div class="cs-empty">কোনো ছবি বা ভিডিও নেই</div>')
        : tab === 1 ? (aud.length ? aud.map(x => `<div style="padding:12px 16px"><audio controls src="${E(src(x))}" style="width:100%"></audio></div>`).join('') : '<div class="cs-empty">কোনো ভয়েস মেসেজ নেই</div>')
        : '<div class="cs-empty">কোনো ফাইল নেই</div>';
    const o = $('#csOv'); if (!o) return;
    o.innerHTML = `<div class="pl-hd"><button onclick="CSet.open()"><i class="fa-solid fa-arrow-left"></i></button><h2>মিডিয়া</h2></div><div class="cs-tabs">${['অ্যালবাম', 'ভয়েস', 'ফাইলগুলি'].map((t, i) => `<div class="${i === tab ? 'on' : ''}" onclick="CSet.media(${i})">${t}</div>`).join('')}</div><div class="cs-body" style="padding:0">${body}</div>`;
}
/* ওয়ালপেপার */
function apply(v){
    const b = $('#chatBody'); if (!b) return;
    const cs = b.closest('.chat-screen'); if (cs) cs.classList.toggle('has-wp', !!v);
    if (!v){ b.style.background = ''; return; }
    b.style.background = /^data:|^https?:/.test(v) ? `url(${v}) center/cover no-repeat` : v;
}
function applySaved(){ apply(window.me && uid() ? ls.g(wpKey(uid())) : null); }
function wall(){
    close(); cur = ls.g(wpKey(uid())) || '';
    const o = document.createElement('div'); o.id = 'cwOv';
    o.innerHTML = `<div class="cw-stage"><div class="cw-prev" id="cwP"><div class="cw-ph"><i class="fa-solid fa-arrow-left"></i>${E(user().name || '')}<i class="fa-solid fa-phone c"></i></div>
      <div class="cw-pb"><div class="o">আপনি কি জানেন যে আপনি পটভূমির রঙ পরিবর্তন করতে পারেন?</div><div class="i">কোনভাবেই না! এটা খুব উপভোগ্য</div></div><div class="cw-pf"><i></i><b></b></div></div></div>
      <div class="cw-strip"><div class="cw-sw cw-add" onclick="document.getElementById('cwF').click()">+</div>${WP.map(w => `<div class="cw-sw" data-w="${E(w)}" style="background:${w}" onclick="CSet.pick(this.dataset.w)"></div>`).join('')}</div>
      <div class="cw-bar"><button onclick="CSet.wallX()"><i class="fa-solid fa-xmark"></i></button><button onclick="CSet.wallOk()"><i class="fa-solid fa-check"></i></button></div><input type="file" id="cwF" accept="image/*" hidden>`;
    document.body.appendChild(o); show(cur);
    $('#cwF').onchange = e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = async () => { let d = r.result; try { if (window.MOIStorage && MOIStorage.fit) d = await MOIStorage.fit(d, 1080, 220000); } catch(e){} cur = d; show(d); }; r.readAsDataURL(f); };
}
function show(v){ const p = $('#cwP'); if (!p) return; p.style.background = !v ? '#e9eaee' : (/^data:|^https?:/.test(v) ? `url(${v}) center/cover no-repeat` : v); document.querySelectorAll('.cw-sw[data-w]').forEach(s => s.classList.toggle('on', s.dataset.w === v)); }
function pick(v){ cur = v; show(v); }
function wallX(){ const w = $('#cwOv'); if (w) w.remove(); open(); }
function wallOk(){ if (cur) { if (!ls.s(wpKey(uid()), cur)) (window.MOI && MOI.toast || alert)('ছবি বড়, সেভ হয়নি'); } else ls.d(wpKey(uid())); applySaved(); const w = $('#cwOv'); if (w) w.remove(); }

window.moiConfirm = function(text, okLabel, cb){
    const d = document.createElement('div'); d.className = 'cs-dlg fx';
    d.innerHTML = '<div><p>' + E(text) + '</p><div class="b"><span style="color:#1a9bff" data-x="0">বাতিল করুন</span><span style="color:#ff3d4a" data-x="1">' + E(okLabel) + '</span></div></div>';
    d.onclick = e => { const x = e.target.dataset && e.target.dataset.x; if (x === undefined && e.target !== d) return; d.remove(); if (x === '1') cb(); };
    document.body.appendChild(d);
};
window.CSet = { open, close, go, search, group, mute, pin, clear, doClear, media, wall, pick, wallX, wallOk, applySaved };
window.cxMenu = open;
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#chatMoreBtn'); if (b){ e.stopPropagation(); e.preventDefault(); open(); } }, true);
const _u = window.updateFriendStatus;
if (_u) window.updateFriendStatus = function(){ const r = _u.apply(this, arguments); applySaved(); return r; };
const _o = window.openChatWith;
if (_o) window.openChatWith = function(){ const r = _o.apply(this, arguments); setTimeout(applySaved, 80); return r; };
})();
