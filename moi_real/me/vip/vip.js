/* me/vip/vip.js — VIP পেজ (শুধু VIP1): ওপরে ড্রাগন কার্ড (ছবি+নাম), সুবিধার বক্স, নিচে ডায়মন্ডে কেনা/রিনিউ
   VIP চালু থাকে localStorage 'moi_vip_level_<uid>' = {level, until} (SVIP-র মতোই) — shared/svip/perks.js এটা পড়ে */
(function(){
    'use strict';
    const $ = id => document.getElementById(id);
    const ME = '../index.html';
    const PRICE = 1000000, DAYS = 90;                 /* shared/core/economy.js এর C.VIP এর সাথে একই */
    const HG = { w: 1079, h: 351, cx: 166.1, cy: 216, r: 82.8 };   /* কার্ডের গোল ঘর (ছবির পিক্সেলে) */
    let toastT = null;

    function toast(m){ const t = $('vipToast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2000); }
    $('vipBack').addEventListener('click', () => { if (document.referrer && history.length > 1) history.back(); else location.href = ME; });

    const ph = n => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#5a1818"/><text x="50" y="66" text-anchor="middle" font-family="sans-serif" font-size="46" font-weight="700" fill="#fff">' + String(n || 'U').charAt(0).toUpperCase().replace(/[<>&]/g, '') + '</text></svg>');
    function me(){
        const p = window.MOIAuth && MOIAuth.profile; if (p && p.uid) return p;
        try { return JSON.parse(localStorage.getItem('moi_user')) || null; } catch(e){ return null; }
    }
    /* ডেটাবেস: users/<uid>.vip = {level, since, until} */
    function active(){ const p = me(); if (!p) return null; let a = null; try { a = (getUser(p.uid) || {}).vip; } catch(e){} return a && a.level && (!a.until || a.until > Date.now()) ? a : null; }

    function render(){
        const p = me(); if (!p) return;
        const name = p.name || 'User', photo = p.photo || p.avatar || ph(name);
        const a = $('vhAv'); a.onerror = () => { a.onerror = null; a.src = ph(name); }; a.src = photo;
        $('vhNm').textContent = name;
        const ac = active();
        $('vipBuy').textContent = ac ? 'OWNED' : 'BUY'; $('vipBuy').disabled = !!ac;
        document.querySelector('.vip-page').classList.toggle('owned', !!ac);
        $('vipLeft').textContent = ac && ac.until ? 'You have VIP · ' + Math.max(1, Math.ceil((ac.until - Date.now()) / 86400000)) + ' days left' : '';
        $('vipCost').textContent = PRICE.toLocaleString('en-US');
        const k = x => (x * 100).toFixed(2) + '%';
        const strip = '<div class="vg-strip"><img class="av" alt="" src="' + photo + '" style="left:' + k((HG.cx - HG.r) / HG.w) + ';top:' + k((HG.cy - HG.r) / HG.h) + ';width:' + k(HG.r * 2 / HG.w) + ';height:' + k(HG.r * 2 / HG.h) + '"><img class="bg" alt="" draggable="false" src="../../shared/svip/levels/vip1/entry_head.webp"></div>';
        $('vipGrid').innerHTML =
            '<div class="vg"><div class="vg-art"><div class="vg-av"><img alt="" src="' + photo + '" draggable="false"></div></div><div class="vg-n">VIP1 Ring</div></div>' +
            '<div class="vg"><div class="vg-art"><div style="width:62%">' + (window.MOICard ? MOICard.preview('vip1') : '') + '</div></div><div class="vg-n">VIP1 Card</div></div>' +
            '<div class="vg wide"><div class="vg-art" style="width:84%;aspect-ratio:auto;padding:16px 0 2px">' + (window.MOIChatFx ? MOIChatFx.preview('vip1', 'অসাধারণ লাগছে 🔥') : '') + '</div><div class="vg-n">VIP1 Comment</div></div>' +
            '<div class="vg wide"><div class="vg-art">' + strip + '</div><div class="vg-n">VIP1 Entry</div></div>';
        if (window.MOICrown) document.querySelectorAll('.vg-av').forEach(h => MOICrown.attach(h, 'vip1'));
    }

    /* পপআপ: confirm / সফল */
    function pop(html){
        const o = document.createElement('div'); o.className = 'vip-pop';
        o.innerHTML = '<div class="vp-box">' + html + '</div>'; document.body.appendChild(o);
        requestAnimationFrame(() => o.classList.add('in')); return o;
    }
    const closePop = o => { o.classList.remove('in'); setTimeout(() => o.remove(), 200); };
    function ask(){
        if (active()){ toast('আপনার VIP1 ইতিমধ্যে চালু আছে'); return; }
        const o = pop('<b class="vp-t">VIP1 কিনবেন?</b><p>আপনি কি <span class="vp-g">' + PRICE.toLocaleString('en-US') + ' ডায়মন্ড</span> দিয়ে ' + DAYS + ' দিনের (৩ মাস) জন্য VIP1 কিনতে রাজি?</p>' +
            '<div class="vp-r"><button class="vp-no" data-a="no">না</button><button class="vp-yes" data-a="yes">হ্যাঁ, কিনব</button></div>');
        o.addEventListener('click', e => { const a = e.target.dataset && e.target.dataset.a; if (a === 'no' || e.target === o) closePop(o); else if (a === 'yes'){ closePop(o); buy(); } });
    }
    function success(){
        const o = pop('<div class="vp-ok">✓</div><b class="vp-t">সফলভাবে কেনা হয়েছে!</b><p>VIP1 এখন ' + DAYS + ' দিনের জন্য চালু। রিং, কার্ড, কমেন্ট ও এন্ট্রি আপনার <b>ব্যাগে</b> চলে গেছে।</p><div class="vp-r"><button class="vp-yes" data-a="no">ঠিক আছে</button></div>');
        o.addEventListener('click', e => { if ((e.target.dataset && e.target.dataset.a) || e.target === o) closePop(o); });
    }
    let busy = false;
    async function buy(){
        const p = me(); if (!p || busy) return;
        busy = true; $('vipBuy').disabled = true;
        try {
            if (!window.MOIEco) throw new Error('NO_ECO');
            const r = await MOIEco.call('buyVip', { level: 1 });
            if (r && r.vip) saveUser(p.uid, { vip: r.vip, diamonds: r.balance });
            render(); success();
        } catch(e){
            const m = String((e && (e.userMsg || e.message)) || e);
            toast(/INSUFFICIENT|পর্যাপ্ত|enough/i.test(m) ? 'পর্যাপ্ত ডায়মন্ড নেই' : /ALREADY/.test(m) ? 'আপনার VIP1 ইতিমধ্যে চালু আছে' : 'এখন কেনা যায়নি, আবার চেষ্টা করুন');
        }
        busy = false; render();
    }
    $('vipBuy').addEventListener('click', ask);

    function init(){
        render();
        window.addEventListener('moi:sync', e => { const k = (e.detail && e.detail.key) || ''; if (k === 'moi_demo_users') render(); });
    }
    (window.MOIReady || Promise.resolve()).then(() => { try { init(); } catch(e){ console.error('[VIP]', e); } });
})();
