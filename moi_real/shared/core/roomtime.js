/* shared/core/roomtime.js — রুমে কাটানো সময় গোনে (শুধু রুম পেজে লোড হয়)
   পেজ খোলা ও দেখা যাচ্ছে এমন সময় প্রতি ৩০ সেকেন্ডে যোগ হয়; ১৫ মিনিটে একবার (বা পেজ ছাড়লে) সার্ভারে পাঠায়: MOIEco 'roomTime'।
   আজ ৪ ঘণ্টা পূর্ণ হলে আর পাঠায় না (লেখার খরচ বাঁচে)। সার্ভারের নিয়ম: economy.js H.roomTime */
(function(){
    'use strict';
    if (window.__MOIRT) return; window.__MOIRT = 1;
    const K = 'moi_rt_pend', DONE = 'moi_rt_done', TICK = 30000, FLUSH = 15 * 60000;
    const today = () => new Date(Date.now() + 360 * 60000).toISOString().slice(0, 10);
    const ls = { g: k => { try { return localStorage.getItem(k); } catch(e){ return null; } }, s: (k, v) => { try { localStorage.setItem(k, v); } catch(e){} } };
    let pend = Number(ls.g(K)) || 0, busy = false;
    const uid = () => { const p = window.MOIAuth && MOIAuth.profile; return p && p.uid; };
    async function flush(){
        if (busy || pend < 60000 || !uid() || !window.MOIEco || ls.g(DONE) === uid() + today()) return;
        busy = true; const send = pend;
        try {
            const r = await MOIEco.try('roomTime', { ms: send }, false);
            if (r){ pend = Math.max(0, pend - send); ls.s(K, String(pend)); if (r.rtOk) ls.s(DONE, uid() + today()); }
        } catch(e){}
        busy = false;
    }
    setInterval(() => {
        if (document.hidden || !uid() || ls.g(DONE) === uid() + today()) return;
        pend += TICK; ls.s(K, String(pend));
        if (pend >= FLUSH) flush();
    }, TICK);
    document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
    window.addEventListener('pagehide', flush);
    window.MOIRoomTime = { flush, pending: () => pend };
})();
