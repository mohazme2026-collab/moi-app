/* home/home.js — Home পেজের মূল কাজ (Init, User, Chat, Nav, ট্যাব) */

console.log('[MOI HOME] LIVE MODE (Firebase)');

/* ═══ লিংক ═══ */
window.LINKS = {
    room      : URLS.room,
    ownerRoom : URLS.room,
    chat      : URLS.chat,
    me        : URLS.me
};

/* ═══ ইউজার স্টেট ═══ */
window.user = { uid:'', name:'User', photo:'', email:'', country:'', voice:'', moiId:'', myRoomUid:'', diamonds:0, role:'user' };
window.userReady = false;

/* ═══ আইকন বসানো (home/icons.js থেকে) ═══ */
function setupIcons(){
    const set = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html; };
    set('logoIc', HIC.logo);
    set('diaIc', HIC.gem);
    set('searchToggle', HIC.search);
    set('bellBtn', HIC.bell);
    set('segRooms', HIC.live + 'লাইভ রুম');
    set('segExplore', HIC.compass + 'আবিষ্কার');
    set('btnShuffle', HIC.shuffle);
    set('navRoom', '<img class="ni n0" src="../assets/nav/room.png" alt=""><img class="ni n1" src="../assets/nav/room_on.png" alt=""><span>রুম</span>');
    set('navGame', '<img class="ni n0" src="../assets/nav/game.png" alt=""><img class="ni n1" src="../assets/nav/game_on.png" alt=""><span>গেম</span>');
    set('navVideo', '<img class="ni n0" src="../assets/nav/video.png" alt=""><img class="ni n1" src="../assets/nav/video_on.png" alt=""><span>ভিডিও</span>');
    set('navChat', '<img class="ni n0" src="../assets/nav/chat.png" alt=""><img class="ni n1" src="../assets/nav/chat_on.png" alt=""><span>চ্যাট</span>' + '<em id="chatBadge">0</em>');
    set('navMe', '<img class="ni n0" src="../assets/nav/me.png" alt=""><img class="ni n1" src="../assets/nav/me_on.png" alt=""><span>আমি</span>');
}
setupIcons();

/* ═══ ইউজার সেট করা (Firebase প্রোফাইল থেকে) ═══ */
function initUser(){
    const p = MOIAuth.profile;
    if (!p || !MOIAuth.user) return false;
    Object.assign(window.user, {
        uid: MOIAuth.user.uid, name: p.name || 'User', photo: p.photo || '', email: '',
        country: p.country || '', voice: p.voice || '', moiId: p.moiId || '',
        myRoomUid: p.myRoomUid || '', diamonds: p.diamonds || 0, role: p.role || 'user', isGuest: MOIAuth.isGuest
    });
    window.userReady = true;
    return true;
}

/* ═══ ইউজার রেন্ডার (উপরের গোল প্রোফাইল ছবি) ═══ */
function renderUser(){
    const ring = document.getElementById('btnProfile');
    const img = document.getElementById('userAvatar');
    const init = document.getElementById('meInit');
    if (init) init.textContent = ((window.user.name || 'U').trim()[0] || 'U').toUpperCase();
    if (img && window.user.photo){
        img.src = window.user.photo;
        if (ring) ring.classList.add('has');
    } else if (ring) ring.classList.remove('has');
}

/* ═══ বেল, ডায়মন্ড, কুইক-অ্যাকশন ডট ═══ */
function refreshHomeStats(){
    if (!window.MOI || !MOI.me()) return;
    const m = MOI.me();
    const dv = document.getElementById('diaVal'); if (dv) dv.textContent = MOI.fmt(m.diamonds || 0);
    refreshQuickDots();
    MOI.refreshBells();
}
function initFeatures(){
    initQuickActions();
    if (!window.MOI) return;
    MOI.bindBell(document.getElementById('bellBtn'));
    const pill = document.getElementById('diaPill');
    if (pill) pill.addEventListener('click', () => { location.href = window.LINKS.me + '#wallet'; });
    ['moi:diamonds','moi:xp','moi:followers'].forEach(ev => window.addEventListener(ev, refreshHomeStats));
    document.addEventListener('click', () => setTimeout(refreshHomeStats, 400));
    refreshHomeStats();
}

