/* chat/friends.js — বন্ধু তালিকা, রিকুয়েস্ট, সার্চ */

console.log('[MOI] friends.js loaded');

/* ═══ স্টেট ═══ */
let activeTab = 'friends';
let allUsers = {};
let myFriends = {};
let myRequests = {};
let mySentRequests = {};
let myBlocked = {};
let chatMetas = {};

function isOnline(u){
    if (!u || !u.lastSeen) return false;
    const p = u.prefs && u.prefs.p_online === false;
    return !p && (Date.now() - Number(u.lastSeen)) < 180000;
}
window.isOnline = isOnline;

/* ═══ localStorage থেকে পড়া ═══ */
function loadFriendsData(){
    const uid = window.me ? window.me.uid : null;
    if (!uid) return;

    myFriends = ls_get('moi_friends_' + uid, {}) || {};
    myRequests = ls_get('moi_friend_requests_' + uid, {}) || {};
    mySentRequests = ls_get('moi_sent_requests_' + uid, {}) || {};
    myBlocked = ls_get('moi_blocked_' + uid, {}) || {};
    chatMetas = ls_get('moi_chat_meta_' + uid, {}) || {};

    /* সব ইউজার — ডেমো + লগইন করা */
    allUsers = getAllUsers() || {};
    if (window.me) allUsers[uid] = { ...allUsers[uid], ...window.me };
    /* বন্ধু/অনুরোধের ইউজারদের তথ্য পেছনে এনে নাও */
    Object.keys(myFriends).concat(Object.keys(myRequests)).forEach(x => { if (!allUsers[x] || !allUsers[x].name) getUser(x); });
}

/* ═══ সেভ ═══ */
function saveFriendsData(){
    const uid = window.me ? window.me.uid : null;
    if (!uid) return;
    ls_set('moi_friends_' + uid, myFriends);
    ls_set('moi_friend_requests_' + uid, myRequests);
    ls_set('moi_sent_requests_' + uid, mySentRequests);
    ls_set('moi_blocked_' + uid, myBlocked);
    ls_set('moi_chat_meta_' + uid, chatMetas);
    try { const mm = {}; Object.keys(chatMetas).forEach(k => { if (chatMetas[k] && chatMetas[k].muted) mm[k] = 1; }); localStorage.setItem('moi_muted_' + uid, JSON.stringify(mm)); } catch(e){}   /* শেল-কল/পুশ দেখে */
}

/* ═══ Tab পরিবর্তন ═══ */
window.switchTab = (t) => {
    activeTab = t;
    document.querySelectorAll('.tab').forEach(x => x.classList.toggle('active', x.dataset.tab === t));
    
    renderList();
};

function updateReqBadge(){
    const n = Object.keys(myRequests).length;
    if (window.updateInboxBadges) window.updateInboxBadges();
}

