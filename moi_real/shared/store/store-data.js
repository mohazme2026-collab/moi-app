/* ═══ shared/store/store-data.js — স্টোরের জিনিসের তালিকা + কেনা/পরানোর অবস্থা ═══
   কেনা জিনিস: সার্ভারে userState/<uid>/items/store; পরা জিনিস: users/<uid>.equip (ডাটাবেস, সবার ফোনে একই)
   • মেয়াদ শেষ হলে নিজে থেকেই "কেনা নেই" ধরা হয়, পরানো থাকলেও খুলে যায়
   • নতুন জিনিস: নিচের ITEMS এ এক লাইন + দাম shared/core/economy.js এর C.STORE এ + ছবি shared/store/rings/ এ
   • রিংয়ের ছবি দেখানোর কাজ shared/svip/crown.js এর CROWNS (আইডি = crown) */
(function(){
    if (window.MOIStore) return;
    const SRC = (document.currentScript && document.currentScript.src) || '';
    const BASE = SRC.replace(/[^\/]*$/, '');
    const DAY = 86400000;
    const ITEMS = [
        { id: 'ring_gold', slot: 'frame', tab: 'frame', name: 'Royal Gold Crown', sub: 'Winged ring · lightning', img: 'rings/ring_gold.webp', crown: 'gold1', prices: { 7: 3000, 30: 8000 } },
        { id: 'ring_wings_gold', slot: 'frame', tab: 'frame', name: 'Golden Wings', sub: 'Crown & wings · gold shimmer', img: 'rings/wings_gold.webp', crown: 'wg1', prices: { 7: 6000, 30: 15000 } },
        { id: 'ring_wings_violet', slot: 'frame', tab: 'frame', name: 'Violet Wings', sub: 'Silver crown · violet glow', img: 'rings/wings_violet.webp', crown: 'wv1', prices: { 7: 6000, 30: 15000 } },
        { id: 'ring_lion', slot: 'frame', tab: 'frame', name: 'Amethyst Lions', sub: 'Roaring lions · crystal', img: 'rings/lion_amethyst.webp', crown: 'lion1', prices: { 7: 6000, 30: 15000 } },
        { id: 'ring_phoenix', slot: 'frame', tab: 'frame', name: 'Frost Phoenix', sub: 'Turquoise flame wings', img: 'rings/phoenix_frost.webp', crown: 'phx1', prices: { 7: 6000, 30: 15000 } },
        { id: 'ring_heart', slot: 'frame', tab: 'frame', name: 'Rose Hearts', sub: 'Hearts, roses & pearls', img: 'rings/heart_rose.webp', crown: 'heart1', prices: { 7: 3000, 30: 8000 } },
        { id: 'ring_cobra', slot: 'frame', tab: 'frame', name: 'Jade Cobras', sub: 'Emerald cobras', img: 'rings/cobra_jade.webp', crown: 'cobra1', prices: { 7: 3000, 30: 8000 } },
        { id: 'ring_wolf', slot: 'frame', tab: 'frame', name: 'Ice Wolves', sub: 'Howling frost wolves', img: 'rings/wolf_ice.webp', crown: 'wolf1', prices: { 7: 3000, 30: 8000 } },
        { id: 'ring_eagle', slot: 'frame', tab: 'frame', name: 'Lava Eagles', sub: 'Obsidian & lava', img: 'rings/eagle_lava.webp', crown: 'eagle1', prices: { 7: 3000, 30: 8000 } },
        /* এন্ট্রি এনিমেশন: img = স্টোর/ব্যাগে দেখানো স্থির ছবি; entry = shared/svip/entry.js এর EFFECTS এর আইডি */
        { id: 'entry_eyes1', hidden: true, slot: 'entry', tab: 'entry', name: 'Blue Eyes Slash', sub: 'Room entry · with sound', img: 'entries/entry_eyes1_poster.webp', entry: 'eyes1', prices: { 7: 2000, 30: 6000 } },
        /* রুমের মেসেজ ব্যানার: chat = shared/svip/chat.js এর STYLES এর আইডি */
        { id: 'bubble_vip1', hidden: true, slot: 'bubble', tab: 'bubble', name: 'VIP Tiger Banner', sub: 'Room chat message banner', img: 'bubbles/bubble_vip.webp', chat: 'vipban', prices: { 7: 1500, 30: 4000 } },
        /* ইমোজি প্যাক: একবার কিনলে সারাজীবন (prices[0]); রুমের Reactions-এর শেষ ক্যাটাগরিতে যোগ হয় */
        { id: 'emoji_memes', slot: 'emoji', tab: 'emoji', name: 'Funny Face Pack', sub: '12 meme reactions', img: 'emojis/m01.webp', forever: true, prices: { 0: 5000 } }
    ];
    /* ইমোজি প্যাকের ছবি: shared/store/emojis/<id>.webp — নিজের মিম ছবি দিয়ে একই নামে বদলে দিন */
    const MEMES = ['m01','m02','m03','m04','m05','m06','m07','m08','m09','m10','m11','m12'];
    /* কেনা জিনিস: সার্ভারে userState/<uid>/items/store = {v:{owned:{id: মেয়াদ-শেষের-সময়}}} (সিঙ্ক হয়ে moi_store_<uid> এ আসে)।
       কোনটা পরা আছে: users/<uid>.equip = {frame, entry, bubble, emoji} — তাই রুমে অন্যরাও দেখে। */
    const pend = {};          /* কেনার পর সার্ভার সিঙ্ক আসার আগে সাময়িক মেয়াদ */
    const udoc = uid => { try { return (window.getUser && getUser(uid)) || {}; } catch(e){ return {}; } };
    function read(uid){
        let owned = {};
        try { const v = window.ls_get ? ls_get('moi_store_' + uid, null) : null; if (v && v.owned) owned = Object.assign({}, v.owned); } catch(e){}
        const p = pend[uid]; if (p) Object.keys(p).forEach(id => { if (!(owned[id] >= p[id])) owned[id] = p[id]; });
        return { owned, equip: Object.assign({}, udoc(uid).equip || {}) };
    }
    const fire = uid => { try { window.dispatchEvent(new CustomEvent('moi:store', { detail: { uid } })); } catch(e){} };
    window.addEventListener('moi:sync', e => { const k = (e.detail && e.detail.key) || ''; if (/^moi_store_/.test(k) || k === 'moi_demo_users') fire(); });
    const get = id => ITEMS.find(i => i.id === id) || null;
    const img = it => BASE + it.img;
    function until(uid, id){ const t = read(uid).owned[id] || 0; return t > Date.now() ? t : 0; }
    const isOwned = (uid, id) => !!until(uid, id);
    function daysLeft(uid, id){ const t = until(uid, id); return t ? Math.max(1, Math.ceil((t - Date.now()) / DAY)) : 0; }
    function equipped(uid, slot){
        const st = read(uid), id = st.equip[slot];
        if (slot === 'emoji'){ const e = get('emoji_memes'); return e && id !== 'off' && until(uid, 'emoji_memes') ? 'emoji_memes' : null; }   /* ইমোজি প্যাক কিনলে ডিফল্টে চালু */
        return id && until(uid, id) ? id : null;
    }
    /* কত সময় বাকি (লেখা): চিরস্থায়ী হলে খালি, ১ দিনের কম হলে ঘণ্টা/মিনিট */
    function timeLeft(uid, id){
        const t = until(uid, id); if (!t) return '';
        const ms = t - Date.now(); if (ms > 20 * 365 * DAY) return '';
        if (ms >= DAY) { const d = Math.ceil(ms / DAY); return d + (d === 1 ? ' day left' : ' days left'); }
        if (ms >= 3600000) { const h = Math.ceil(ms / 3600000); return h + (h === 1 ? ' hour left' : ' hours left'); }
        return Math.max(1, Math.ceil(ms / 60000)) + ' min left';
    }
    function crownFor(uid){ const id = uid && equipped(uid, 'frame'); const it = id && get(id); return it ? it.crown : null; }
    function entryFor(uid){ const id = uid && equipped(uid, 'entry'); const it = id && get(id); return it ? it.entry : null; }
    function bubbleFor(uid){ const id = uid && equipped(uid, 'bubble'); const it = id && get(id); return it ? it.chat : null; }
    const memeSrc = id => BASE + 'emojis/' + id + '.webp';
    function setEquip(uid, slot, id){
        if (id && !until(uid, id)) return false;
        const eq = read(uid).equip; eq[slot] = slot === 'emoji' ? (id ? id : 'off') : (id || null);
        try { saveUser(uid, { equip: eq }); } catch(e){ return false; }
        fire(uid); return true;
    }
    /* কেনা — ডায়মন্ড কাটে (MOIEco.buyStoreItem), তারপর মেয়াদ জমা হয় */
    async function buy(uid, id, days){
        const it = get(id); if (!it || !it.prices[days]) throw new Error('INVALID');
        const r = await MOIEco.call('buyStoreItem', { id, days });
        const now = Date.now(), cur = read(uid).owned[id];
        (pend[uid] = pend[uid] || {})[id] = r.until || ((cur > now ? cur : now) + (days || 36500) * DAY);
        fire(uid);
        return r;
    }
    window.MOIStore = { ITEMS, get, img, read, isOwned, until, daysLeft, timeLeft, equipped, crownFor, entryFor, bubbleFor, MEMES, memeSrc, setEquip, buy };
})();