/* ═══ Nav Active State ═══ */
function setNavActive(which){
    const room = document.getElementById('navRoom');
    const chat = document.getElementById('navChat');
    const me   = document.getElementById('navMe');
    ['Game','Video'].forEach(k => { const b = document.getElementById('nav' + k); if (b) b.classList.toggle('on', which === k.toLowerCase()); });
    if (room) room.classList.toggle('on', which === 'room');
    if (chat) chat.classList.toggle('on', which === 'chat');
    if (me)   me.classList.toggle('on', which === 'me');
}

/* ═══ উপরের ট্যাব: লাইভ রুম / আবিষ্কার ═══ */
function showView(which){
    document.getElementById('v-home').hidden = which !== 'rooms';
    document.getElementById('v-explore').hidden = which !== 'explore';
    document.querySelectorAll('#seg button').forEach(b => b.classList.toggle('on', b.dataset.t === which));
}
function initTabs(){
    const sg = document.getElementById('seg');
    if (sg) sg.addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        showView(b.dataset.t);
        window.scrollTo({ top:0 });
    });
    document.getElementById('btnProfile').addEventListener('click', () => { location.href = window.LINKS.me; });
}

/* ═══ Chat ═══ */
let chatOpen = false;

window.openChat = (targetUid, targetName) => {
    const overlay = document.getElementById('chatOverlay');
    const frame = document.getElementById('chatFrame');
    const loading = document.getElementById('chatLoading');
    loading.classList.remove('hidden');

    let url = window.LINKS.chat;
    if (targetUid){
        const u = new URL(window.LINKS.chat, location.href);
        u.searchParams.set('targetUid', targetUid);
        if (targetName) u.searchParams.set('targetName', targetName);
        url = u.toString();
    }
    frame.src = url;
    frame.onload = () => loading.classList.add('hidden');
    overlay.classList.add('show');
    document.body.classList.remove('chat-conv');
    document.body.classList.add('chat-open');
    chatOpen = true;
    document.body.style.overflow = 'hidden';

    setNavActive('chat');
};

window.closeChat = () => {
    document.getElementById('chatOverlay').classList.remove('show');
    document.body.classList.remove('chat-open', 'chat-conv');
    chatOpen = false;
    document.body.style.overflow = '';
    setTimeout(() => { document.getElementById('chatFrame').src = 'about:blank'; }, 300);

    setNavActive('room');
};

/* ═══ Bottom Nav ═══ */
function showSoon(which){
    try{ window.MOIVProfile && MOIVProfile.close(); }catch(e){}
    if (chatOpen) closeChat();
    setNavActive(which); setTimeout(() => { const o2 = document.getElementById('soon'); if (window.MOIGame && document.getElementById('gpg') && !document.getElementById('gpg').hidden) setNavActive('game'); }, 700);
    const o = document.getElementById('soon'); o.hidden = false;
    document.getElementById('soonT').textContent = which === 'game' ? 'গেম' : 'ভিডিও';
    if (which === 'game' && window.MOIGame){ o.hidden = true; MOIGame.show(); } else if (window.MOIGame) MOIGame.hide();
    if (which === 'video' && window.MOIVideo){ o.hidden = true; MOIVideo.show(); setTimeout(()=>setNavActive('video'),400); } else if (window.MOIVideo) MOIVideo.hide();
}
function hideSoon(){ try{ window.MOIVProfile && MOIVProfile.close(); }catch(e){} if (window.MOIGame) MOIGame.hide(); if (window.MOIVideo) MOIVideo.hide(); const o = document.getElementById('soon'); if (o) o.hidden = true; }
function initNav(){
    if (window.__navBound) return; window.__navBound = true;
    document.getElementById('navGame').addEventListener('click', () => showSoon('game'));
    document.getElementById('navVideo').addEventListener('click', () => showSoon('video'));
    try { const t = new URLSearchParams(location.search).get('tab'); if (t === 'game' || t === 'video') showSoon(t); } catch(e){}
    document.getElementById('navRoom').addEventListener('click', () => {
        hideSoon();
        if (chatOpen){ closeChat(); return; }
        setNavActive('room');
        showView('rooms');
        window.scrollTo({ top:0, behavior:'smooth' });
    });

    document.getElementById('navChat').addEventListener('click', () => {
        hideSoon();
        if (chatOpen) closeChat();
        else window.openChat();
    });

    document.getElementById('navMe').addEventListener('click', () => {
        if (chatOpen) closeChat();
        setNavActive('me');
        setTimeout(() => location.href = window.LINKS.me, 120);
    });
}