/* ═══ তালিকা রেন্ডার ═══ */
function renderList(){
    const area = document.getElementById('listArea');
    if (!window.me) return;

    if (activeTab === 'requests'){
        const list = Object.values(myRequests);
        if (!list.length){
            area.innerHTML = '<div class="empty"><div class="big">📩</div>এখনো কোনো বন্ধুর অনুরোধ নেই</div>';
            return;
        }
        area.innerHTML = list.map(r => `
            <div class="req-card">
                <img src="${esc(r.fromPhoto || GUEST_AVATAR)}">
                <div class="req-info">
                    <div class="rn">${esc(r.fromName || 'User')}</div>
                    <div class="rt">আপনাকে বন্ধু হতে চায়</div>
                </div>
                <div class="req-actions">
                    <button class="acc" onclick="acceptRequest('${esc(r.fromUid)}')">✓ Accept</button>
                    <button class="blk" onclick="blockRequest('${esc(r.fromUid)}')">Block</button>
                </div>
            </div>`).join('');
        return;
    }

    /* বন্ধু tab */
    const search = ((document.getElementById('searchInput')||{}).value || '').trim().toLowerCase();
    const friendUids = Object.keys(myFriends).filter(uid => !myBlocked[uid]);

    const friends = friendUids.map(uid => {
        const u = allUsers[uid] || {};
        const meta = chatMetas[uid] || {};
        return {
            uid,
            name: u.name || 'User',
            photo: u.photo || u.avatar || GUEST_AVATAR,
            online: isOnline(u),
            lastMsg: meta.lastMessage || '',
            lastType: meta.lastType || 'text',
            lastSender: meta.lastSender || '',
            lastTime: meta.lastTime || 0,
            unread: meta.unread || 0,
            pinned: !!meta.pinned,
            pinnedAt: meta.pinnedAt || 0,
            muted: !!meta.muted,
            hiddenAt: meta.hiddenAt || 0
        };
    }).filter(f => search || !(f.hiddenAt && f.lastTime <= f.hiddenAt)).filter(f => !search || f.name.toLowerCase().includes(search));

    friends.sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        if (a.pinned && b.pinned && a.pinnedAt !== b.pinnedAt) return b.pinnedAt - a.pinnedAt;   /* পিন করা চ্যাট নিজের জায়গায় থাকে, নতুন মেসেজে সরে না */
        if (b.lastTime !== a.lastTime) return b.lastTime - a.lastTime;
        if (a.online !== b.online) return a.online ? -1 : 1;
        return a.name.localeCompare(b.name);
    });
    window.__inboxFriends = friends;

    if (!friends.length){
        if (search) area.innerHTML = '<div class="empty"><div class="big">🔍</div>কোনো বন্ধু পাওয়া যায়নি</div>';
        else area.innerHTML = '<div class="empty"><div class="big">👥</div>এখনো কোনো বন্ধু নেই<br><br>রুমে কারো Profile-এ গিয়ে<br>Add Friend দিন</div>';
        return;
    }

    /* ওপরে স্টোরি-সারি (খোঁজা চললে লুকানো), নিচে মেসেঞ্জার-ধাঁচের তালিকা */
    renderStoryRow(friends, !!search);
    let html = roomRowHTML() + (!search && window.Group ? Group.rowsHTML() : '');
    friends.forEach(f => html += friendRowHTML(f));
    area.innerHTML = html;
}

/* সময়: আজ → 2:42 PM, ৬ দিনের মধ্যে → বার (বুধ), আগে → 5/12 */
function inbTime(ts){
    if (!ts) return '';
    const d = new Date(ts), n = new Date();
    const day = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
    const diff = Math.round((day(n) - day(d)) / 86400000);
    if (diff <= 0){ const h = d.getHours(), m = d.getMinutes(); return (h % 12 || 12) + ':' + (m < 10 ? '0' : '') + m + ' ' + (h >= 12 ? 'PM' : 'AM'); }
    if (diff === 1) return 'গতকাল';
    if (diff < 7) return ['রবি','সোম','মঙ্গল','বুধ','বৃহ','শুক্র','শনি'][d.getDay()];
    return d.getDate() + '/' + (d.getMonth() + 1);
}
/* স্টোরি-সারি: প্রথমে "স্টোরি" ক্যামেরা-টাইল, তারপর বন্ধুরা (মেসেজ না-পড়া আগে, তারপর অনলাইন) — ব্যাজে না-পড়া সংখ্যা */
function renderStoryRow(friends, hide){
    const el = document.getElementById('storyRow'); if (!el) return;
    if (hide){ el.style.display = 'none'; return; }
    el.style.display = '';
    window.__inboxFriends = friends;
    const S = window.Story, inf = id => (S && S.info) ? S.info(id) : null;
    const top = friends.slice().sort((a, b) => (!!inf(b.uid) - !!inf(a.uid)) || (b.unread - a.unread) || ((b.online ? 1 : 0) - (a.online ? 1 : 0)) || (b.lastTime - a.lastTime)).slice(0, 12);
    const my = window.me ? inf(window.me.uid) : null;
    el.innerHTML = '<div class="st-i" onclick="Story.tapMine()"><div class="st-av add' + (my ? ' has' + (my.seen ? ' seen' : '') : '') + '">' + (my ? '<img src="' + esc(window.me.photo) + '" onerror="this.src=\'' + GUEST_AVATAR + '\'">' : '<i class="fa-solid fa-camera"></i>') + '<b class="st-plus" onclick="event.stopPropagation();Story.add()"><i class="fa-solid fa-plus"></i></b></div><span>স্টোরি</span></div>' +
        top.map(f => { const s = inf(f.uid); return '<div class="st-i" onclick="' + (s ? 'Story.view(\'' + esc(f.uid) + '\')' : 'openChatWith(\'' + esc(f.uid) + '\')') + '"><div class="st-av' + (s ? ' has' + (s.seen ? ' seen' : '') : '') + '"><img src="' + esc(f.photo) + '" onerror="this.src=\'' + GUEST_AVATAR + '\'">' +
            (f.unread > 0 ? '<b class="st-bd">' + (f.unread > 99 ? '99+' : f.unread) + '</b>' : (f.online ? '<b class="st-on"></b>' : '')) + '</div><span>' + esc(f.name) + '</span></div>'; }).join('');
    if (S && S.load && !renderStoryRow._l){ renderStoryRow._l = 1; S.load(); window.addEventListener('moi-story', () => { try { renderStoryRow(window.__inboxFriends || [], false); } catch(e){} }); }
}
/* নিজের রুম থাকলে একটা বিশেষ সারি (রুমের ছবি রিং-সহ, নীল নাম, ঢেউ-ব্যাজ) — চাপলে রুম খোলে */
function roomRowHTML(){
    try {
        const u = (allUsers && window.me && allUsers[window.me.uid]) || {};
        const rid = u.myRoomUid; if (!rid) return '';
        const nm = u.roomName || 'My Room', ph = u.roomPhoto || (window.me && window.me.photo) || GUEST_AVATAR;
        return `<div class="cv-item cv-room" onclick="goEvent('${esc(rid)}')">
            <div class="cv-av ring"><img src="${esc(ph)}" onerror="this.src='${GUEST_AVATAR}'"><i class="cv-wave"><i class="fa-solid fa-wave-square"></i></i></div>
            <div class="cv-main"><div class="cv-nm">${esc(nm)} <i class="fa-solid fa-microphone-lines cv-mic"></i></div><div class="cv-lt">যে রুম আপনি তৈরি করেছেন</div></div>
            <div class="cv-side"><span class="cv-tm"></span><i class="cv-dot"></i></div>
            <i class="fa-solid fa-chevron-right cv-chev"></i></div>`;
    } catch(e){ return ''; }
}

