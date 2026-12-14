/* chat/plus.js — নিচের + বাটন: নতুন গ্রুপ / বন্ধুদের যোগ করুন / QR কোড / আরও (মি পেজ) */
(function(){
'use strict';
const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $ = s => document.querySelector(s);
const me = () => window.me || {};
const S = () => window.MOISync;
const say = m => (window.toast || alert)(m);
const AV = () => window.GUEST_AVATAR || '';
const get = k => Object.assign({}, (S() && S().get(k, {})) || {});
let cam = null, scanT = null;

function menu(){
    close();
    const b = document.createElement('div'); b.className = 'pl-bk'; b.id = 'plBk'; b.onclick = e => { if (e.target === b) b.remove(); };
    b.innerHTML = `<div class="pl-pop">
      <div class="pl-it" onclick="Plus.group()"><i class="fa-regular fa-clone"></i>নতুন গ্রুপ</div>
      <div class="pl-it" onclick="Plus.add()"><i class="fa-solid fa-user-plus"></i>বন্ধুদের যোগ করুন</div>
      <div class="pl-it" onclick="Plus.qr(1)"><i class="fa-solid fa-expand"></i>QR কোড স্ক্যান করুন</div>
      <div class="pl-it" onclick="Plus.more()"><i class="fa-solid fa-bars"></i>আরও</div></div>`;
    document.body.appendChild(b);
}
function close(){ stopCam(); const a = $('#plBk'); if (a) a.remove(); const o = $('#plOv'); if (o) o.remove(); }
function stopCam(){ clearInterval(scanT); if (cam){ cam.getTracks().forEach(t => t.stop()); cam = null; } }
function more(){ close(); location.href = '../me/index.html'; }
function screen(title, body, cls, right){
    const a = $('#plBk'); if (a) a.remove(); let o = $('#plOv'); if (!o){ o = document.createElement('div'); o.id = 'plOv'; document.body.appendChild(o); } o.className = cls || '';
    o.innerHTML = `<div class="pl-hd"><button onclick="Plus.close()"><i class="fa-solid fa-arrow-left"></i></button><h2>${title}</h2>${right || ''}</div><div class="pl-body">${body}</div>`;
    return o;
}
/* ---------- সম্পর্কের অবস্থা ---------- */
function stateOf(uid){ const m = me().uid; if (get('moi_friends_' + m)[uid]) return 'friend'; if (get('moi_friend_requests_' + m)[uid]) return 'incoming'; if (get('moi_sent_requests_' + m)[uid]) return 'sent'; return 'none'; }
function sendReq(uid){
    const m = me().uid; if (!m || !uid || uid === m) return;
    const sent = get('moi_sent_requests_' + m); sent[uid] = true; S().set('moi_sent_requests_' + m, sent);
    const th = get('moi_friend_requests_' + uid); th[m] = { fromUid: m, fromName: me().name || 'User', fromPhoto: me().photo || '', ts: Date.now() }; S().set('moi_friend_requests_' + uid, th);
    say('✅ বন্ধুর অনুরোধ পাঠানো হয়েছে'); refreshRows();
}
function accept(uid){
    const m = me().uid; const fr = get('moi_friends_' + m); fr[uid] = true; S().set('moi_friends_' + m, fr);
    const inc = get('moi_friend_requests_' + m); delete inc[uid]; S().set('moi_friend_requests_' + m, inc);
    const th = get('moi_friends_' + uid); th[m] = true; S().set('moi_friends_' + uid, th);
    const sent = get('moi_sent_requests_' + uid); delete sent[m]; S().set('moi_sent_requests_' + uid, sent); say('বন্ধু হয়ে গেছেন'); refreshRows();
}
function actBtn(uid){ const s = stateOf(uid); return s === 'friend' ? '<button class="pl-act dim">বন্ধু</button>' : s === 'sent' ? '<button class="pl-act dim">অনুরোধ পাঠানো হয়েছে</button>' : s === 'incoming' ? `<button class="pl-act" onclick="Plus.accept('${E(uid)}')">গ্রহণ করুন</button>` : `<button class="pl-act" onclick="Plus.req('${E(uid)}')">যোগ করুন</button>`; }
function urow(uid, sub){ const u = (typeof allUsers !== 'undefined' && allUsers[uid]) || {}; return `<div class="pl-row" data-u="${E(uid)}"><img src="${E(u.photo || AV())}" onerror="this.src='${AV()}'"><div class="n">${E(u.name || 'User')}${sub ? '<small>' + sub + '</small>' : ''}</div>${actBtn(uid)}</div>`; }
function refreshRows(){ document.querySelectorAll('#plOv .pl-row[data-u]').forEach(r => { const b = r.querySelector('.pl-act'); if (b) b.outerHTML = actBtn(r.dataset.u); }); }

/* ---------- বন্ধুদের যোগ করুন ---------- */
let tab = 0;
function add(){
    tab = 0;
    screen('বন্ধুদের যোগ করুন', `<div class="pl-seg"><b class="on">MOI ID</b></div>
    <div class="pl-in"><span>ID</span><input id="plId" inputmode="numeric" placeholder="MOI ID লিখুন"></div>
    <div id="plRes"></div>
    <button class="pl-btn" id="plGo" onclick="Plus.find()">যোগ করুন</button>
    <div class="pl-inv" onclick="Plus.invite()"><i class="fa-solid fa-user-plus"></i>বন্ধুদের আমন্ত্রণ জানান<i class="fa-solid fa-chevron-right" style="margin-left:auto;background:none;color:inherit;opacity:.5"></i></div>
    <div class="pl-tabs"><div class="on" onclick="Plus.tab(0)">নতুন পরিচিতি</div><div onclick="Plus.tab(1)">সুপারিশকৃত</div></div><div id="plList"></div>`, '',
    '<button onclick="Plus.qr(1)"><i class="fa-solid fa-expand"></i></button>');
    list();
}
function tabSet(i){ tab = i; document.querySelectorAll('.pl-tabs div').forEach((d, k) => d.classList.toggle('on', k === i)); list(); }
function list(){
    const m = me().uid, L = $('#plList'); if (!L) return;
    const au = (typeof allUsers !== 'undefined') ? allUsers : {};
    let ids;
    if (tab === 0) ids = Object.keys(get('moi_friend_requests_' + m));
    else { const fr = get('moi_friends_' + m); ids = Object.keys(au).filter(u => u !== m && !fr[u] && au[u] && au[u].name).slice(0, 15); }
    L.innerHTML = ids.length ? ids.map(u => urow(u, tab === 0 ? 'আপনাকে অনুরোধ পাঠিয়েছে' : '')).join('') : '<div class="pl-sec" style="text-align:center;background:none;padding:30px">কেউ নেই</div>';
}
function find(){
    const v = ($('#plId').value || '').trim(), R = $('#plRes'); if (!v) return say('MOI ID লিখুন');
    const au = (typeof allUsers !== 'undefined') ? allUsers : {}; const uid = Object.keys(au).find(u => String(au[u].moiId) === v || u === v);
    if (!uid) { R.innerHTML = '<div class="pl-sec" style="text-align:center">এই ID-র কাউকে পাওয়া যায়নি</div>'; return; }
    if (uid === me().uid) { R.innerHTML = '<div class="pl-sec" style="text-align:center">এটা আপনার নিজের ID</div>'; return; }
    R.innerHTML = urow(uid, 'ID: ' + E(au[uid].moiId || ''));
}
function invite(){
    const t = 'MOI অ্যাপে আমাকে যোগ করুন — আমার ID: ' + (me().moiId || me().uid);
    if (navigator.share) navigator.share({ text: t }).catch(() => {}); else { try { navigator.clipboard.writeText(t); say('লিংক কপি হয়েছে'); } catch(e){ say(t); } }
}

/* ---------- QR ---------- */
const payload = () => 'MOI:' + (me().moiId || me().uid || '');
function qr(scan){
    const o = screen('', '', 'qr', '<button onclick="Plus.scan()"><i class="fa-regular fa-image"></i></button>');
    o.querySelector('.pl-hd h2').textContent = '';
    o.querySelector('.pl-body').innerHTML = `<div class="qr-wrap" style="min-height:100%"><div class="qr-card">${window.MOIQR ? MOIQR.svg(payload(), 208) : ''}</div><div class="qr-nm">${E(me().name || '')}</div>
    <div class="qr-tx">MOI তে আমাকে সংযুক্ত করতে চাইলে QR কোডটি স্ক্যান করুন</div>
    <div class="qr-bt"><button onclick="Plus.qr()"><i class="fa-solid fa-rotate"></i></button><button onclick="Plus.copy()"><i class="fa-solid fa-link"></i></button><button onclick="Plus.invite()"><i class="fa-solid fa-share"></i></button><button onclick="Plus.dl()"><i class="fa-solid fa-download"></i></button></div></div>`;
    o.querySelector('.pl-body').style.display = 'flex';
}
function copy(){ try { navigator.clipboard.writeText(payload()); say('কপি হয়েছে'); } catch(e){ say(payload()); } }
function dl(){
    const s = MOIQR.svg(payload(), 600), i = new Image(), c = document.createElement('canvas'); c.width = c.height = 600;
    i.onload = () => { c.getContext('2d').drawImage(i, 0, 0, 600, 600); const a = document.createElement('a'); a.download = 'moi-qr.png'; a.href = c.toDataURL('image/png'); a.click(); say('QR সেভ হয়েছে'); };
    i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
}
async function scan(){
    const o = screen('QR স্ক্যান', '<video class="qr-v" id="qrV" autoplay playsinline muted></video><div class="qr-fr"></div>', 'qr');
    try {
        cam = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); $('#qrV').srcObject = cam;
        if (!('BarcodeDetector' in window)) return say('এই ফোনে স্ক্যান সাপোর্ট নেই');
        const det = new BarcodeDetector({ formats: ['qr_code'] });
        scanT = setInterval(async () => { try { const r = await det.detect($('#qrV')); if (r.length){ const v = r[0].rawValue || ''; if (/^MOI:/.test(v)){ stopCam(); found(v.slice(4)); } } } catch(e){} }, 500);
    } catch(e){ say('ক্যামেরার অনুমতি দিন'); }
}
function found(id){ add(); $('#plId').value = id; find(); }

/* ---------- নতুন গ্রুপ ---------- */
let G = { type: 0, pick: [] };
function group(){
    G = { type: 0, pick: [] };
    const fr = (window.__inboxFriends || []);
    screen('নতুন গ্রুপ', `<div class="pl-sec" style="background:none">গ্রুপ প্রকার</div>
    <div class="pl-gt"><div class="on" onclick="Plus.gType(0,this)"><i class="fa-solid fa-lock"></i> ব্যক্তিগত</div><div onclick="Plus.gType(1,this)"><i class="fa-solid fa-earth-asia"></i> সর্বসাধারণ</div></div>
    <div class="pl-sec">সাম্প্রতিক পরিচিতিসমূহ</div>${fr.map(f => `<div class="pl-row" onclick="Plus.gPick('${E(f.uid)}',this)"><img src="${E(f.photo)}" onerror="this.src='${AV()}'"><div class="n">${E(f.name)}</div><span class="pl-chk"><i class="fa-solid fa-check"></i></span></div>`).join('')}`, '');
    const o = $('#plOv'); const b = document.createElement('button'); b.className = 'pl-ok'; b.id = 'plGOk'; b.disabled = true; b.innerHTML = '<i class="fa-solid fa-check"></i>'; b.onclick = gNext; o.appendChild(b);
}
function gType(t, el){ G.type = t; el.parentNode.querySelectorAll('div').forEach(d => d.classList.toggle('on', d === el)); }
function gPick(u, el){ const i = G.pick.indexOf(u); i < 0 ? G.pick.push(u) : G.pick.splice(i, 1); el.classList.toggle('on'); $('#plGOk').disabled = !G.pick.length; }
function gNext(){
    screen('নতুন গ্রুপ', `<div class="pl-gn"><div class="ph"><i class="fa-solid fa-camera"></i></div><input id="gName" placeholder="গ্রুপের নাম"></div><div class="pl-sec">সদস্য (${G.pick.length})</div>${G.pick.map(u => { const f = (window.__inboxFriends || []).find(x => x.uid === u) || {}; return `<div class="pl-row"><img src="${E(f.photo)}"><div class="n">${E(f.name)}</div></div>`; }).join('')}`, '');
    const b = document.createElement('button'); b.className = 'pl-ok'; b.innerHTML = '<i class="fa-solid fa-check"></i>'; b.onclick = async () => { const n = ($('#gName').value || '').trim(); if (!n) return say('গ্রুপের নাম দিন'); b.disabled = true; const id = await Group.create(n, G.type, G.pick); close(); if (id) Group.open(id); else say('গ্রুপ তৈরি হয়নি'); }; $('#plOv').appendChild(b);
}
window.Plus = { menu, close, more, add, tab: tabSet, find, req: sendReq, accept, invite, qr, copy, dl, scan, group, gType, gPick };
})();
