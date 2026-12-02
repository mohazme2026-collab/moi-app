/* shell-push.js — পুশ নোটিফিকেশন (ফোন বন্ধ থাকলেও উপরে দেখায়)।
   window.MOIPush.send(uid, {title, body, kind, data}) · MOIPush.broadcast(title, body) (শুধু স্টাফ) */
(function(){
    'use strict';
    var WORKER = 'https://moi-api.mohazme2026.workers.dev';
    var FB = null, myUid = '', started = false;

    function plugin(){ try { var C = window.Capacitor || {}, P = C.Plugins || {}; return P.PushNotifications || (C.registerPlugin && C.isNativePlatform && C.isNativePlatform() ? C.registerPlugin('PushNotifications') : null); } catch(e){ return null; } }
    async function ensure(){
        if (FB && FB.auth.currentUser) return FB;
        FB = await window.MOIShellFB();
        var u = FB.auth.currentUser;
        if (!u){ await new Promise(function(res){ var off = FB.auth.onAuthStateChanged(function(x){ if (x){ try { off(); } catch(e){} res(); } }); setTimeout(res, 10000); }); u = FB.auth.currentUser; }
        myUid = u ? u.uid : '';
        return FB;
    }

    /* ছোট বার্তা-বার (ডায়াগনস্টিক): কেন নোটিফিকেশন আসছে না তা স্ক্রিনে দেখায় */
    function banner(t, ok){
        try {
            var b = document.getElementById('pushDiag');
            if (!b){ b = document.createElement('div'); b.id = 'pushDiag'; b.style.cssText = 'position:fixed;left:8px;right:8px;top:8px;z-index:99999;padding:10px 34px 10px 12px;border-radius:12px;font:13px/1.4 sans-serif;color:#fff;word-break:break-word'; b.onclick = function(){ b.remove(); }; document.body.appendChild(b); }
            b.style.background = ok ? '#1b7f3b' : '#a32020'; b.textContent = t + '  (বন্ধ করতে চাপুন)';
            if (ok) setTimeout(function(){ try { b.remove(); } catch(e){} }, 6000);
        } catch(e){}
    }
    function isNative(){ try { var C = window.Capacitor || {}; return !!(C.isNativePlatform && C.isNativePlatform()); } catch(e){ return false; } }
    async function selfTest(){
        var r = await post({ toUid: myUid, kind: 'test', title: 'MOI নোটিফিকেশন চালু ✅', body: 'এই বার্তা দেখলে নোটিফিকেশন ঠিক আছে' });
        if (!r) return banner('নোটিফিকেশন টেস্ট: সার্ভারে পৌঁছানো যায়নি (নেটওয়ার্ক/Worker)', false);
        if (r.error) return banner('নোটিফিকেশন টেস্ট ব্যর্থ: ' + r.error + (r.why ? ' ' + r.why : ''), false);
        if (r.sent > 0) { try { localStorage.setItem('moi_push_ok', '1'); } catch(e){} return banner('নোটিফিকেশন চালু আছে ✅ (ফোনে একটা টেস্ট বার্তা গেছে)', true); }
        banner('নোটিফিকেশন পাঠানো যায়নি: ' + (r.why || 'অজানা') + ' · টোকেন ' + (r.targets || 0), false);
    }

    async function saveToken(token){
        try {
            await ensure(); if (!myUid || !token) return;
            await FB.rtdb.ref('moi-live/pushTokens/' + myUid + '/' + token).set({ ts: Date.now(), p: 'android' });
            try { localStorage.setItem('moi_push_tok', token); } catch(e){}
            var okBefore = ''; try { okBefore = localStorage.getItem('moi_push_ok') || ''; } catch(e){}
            if (!okBefore) selfTest();
        } catch(e){ console.warn('[push] save token', e); }
    }

    /* নোটিফিকেশনে ট্যাপ করলে সঠিক জায়গায় খোলা */
    function onTap(a){
        try {
            var d = (a && a.notification && a.notification.data) || {};
            var appF = document.getElementById('app');
            if (d.kind === 'chat' && d.chatUid){
                var tries = 0, t = setInterval(function(){
                    tries++; var w = null; try { w = appF.contentWindow; } catch(e){}
                    if (w && typeof w.openChat === 'function'){ clearInterval(t); try { w.openChat(d.chatUid, d.chatName || ''); } catch(e){} }
                    else if (tries === 1 || tries === 15){ try { if (!w || !/home\/index\.html/.test(w.location.pathname)) appF.src = 'home/index.html'; } catch(e){} }
                    if (tries > 40) clearInterval(t);
                }, 300);
            }
            if (d.kind === 'admin' && d.roomId){ setTimeout(function(){ try { window.MOIShell && MOIShell.openRoom(d.roomId); } catch(e){} }, 800); }
            /* কল: অ্যাপ খুললে RTDB-র incomingCall নিজেই রিং দেখায় (shell-call.js) */
        } catch(e){}
    }

    async function init(){
        if (started) return; var P = plugin();
        if (!P){ if (isNative()) banner('নোটিফিকেশন প্লাগইন নেই — নতুন APK ইনস্টল করুন', false); return; }
        started = true;
        setTimeout(function(){ var t = ''; try { t = localStorage.getItem('moi_push_tok') || ''; } catch(e){} if (!t) banner('ফোন থেকে নোটিফিকেশন-টোকেন আসেনি (Google Play Services/নেটওয়ার্ক/google-services.json দেখুন)', false); }, 25000);
        try {
            var perm = await P.checkPermissions();
            if (perm.receive !== 'granted') perm = await P.requestPermissions();
            if (perm.receive !== 'granted'){ started = false; banner('নোটিফিকেশনের অনুমতি দেওয়া নেই — ফোনের Settings → Apps → MOI → Notifications চালু করুন', false); return; }
            try { await P.createChannel({ id: 'moi_default', name: 'মেসেজ ও নোটিশ', importance: 4, visibility: 1, vibration: true, sound: 'default' }); } catch(e){}
            try { await P.createChannel({ id: 'moi_calls', name: 'ইনকামিং কল', importance: 5, visibility: 1, vibration: true, sound: 'default' }); } catch(e){}
            P.addListener('registration', function(t){ saveToken(t && t.value); });
            P.addListener('registrationError', function(e){ console.warn('[push] reg error', e); banner('নোটিফিকেশন নিবন্ধন ব্যর্থ: ' + JSON.stringify(e).slice(0, 160), false); });
            P.addListener('pushNotificationActionPerformed', onTap);
            await P.register();
            /* ব্লুটুথ হেডসেটের জন্য "আশেপাশের ডিভাইস" অনুমতি */
            try { var AR0 = (window.Capacitor.Plugins || {}).AudioRoute || (window.Capacitor.registerPlugin ? window.Capacitor.registerPlugin('AudioRoute') : null); if (AR0 && AR0.requestBluetooth) await AR0.requestBluetooth(); } catch(e){}
            /* Android 14+: পুরো-স্ক্রিন কলের অনুমতি (একবার জিজ্ঞেস করে) */
            try {
                var AR = (window.Capacitor.Plugins || {}).AudioRoute || (window.Capacitor.registerPlugin ? window.Capacitor.registerPlugin('AudioRoute') : null);
                if (AR && AR.fullScreenStatus){
                    var st = await AR.fullScreenStatus(), asked = ''; try { asked = localStorage.getItem('moi_fs_asked') || ''; } catch(e){}
                    if (!st.can && !asked){ try { localStorage.setItem('moi_fs_asked', '1'); } catch(e){} if (confirm('ফোন বন্ধ/লক থাকলেও কল পুরো স্ক্রিনে দেখাতে অনুমতি লাগবে। এখন Settings খুলব?')) AR.openFullScreenSettings(); }
                }
            } catch(e){}
        } catch(e){ console.warn('[push] init', e); started = false; banner('নোটিফিকেশন চালু করতে সমস্যা: ' + String(e && e.message || e).slice(0, 140), false); }
    }

    async function post(payload){
        try {
            await ensure(); var u = FB.auth.currentUser; if (!u) return;
            var idt = await u.getIdToken();
            var r = await fetch(WORKER + '/api/push', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + idt }, body: JSON.stringify(payload) });
            return await r.json();
        } catch(e){ return null; }
    }

    window.MOIPush = {
        init: init, test: selfTest,
        send: function(uid, o){ if (!uid) return; o = o || {}; return post({ toUid: uid, title: o.title, body: o.body, kind: o.kind || 'notice', data: o.data || {} }); },
        feedback: function(fid, text){ return post({ kind: 'feedback', title: '📝 নতুন ফিডব্যাক', body: String(text || '').slice(0, 100), data: { fid: fid } }); },
        broadcast: function(title, body, data){ return post({ toUid: '*', kind: 'admin', title: title, body: body, data: data || {} }); }
    };

    /* লগইন হলে চালু (শেলে লগইন-পরবর্তী অবস্থাতেই লোড হয়) */
    setTimeout(function(){ ensure().then(function(){ if (myUid) init(); }).catch(function(){}); }, 2500);
})();