function friendRowHTML(f){
    let pv;
    if (f.lastType === 'image') pv = '<i class="fa-regular fa-image cv-ic"></i> ছবি';
    else if (f.lastType === 'video') pv = '<i class="fa-solid fa-video cv-ic"></i> ভিডিও';
    else if (f.lastType === 'audio') pv = '<i class="fa-solid fa-microphone cv-ic"></i> অডিও';
    else if (f.lastType === 'location') pv = '📍 অবস্থান';
    else if (f.lastType === 'contact') pv = '👤 পরিচিতি';
    else if (f.lastType === 'file') pv = '📎 ফাইল';
    else if (f.lastType === 'call') pv = '📞 কল';
    else pv = esc(f.lastMsg || '') || '<span class="cv-new">নতুন বন্ধু — হাই বলুন</span>';
    const mine = f.lastSender === window.me.uid && f.lastMsg ? '<span class="cv-you">আপনি: </span>' : '';
    const id = esc(f.uid);
    return `<div class="cv-item${f.pinned ? ' pin' : ''}${f.unread > 0 ? ' unr' : ''}" onclick="openChatWith('${id}')">
        <div class="cv-av${(window.Story && Story.info(f.uid)) ? ' sr' : ''}" ${(window.Story && Story.info(f.uid)) ? `onclick="event.stopPropagation();Story.view('${esc(f.uid)}')"` : ''}><img src="${esc(f.photo)}" onerror="this.src='${GUEST_AVATAR}'">${f.online ? '<i class="cv-ok"><i class="fa-solid fa-check"></i></i>' : ''}</div>
        <div class="cv-main"><div class="cv-nm">${esc(f.name)}${f.muted ? ' <i class="fa-solid fa-bell-slash cv-mute"></i>' : ''}</div><div class="cv-lt">${mine}${pv}</div></div>
        <div class="cv-side">${f.pinned ? '<i class="fa-solid fa-thumbtack cv-pin"></i>' : ''}<span class="cv-tm">${esc(inbTime(f.lastTime))}</span>${f.unread > 0 ? '<b class="cv-un' + (f.muted ? ' mt' : '') + '">' + (f.unread > 99 ? '99+' : f.unread) + '</b>' : ''}</div>
        <button class="cv-call" onclick="event.stopPropagation();inbCall('${id}')" aria-label="Audio call"><i class="fa-solid fa-phone"></i></button>
    </div>`;
}
window.inbCall = (uid) => { openChatWith(uid); setTimeout(() => { try { startCall(); } catch(e){} }, 450); };   /* অডিও কল: চ্যাট খুলে কল শুরু */
window.toggleInSearch = () => {
    const b = document.getElementById('inBar'), i = document.getElementById('searchInput'); if (!b || !i) return;
    const on = b.classList.toggle('srch');
    if (on) setTimeout(() => i.focus(), 50); else { i.value = ''; renderList(); }
};

