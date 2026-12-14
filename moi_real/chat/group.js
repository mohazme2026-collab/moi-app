/* chat/group.js — গ্রুপ চ্যাট (সহজ)। ডেটা: groups/<gid> {name,type,owner,members[],last,lastTime},
   groups/<gid>/msgs/<id> {from,name,photo,text,t}, userGroups/<uid> {<gid>:{name}} — প্রতি মেসেজে ২টা রাইট (মেসেজ + শেষ-লাইন)। */
(function(){
'use strict';
const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $ = s => document.querySelector(s);
const db = () => window.MOIFB && window.MOIFB.db;
const me = () => window.me || {};
const COL = ['#7b5cff,#3d8bff', '#ff7a45,#ff3d5a', '#00c2a8,#2fd17a', '#ffb020,#ff6a00', '#c33764,#1d2671'];
const grad = id => { let h = 0; String(id).split('').forEach(c => h += c.charCodeAt(0)); return 'linear-gradient(135deg,' + COL[h % COL.length] + ')'; };
let items = {}, unsub = null, loaded = false;
const tm = t => { const d = new Date(t), h = d.getHours(); return (h % 12 || 12) + ':' + String(d.getMinutes()).padStart(2, '0') + ' ' + (h >= 12 ? 'PM' : 'AM'); };

async function load(){
    if (!db() || !me().uid) return;
    try {
        const d = await db().collection('userGroups').doc(me().uid).get(); const ids = Object.keys((d.exists && d.data()) || {});
        const out = {}; await Promise.all(ids.map(async id => { try { const g = await db().collection('groups').doc(id).get(); if (g.exists) out[id] = Object.assign({ id }, g.data()); } catch(e){} }));
        items = out; loaded = true; window.dispatchEvent(new Event('moi-group'));
    } catch(e){}
}
function rowsHTML(){
    return Object.values(items).sort((a, b) => (b.lastTime || 0) - (a.lastTime || 0)).map(g =>
        `<div class="cv-item" onclick="Group.open('${E(g.id)}')"><div class="cv-gav" style="background:${grad(g.id)}">${E((g.name || 'G').trim().charAt(0))}</div>
        <div class="cv-main"><div class="cv-nm">${E(g.name)} <i class="fa-solid fa-user-group" style="font-size:11px;opacity:.55"></i></div><div class="cv-lt">${E(g.last || '')}</div></div>
        <div class="cv-side"><span class="cv-tm">${g.lastTime ? tm(g.lastTime) : ''}</span></div></div>`).join('');
}
async function create(name, type, picks){
    const u = me(); if (!db() || !u.uid) return null;
    const gid = 'g' + Date.now().toString(36), now = Date.now(), members = [u.uid].concat(picks);
    const g = { name, type, owner: u.uid, members, created: now, last: (u.name || 'আপনি') + ' গ্রুপ তৈরি করেছেন', lastTime: now };
    await db().collection('groups').doc(gid).set(g);
    await Promise.all(members.map(m => db().collection('userGroups').doc(m).set({ [gid]: { name } }, { merge: true })));
    await db().collection('groups').doc(gid).collection('msgs').doc('m0').set({ sys: true, text: (u.name || 'আপনি') + ' গ্রুপ তৈরি করেছেন', t: now });
    items[gid] = Object.assign({ id: gid }, g); window.dispatchEvent(new Event('moi-group'));
    return gid;
}
function open(gid){
    const g = items[gid]; if (!g) return; close();
    const o = document.createElement('div'); o.id = 'grOv';
    o.innerHTML = `<div class="gr-hd"><button onclick="Group.close()"><i class="fa-solid fa-arrow-left"></i></button><div class="gr-av" style="background:${grad(gid)}">${E(g.name.trim().charAt(0))}</div>
      <div class="n"><b>${E(g.name)}</b><small>${(g.members || []).length} জন সদস্য · ${g.type ? 'সর্বসাধারণ' : 'ব্যক্তিগত'}</small></div></div>
      <div class="gr-msgs" id="grM"></div>
      <div class="gr-in"><input id="grI" placeholder="মেসেজ লিখুন…"><button onclick="Group.send('${E(gid)}')"><i class="fa-solid fa-paper-plane"></i></button></div>`;
    document.body.appendChild(o);
    $('#grI').onkeydown = e => { if (e.key === 'Enter') send(gid); };
    unsub = db().collection('groups').doc(gid).collection('msgs').onSnapshot(s => {
        const a = []; s.forEach(d => a.push(d.data())); a.sort((x, y) => x.t - y.t);
        const M = $('#grM'); if (!M) return;
        M.innerHTML = a.map(m => m.sys ? `<div class="gr-sys">${E(m.text)}</div>` : m.from === me().uid
            ? `<div class="gr-m me"><div class="gr-b">${E(m.text)}<span class="t">${tm(m.t)}</span></div></div>`
            : `<div class="gr-m"><img src="${E(m.photo || window.GUEST_AVATAR || '')}"><div class="gr-b"><span class="s">${E(m.name)}</span>${E(m.text)}<span class="t">${tm(m.t)}</span></div></div>`).join('');
        M.scrollTop = M.scrollHeight;
    });
}
async function send(gid){
    const i = $('#grI'), v = (i.value || '').trim(); if (!v) return; i.value = '';
    const u = me(), now = Date.now();
    await db().collection('groups').doc(gid).collection('msgs').doc('m' + now.toString(36)).set({ from: u.uid, name: u.name || '', photo: u.photo || '', text: v, t: now });
    db().collection('groups').doc(gid).set({ last: (u.name || '') + ': ' + v, lastTime: now }, { merge: true });
    if (items[gid]){ items[gid].last = (u.name || '') + ': ' + v; items[gid].lastTime = now; }
}
function close(){ if (unsub){ try { unsub(); } catch(e){} unsub = null; } const o = $('#grOv'); if (o) o.remove(); window.dispatchEvent(new Event('moi-group')); }
window.Group = { load, rowsHTML, create, open, send, close, get items(){ return items; } };
window.addEventListener('moi-group', () => { try { if (typeof renderList === 'function') renderList(); } catch(e){} });
setTimeout(load, 1500);
})();
