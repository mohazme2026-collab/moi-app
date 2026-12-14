/* chat/reqchat.js — বার্তা-অনুরোধ: বন্ধু/পারস্পরিক ফলো না হলে সর্বোচ্চ ৩টা লেখা বার্তা পাঠানো যায়।
   বার্তা প্রাপকের চ্যাটে যায় না — শুধু তার রিকোয়েস্টের ভিতরে দেখা যায়। গ্রহণ করলে সব খুলে যায়। */
(function(){
'use strict';
const LIMIT = 3;
const $ = id => document.getElementById(id);
const BN = s => String(s).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
const me = () => window.me || {};
const S = () => window.MOISync;
const arr = v => Array.isArray(v) ? v : (v && typeof v === 'object' ? Object.keys(v) : []);
const flw = (u, t) => { try { return arr(S().get('moi_follow_' + u + '_' + t, [])); } catch(_){ return []; } };
const ckey = u => 'moi_reqcnt_' + me().uid + '_' + u;
const used = u => { try { return +localStorage.getItem(ckey(u)) || 0; } catch(_){ return 0; } };
function mode(uid){
    if (!uid || !me().uid) return 'none';
    if (typeof myBlocked !== 'undefined' && myBlocked[uid]) return 'blocked';
    if (typeof myFriends !== 'undefined' && myFriends[uid]) return 'full';
    if (flw(me().uid, 'following').includes(uid) && flw(me().uid, 'followers').includes(uid)) return 'full';
    if (typeof myRequests !== 'undefined' && myRequests[uid]) return 'incoming';
    return 'req';
}
const left = uid => Math.max(0, LIMIT - used(uid));
function hdr(uid){
    const u = (typeof allUsers !== 'undefined' && allUsers[uid]) || window.currentChatUser || {};
    const fg = flw(uid, 'following').length, fr = flw(uid, 'followers').length;
    return '<div id="rqHd" style="text-align:center;padding:26px 20px 18px"><img src="' + (u.photo || window.GUEST_AVATAR || '') + '" style="width:96px;height:96px;border-radius:50%;object-fit:cover"><div style="font:700 20px \'Hind Siliguri\',system-ui;margin-top:10px">' + String(u.name || '').replace(/</g, '&lt;') + '</div><div style="opacity:.6;font-size:14px;margin-top:4px">' + BN(fg) + ' অনুসরণ করছেন · ' + BN(fr) + ' জন অনুসরণকারী</div></div>';
}
function paint(){
    const uid = window.currentChatUid; if (!uid) return;
    const m = mode(uid), footer = $('chatFooter'), cta = $('addFriendCta'), call = $('callBtn');
    let note = $('rqNote'); if (note) note.remove(); const old = $('rqHd'); if (old) old.remove();
    if (m === 'full' && !(typeof myFriends !== 'undefined' && myFriends[uid])){ footer.style.display = ''; cta.style.display = 'none'; if (call) call.style.display = ''; return; }
    if (m === 'incoming'){
        const r = myRequests[uid] || {}, msgs = r.msgs || [];
        if (msgs.length){ const af = cta.querySelector('.af-msg'); if (af) af.innerHTML = '<b>' + msgs.length + 'টি বার্তা:</b><br>' + msgs.map(x => '“' + String(x).replace(/</g, '&lt;') + '”').join('<br>'); }
        return;
    }
    if (m !== 'req') return;
    footer.style.display = ''; cta.style.display = 'none'; if (call) call.style.display = 'none';
    const body = $('chatBody'); if (body) body.insertAdjacentHTML('afterbegin', hdr(uid));
    const l = left(uid), inp = $('messageInput');
    note = document.createElement('div'); note.id = 'rqNote'; note.style.cssText = 'text-align:center;font-size:14px;opacity:.65;padding:10px 24px;line-height:1.5';
    note.textContent = l > 0 ? 'তারা উত্তর দেওয়ার আগে আপনি আরও ' + BN(l) + 'টি বার্তা পাঠাতে পারবেন।' : 'তারা গ্রহণ না করা পর্যন্ত আর বার্তা পাঠানো যাবে না।';
    footer.parentNode.insertBefore(note, footer);
    if (inp){ inp.disabled = l <= 0; inp.placeholder = l > 0 ? 'বার্তা...' : 'অনুরোধ গ্রহণের অপেক্ষা…'; }
    ['imageInput','videoInput','micBtn'].forEach(i => { const e = $(i); if (e) e.disabled = true; });
    const pl = document.querySelector('.ib-plus'), img = document.querySelector('.ib-img'); if (pl) pl.style.display = 'none'; if (img) img.style.display = 'none';
}
/* পাঠানোর আগে: অনুমতি */
function before(payload){
    const uid = window.currentChatUid; if (mode(uid) !== 'req') return true;
    if (payload.type !== 'text'){ (window.toast || alert)('অনুরোধ গ্রহণের আগে শুধু লেখা পাঠানো যাবে'); return false; }
    if (left(uid) <= 0){ (window.toast || alert)('তারা গ্রহণ না করা পর্যন্ত আর বার্তা পাঠানো যাবে না'); return false; }
    return true;
}
/* পাঠানোর পরে: রিকোয়েস্টে বার্তা জমা + গণনা */
function after(payload){
    const uid = window.currentChatUid; if (mode(uid) !== 'req') return;
    try { localStorage.setItem(ckey(uid), String(used(uid) + 1)); } catch(_){}
    const m = me().uid, sentNow = (typeof mySentRequests !== 'undefined' && mySentRequests[uid]);
    if (!sentNow && window.Plus && Plus.req) Plus.req(uid);
    try {
        const th = Object.assign({}, S().get('moi_friend_requests_' + uid, {}) || {});
        const r = th[m] || { fromUid: m, fromName: me().name || 'User', fromPhoto: me().photo || '', ts: Date.now() };
        r.msgs = (r.msgs || []).concat(String(payload.content || '')).slice(-LIMIT); th[m] = r;
        S().set('moi_friend_requests_' + uid, th);
    } catch(_){}
    paint();
}
function init(){
    const o = window.updateFriendStatus; if (!o || o.__rq) return setTimeout(init, 200);
    window.updateFriendStatus = function(){ const r = o.apply(this, arguments); try { paint(); setTimeout(paint, 250); } catch(e){} return r; };
    window.updateFriendStatus.__rq = 1;
    window.CxReq = { mode, left, before, after, paint };
}
init();
})();