/* ═══ বন্ধু রিকুয়েস্ট পাঠানো ═══ */
window.sendFriendRequest = () => {
    if (!window.me || !window.currentChatUid) return;
    if (myFriends[window.currentChatUid]) return;
    if (window.MOIAuth && MOIAuth.isGuest){ toast('গেস্ট বন্ধু যোগ করতে পারে না — লগইন করুন'); return; }
    if (mySentRequests[window.currentChatUid]){ toast('✅ ইতিমধ্যে অনুরোধ পাঠানো হয়েছে'); return; }

    mySentRequests[window.currentChatUid] = true;
    saveFriendsData();

    /* প্রাপক পাশে রিকুয়েস্ট সেভ */
    const theirReqs = ls_get('moi_friend_requests_' + window.currentChatUid, {}) || {};
    theirReqs[window.me.uid] = {
        fromUid: window.me.uid,
        fromName: window.me.name,
        fromPhoto: window.me.photo,
        ts: Date.now()
    };
    ls_set('moi_friend_requests_' + window.currentChatUid, theirReqs);

    toast('✅ বন্ধুর অনুরোধ পাঠানো হয়েছে');
    if (typeof updateFriendStatus === 'function') updateFriendStatus();
};

/* ═══ Accept ═══ */
window.acceptRequest = (fromUid) => {
    if (!window.me || !fromUid) return;

    myFriends[fromUid] = true;
    try { const h = ls_get('moi_fr_hist_' + window.me.uid, {}) || {}; const r = myRequests[fromUid] || {}; h[fromUid] = { fromUid, fromName: r.fromName || (allUsers[fromUid]||{}).name || 'User', fromPhoto: r.fromPhoto || (allUsers[fromUid]||{}).photo || '', status: 'agreed', ts: Date.now() }; ls_set('moi_fr_hist_' + window.me.uid, h); } catch(e){}
    delete myRequests[fromUid];
    saveFriendsData();

    /* অন্যপাশে বন্ধু যোগ */
    const theirFriends = ls_get('moi_friends_' + fromUid, {}) || {};
    theirFriends[window.me.uid] = true;
    ls_set('moi_friends_' + fromUid, theirFriends);

    /* অন্যপাশের sentRequests সরানো */
    const theirSent = ls_get('moi_sent_requests_' + fromUid, {}) || {};
    delete theirSent[window.me.uid];
    ls_set('moi_sent_requests_' + fromUid, theirSent);

    toast('🎉 আপনি এখন বন্ধু');
    loadFriendsData();
    renderList();
    updateReqBadge();
};

/* ═══ Block ═══ */
window.blockRequest = (fromUid) => {
    if (!fromUid) return;
    myBlocked[fromUid] = true;
    delete myRequests[fromUid];
    saveFriendsData();

    const theirSent = ls_get('moi_sent_requests_' + fromUid, {}) || {};
    delete theirSent[window.me.uid];
    ls_set('moi_sent_requests_' + fromUid, theirSent);

    toast('🚫 ব্লক করা হয়েছে');
    loadFriendsData();
    renderList();
    updateReqBadge();
};

/* ═══ সার্চ ═══ */
function initSearch(){
    const inp = document.getElementById('searchInput');
    if (inp) inp.addEventListener('input', renderList);
}

window.loadFriendsData = loadFriendsData;
window.saveFriendsData = saveFriendsData;
window.renderList = renderList;
window.updateReqBadge = updateReqBadge;
window.initSearch = initSearch;