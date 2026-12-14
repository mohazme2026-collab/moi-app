/* chat/attach.js — ⊕ প্যানেল (৭ কাজ) · ইমোজি প্যানেল · একসাথে অনেক ছবি/ভিডিও · কল-কার্ড লগ */
(function(){
'use strict';
const $ = id => document.getElementById(id);
const E = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const WORKER = 'https://moi-api.mohazme2026.workers.dev';
let mode = null, panel = null, tab = 'e', sel = [], hd = false;
const T = m => { try { (window.toast || MOI.toast)(m); } catch(_){} };
const fileDU = f => new Promise(r => { const x = new FileReader(); x.onload = e => r(e.target.result); x.readAsDataURL(f); });
function pick(accept, multi, capture){
    return new Promise(res => {
        const i = document.createElement('input'); i.type = 'file'; i.accept = accept; if (multi) i.multiple = true; if (capture) i.setAttribute('capture', capture);
        i.style.display = 'none'; document.body.appendChild(i);
        i.onchange = () => { const a = Array.from(i.files || []); i.remove(); res(a); };
        i.click();
    });
}
function close(){ mode = null; if (panel){ panel.remove(); panel = null; } const ic = document.querySelector('.input-box .emoji-trigger'); if (ic) ic.className = 'fa-regular fa-face-smile emoji-trigger'; }
function open(m){
    const had = panel; if (panel){ panel.remove(); panel = null; }
    if (mode === m && had){ close(); return; }
    mode = m; panel = document.createElement('div'); panel.className = 'ib-panel';
    const scr = $('chatFooter').parentNode; scr.appendChild(panel);
    const ic = document.querySelector('.input-box .emoji-trigger');
    if (ic) ic.className = (m === 'emoji' ? 'fa-regular fa-keyboard' : 'fa-regular fa-face-smile') + ' emoji-trigger';
    if (m === 'attach') drawAttach(); else drawEmoji();
    setTimeout(() => { const b = $('chatBody'); if (b) b.scrollTop = b.scrollHeight; }, 50);
}
/* ── ⊕ প্যানেল ── */
const ITEMS = [
    ['gal', 'গ্যালারি', 'fa-solid fa-image', '#3b82f6'], ['cam', 'ক্যামেরা', 'fa-solid fa-camera', '#444'],
    ['loc', 'অবস্থান', 'fa-solid fa-location-dot', '#1fc35a'], ['con', 'পরিচিতি', 'fa-solid fa-address-card', '#16a89a'],
    ['file', 'ফাইল', 'fa-solid fa-folder', '#f5a800'], ['aud', 'অডিও', 'fa-solid fa-music', '#22b35e'],
    ['tr', 'অনুবাদ করুন', 'fa-solid fa-language', '#f0508c']];
function drawAttach(){
    panel.innerHTML = '<div class="ib-grid">' + ITEMS.map(x => `<button data-k="${x[0]}"><span class="ci"><i class="${x[2]}" style="color:${x[3]}"></i></span>${x[1]}</button>`).join('') + '</div>';
    panel.querySelectorAll('button').forEach(b => b.onclick = () => run(b.dataset.k));
}
async function run(k){
    if (k === 'gal'){ const f = await pick('image/*,video/*', true); if (f.length) gallery(f); }
    else if (k === 'cam'){ const f = await pick('image/*', false, 'environment'); if (f.length) gallery(f); }
    else if (k === 'loc') location_();
    else if (k === 'con') contacts();
    else if (k === 'file'){ const f = (await pick('*/*', false))[0]; if (f) sendBig(f, 'file'); }
    else if (k === 'aud'){ const f = (await pick('audio/*', false))[0]; if (f) sendBig(f, 'audio'); }
    else if (k === 'tr') translate();
}
async function sendBig(f, type){
    if (f.size > 15 * 1024 * 1024) return T('ফাইল বড়! ১৫ MB-এর কম দিন');
    close(); const c = await fileDU(f);
    pushMsg(type === 'file' ? { type, content: c, name: f.name, size: f.size } : { type, content: c, duration: 0, mime: f.type });
}
function location_(){
    if (!navigator.geolocation) return T('এই ডিভাইসে অবস্থান পাওয়া যায় না');
    T('📍 অবস্থান খোঁজা হচ্ছে…');
    navigator.geolocation.getCurrentPosition(p => { close(); pushMsg({ type: 'location', lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6) }); },
        () => T('অবস্থান পাওয়া যায়নি — অনুমতি চালু করুন'), { enableHighAccuracy: true, timeout: 12000 });
}
function contacts(){
    const list = Object.keys(typeof myFriends !== 'undefined' ? myFriends : {}).map(u => (typeof allUsers !== 'undefined' && allUsers[u]) || null).filter(Boolean);
    if (!list.length) return T('কোনো বন্ধু নেই');
    window.__atC = list;
    MOI.sheet('পরিচিতি পাঠান', '<div class="tl-sheet">' + list.map((u, i) => `<button onclick="__atSendC(${i})">${E(u.name || 'User')} <small style="opacity:.55">· ${E(u.moiId || '')}</small></button>`).join('') + '</div>');
}
window.__atSendC = i => { const u = window.__atC[i]; try { MOI.close(); } catch(_){} close(); pushMsg({ type: 'contact', uid: u.uid, name: u.name, photo: u.photo || u.avatar || '', moiId: u.moiId || '' }); };
function translate(){
    const inp = $('messageInput'); if (!inp.value.trim()) return T('আগে মেসেজ বক্সে লিখুন, তারপর অনুবাদ করুন');
    const L = [['en', 'English'], ['bn', 'বাংলা'], ['hi', 'हिन्दी'], ['ar', 'العربية'], ['ur', 'اردو']];
    MOI.sheet('অনুবাদ করুন', '<div class="tl-sheet">' + L.map(l => `<button onclick="__atTr('${l[0]}')">${l[1]}</button>`).join('') + '</div>');
}
window.__atTr = async to => {
    try { MOI.close(); } catch(_){} const inp = $('messageInput'); T('🌐 অনুবাদ হচ্ছে…');
    try {
        const r = await fetch(WORKER + '/api/translate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ to, texts: [inp.value] }) });
        const j = await r.json(); const v = j && j.tr && j.tr[0];
        if (!v) throw 0; inp.value = v; inp.dispatchEvent(new Event('input')); close();
    } catch(_){ T('অনুবাদ হয়নি, আবার চেষ্টা করুন'); }
};
/* ── ছবি/ভিডিও বাছাই পর্দা ── */
async function gallery(files){
    for (const f of files){ if (f.size > 15 * 1024 * 1024){ T('বড় ফাইল বাদ: ' + f.name); continue; } sel.push({ f, u: URL.createObjectURL(f), v: /^video/.test(f.type) }); }
    drawG();
}
function drawG(){
    let o = $('gpOv'); if (!o){ o = document.createElement('div'); o.id = 'gpOv'; o.className = 'gp'; $('chatFooter').parentNode.appendChild(o); }
    if (!sel.length){ o.remove(); return; }
    o.innerHTML = `<div class="gp-h"><i class="fa-solid fa-xmark" id="gpX"></i>গ্যালারি</div>
      <div class="gp-g">${sel.map((s, i) => `<div class="it" data-i="${i}" style="background-image:url('${s.v ? '' : s.u}')">${s.v ? '<video src="' + s.u + '#t=0.1" style="width:100%;height:100%;object-fit:cover" muted></video><s>🎬</s>' : ''}<u>${i + 1}</u></div>`).join('')}<div class="it add" id="gpAdd"><i class="fa-solid fa-plus"></i></div></div>
      <div class="gp-f"><button class="gp-hd ${hd ? 'on' : ''}" id="gpHd">HD</button><button class="gp-send" id="gpS"><i class="fa-solid fa-paper-plane"></i><b>${sel.length}</b></button></div>`;
    $('gpX').onclick = () => { sel = []; drawG(); };
    $('gpHd').onclick = () => { hd = !hd; $('gpHd').classList.toggle('on', hd); };
    $('gpAdd').onclick = async () => { const f = await pick('image/*,video/*', true); if (f.length) gallery(f); };
    o.querySelectorAll('.it[data-i] u').forEach(u => u.onclick = e => { e.stopPropagation(); sel.splice(+u.parentNode.dataset.i, 1); drawG(); });
    $('gpS').onclick = async () => {
        const list = sel; sel = []; drawG(); close();
        for (const s of list){ const c = await fileDU(s.f); await pushMsg({ type: s.v ? 'video' : 'image', content: c, hd }); }
    };
}
/* ── ইমোজি প্যানেল ── */
let recent = []; try { recent = JSON.parse(localStorage.getItem('moi_emoji_recent') || '[]'); } catch(_){}
if (!recent.length) recent = ['💋', '🌹', '❤️', '😭', '😆', '💕', '😡', '😂', '👍', '💔', '🤔', '😊', '😘', '😋', '🙏', '😢'];
function drawEmoji(){
    const cats = (typeof EMOJI_CATS !== 'undefined' ? EMOJI_CATS : []);
    const sec = tab === 'e'
        ? `<div class="em-h">ঘন ঘন ব্যবহৃত</div><div class="em-g">${recent.slice(0, 16).map(x => `<span>${x}</span>`).join('')}</div>` + cats.map((c, i) => `<div class="em-h" id="emc${i}">${E(c.name)}</div><div class="em-g">${c.list.map(x => `<span>${x}</span>`).join('')}</div>`).join('')
        : `<div class="em-g big">${['👍', '❤️', '😂', '😭', '😡', '🔥', '🎉', '🙏', '😘', '💔', '😍', '👏'].map(x => `<span>${x}</span>`).join('')}</div>`;
    panel.innerHTML = `<div class="em-top"><div class="em-tabs"><b data-t="s" class="${tab === 's' ? 'on' : ''}"><i class="fa-regular fa-thumbs-up"></i></b><b data-t="e" class="${tab === 'e' ? 'on' : ''}"><i class="fa-regular fa-face-smile"></i></b></div></div><div class="em-body">${sec}</div>
      <div class="em-bar"><i class="fa-solid fa-clock-rotate-left on"></i>${cats.slice(0, 5).map((c, i) => `<i data-c="${i}">${Array.from(c.name)[0]}</i>`).join('')}<i class="fa-solid fa-delete-left" id="emDel"></i></div>`;
    panel.querySelectorAll('.em-tabs b').forEach(b => b.onclick = () => { tab = b.dataset.t; drawEmoji(); });
    panel.querySelectorAll('.em-bar i[data-c]').forEach(b => b.onclick = () => { const t = $('emc' + b.dataset.c); if (t) t.scrollIntoView({ block: 'start' }); });
    $('emDel').onclick = () => { const i = $('messageInput'); i.value = Array.from(i.value).slice(0, -1).join(''); i.dispatchEvent(new Event('input')); };
    panel.querySelectorAll('.em-g span').forEach(s => s.onclick = () => {
        const x = s.textContent;
        recent = [x].concat(recent.filter(y => y !== x)).slice(0, 16); try { localStorage.setItem('moi_emoji_recent', JSON.stringify(recent)); } catch(_){}
        if (tab === 's'){ pushMsg({ type: 'emoji', emoji: x }); return; }
        const i = $('messageInput'); i.value += x; i.dispatchEvent(new Event('input'));
    });
}
/* ── কল লগ: কল শেষে চ্যাটে কার্ড ── */
function wrapCall(){
    const orig = window.startCall; if (!orig || orig.__w) return;
    window.startCall = async function(){
        const peer = window.currentChatUid; let C = null; try { C = window.top.MOICall; } catch(_){}
        await orig.apply(this, arguments);
        if (!C || !C.active) return;
        let started = 0, seen = false;
        const iv = setInterval(() => {
            const s = C.state;
            if (s && s.startedAt) started = s.startedAt;
            if (s) seen = true;
            if (!s && seen){ clearInterval(iv);
                const dur = started ? Math.round((Date.now() - started) / 1000) - 1 : 0;
                const prev = window.currentChatUid; window.currentChatUid = peer;
                pushMsg({ type: 'call', result: started ? 'done' : 'missed', dur: Math.max(0, dur) }); window.currentChatUid = prev;
            }
        }, 600);
    };
    window.startCall.__w = 1;
}
function init(){
    const f = $('chatFooter'); const plus = f && f.querySelector('.ib-plus'); const ic = document.querySelector('.input-box .emoji-trigger');
    if (!plus || !ic || plus.dataset.at) return setTimeout(init, 150);
    plus.dataset.at = 1; plus.onclick = e => { e.stopPropagation(); open('attach'); };
    ic.removeAttribute('onclick'); ic.addEventListener('click', e => { e.stopPropagation(); if (mode === 'emoji'){ close(); $('messageInput').focus(); } else { $('messageInput').blur(); open('emoji'); } });
    $('messageInput').addEventListener('focus', close);
    wrapCall();
    window.CxAttach = { open, close };
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(init, 0)); else setTimeout(init, 0);
})();
