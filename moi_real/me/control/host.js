/* me/control/host.js — Host পেজ: Balance, Targets & Rewards, Sell, Exchange, Records
   ডেটা আসে shared/core/economy.js-এর hostState / hostExchange (টার্গেট ও রেট সেখানে C.HOST-এ) */
(function(){
    'use strict';
    const $ = id => document.getElementById(id);
    const ME = '../index.html';   /* control ফোল্ডার me-এর ভিতরে, তাই এক ধাপ উপরে = Me পেজ */

    let S = { dia: 0, claimed: [], money: 0, rec: [], targets: [], rate: 2, month: 0 };

    const toast = (() => { let t; return m => { const e = $('cToast'); e.textContent = m; e.classList.add('show'); clearTimeout(t); t = setTimeout(() => e.classList.remove('show'), 2000); }; })();
    const SOON = 'শীঘ্রই চালু হবে';
    const nf = n => Number(n).toLocaleString('en-US');
    const fmt = n => (Math.round(n * 100) / 100).toFixed(2);
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
    const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

    /* ─── ভিউ (Targets / Exchange / Records) — ফোনের ব্যাকেও বন্ধ হয় ─── */
    let open = null, recF = 'all';
    function openView(id){
        if (open) return;
        open = id; $(id).classList.add('on'); history.pushState({ v: id }, '');
        if (id === 'vExch'){ $('xMoney').value = ''; calc(); }
    }
    function closeView(fromPop){
        if (!open) return;
        $(open).classList.remove('on'); open = null;
        if (!fromPop) history.back();
    }
    window.addEventListener('popstate', () => closeView(true));
    document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => closeView()));
    $('cBack').addEventListener('click', () => { if (document.referrer && history.length > 1) history.back(); else location.href = ME; });
    $('goTargets').addEventListener('click', () => openView('vTargets'));

    document.querySelectorAll('.c-act').forEach(b => b.addEventListener('click', () => {
        const a = b.dataset.act;
        if (a === 'sell') location.href = 'transfer.html';
        else if (a === 'exchange') openView('vExch');
        else if (a === 'records') openView('vRec');
        else toast(SOON);
    }));

    /* ─── আঁকা ─── */
    function render(){
        const T = S.targets, done = S.claimed.length;
        let earn = 0; S.claimed.forEach(i => { if (T[i]) earn += T[i].reward; });
        /* টার্গেট একসাথে ১০টা দেখায়; ১০টা শেষ হলে নতুন ১০টা খোলে। মোট কয়টা আছে তা কখনো দেখানো হয় না */
        let reached = 0; while (reached < T.length && S.dia >= T[reached].need) reached++;
        const shown = Math.min(T.length, (Math.floor(reached / 10) + 1) * 10);
        $('wBal').textContent = fmt(S.money);
        $('rowSub').textContent = 'Reach diamonds, earn money';
        $('dDone').textContent = String(done);
        $('dEarn').textContent = fmt(earn);
        $('dMonth').textContent = S.month ? 'Resets every month · ' + MON[(S.month % 100) - 1] + ' ' + Math.floor(S.month / 100) : '';
        $('tDia').textContent = nf(S.dia); $('tDone').textContent = String(done); $('tEarn').textContent = fmt(earn);
        $('xBal').textContent = fmt(S.money); $('xRate').textContent = S.rate;

        /* টার্গেট তালিকা: ভরা দাগ, বামে কত পূরণ, ডানে কত বাকি */
        $('targets').innerHTML = T.slice(0, shown).map((t, i) => {
            const ok = S.dia >= t.need, got = Math.min(S.dia, t.need), left = Math.max(0, t.need - S.dia), pct = Math.min(100, S.dia / t.need * 100);
            return '<div class="c-tg' + (ok ? ' done' : '') + '" style="--d:' + (i * 45) + 'ms">' +
                '<div class="no"><i data-ic="' + (ok ? 'check' : 'target') + '"></i></div>' +
                '<div class="mid"><div class="need"><i data-ic="gem"></i>' + t.need + '<small>diamonds</small></div>' +
                '<div class="bar"><u style="width:' + pct + '%"></u></div>' +
                '<div class="nums"><span>' + nf(got) + ' done</span><span>' + (ok ? 'Completed' : nf(left) + ' left') + '</span></div></div>' +
                '<div class="rw"><b>' + t.reward + '<i data-ic="ticket"></i></b><span class="st">' + (ok ? 'Done' : 'In progress') + '</span></div></div>';
        }).join('');

        /* রেকর্ড */
        /* ৩ রকম রেকর্ড: Sold (কোন সেলারকে, কত, কবে) • Targets (কত নম্বর টার্গেট, কবে) • Exchange (কত 💎, কবে) */
        const recs = S.rec.filter(r => recF === 'all' || (recF === 'target' ? (r.type === 'target' || r.type === 'room') : r.type === recF));
        $('recList').innerHTML = recs.length ? recs.map(r => {
            const d = new Date(r.ts), t = d.getDate() + ' ' + MON[d.getMonth()] + ' ' + d.getFullYear() + ', ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
            let ic, tt, sub, amt, cls, av = null;
            if (r.type === 'sell'){ const su = sellerOf(r); ic = null; av = su.photo || ph(su.name || r.to); tt = 'Sold to ' + esc(su.name || r.to); sub = 'ID: ' + esc(r.toId); amt = '-' + nf(r.money); cls = 'out'; }
            else if (r.type === 'exchange'){ ic = 'exchange'; tt = 'Exchanged ' + nf(r.dia) + ' diamonds'; sub = nf(r.money) + ' money used'; amt = '-' + nf(r.money); cls = 'out'; }
            else if (r.type === 'room'){ ic = 'target'; tt = 'Room target ' + r.n + ' completed'; sub = nf(r.need) + ' diamonds in your room'; amt = '+' + nf(r.money); cls = 'in'; }
            else { ic = 'target'; tt = 'Target ' + r.n + ' completed'; sub = nf(r.need) + ' diamonds reached'; amt = '+' + nf(r.money); cls = 'in'; }
            return '<div class="r-it ' + cls + '">' + (av ? '<img class="r-av" alt="" src="' + esc(av) + '">' : '<span class="r-ic"><i data-ic="' + ic + '"></i></span>') + '<div class="r-m"><b>' + tt + '</b><small>' + sub + '</small><small class="r-t">' + t + '</small></div><div class="r-a">' + amt + '<i data-ic="ticket"></i></div></div>';
        }).join('') : '<div class="r-empty"><i data-ic="records"></i><p>No records yet</p></div>';
        CTL.icons(document);
    }
    $('recTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; recF = b.dataset.f; $('recTabs').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); render(); });
    const ph = n => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#2d6a63"/><text x="50" y="66" text-anchor="middle" font-family="sans-serif" font-size="46" font-weight="700" fill="#fff">' + esc(String(n || '?').trim().charAt(0).toUpperCase()) + '</text></svg>');
    /* সেলারের ছবি/নাম: রেকর্ডের toUid থেকে (পুরোনো রেকর্ডে না থাকলে ID দিয়ে খোঁজা) */
    function sellerOf(r){
        try {
            if (r.toUid && window.getUser){ const u = getUser(r.toUid); if (u && u.name) return u; }
            const all = window.getAllUsers ? getAllUsers() : {}; for (const k in all){ if (all[k] && String(all[k].moiId) === String(r.toId)) return all[k]; }
        } catch(e){}
        return {};
    }
    let lastErr = '', authWait = 0;
    const ready = (window.MOIReady || Promise.resolve()).catch(() => null);
    async function load(){
        let r = null;
        await ready;                                   /* লগইন চেনা শেষ না হওয়া পর্যন্ত অপেক্ষা (আগে এ কারণে ভুল করে "আগে লগইন করুন" দেখাত) */
        try { r = await MOIEco.call('hostState', {}); authWait = 0; }
        catch(e){
            const m = e && e.userMsg;
            if (m === 'আগে লগইন করুন' && ++authWait < 4) { /* একটু পরে আবার চেষ্টা — চুপচাপ */ }
            else if (m && m !== lastErr){ lastErr = m; toast(m); }
        }
        if (r) S = r;
        render();
    }

    /* ─── Exchange: নিচে টাকা লিখলে উপরে 💎 দেখায় ─── */
    function calc(){
        const m = Math.floor(parseFloat($('xMoney').value) || 0);
        $('xDia').textContent = m > 0 ? m * S.rate : 0;
        $('xOk').classList.toggle('dim', !(m >= 1 && m <= S.money));
    }
    $('xMoney').addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 9); calc(); });
    $('xMax').addEventListener('click', () => { $('xMoney').value = Math.floor(S.money) || ''; calc(); });
    let busy = false;
    $('xOk').addEventListener('click', async () => {
        const m = Math.floor(parseFloat($('xMoney').value) || 0);
        if (busy) return;
        if (!(m >= 1)){ toast('Enter an amount'); return; }
        if (m > S.money){ toast('Not enough money'); return; }
        busy = true;
        const r = await MOIEco.try('hostExchange', { money: m });
        busy = false;
        if (!r) return;
        toast('+' + r.dia + ' 💎 added to your account');
        await load(); closeView();
    });

    /* গিফট আসলে নিজে থেকে নতুন হিসাব দেখায় (পেজে ফিরলে, অ্যাপে ফিরলে, আর খোলা থাকলে প্রতি ৩ সেকেন্ডে) */
    let loading = false;
    async function refresh(){ if (loading || busy || document.hidden) return; loading = true; try { await load(); } finally { loading = false; } }
    window.addEventListener('pageshow', refresh);
    document.addEventListener('visibilitychange', refresh);
    setInterval(refresh, 3000);

    (window.MOIReady || Promise.resolve()).then(load).catch(load);
    render();
})();