/* ═══ সব শুরু করা ═══ */
/* নেটওয়ার্ক ধীর হলেও নিচের বাটন কাজ করবে */
document.addEventListener('DOMContentLoaded', () => { try { if (!window.__navBound) initNav(); } catch(e){} });
(async () => {
    try {
        const u = await MOIReady;
        if (!u){ location.replace(URLS.login); return; }

        /* নিচের বাটন সবার আগে চালু — নিচের কোনো ধাপে ভুল হলেও পেজ বদল কাজ করবে */
        const step = (fn) => { try { fn(); } catch(e){ console.warn('[INIT step]', fn && fn.name, e); } };
        step(initNav);
        const ok = initUser();
        if (!ok){ return; }

        step(renderUser);
        step(initTabs);
        step(initMyRail);
        step(initRoomsUI);
        step(renderMyRail);
        step(initModal);
        step(initFeatures);
        /* প্যানেল বাটন এখন Me পেজে */

        setNavActive('room');
        /* Me পেজের নিচের বার থেকে Messages চাপলে এখানে এসে চ্যাট খুলে যাবে */
        try { if (new URLSearchParams(location.search).get('chat') === '1'){ window.openChat(); history.replaceState(null, '', location.pathname); } } catch(e){}

        /* লাইভ আপডেট: রুম লিস্ট, প্রোফাইল, শ্রোতার সংখ্যা, রুমে কে কে আছে */
        window.addEventListener('moi:sync', (e) => {
            const k = e.detail && e.detail.key;
            if (k === 'moi_demo_rooms' || k === 'moi_room_counts' || k === 'moi_room_users'){ renderHotRooms(); renderMyRail(); }
            if (k === 'moi_demo_users'){ initUser(); renderUser(); renderHotRooms(); renderMyRail(); refreshHomeStats(); }
        });
        MOISync.watch('moi_room_counts');
        MOISync.watch('moi_room_users');

        console.log('%c[MOI HOME] ✅ ready — ' + window.user.name + ' (' + window.user.moiId + ')', 'color:#20e3b2;font-weight:800');
    } catch(err){
        console.error('[INIT] fatal:', err);
    }
})();

/* ভূমিকা অনুযায়ী প্যানেলের শর্টকাট (Developer / Super Admin / Distributor) */
function initPanelLink(){
    const panel = MOIAuth.panelFor(window.user.role);
    if (!panel || document.getElementById('panelLink')) return;
    const b = document.createElement('a');
    b.id = 'panelLink'; b.href = '../' + panel; b.className = 'panel-link';
    b.innerHTML = '<i class="fa-solid fa-shield-halved"></i> ' + (window.user.role === 'developer' ? 'Developer Panel' : window.user.role === 'superadmin' ? 'Admin Panel' : 'Distributor Panel');
    document.body.appendChild(b);
}

/* চ্যাটে কারো কথোপকথন খুললে নিচের ৩ বাটন লুকায়, ← দিয়ে লিস্টে ফিরলে আবার আসে */
window.addEventListener('message', e => {
    if (e.data && typeof e.data.moiChatConv === 'boolean') document.body.classList.toggle('chat-conv', e.data.moiChatConv && chatOpen);
});

/* শেয়ার লিংক (moi://v/<id> বা https://…/v/<id>) থেকে অ্যাপ খুললে সরাসরি ভিডিওতে যাও */
(function(){
  function go(u){ try{ const m = String(u||'').match(/(?:moi:\/\/|\/)v\/([A-Za-z0-9_\-]+)/); if(!m) return; setTimeout(()=>{ showSoon('video'); setTimeout(()=>window.MOIVideo && MOIVideo.open(m[1]), 200); }, 1200); }catch(e){} }
  try{ const A = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.App;
    if (A){ A.addListener('appUrlOpen', e => go(e.url)); A.getLaunchUrl && A.getLaunchUrl().then(r => r && go(r.url)).catch(()=>{}); } }catch(e){}
  const q = new URLSearchParams(location.search).get('v'); if (q) go('/v/' + q);
})();
