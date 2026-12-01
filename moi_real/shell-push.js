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

    async function saveToken(token){
        try {
            await ensure(); if (!myUid || !token) return;
            await FB.rtdb.ref('moi-live/pushTokens/' + myUid + '/' + token).set({ ts: Date.now(), p: 'android' });
            try { localStorage.setItem('moi_push_tok', token); } catch(e){}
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
            /* কল: অ্যাপ খুললে RTDB-র incomingCall নিজেই রিং দেখায় (shell-call.js) */
        } catch(e){}
    }

    async function init(){
        if (started) return; var P = plugin(); if (!P) return; started = true;
        try {
            var perm = await P.checkPermissions();
            if (perm.receive !== 'granted') perm = await P.requestPermissions();
            if (perm.receive !== 'granted'){ started = false; return; }
            try { await P.createChannel({ id: 'moi_default', name: 'মেসেজ ও নোটিশ', importance: 4, visibility: 1, vibration: true, sound: 'default' }); } catch(e){}
            try { await P.createChannel({ id: 'moi_calls', name: 'ইনকামিং কল', importance: 5, visibility: 1, vibration: true, sound: 'default' }); } catch(e){}
            P.addListener('registration', function(t){ saveToken(t && t.value); });
            P.addListener('registrationError', function(e){ console.warn('[push] reg error', e); });
            P.addListener('pushNotificationActionPerformed', onTap);
            await P.register();
        } catch(e){ console.warn('[push] init', e); started = false; }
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
        init: init,
        send: function(uid, o){ if (!uid) return; o = o || {}; return post({ toUid: uid, title: o.title, body: o.body, kind: o.kind || 'notice', data: o.data || {} }); },
        broadcast: function(title, body){ return post({ toUid: '*', kind: 'admin', title: title, body: body }); }
    };

    /* লগইন হলে চালু (শেলে লগইন-পরবর্তী অবস্থাতেই লোড হয়) */
    setTimeout(function(){ ensure().then(function(){ if (myUid) init(); }).catch(function(){}); }, 2500);
})();
