/* shared/core/gametime.js — সব গেমে সবার জন্য একই (সার্ভারের) সময়।
   ফোনের ঘড়ি ভুল হলেও রাউন্ড/কাউন্টডাউন সবার কাছে একসাথে চলে।
   Date.now() কে সার্ভার-সময়ে সংশোধন করে। আগের মান localStorage-এ থাকে, তাই খোলার সাথেই ঠিক সময়। */
(function(){
    'use strict';
    if (window.MOIT) return;
    var orig = Date.now.bind(Date), off = 0, KEY = 'moi_time_off', WORKER = 'https://moi-api.mohazme2026.workers.dev';
    try { var c = parseFloat(localStorage.getItem(KEY)); if (isFinite(c) && Math.abs(c) < 864e5) off = c; } catch(e){}
    Date.now = function(){ return orig() + off; };
    var synced = false, waiters = [];
    function done(){ synced = true; waiters.splice(0).forEach(function(f){ try { f(); } catch(e){} }); }
    async function sample(){
        var t0 = orig();
        var r = await fetch(WORKER + '/api/time', { cache: 'no-store' });
        var j = await r.json(), t1 = orig();
        if (!j || !isFinite(j.now)) throw new Error('bad');
        return { rtt: t1 - t0, off: j.now + (t1 - t0) / 2 - t1 };
    }
    async function sync(){
        var best = null;
        for (var i = 0; i < 3; i++){
            try { var s = await sample(); if (!best || s.rtt < best.rtt) best = s; } catch(e){}
        }
        if (best && best.rtt < 4000){
            off = best.off;
            try { localStorage.setItem(KEY, String(off)); } catch(e){}
            done();
        } else done();
    }
    window.MOIT = {
        now: function(){ return orig() + off; },
        offset: function(){ return off; },
        ready: function(){ return synced ? Promise.resolve() : new Promise(function(r){ waiters.push(r); setTimeout(r, 3000); }); },
        sync: sync,
        _set: function(v){ off = v; }
    };
    sync();
    setInterval(sync, 5 * 60 * 1000);
    document.addEventListener('visibilitychange', function(){ if (!document.hidden) sync(); });
})();
