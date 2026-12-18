/* chat/activity.js — কার্ড + পেজ: কার্যকলাপ / নতুন অনুসরণকারীরা
   Activity.add({uid, kind:'like'|'comment'|'post'|'view'|'follow', what:'ভিডিও'|'স্টোরি'|'পোস্ট'|'মন্তব্য', thumb, pri}) — ভিডিও সিস্টেম এলে এটা ডাকলেই এখানে দেখাবে */
(function(){
'use strict';
const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $ = id => document.getElementById(id);
const me = () => window.me || {};
const S = () => window.MOISync;
const AV = () => window.GUEST_AVATAR || '';
const BN = s => String(s).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
const jget = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch(_){ return d; } };
const jset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch(_){} };
const K = n => 'moi_' + n + '_' + (me().uid || '');
const arr = v => Array.isArray(v) ? v : (v && typeof v === 'object' ? Object.keys(v) : []);
const user = uid => { const u = (typeof allUsers !== 'undefined' && allUsers[uid]) || {}; return { uid, name: u.name || 'User', photo: u.photo || AV() }; };
const lst = t => arr(S() && S().get('moi_follow_' + me().uid + '_' + t, []));
function ago(ts){
    const s = Math.max(0, (Date.now() - ts) / 1000);
    if (s < 60) return 'এইমাত্র'; if (s < 3600) return BN(Math.floor(s / 60)) + 'মিনিট';
    if (s < 86400) return BN(Math.floor(s / 3600)) + 'ঘন্টা'; if (s < 2592000) return BN(Math.floor(s / 86400)) + 'দিন';
    return BN(Math.floor(s / 2592000)) + ' মাস';
}
let tab = 'act', filter = 'all', toastT = null;
function toast(m){ let t = $('acT'); if (!t){ t = document.createElement('div'); t.id = 'acT'; t.className = 'ac-toast'; document.body.appendChild(t); } t.textContent = m; t.style.display = ''; clearTimeout(toastT); toastT = setTimeout(() => { t.style.display = 'none'; }, 2600); }
/* অনুসরণকারী: প্রথম কবে দেখা গেছে — সময়ের জন্য */
function followers(){
    const seen = jget(K('fseen'), {}), blocked = (typeof myBlocked !== 'undefined' && myBlocked) || {}; let ch = false;
    const ids = lst('followers').filter(u => !blocked[u]);
    ids.forEach(u => { if (!seen[u]){ seen[u] = Date.now(); ch = true; } });
    if (ch) jset(K('fseen'), seen);
    return ids.map(u => ({ uid: u, ts: seen[u] })).sort((a, b) => b.ts - a.ts);
}
function acts(){ return jget(K('activity'), []).sort((a, b) => b.ts - a.ts); }
function text(a){
    const k = a.kind, w = a.what || '';
    if (k === 'like') return 'আপনার ' + w + ' লাইক করেছেন।';
    if (k === 'comment') return 'আপনার ' + w + 'তে মন্তব্য করেছেন।';
    if (k === 'post') return 'একটি পোস্ট যোগ করেছেন।';
    if (k === 'view') return 'আপনার প্রোফাইল দেখেছিলেন।';
    return 'আপনাকে অনুসরণ করা শুরু করেছেন।';
}
/* ── কার্ড ── */
function card(){
    const row = $('storyRow'); if (!row || !me().uid) return;
    let c = $('acCard'); if (!c){ c = document.createElement('div'); c.id = 'acCard'; c.className = 'ac-card'; c.onclick = open; row.insertAdjacentElement('afterend', c); }
    const f = followers(), last = jget(K('acopen'), 0), nw = f.filter(x => x.ts > last).length, a = acts()[0];
    const sub = a ? (E(user(a.uid).name) + ' ' + text(a)) : (f[0] ? (E(user(f[0].uid).name) + ' আপনাকে অনুসরণ করা শুরু করেছেন।') : 'নতুন কার্যকলাপ এলে এখানে দেখাবে');
    c.innerHTML = '<div class="ac-ic"><i class="fa-solid fa-heart-pulse"></i>' + (nw ? '<b>' + (nw > 99 ? '99+' : nw) + '</b>' : '') + '</div><div class="ac-t"><h4>কার্যকলাপ ও নতুন অনুসরণকারী</h4><p>' + sub + '</p></div>';
}
/* ── পেজ ── */
function open(){
    close(); jset(K('acopen'), Date.now());
    const o = document.createElement('div'); o.id = 'acOv'; document.body.appendChild(o);
    try { history.pushState({ ac: 1 }, ''); } catch(_){}
    draw();
}
function close(){ const o = $('acOv'); if (o){ o.remove(); card(); } }
window.addEventListener('popstate', () => { const o = $('acOv'); if (o){ o.remove(); card(); } });
const bdn = id => { const e = $(id); return e ? (parseInt(e.textContent) || 0) : 0; };
const reqs = () => Object.values((typeof myRequests !== 'undefined' && myRequests) || {});
const sysRaw = () => { const k = 'moi_inbox_sys_' + (me().uid || ''); try { return (S() ? S().get(k, []) : jget(k, [])) || []; } catch(_){ return []; } };
const sysL = () => sysRaw().filter(x => x && x.id !== 'd1');
function draw(){
    const o = $('acOv'); if (!o) return;
    const FL = { all: 'কার্যকলাপ', like: 'লাইক', comment: 'মন্তব্য', post: 'পোস্ট', view: 'প্রোফাইল ভিউ', shop: 'শপ ও ডায়মন্ড' };
    const bq = reqs().length + sysL().filter(x => !x.seen).length;
    const bd = n => n ? '<em>' + (n > 99 ? '99+' : n) + '</em>' : '';
    o.innerHTML = '<div class="ac-h"><i class="fa-solid fa-arrow-left" id="acBk"></i><div class="ac-tabs"><button data-t="act" class="' + (tab === 'act' ? 'on' : '') + '">' + FL[filter] + ' ▾' + bd(bq) + '</button><button data-t="fol" class="' + (tab === 'fol' ? 'on' : '') + '">নতুন অনুসরণকারীরা</button></div></div><div class="ac-b" id="acB"></div>';
    $('acBk').onclick = () => { try { history.back(); } catch(_){ close(); } };
    o.querySelectorAll('.ac-tabs button').forEach(b => b.onclick = () => {
        if (b.dataset.t === 'act' && tab === 'act') return filterSheet(FL);
        tab = b.dataset.t; draw();
    });
    if (tab === 'act') drawAct(); else drawFol();
}
function filterSheet(FL){
    MOI.sheet('ফিল্টার', '<div style="padding:4px">' + Object.keys(FL).map(k => '<button style="display:block;width:100%;text-align:left;background:none;border:0;color:inherit;font:500 17px system-ui;padding:14px 10px" onclick="Activity._f(\'' + k + '\')">' + FL[k] + (filter === k ? ' ✓' : '') + '</button>').join('') + '</div>');
}
function avatar(uid, ring){ const u = user(uid); return '<div class="ac-av' + (ring ? ' ring' : '') + '"><img src="' + E(u.photo) + '" onerror="this.src=\'' + AV() + '\'"></div>'; }
function hasStory(uid){ try { return !!(window.Story && Story.info && Story.info(uid)); } catch(_){ return false; } }
function reqRow(r){
    const id = E(r.fromUid), u = user(r.fromUid), qs = (r.msgs || []).map(x => '<div>“' + E(x) + '”</div>').join('');
    return '<div class="ac-r ac-rq" data-u="' + id + '">' + avatar(r.fromUid, hasStory(r.fromUid)) + '<div class="ac-x"><b>' + E(r.fromName || u.name) + '</b> আপনাকে বন্ধুর অনুরোধ পাঠিয়েছেন।<small>' + ago(r.ts || Date.now()) + '</small>' + (qs ? '<div class="ac-qs">' + qs + '</div>' : '') +
        '<div class="ac-two"><button class="ac-btn" onclick="Activity.no(\'' + id + '\')">বাতিল</button><button class="ac-btn ok" onclick="Activity.ok(\'' + id + '\')">রাজি</button></div></div></div>';
}
function sysRow(x){
    const amt = x.amt ? Number(x.amt).toLocaleString('en-US') : '', GEM = '<img class="ac-gem" src="../shared/staff/gem.png" alt="💎">';
    const line = x.why ? 'অভিনন্দন, ' + E(x.why) : E(x.body || '');
    return '<div class="ac-r ac-shop"><div class="ac-si">' + (x.img ? '<img src="' + E(x.img) + '">' : GEM) + '</div><div class="ac-x"><b>' + E(x.title || 'সিস্টেম') + '</b><div class="ac-sl">' + line + '</div><small style="margin:0">' + ago(x.ts || Date.now()) + '</small></div>' + (amt ? '<div class="ac-amt">+' + amt + ' ' + GEM + '</div>' : '') + '</div>';
}
function drawAct(){
    const b = $('acB'); let html = '';
    const R = filter === 'all' ? reqs() : [];
    let A = acts(); if (filter !== 'all' && filter !== 'shop') A = A.filter(a => a.kind === filter); if (filter === 'shop') A = [];
    let SY = (filter === 'all' || filter === 'shop') ? sysL() : [];
    const P = A.filter(a => a.pri);
    if (R.length || P.length) html += '<div class="ac-sec">অগ্রাধিকার</div>' + R.map(reqRow).join('') + P.map(actRow).join('');
    const T = A.filter(a => !a.pri).map(a => ({ ts: a.ts, h: actRow(a) })).concat(SY.map(x => ({ ts: x.ts || 0, h: sysRow(x) }))).sort((p, q) => q.ts - p.ts);
    if (T.length) html += '<div class="ac-sec">' + ((R.length || P.length) ? 'অন্যান্য' : 'সাম্প্রতিক') + '</div>' + T.map(x => x.h).join('');
    b.innerHTML = html || '<div class="ac-empty"><i class="fa-regular fa-bell"></i>এখনো কোনো কার্যকলাপ নেই<br>লাইক, মন্তব্য, বন্ধুর অনুরোধ আর শপের খবর এখানে দেখাবে</div>';
    /* সিস্টেম/শপ মেসেজ দেখা হয়ে গেছে */
    try { const k = 'moi_inbox_sys_' + me().uid, L = sysRaw(); if (L.some(x => !x.seen)){ L.forEach(x => { x.seen = true; }); if (S()) S().set(k, L); else jset(k, L); setTimeout(() => { try { window.updateInboxBadges && updateInboxBadges(); } catch(_){} }, 50); } } catch(_){}
}
function actRow(a){ return '<div class="ac-r"' + (a.uid ? ' onclick="openChatWith(\'' + E(a.uid) + '\')"' : '') + '>' + avatar(a.uid, hasStory(a.uid)) + '<div class="ac-x"><b>' + E(user(a.uid).name) + '</b> ' + text(a) + '<small>' + ago(a.ts) + '</small></div>' + (a.thumb ? '<div class="ac-th" style="background-image:url(\'' + E(a.thumb) + '\')"></div>' : '') + '</div>'; }
function btn(uid){ return lst('following').includes(uid) ? '<button class="ac-btn" onclick="Activity.msg(\'' + E(uid) + '\')">বার্তা</button>' : '<button class="ac-btn red" onclick="Activity.fb(\'' + E(uid) + '\')">আপনিও অনুসরণ করুন</button>'; }
function drawFol(){
    const L = followers(), b = $('acB');
    if (!L.length){ b.innerHTML = '<div class="ac-empty"><i class="fa-solid fa-user-plus"></i>এখনো কেউ অনুসরণ করেনি</div>'; return; }
    b.innerHTML = L.map(x => '<div class="ac-r" data-u="' + E(x.uid) + '">' + avatar(x.uid, hasStory(x.uid)) + '<div class="ac-x"><b>' + E(user(x.uid).name) + '</b><br>আপনাকে অনুসরণ করা শুরু করেছেন।<small>' + ago(x.ts) + '</small></div>' + btn(x.uid) + '</div>').join('');
}
function followBack(uid){
    const m = me().uid, mine = lst('following'); if (!mine.includes(uid)){ mine.push(uid); S().set('moi_follow_' + m + '_following', mine); }
    const r = document.querySelector('#acB .ac-r[data-u="' + uid + '"] .ac-btn'); if (r) r.outerHTML = btn(uid);
}
/* বার্তা: বন্ধু হলে চ্যাট খোলে; না হলে অনুরোধ যায়, অন্যজন গ্রহণ করলে চ্যাট চালু */
function msg(uid){ close(); try { history.back(); } catch(_){} setTimeout(() => openChatWith(uid), 60); }
function add(a){ const L = jget(K('activity'), []); L.push(Object.assign({ id: 'a' + Date.now() + Math.random().toString(36).slice(2, 5), ts: Date.now(), kind: 'like', what: 'ভিডিও' }, a)); jset(K('activity'), L.slice(-200)); card(); const o = $('acOv'); if (o && tab === 'act') drawAct(); }
window.Activity = { ok: uid => { try { acceptRequest(uid); } catch(_){} setTimeout(() => { draw(); card(); }, 120); }, no: uid => { try { frDecline(uid); } catch(_){} setTimeout(() => { draw(); card(); }, 120); }, open, close, add, msg, fb: followBack, _f: k => { try { MOI.close(); } catch(_){} filter = k; draw(); }, card };
function boot(){ card();
    const ub = window.updateInboxBadges; if (ub && !ub.__ac){ window.updateInboxBadges = function(){ const r = ub.apply(this, arguments); try { if (!$('acOv')) card(); } catch(_){} return r; }; window.updateInboxBadges.__ac = 1; }
    const rs = window.renderSub; if (rs && !rs.__ac){ window.renderSub = function(){ const r = rs.apply(this, arguments); try { if ($('acOv') && tab === 'req') $('acB').innerHTML = '<div class="ac-pull">' + ($('subBody') ? $('subBody').innerHTML : '') + '</div>'; } catch(_){} return r; }; window.renderSub.__ac = 1; } setInterval(() => { if (!$('acOv')) card(); }, 4000); }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 1200)); else setTimeout(boot, 1200);
window.addEventListener('moi-sync', () => { if (!$('acOv')) card(); });
})();
