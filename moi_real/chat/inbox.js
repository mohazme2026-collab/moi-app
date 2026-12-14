/* chat/inbox.js — মেসেজ পেজের ৪টা সাব-পেজ */
(function(){
    var cur = null;
    function K(n){ return 'moi_' + n + '_' + (window.me ? window.me.uid : ''); }
    function seed(){
        if (!window.me || ls_get(K('msgseed'), 0)) return;
        try { ls_remove(K('inbox_feed')); } catch(e){}      /* আগের নকল (র‍্যান্ডম) ফিড লাইক মুছে যায় — এখন শুধু আসল লাইক */
        try { var o = ls_get(K('inbox_sys'), []) || []; if (o.some(function(x){ return x && x.id === 'd1'; })) ls_set(K('inbox_sys'), o.filter(function(x){ return x && x.id !== 'd1'; })); } catch(e){}      /* আগের নকল ডেইলি লগইন মেসেজ সরানো */
        ls_set(K('inbox_notices'), [{ id: 'n1', title: 'MOI-তে স্বাগতম!', body: 'নতুন ফিচার ও ইভেন্টের খবর এখানে পাবেন।', go: 'GO>', ts: Date.now() - 86400e3, seen: false }]);
        ls_set(K('msgseed'), 1);
    }
    /* ── ফিড মেসেজ: কে আমার ব্যাকগ্রাউন্ড ছবিতে লাইক দিল (ডেটা: moi_feedlikes_<uid>, লেখে shared/core/feedlike.js) ── */
    var feedPrevSeen = 0;
    function FK(){ return 'moi_feedlikes_' + window.me.uid; }
    function feedList(){
        var L = ls_get(FK(), []) || [], U = {}; try { U = allUsers || {}; } catch(e){}
        return L.filter(function(x){ return x && x.uid && x.uid !== window.me.uid; }).map(function(x){
            var u = U[x.uid] || {};                                   /* নাম/ছবি এখনকার প্রোফাইল থেকে, না পেলে লাইকের সময়কার */
            return { uid: x.uid, name: u.name || x.name || 'User', photo: u.photo || u.avatar || x.photo || GUEST_AVATAR, ts: x.ts || 0 };
        });
    }
    function feedUnseen(){ var s = ls_get(K('feedseen'), 0) || 0; return feedList().filter(function(x){ return x.ts > s; }).length; }
    function feedMarkSeen(){ var L = feedList(), m = 0; L.forEach(function(x){ if (x.ts > m) m = x.ts; }); if (m > (ls_get(K('feedseen'), 0) || 0)) ls_set(K('feedseen'), m); }
    function dayLabel(ts){
        var d = new Date(ts), n = new Date(), a = new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime(), b = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(), diff = Math.round((a - b) / 864e5);
        return diff <= 0 ? 'আজ' : diff === 1 ? 'গতকাল' : dt(ts);
    }
    /* ── ফ্রেন্ড রিকোয়েস্ট কার্ড: ছবি বাঁয়ে, ডানে কার্ড (নাম + দেশ + লেভেল, বার্তা, বাটন) ── */
    function frCard(r){
        var U = {}; try { U = allUsers || {}; } catch(e){} var u = U[r.uid] || {};
        var name = u.name || r.name || 'User', photo = u.photo || u.avatar || r.photo || GUEST_AVATAR, chips = '';
        try { var c = u.country && typeof countryByName === 'function' ? countryByName(u.country) : null; if (c) chips += '<span class="fr-ct">' + flagOf(c[1]) + ' ' + esc(c[1]) + '</span>'; } catch(e){}
        try { if (u.level && window.MOILv) chips += '<span class="fr-lv">' + MOILv.badge(u.level, { h: 20 }) + '</span>'; } catch(e){}
        var id = esc(r.uid), btn;
        if (r.st === 'pending') btn = '<div class="fr-btns"><button class="fr-b no" onclick="frDecline(\'' + id + '\')">বাতিল</button><button class="fr-b ok" onclick="acceptRequest(\'' + id + '\');renderSub()">রাজি</button></div>';
        else if (r.st === 'agreed') btn = '<div class="fr-btns"><button class="fr-b done" disabled>রাজি হয়েছেন</button></div>';
        else btn = '<div class="fr-btns"><button class="fr-b gone" disabled>বাতিল করা হয়েছে</button></div>';
        return '<div class="fr-item"><img class="fr-av" src="' + esc(photo) + '" alt=""><div class="fr-card"><div class="fr-top"><span class="fr-nm">' + esc(name) + '</span>' + chips + '</div>' + (r.msgs && r.msgs.length ? '<div class="fr-qs">' + r.msgs.map(function(x){ return '<div>“' + esc(x) + '”</div>'; }).join('') + '</div>' : '') + '<div class="fr-msg">আমরা কি বন্ধু হতে পারি?</div>' + btn + '</div></div>';
    }
    /* আজকের মেসেজে সময় (11:21 PM), গতকাল, নাহলে তারিখ */
    function sysDay(ts){
        var d = new Date(ts), n = new Date(), a = new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime(), b = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(), diff = Math.round((a - b) / 864e5);
        if (diff <= 0){ var h = d.getHours(), m = d.getMinutes(); return (h % 12 || 12) + ':' + (m < 10 ? '0' : '') + m + ' ' + (h >= 12 ? 'PM' : 'AM'); }
        return diff === 1 ? 'গতকাল' : dt(ts);
    }
    function cnt(arr){ return (arr || []).filter(function(x){ return !x.seen; }).length; }
    window.updateInboxBadges = function(){
        if (!window.me) return;
        var m = { feed: feedUnseen(), friends: Object.keys(myRequests || {}).length, assistant: cnt(ls_get(K('inbox_sys'), [])), notices: cnt(ls_get(K('inbox_notices'), [])) };
        Object.keys(m).forEach(function(k){ var e = document.getElementById('bd_' + k); if (!e) return; e.textContent = m[k] > 99 ? '99+' : m[k]; e.classList.toggle('show', m[k] > 0); });
    };
    function dt(ts){ var d = new Date(ts); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
    function empty(t){ return '<div class="empty"><div class="big">📭</div>' + t + '</div>'; }
    function render(){
        var body = document.getElementById('subBody'), act = document.getElementById('subAct'), h = '';
        act.textContent = '';
        if (cur === 'feed'){
            var L = feedList().sort(function(p, q){ return q.ts - p.ts; }), lastDay = '';
            h = L.length ? '<div class="fl-sum">❤️ মোট ' + L.length + ' জন আপনার ব্যাকগ্রাউন্ড ছবিতে লাইক দিয়েছেন</div>' + L.map(function(x){
                var dl = dayLabel(x.ts), hd = dl !== lastDay ? '<div class="sp-date">' + esc(dl) + '</div>' : ''; lastDay = dl;
                return hd + '<div class="sp-row fl-row' + (x.ts > feedPrevSeen ? ' new' : '') + '"><div class="fl-av"><img class="av" src="' + esc(x.photo) + '" alt=""><i class="fl-heart">❤</i></div><div class="t"><div class="n">' + esc(x.name) + '</div><div class="m">আপনার ব্যাকগ্রাউন্ড ছবিতে লাইক দিয়েছেন</div></div><div class="r">' + esc(timeAgo(x.ts)) + '</div></div>';
            }).join('') : '<div class="empty"><div class="big">❤️</div>এখনো কেউ আপনার ব্যাকগ্রাউন্ড ছবিতে লাইক দেয়নি<div class="fl-hint">কেউ লাইক দিলে তার প্রোফাইলসহ এখানে দেখা যাবে</div></div>';
        } else if (cur === 'friends'){
            var P = Object.values(myRequests || {}), HM = ls_get('moi_fr_hist_' + window.me.uid, {}) || {}, H = Object.values(HM);
            act.textContent = (P.length || H.length) ? 'ক্লিয়ার' : '';
            var seen = {}, rows = [];
            P.forEach(function(r){ seen[r.fromUid] = 1; rows.push({ uid: r.fromUid, name: r.fromName, photo: r.fromPhoto, st: 'pending', ts: r.ts || 0, msgs: r.msgs || [] }); });
            H.forEach(function(r){ if (seen[r.fromUid]) return; rows.push({ uid: r.fromUid, name: r.fromName, photo: r.fromPhoto, st: r.status === 'declined' ? 'declined' : 'agreed', ts: r.ts || 0 }); });
            rows.sort(function(p, q){ return q.ts - p.ts; });
            h = rows.length ? rows.map(frCard).join('') : empty('কোনো ফ্রেন্ড রিকোয়েস্ট নেই');
        } else if (cur === 'assistant'){
            var S = (ls_get(K('inbox_sys'), []) || []).filter(function(x){ return x && x.id !== 'd1'; }).sort(function(p, q){ return (q.ts || 0) - (p.ts || 0); }), last = '';
            var GEM = '<img class="sa-gem" src="../shared/staff/gem.png" alt="💎">';
            h = S.length ? S.map(function(x){
                var d = sysDay(x.ts), hd = d !== last ? '<div class="sp-date">' + esc(d) + '</div>' : ''; last = d;
                var amt = x.amt ? Number(x.amt).toLocaleString() : '';
                var body = x.why ? 'অভিনন্দন, ' + esc(x.why) + (amt ? ', +' + amt + ' ' + GEM : '') : esc(x.body || '') + (amt ? ' <b class="sa-amt">+' + amt + '</b> ' + GEM : '');
                return hd + '<div class="sp-card sa"><div class="h">' + (x.img ? '<img src="' + esc(x.img) + '" style="height:26px;vertical-align:middle;margin-right:6px">' : '') + esc(x.title || '') + '</div><div class="b">' + body + '</div></div>';
            }).join('') : empty('কোনো মেসেজ নেই');
        } else {
            var U = {}; try { U = allUsers || {}; } catch(e){}
            var GEM = '<img class="sa-gem" src="../shared/staff/gem.png" alt="💎">';
            var RC = (ls_get('moi_staff_recharges', []) || []).map(function(x){ return Object.assign({}, x, { type: 'recharge' }); });
            var N = ((ls_get('moi_staff_notices', []) || []).concat(ls_get(K('inbox_notices'), []), RC)).sort(function(p, q){ return (q.ts || 0) - (p.ts || 0); }), lastD = '';
            h = N.length ? N.map(function(x){
                var d = x.ts ? sysDay(x.ts) : '', hd = d && d !== lastD ? '<div class="sp-date">' + esc(d) + '</div>' : ''; lastD = d || lastD;
                if (x.type === 'recharge'){                              /* কে কত রিচার্জ নিল: প্রোফাইলসহ */
                    var u = U[x.uid] || {}, amt = Number(x.amt || 0).toLocaleString();
                    return hd + '<div class="nt-card nt-rc"><img class="nt-av" src="' + esc(u.photo || u.avatar || x.photo || GUEST_AVATAR) + '" alt=""><div class="nt-body"><div class="nt-rt">রিচার্জ সফল</div><div class="nt-h">' + esc(u.name || x.name || 'User') + '</div><div class="nt-b">' + amt + ' ডায়মন্ড রিচার্জ নিয়েছেন</div></div><div class="nt-amt">+' + amt + ' ' + GEM + '</div></div>';
                }
                var go = x.roomId ? '<div class="nt-foot"><span class="nt-go" onclick="goEvent(\'' + esc(x.roomId) + '\')">' + esc(x.go || 'GO>') + '</span></div>' : '';
                var tx = '<div class="nt-h">' + esc(x.title || '') + '</div>' + (x.body ? '<div class="nt-b">' + esc(x.body) + '</div>' : '') + go;
                if (x.img) return hd + '<div class="nt-card nt-post"><img class="nt-img" src="' + esc(x.img) + '" alt=""><div class="nt-body">' + tx + '</div></div>';
                return hd + '<div class="nt-card nt-plain"><div class="nt-ic">🎉</div><div class="nt-body">' + tx + '</div></div>';
            }).join('') : empty('কোনো নোটিফিকেশন নেই');
        }
        body.innerHTML = h;
    }
    window.goEvent = function(id){ try { if (window.top && window.top.MOIShell) window.top.MOIShell.openRoom(id); else if (window.enterRoom) window.enterRoom(id); } catch(e){} };
    window.renderSub = function(){ if (window.loadFriendsData) loadFriendsData(); render(); window.updateInboxBadges(); };
    window.openSub = function(t){
        cur = t; seed();
        if (t === 'feed') feedPrevSeen = ls_get(K('feedseen'), 0) || 0;
        var T = { feed: 'ফিড মেসেজ', friends: 'ফ্রেন্ড রিকোয়েস্ট', assistant: 'সিস্টেম অ্যাসিস্ট্যান্ট', notices: 'সিস্টেম নোটিফিকেশন' };
        document.getElementById('subTitle').textContent = T[t];
        document.getElementById('mainScreen').classList.remove('show');
        document.getElementById('subScreen').classList.add('show');
        render();
        if (t === 'feed') feedMarkSeen();
        var map = { assistant: 'inbox_sys', notices: 'inbox_notices' };
        if (map[t]){ var l = ls_get(K(map[t]), []); l.forEach(function(x){ x.seen = true; }); ls_set(K(map[t]), l); }
        window.updateInboxBadges();
    };
    window.closeSub = function(){
        document.getElementById('subScreen').classList.remove('show');
        document.getElementById('mainScreen').classList.add('show'); cur = null; window.updateInboxBadges();
    };
    window.frDecline = function(uid){
        try { var h = ls_get('moi_fr_hist_' + window.me.uid, {}) || {}, r = (myRequests || {})[uid] || {}, u = (allUsers || {})[uid] || {};
            h[uid] = { fromUid: uid, fromName: r.fromName || u.name || 'User', fromPhoto: r.fromPhoto || u.photo || '', status: 'declined', ts: Date.now() }; ls_set('moi_fr_hist_' + window.me.uid, h); } catch(e){}
        delete myRequests[uid]; saveFriendsData(); var t = ls_get('moi_sent_requests_' + uid, {}) || {}; delete t[window.me.uid]; ls_set('moi_sent_requests_' + uid, t); renderSub();
    };
    document.addEventListener('click', function(e){
        if (e.target && e.target.id === 'subAct' && cur === 'friends' && e.target.textContent){
            Object.keys(myRequests || {}).forEach(function(u){ delete myRequests[u]; });
            saveFriendsData(); ls_set('moi_fr_hist_' + window.me.uid, {}); renderSub();
        }
    });
    /* নতুন লাইক এলে সাথে সাথে পেজ ও ব্যাজ নতুন হয় */
    window.addEventListener('moi:sync', function(e){
        if (!window.me || !e.detail || e.detail.key !== FK()) return;
        if (cur === 'feed'){ render(); feedMarkSeen(); }
        window.updateInboxBadges();
    });
    window.addEventListener('load', function(){ setTimeout(function(){ seed(); try { if (window.me && ls_get(K('inbox_feed'), null) !== null) ls_remove(K('inbox_feed')); } catch(e){} window.updateInboxBadges(); }, 700); });
})();
