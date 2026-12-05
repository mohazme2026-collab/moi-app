/* me/bag/bag.js — Bag (My Decoration) পেজ: Back বাটন + ট্যাব বদলানো + খালি হলে "List is empty"
   (প্রতিটা ট্যাবে কেনা জিনিস এখন নেই — পরে #list-… ঘরে বসবে; ঘরে কিছু বসালে "List is empty" নিজে সরে যাবে) */
(function(){
    'use strict';
    const $ = id => document.getElementById(id);
    const ME = '../index.html';   /* bag ফোল্ডার me-এর ভিতরে, তাই এক ধাপ উপরে = Me পেজ */

    $('bgBack').addEventListener('click', () => { if (document.referrer && history.length > 1) history.back(); else location.href = ME; });

    const tabs = [...document.querySelectorAll('.bg-tab')];
    const empty = $('bgEmpty');

    /* চালু ট্যাবের ঘরে কিছু না থাকলে খালি-অবস্থা দেখানো */
    function refreshEmpty(){
        const on = document.querySelector('.bg-pane.on');
        empty.classList.toggle('show', !on || !on.children.length);
    }
    function openTab(name){
        tabs.forEach(t => t.classList.toggle('on', t.dataset.tab === name));
        document.querySelectorAll('.bg-pane').forEach(p => p.classList.toggle('on', p.id === 'list-' + name));
        const t = tabs.find(x => x.dataset.tab === name); if (t) t.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        refreshEmpty();
    }
    tabs.forEach(t => t.addEventListener('click', () => openTab(t.dataset.tab)));

    /* ঘরে জিনিস যোগ/বাদ হলে নিজে থেকেই আপডেট */
    new MutationObserver(refreshEmpty).observe($('bgPanes'), { childList: true, subtree: true });
    refreshEmpty();
    window.openBagTab = openTab;

    /* ═══ Frame ট্যাব: স্টোর থেকে কেনা রিং — ছুঁলে নিচে "Use" শিট আসে; Use দিলে প্রোফাইলে বসে, আবার চাপলে খুলে যায় ═══ */
    const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const ph = n => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#2d6a63"/><text x="50" y="66" text-anchor="middle" font-family="sans-serif" font-size="46" font-weight="700" fill="#fff">' + String(n || 'U').charAt(0).toUpperCase() + '</text></svg>');
    const me = () => { const p = window.MOIAuth && MOIAuth.profile; return p && p.uid ? p : null; };
    let tt; function toast(m){ const t = $('bgToast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2400); }
    const pv = (it, p) => it.slot === 'emoji'
        ? '<div class="bi-pv emo">' + MOIStore.MEMES.slice(0, 4).map(m => '<img alt="" src="' + esc(MOIStore.memeSrc(m)) + '">').join('') + '</div>'
        : it.slot === 'bubble'
        ? '<div class="bi-pv ban"><img class="bi-poster" alt="" src="' + esc(MOIStore.img(it)) + '"></div>'
        : it.slot === 'entry'
        ? '<div class="bi-pv ent"><img class="bi-poster" alt="" src="' + esc(MOIStore.img(it)) + '"></div>'
        : '<div class="bi-pv">' + MOICrown.staticHtml(it.crown, esc(MOIStore.img(it)), esc(p.photo || ph(p.name))) + '</div>';
    const left = (p, it) => MOIStore.timeLeft(p.uid, it.id);   /* চিরস্থায়ী হলে খালি */
    const WHERE = { frame: 'your profile', entry: 'when you enter a room', bubble: 'in room chat', emoji: 'in room reactions' };

    function renderSlot(slot){
        const p = me(), pane = $('list-' + slot); if (!p || !window.MOIStore) return;
        const mine = MOIStore.ITEMS.filter(i => i.slot === slot && !i.hidden && MOIStore.isOwned(p.uid, i.id));
        const on = MOIStore.equipped(p.uid, slot);
        pane.innerHTML = mine.length ? '<div class="bi-grid">' + mine.map(it =>
            '<button type="button" class="bi' + (on === it.id ? ' worn' : '') + '" data-id="' + it.id + '">' + pv(it, p) +
            '<b>' + esc(it.name) + '</b><small>' + (left(p, it) || 'Forever') + '</small>' + (on === it.id ? '<i class="bi-tag">In use</i>' : '') + '</button>').join('') + '</div>' : '';
    }
    const renderFrames = () => { renderSlot('frame'); renderSlot('entry'); renderSlot('bubble'); renderSlot('emoji'); };

    /* ছুঁলে পপআপ: "ইউজ করবেন?" — হ্যাঁ দিলে চালু ("In use" লেখা আসে), চালু জিনিস ছুঁলে "বন্ধ করবেন?" — হ্যাঁ দিলে আগের অবস্থায় ফিরে */
    function confirmPop(o){
        const back = document.createElement('div'); back.className = 'bs-back bp';
        back.innerHTML = '<div class="bp-box">' + o.pv + '<b class="bp-nm">' + esc(o.name) + '</b>' + (o.sub ? '<small class="bp-sub">' + esc(o.sub) + '</small>' : '') +
            '<p>' + o.q + '</p>' + (o.play ? '<button type="button" class="bp-play">▶ Preview</button>' : '') +
            '<div class="bp-r"><button type="button" class="bp-no">না</button><button type="button" class="bp-yes">' + o.yes + '</button></div></div>';
        document.body.appendChild(back);
        const close = () => { back.classList.remove('on'); setTimeout(() => back.remove(), 200); };
        back.querySelector('.bp-no').onclick = close;
        back.querySelector('.bp-yes').onclick = () => { close(); o.ok(); };
        const pl = back.querySelector('.bp-play'); if (pl) pl.onclick = () => { close(); o.play(); };
        back.addEventListener('click', e => { if (e.target === back) close(); });
        requestAnimationFrame(() => back.classList.add('on'));
    }
    function openSheet(id){
        const p = me(), it = MOIStore.get(id); if (!p || !it) return;
        const slot = it.slot, worn = MOIStore.equipped(p.uid, slot) === it.id;
        confirmPop({
            pv: pv(it, p), name: it.name, sub: left(p, it),
            q: worn ? 'এটা এখন ইউজ হচ্ছে। ইউজ বন্ধ করবেন?' : 'আপনি কি এটা ইউজ করবেন?',
            yes: worn ? 'হ্যাঁ, বন্ধ করুন' : 'হ্যাঁ, ইউজ করব',
            play: slot === 'entry' && window.MOIEntry && it.entry ? () => MOIEntry.test(p, it.entry) : null,
            ok: () => { MOIStore.setEquip(p.uid, slot, worn ? null : it.id); toast(worn ? 'Removed' : 'Now active ' + WHERE[slot]); renderFrames(); }
        });
    }
    ['frame', 'entry', 'bubble', 'emoji'].forEach(k => $('list-' + k).addEventListener('click', e => { const b = e.target.closest('.bi'); if (b) openSheet(b.dataset.id); }));

    /* ═══ VIP / SVIP ট্যাব: কিনলে বা লেভেল পূরণ হলে সুবিধার জিনিসগুলো এখানে আসে; প্রতিটা চালু/বন্ধ করা যায় ═══ */
    const SV = '../../shared/svip/levels/', RG = '../../shared/store/rings/';
    const TIERS = {
        vip:  { lv: u => MOIPerks.vipLevelOf(u),  ring: RG + 'vip1_ring.webp',   entry: SV + 'vip1/entry_head.webp',   card: SV + 'vip1/card_art.webp',   chat: 'vip1',  name: 'VIP1',  empty: 'VIP কিনলে সুবিধাগুলো এখানে আসবে' },
        svip: { lv: u => MOIPerks.levelOf(u),     ring: RG + 'svip1_dragon.webp', entry: SV + 'level1/entry_strip.webp', card: SV + 'level1/card_art.webp', chat: 'svip1', name: 'SVIP1', empty: 'SVIP লেভেল পূরণ হলে সুবিধাগুলো এখানে আসবে' }
    };
    const KINDS = [['crown', 'Ring'], ['chat', 'Comment'], ['entry', 'Entry'], ['card', 'Card']];
    function perkPv(t, kind, p){
        if (kind === 'crown') return '<div class="bi-pv">' + MOICrown.staticHtml(t.chat, t.ring, esc(p.photo || ph(p.name))) + '</div>';
        if (kind === 'chat') return '<div class="bi-pv pk-c">' + (window.MOIChatFx ? MOIChatFx.preview(t.chat, 'Hello 🔥') : '') + '</div>';
        if (kind === 'entry') return '<div class="bi-pv pk-e"><img alt="" src="' + t.entry + '"></div>';
        return '<div class="bi-pv pk-k"><img alt="" src="' + t.card + '"></div>';
    }
    const perkLeft = (tier, uid) => { const d = (window.getUser && getUser(uid)) || {}, a = tier === 'vip' ? d.vip : d.svip; if (!a || !a.until) return ''; const ms = a.until - Date.now(); if (ms <= 0) return ''; if (ms >= 86400000){ const n = Math.ceil(ms / 86400000); return n + (n === 1 ? ' day left' : ' days left'); } const h = Math.max(1, Math.ceil(ms / 3600000)); return h + (h === 1 ? ' hour left' : ' hours left'); };
    function renderPerks(){
        const p = me(); if (!p || !window.MOIPerks) return;
        Object.keys(TIERS).forEach(tier => {
            const t = TIERS[tier], pane = $('list-' + tier);
            if (!t.lv(p.uid)){ pane.innerHTML = '<div class="pk-none">' + t.empty + '</div>'; return; }
            pane.innerHTML = '<div class="bi-grid pk-grid">' + KINDS.map(k => {
                const off = MOIPerks.isOff(p.uid, tier, k[0]);
                return '<button type="button" class="bi' + (off ? '' : ' worn') + '" data-tier="' + tier + '" data-kind="' + k[0] + '">' + perkPv(t, k[0], p) + '<b>' + t.name + ' ' + k[1] + '</b><small>' + (perkLeft(tier, p.uid) || '') + '</small>' + (off ? '' : '<i class="bi-tag">In use</i>') + '</button>';
            }).join('') + '</div>';
        });
    }
    ['vip', 'svip'].forEach(k => $('list-' + k).addEventListener('click', e => {
        const b = e.target.closest('.bi'); if (!b) return; const p = me(); if (!p) return;
        const tier = b.dataset.tier, kind = b.dataset.kind, t = TIERS[tier], off = MOIPerks.isOff(p.uid, tier, kind);
        confirmPop({
            pv: perkPv(t, kind, p), name: t.name + ' ' + KINDS.find(x => x[0] === kind)[1], sub: perkLeft(tier, p.uid),
            q: off ? 'আপনি কি এটা ইউজ করবেন?' : 'এটা এখন ইউজ হচ্ছে। ইউজ বন্ধ করবেন?', yes: off ? 'হ্যাঁ, ইউজ করব' : 'হ্যাঁ, বন্ধ করুন',
            ok: () => { MOIPerks.setOff(p.uid, tier, kind, !off); toast(off ? 'Now active' : 'Removed'); renderPerks(); }
        });
    }));
    window.addEventListener('moi:perks', renderPerks);
    window.addEventListener('moi:store', () => { renderFrames(); renderPerks(); });
    setInterval(() => { try { renderFrames(); renderPerks(); } catch(e){} }, 60000);   /* মেয়াদ কমা দেখানো ও শেষ হলে সরানো */
    (window.MOIReady || Promise.resolve()).then(() => { try { renderFrames(); renderPerks(); } catch(e){ console.error('[Bag]', e); } });
})();
