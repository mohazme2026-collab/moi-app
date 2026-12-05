/* admin/staff/staff.js — সেলার / অফিশিয়াল / ওনার প্যানেল (টেস্ট ভার্সন)
   খোলে: staff/index.html?r=seller|official|owner   • প্রতিটি বাটন/পেজে বাংলায় "এটা কী ও কীভাবে হয়" লেখা আছে (.inf ও .hint) */
(function(){
'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const R = (new URLSearchParams(location.search).get('r')) || 'seller';
const NEED = { seller: 'distributor', official: 'superadmin', owner: 'developer' };
const LABEL = { seller: 'সেলার', official: 'অফিশিয়াল', owner: 'MOI ওনার' };
const FB = () => window.MOIFB;
const GLOBAL_K = /^moi_staff_(sellers|notices|recharges|reg|rate|app)$/;
const ls = { g: (k, d) => { try { if (GLOBAL_K.test(k) && window.MOISync){ const v = MOISync.get(k, undefined); return v === undefined || v === null ? d : v; } const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch(e){ return d; } }, s: (k, v) => { try { if (GLOBAL_K.test(k) && window.MOISync){ MOISync.set(k, v); return; } localStorage.setItem(k, JSON.stringify(v)); } catch(e){} } };
const GEM = '../../shared/staff/gem.png', BD = r => '../../shared/staff/badge_' + r + '.webp';
let me = null, stack = [], tt;
document.body.classList.add('r-' + R);

function toast(m){ const t = $('toast'); t.textContent = m; t.className = 'toast show'; clearTimeout(tt); tt = setTimeout(() => t.className = 'toast', 2800); }
async function call(n, d){ try { return await MOIEco.call(n, d); } catch(e){ toast('❌ ' + (e.userMsg || e.message || 'ব্যর্থ')); return null; } }
const inf = t => '<div class="inf">ℹ️ ' + t + '</div>';
const hint = t => '<span class="hint">' + t + '</span>';
const n0 = v => Number(v || 0).toLocaleString();
const fmt = ts => { const d = new Date(ts); return d.toLocaleDateString('bn-BD') + ' ' + d.toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' }); };
async function audit(action, text){ try { await FB().db.collection('staffLog').add({ uid: me.uid, name: me.name, role: R, action, text, ts: Date.now(), expireAt: window.MOIExp ? MOIExp(90) : null }); } catch(e){} }
async function refreshMe(){ try { const s = await FB().db.collection('users').doc(me.uid).get(); if (s.exists) Object.assign(me, s.data(), { uid: me.uid }); } catch(e){} }
function sheet(html){ const s = $('sheet'); s.innerHTML = '<div>' + html + '</div>'; s.classList.add('on'); s.onclick = e => { if (e.target === s) s.classList.remove('on'); }; }
function userCard(u){
    return '<div class="user"><img src="' + esc(u.photo || '') + '" onerror="this.style.visibility=\'hidden\'" alt=""><div><b>' + esc(u.name || 'User') + '</b><span>ID ' + esc(u.moiId || '') + '</span><br>' +
        '<span class="chip">💎 ' + n0(u.diamonds) + '</span><span class="chip">' + esc(u.role) + '</span>' + (u.isBanned ? '<span class="chip red">BANNED</span>' : '') + '</div></div>';
}
/* ইউজার খোঁজার বক্স: ID লিখে খুঁজলে নিচে তথ্য আসে */
function searchBox(el, onFound, ph){
    el.innerHTML = '<label>ইউজারের ID (৬ সংখ্যা)</label><div class="row"><input id="sq" inputmode="numeric" placeholder="' + (ph || 'যেমন 123456') + '"><button class="btn sm" id="sgo">খুঁজুন</button></div>' +
        hint('ইউজারের MOI ID লিখে "খুঁজুন" চাপলে নাম, ID ও ডায়মন্ড নিচে দেখা যাবে। ভুল ID হলে "খুঁজে পাওয়া যায়নি" আসবে।') + '<div id="sres"></div>';
    $('sgo').onclick = async () => {
        const r = await call('lookupUser', { target: $('sq').value.trim() }); if (!r) return;
        $('sres').innerHTML = '<div class="card" style="margin:0">' + userCard(r) + '</div>'; onFound(r);
    };
}

/* ═════════ সেলার ═════════ */
const SELLER = {
    home(){
        return '<div class="wal money"><span class="wi" id="tk"></span><div><span>মানি কার্ড</span><b id="mon">' + n0(me.money || 0) + '</b></div></div>' +
        '<div class="wal"><img src="' + GEM + '" alt=""><div><span>ডায়মন্ড ব্যালেন্স</span><b id="bal">' + n0(me.diamonds) + '</b></div></div>' +
        '<div class="grid g4">' +
        stile('send', '📲', 'রিচার্জ', 'ইউজারের ID দিয়ে খুঁজে তাকে ডায়মন্ড রিচার্জ পাঠান। লোগো ৫ সেকেন্ড চেপে ধরলে রিচার্জ যায়।') +
        stile('hist', '🧾', 'হিস্ট্রি', 'কাকে, কোন ID-তে, কখন পাঠিয়েছেন। ৭ ও ৩০ দিনের মোট হিসাব।') +
        stile('mine', '🛍️', 'আমার তথ্য', 'আপনার WhatsApp নম্বর ও লিংক বসান বা বদলান। ইউজাররা WhatsApp লোগোতে চাপলে সরাসরি আপনার কাছে যাবে।') +
        stile('sellm', '🎫', 'মানি বিক্রি', 'আপনার জমা মানি কার্ড অফিশিয়ালের কাছে বিক্রি করুন। অফিশিয়াল বেছে ৫ সেকেন্ড চেপে ধরলে পেমেন্ট হয়ে যায়।') + '</div>';
    },
    async sellm(el){
        const TK = () => (window.CTL ? CTL.ICONS.ticket : '🎫');
        el.innerHTML = '<div class="wal money"><span class="wi">' + TK() + '</span><div><span>আপনার মানি কার্ড</span><b>' + n0(me.money || 0) + '</b></div></div><div class="mut" style="margin:6px 4px">অফিশিয়াল বেছে নিন</div><div id="ol"><div class="empty">লোড হচ্ছে…</div></div>';
        let O = [];
        try { const q = await FB().db.collection('users').where('role', '==', 'superadmin').get(); q.forEach(d => { const u = d.data(); if (!u.isBanned) O.push(Object.assign({}, u, { uid: d.id })); }); } catch(e){}
        $('ol').innerHTML = O.map((u, i) => '<div class="hrow"><img src="' + esc(u.photo || '') + '" onerror="this.style.visibility=\'hidden\'" alt=""><div class="hm"><b>' + esc(u.name || 'Official') + '</b><span>ID ' + esc(u.moiId || '') + '</span></div><button class="btn sm" data-o="' + i + '">সেল</button></div>').join('') || '<div class="empty">কোনো অফিশিয়াল পাওয়া যায়নি</div>';
        el.querySelectorAll('[data-o]').forEach(b => b.onclick = () => payPop(O[+b.dataset.o]));
    },
    send(el){
        let target = null, amt = '', busy = false;
        el.innerHTML = '<div class="sq"><label>ইউজারের ID</label><div class="row"><input id="sq" inputmode="numeric" placeholder="যেমন 123456"><button class="btn sm" id="sgo">খুঁজুন</button></div></div><div id="sres"></div>' +
            '<div class="disp" id="disp">0</div>' +
            '<div class="chips">' + [100, 500, 1000, 5000].map(v => '<button data-v="' + v + '">' + v + '</button>').join('') + '</div>' +
            '<div class="pad">' + [1,2,3,4,5,6,7,8,9,'C',0,'⌫'].map(k => '<button data-k="' + k + '">' + k + '</button>').join('') + '</div>' +
            '<div class="holdwrap"><button class="hold2" id="hold" aria-label="রিচার্জ"><svg viewBox="0 0 100 100"><circle class="trk" cx="50" cy="50" r="46"/><circle class="prg" id="prg" cx="50" cy="50" r="46"/></svg><img src="' + GEM + '" alt=""></button><div class="ht" id="ht">চেপে ধরুন · ৫ সেকেন্ড</div></div>';
        $('sgo').onclick = async () => {
            target = null; $('sres').innerHTML = '';
            const r = await call('lookupUser', { target: $('sq').value.trim() }); if (!r) return;
            target = r;
            $('sres').innerHTML = '<div class="card" style="margin:8px 0"><div class="user"><img src="' + esc(r.photo || '') + '" onerror="this.style.visibility=\'hidden\'" alt=""><div><b>' + esc(r.name || 'User') + '</b><span>ID ' + esc(r.moiId || '') + '</span></div></div></div>';
        };
        const upd = () => { $('disp').textContent = n0(amt || 0); };
        el.querySelectorAll('.pad button').forEach(b => b.onclick = () => { const k = b.dataset.k; if (k === 'C') amt = ''; else if (k === '⌫') amt = amt.slice(0, -1); else if (amt.length < 8) amt = (amt + k).replace(/^0+/, ''); upd(); });
        el.querySelectorAll('.chips button').forEach(b => b.onclick = () => { amt = b.dataset.v; upd(); });
        const hb = $('hold'); let timer = 0;
        const stop = () => { if (busy) return; clearTimeout(timer); hb.classList.remove('go'); $('ht').textContent = 'চেপে ধরুন · ৫ সেকেন্ড'; };
        hb.addEventListener('contextmenu', e => e.preventDefault());
        hb.addEventListener('pointerdown', () => {
            if (busy) return;
            if (!target) return toast('আগে ইউজারের ID খুঁজুন');
            const a = parseInt(amt, 10); if (!(a > 0)) return toast('পরিমাণ লিখুন');
            if (isSuspended()) return toast('আপনার সেলার অ্যাকাউন্ট বন্ধ আছে');
            hb.classList.add('go'); $('ht').textContent = 'ধরে রাখুন…';
            timer = setTimeout(async () => {
                busy = true; hb.classList.remove('go'); hb.classList.add('spin'); $('ht').textContent = 'পাঠানো হচ্ছে…';
                const r = await call('distributorTransfer', { target: target.uid, amount: a, method: 'seller_panel' });
                hb.classList.remove('spin'); busy = false;
                if (!r){ $('ht').textContent = 'চেপে ধরুন · ৫ সেকেন্ড'; return; }
                /* SVIP মিটার সার্ভার লেনদেনেই বাড়ে (distributorTransfer) */
                const ik = 'moi_inbox_sys_' + target.uid, L = ls.g(ik, []);
                L.unshift({ id: 'rc' + Date.now(), title: 'রিচার্জ সফল', body: me.name + ' থেকে ' + n0(a) + ' ডায়মন্ড রিচার্জ পেয়েছেন', img: '../shared/staff/badge_seller.webp', from: me.name, amt: a, ts: Date.now(), seen: false }); ls.s(ik, L.slice(0, 60));
                try { const RK = 'moi_staff_recharges', RL = ls.g(RK, []) || [], rp = String(target.photo || ''); RL.unshift({ id: 'rch' + Date.now(), uid: target.uid, name: target.name || 'User', photo: rp.indexOf('data:') === 0 ? '' : rp, amt: a, ts: Date.now() }); ls.s(RK, RL.slice(0, 30)); } catch(e){}   /* সবার সিস্টেম নোটিফিকেশনে "কে কত রিচার্জ নিল" */
                                await audit('recharge', a + ' → ' + target.moiId);
                await refreshMe();
                el.innerHTML = '<div class="okbox"><div class="tick">✓</div><h2>রিচার্জ সফল</h2><p>' + esc(target.name) + ' কে ' + n0(a) + ' 💎 পাঠানো হয়েছে</p></div>';
                setTimeout(() => { stack = []; go('home'); }, 1800);
            }, 5000);
        });
        ['pointerup', 'pointerleave', 'pointercancel'].forEach(e => hb.addEventListener(e, stop));
    },
    async hist(el){
        el.innerHTML = '<div class="empty">লোড হচ্ছে…</div>';
        let L = [];
        try { const q = await FB().db.collection('sellerLog').where('sellerUid', '==', me.uid).get(); q.forEach(d => L.push(d.data())); } catch(e){ el.innerHTML = '<div class="empty">হিস্ট্রি আনা যায়নি</div>'; return; }
        L.sort((x, y) => y.ts - x.ts);
        const now = Date.now(), d0 = new Date(); d0.setHours(0, 0, 0, 0);
        const dia = L.filter(x => x.type === 'dia_out'), mon = L.filter(x => x.type === 'money_in');
        const sum = (arr, from) => arr.filter(x => x.ts >= from).reduce((a, x) => a + (x.amount || 0), 0);
        const people = new Set(dia.filter(x => now - x.ts < 30 * 864e5).map(x => x.otherUid)).size;
        let tab = 'all';
        const row = x => { const isD = x.type === 'dia_out', isO = x.type === 'money_out', isI = x.type === 'dia_in', neg = isD || isO, t = new Date(x.ts);
            return '<div class="hrow"><img src="' + esc(x.otherPhoto || '') + '" onerror="this.style.visibility=\'hidden\'" alt=""><div class="hm"><b>' + esc(x.otherName || 'User') + '</b><span>ID ' + esc(x.otherMoiId || '') + '</span><span class="tm">' + t.toLocaleDateString('bn-BD', { day: 'numeric', month: 'short', year: 'numeric' }) + ' • ' + t.toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' }) + '</span></div>' +
                '<div class="ha ' + (neg ? 'out' : 'in') + '"><i>' + ((isD || isI) ? (window.CTL ? CTL.ICONS.gem : '💎') : (window.CTL ? CTL.ICONS.ticket : '🎫')) + '</i><b>' + (neg ? '−' : '+') + n0(x.amount) + '</b><small>' + (isD ? 'রিচার্জ দিয়েছেন' : isI ? 'ডায়মন্ড পেয়েছেন' : (isO ? 'অফিশিয়ালকে বিক্রি' : 'মানি কার্ড পেয়েছেন')) + '</small></div></div>'; };
        const draw = () => {
            const items = L.filter(x => tab === 'all' || (tab === 'money' ? x.type.indexOf('money') === 0 : x.type.indexOf('dia') === 0));
            $('hl').innerHTML = items.map(row).join('') || '<div class="empty">এখনো কিছু নেই</div>';
            el.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
        };
        el.innerHTML = '<div class="stats"><div><span>আজ</span><b>' + n0(sum(dia, d0.getTime())) + '</b></div><div><span>৭ দিন</span><b>' + n0(sum(dia, now - 7 * 864e5)) + '</b></div><div><span>৩০ দিন</span><b>' + n0(sum(dia, now - 30 * 864e5)) + '</b></div><div><span>জন (৩০ দিন)</span><b>' + people + '</b></div></div>' +
            '<div class="mrow"><i>' + (window.CTL ? CTL.ICONS.ticket : '') + '</i>৩০ দিনে মানি কার্ড পেয়েছেন <b>' + n0(sum(mon, now - 30 * 864e5)) + '</b></div>' +
            '<div class="tabs"><button data-t="all">সব</button><button data-t="dia">ডায়মন্ড</button><button data-t="money">মানি কার্ড</button></div><div id="hl"></div>';
        el.querySelectorAll('.tabs button').forEach(b => b.onclick = () => { tab = b.dataset.t; draw(); if (el._srch) el._srch(); });
        addSearch(el, '.hrow', '🔍 নাম বা ID দিয়ে খুঁজুন');
        draw();
    },
    mine(el){
        const WA = () => (window.CTL ? CTL.ICONS.whatsapp : 'WA'), CP = () => (window.CTL ? CTL.ICONS.copy : '⧉');
        const cur = () => sellerReg().find(x => x.uid === me.uid);
        const draw = () => {
            const s = cur(), off = s && s.status === 'off';
            el.innerHTML = '<div class="card"><div class="user"><img src="' + esc(me.photo || '') + '" onerror="this.style.visibility=\'hidden\'" alt=""><div><b>' + esc(me.name) + '</b><span>ID ' + esc(me.moiId || '') + '</span><br><span class="chip' + (off ? ' red' : '') + '">' + (off ? 'বন্ধ (সাসপেন্ড)' : 'চালু') + '</span></div></div></div>' +
                '<div class="card"><label style="margin-top:0">WhatsApp নম্বর</label><input id="mp" inputmode="tel" placeholder="+8801XXXXXXXXX" value="' + esc(s ? s.phone : '') + '">' +
                '<label>WhatsApp লিংক</label><input id="ml" inputmode="url" placeholder="https://wa.me/8801XXXXXXXXX" value="' + esc(s ? s.link : '') + '">' +
                '<button class="btn w" id="msv" style="margin-top:12px">' + (s && s.phone ? 'আপডেট করুন' : 'সাবমিট') + '</button></div>' +
                '<div class="mut" style="margin:14px 4px 6px">ইউজাররা আপনাকে যেভাবে দেখবে</div>' +
                '<div class="prev"><div class="user"><img src="' + esc(me.photo || '') + '" onerror="this.style.visibility=\'hidden\'" alt=""><div><b>' + esc(me.name) + '</b><span>ID ' + esc(me.moiId || '') + '</span></div></div>' +
                '<div class="pnum"><i>' + WA() + '</i><span id="pn">' + esc(s && s.phone ? s.phone : 'নম্বর দেওয়া হয়নি') + '</span><button id="pc" aria-label="কপি">' + CP() + '</button></div>' +
                '<button class="pwa" id="pw"><i>' + WA() + '</i>WhatsApp</button></div>';
            $('pc').onclick = () => { const v = (cur() || {}).phone; if (!v) return toast('নম্বর নেই'); try { navigator.clipboard.writeText(v); } catch(e){} toast('✅ নম্বর কপি হয়েছে'); };
            $('pw').onclick = () => { const x = cur(); if (!x || (!x.phone && !x.link)) return toast('আগে নম্বর বা লিংক দিন'); openWA(x); };
            $('msv').onclick = async () => {
                const ph = $('mp').value.trim(), lk = $('ml').value.trim();
                if (ph.replace(/\D/g, '').length < 8) return toast('সঠিক নম্বর দিন');
                if (lk && !/^https:\/\/(wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com|whatsapp\.com)\//i.test(lk)) return toast('লিংক WhatsApp-এর হতে হবে (https://wa.me/...)');
                const L = sellerReg().filter(x => x.uid !== me.uid); const old = cur() || {};
                L.push({ uid: me.uid, id: me.moiId, name: me.name, photo: me.photo || '', phone: ph, link: lk, status: old.status || 'on' });
                ls.s('moi_staff_sellers', L); await audit('seller_contact', ph); toast('✅ সেভ হয়েছে'); draw();
            };
        };
        draw();
    }
};
const sellerReg = () => ls.g('moi_staff_sellers', []);
const isSuspended = () => { const s = sellerReg().find(x => x.uid === me.uid); return !!(s && s.status === 'off'); };

/* ═════════ অফিশিয়াল ═════════ */
const OFFICIAL = {
    home(){
        return '<div class="grid g4">' +
        stile('appoint', '🛍️', 'সেলার নিয়োগ', 'ইউজারের ID খুঁজে তাকে সেলার বানান। বানালে সঙ্গে সঙ্গে তার সেলার প্যানেল চালু হয়ে যায়।') +
        stile('sellers', '👥', 'সেলার লিস্ট', 'আপনি যাদের সেলার বানিয়েছেন তাদের তালিকা — ছবি, নাম, ID। চাইলে "নামান" চেপে কাউকে সেলার পদ থেকে সরাতে পারবেন।') +
        stile('gives', '💎', 'সেলারকে ডায়মন্ড', 'সেলারের ID খুঁজে নিজের ডায়মন্ড ব্যালেন্স থেকে তাকে ডায়মন্ড দিন। নতুন ডায়মন্ড তৈরি হয় না, শুধু সেলার ID-ই খোঁজা যায়।') +
        stile('reports', '🚩', 'রিপোর্ট ও ব্যান', 'রুম বা ID-এর বিরুদ্ধে আসা রিপোর্ট দেখুন — কে কী কারণে করেছে, কতজন করেছে। দেখে ১ দিন, ৩ দিন, ৩০ দিন বা ১ বছরের ব্যান দিন। ব্যান করা তালিকা থেকে ব্যান তুলতেও পারবেন।') +
        stile('osell', '🎫', 'মানি বিক্রি', 'আপনার জমা মানি কার্ড অ্যাপের মালিকের কাছে বিক্রি করুন। পরিমাণ লিখে ওকে চাপলে আপনার মানি কার্ড কমে মালিকের কাছে চলে যায়।') +
        stile('hist', '🧾', 'হিস্ট্রি', 'আপনার সব লেনদেন (সেলারকে ডায়মন্ড, মানি কার্ড পাওয়া ও বিক্রি) আর সব কাজ (সেলার নিয়োগ, ব্যান ইত্যাদি) — তারিখ ও সময়সহ।') +
        stile('event', '🎉', 'ইভেন্ট', 'ইভেন্টের ছবি, লেখা আর রুম বসিয়ে পোস্ট করুন। সবার সিস্টেম নোটিফিকেশনে বড় কার্ড হিসেবে যাবে, "GO>" চাপলে সরাসরি ওই রুমে ঢুকবে, আর ফোনেও নোটিফিকেশন যাবে।') +
        stile('feedback', '💬', 'ফিডব্যাক', 'ইউজাররা অ্যাপ থেকে যে ফিডব্যাক, সমস্যা বা পরামর্শ পাঠায় তা এখানে আসে। নতুন এলে ফোনে নোটিফিকেশন যায়। দেখে "সমাধান" করে দিতে পারবেন।') + '</div>';
    },
    gives(el){
        let target = null, amt = '', busy = false;
        const bal = () => Number(me.diamonds || 0);
        el.innerHTML = '<div class="wal"><img src="' + GEM + '" alt=""><div><span>আপনার ডায়মন্ড ব্যালেন্স</span><b id="gb">' + n0(bal()) + '</b></div></div>' +
            '<label style="margin-top:6px">সেলারের ID</label><div class="row"><input id="sq" inputmode="numeric" placeholder="সেলারের ID"><button class="btn sm" id="sgo">খুঁজুন</button></div><div id="sres"></div>' +
            '<div class="disp" id="disp">0</div><div class="chips"><button id="gmax">সব (MAX)</button></div>' +
            '<div class="pad">' + [1,2,3,4,5,6,7,8,9,'C',0,'⌫'].map(k => '<button data-k="' + k + '">' + k + '</button>').join('') + '</div>' +
            '<div class="holdwrap"><button class="hold2" id="hold" aria-label="পাঠান"><svg viewBox="0 0 100 100"><circle class="trk" cx="50" cy="50" r="46"/><circle class="prg" cx="50" cy="50" r="46"/></svg><img src="' + GEM + '" alt=""></button><div class="ht" id="ht">চেপে ধরুন · ৫ সেকেন্ড</div></div>';
        $('sgo').onclick = async () => {
            target = null; $('sres').innerHTML = '';
            const r = await call('lookupUser', { target: $('sq').value.trim() }); if (!r) return;
            if (r.role !== 'distributor'){ $('sres').innerHTML = '<div class="card warn" style="margin:8px 0;text-align:center">❌ এই ID সেলার নয়</div>'; return; }
            target = r;
            $('sres').innerHTML = '<div class="hrow"><img src="' + esc(r.photo || '') + '" onerror="this.style.visibility=\'hidden\'" alt=""><div class="hm"><b>' + esc(r.name || 'সেলার') + '</b><span>ID ' + esc(r.moiId || '') + '</span><span class="chip">সেলার</span></div></div>';
        };
        const upd = () => { $('disp').textContent = n0(amt || 0); };
        el.querySelectorAll('.pad button').forEach(b => b.onclick = () => { const k = b.dataset.k; if (k === 'C') amt = ''; else if (k === '⌫') amt = amt.slice(0, -1); else if (amt.length < 10) amt = (amt + k).replace(/^0+/, ''); upd(); });
        $('gmax').onclick = () => { amt = String(Math.floor(bal())); upd(); };
        const hb = $('hold'); let timer = 0;
        const stop = () => { if (busy) return; clearTimeout(timer); hb.classList.remove('go'); $('ht').textContent = 'চেপে ধরুন · ৫ সেকেন্ড'; };
        hb.addEventListener('contextmenu', e => e.preventDefault());
        hb.addEventListener('pointerdown', () => {
            if (busy) return;
            if (!target) return toast('আগে সেলারের ID খুঁজুন');
            const a = parseInt(amt, 10); if (!(a > 0)) return toast('পরিমাণ লিখুন');
            if (a > bal()) return toast('আপনার ব্যালেন্সের বেশি দেওয়া যাবে না');
            hb.classList.add('go'); $('ht').textContent = 'ধরে রাখুন…';
            timer = setTimeout(async () => {
                busy = true; hb.classList.remove('go'); hb.classList.add('spin'); $('ht').textContent = 'পাঠানো হচ্ছে…';
                const r = await call('officialToSeller', { target: target.uid, amount: a });
                hb.classList.remove('spin'); busy = false;
                if (!r){ $('ht').textContent = 'চেপে ধরুন · ৫ সেকেন্ড'; return; }
                await audit('give_seller', a + ' → ' + target.moiId); await refreshMe();
                el.innerHTML = '<div class="okbox"><div class="tick">✓</div><h2>ডায়মন্ড পাঠানো হয়েছে</h2><p>' + esc(target.name) + ' কে ' + n0(a) + ' 💎</p></div>';
                setTimeout(() => { stack = []; go('home'); }, 1800);
            }, 5000);
        });
        ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => hb.addEventListener(ev, stop));
    },
    async osell(el){
        const TK = () => (window.CTL ? CTL.ICONS.ticket : '🎫');
        el.innerHTML = '<div class="wal money"><span class="wi">' + TK() + '</span><div><span>আপনার মানি কার্ড</span><b>' + n0(me.money || 0) + '</b></div></div><div class="mut" style="margin:6px 4px">অ্যাপের মালিক</div><div id="ol"><div class="empty">লোড হচ্ছে…</div></div>';
        let O = [];
        try { const q = await FB().db.collection('users').where('role', '==', 'developer').get(); q.forEach(d => O.push(Object.assign({}, d.data(), { uid: d.id }))); } catch(e){}
        $('ol').innerHTML = O.map((u, i) => '<div class="hrow"><img src="' + esc(u.photo || '') + '" onerror="this.style.visibility=\'hidden\'" alt=""><div class="hm"><b>' + esc(u.name || 'মালিক') + '</b><span>ID ' + esc(u.moiId || '') + '</span><span class="chip">মালিক</span></div><button class="btn sm" data-o="' + i + '">সেল</button></div>').join('') || '<div class="empty">মালিকের ID পাওয়া যায়নি</div>';
        el.querySelectorAll('[data-o]').forEach(b => b.onclick = () => ownPop(O[+b.dataset.o]));
    },
    event(el){
        let img = '', room = null;
        el.innerHTML = '<label style="margin-top:0">ইভেন্টের ছবি</label><div class="imgbox" id="ib"><div class="plus">＋<small>ছবি বসান</small></div></div><input type="file" id="if" accept="image/*" hidden>' +
            '<label>শিরোনাম</label><input id="et" maxlength="80" placeholder="যেমন: 🎂 শুভ জন্মদিন আরিফ">' +
            '<label>বিস্তারিত লেখা</label><textarea id="eb" rows="7" placeholder="অতিথি, সময়, তারিখ ইত্যাদি লিখুন…"></textarea>' +
            '<label>ইভেন্টের রুমের ID</label><div class="row"><input id="er" inputmode="numeric" placeholder="রুমের ID"><button class="btn sm" id="erf">যাচাই</button></div><div id="erm"></div>' +
            '<button class="btn w" id="ep" style="margin-top:14px">🎉 ইভেন্ট পোস্ট করুন</button>';
        $('ib').onclick = () => $('if').click();
        $('if').onchange = () => { const f = $('if').files[0]; if (!f) return; const im = new Image(), u = URL.createObjectURL(f);
            im.onload = () => { const W = 800, k = Math.min(1, W / im.width), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
                img = c.toDataURL('image/jpeg', 0.62); URL.revokeObjectURL(u); $('ib').innerHTML = '<img src="' + img + '" alt="">'; };
            im.src = u; };
        $('erf').onclick = async () => {
            room = null; $('erm').innerHTML = ''; const id = $('er').value.trim(); if (!id) return; let s = null;
            try { s = await FB().db.collection('rooms').doc(id).get(); if (!s.exists){ const q = await FB().db.collection('rooms').where('roomId', '==', id).get(); q.forEach(d => { if (!s || !s.exists) s = d; }); } } catch(e){}
            if (!s || !s.exists) { $('erm').innerHTML = '<div class="card warn" style="margin:8px 0">❌ রুম পাওয়া যায়নি</div>'; return; }
            const r = s.data(); room = { id: s.id, name: r.name || 'রুম' };
            $('erm').innerHTML = '<div class="hrow"><img src="' + esc(r.logo || '') + '" onerror="this.style.visibility=\'hidden\'" alt=""><div class="hm"><b>' + esc(room.name) + '</b><span>রুম ID ' + esc(s.id) + '</span></div><span class="chip">✓ পাওয়া গেছে</span></div>';
        };
        $('ep').onclick = () => {
            const t = $('et').value.trim(), b = $('eb').value.trim();
            if (!img) return toast('ছবি বসান'); if (!t) return toast('শিরোনাম লিখুন'); if (!room) return toast('রুমের ID যাচাই করুন');
            sheet('<h3>ইভেন্ট পোস্ট করবেন?</h3><p class="mut" style="margin:8px 0">সবার সিস্টেম নোটিফিকেশনে যাবে আর সবার ফোনে নোটিফিকেশন যাবে।</p><div class="row"><button class="btn ghost" id="no">বাতিল</button><button class="btn" id="yes">ওকে</button></div>');
            $('no').onclick = () => $('sheet').classList.remove('on');
            $('yes').onclick = async () => {
                const L = ls.g('moi_staff_notices', []);
                L.forEach(x => { if (x.img) x.keep = (x.keep || 0) + 1; });
                L.unshift({ id: 'ev' + Date.now(), type: 'event', title: t, body: b, img, roomId: room.id, go: 'GO>', ts: Date.now() });
                let n = 0; L.forEach(x => { if (x.img && ++n > 5) delete x.img; });   /* ডকুমেন্টের সীমা: শুধু নতুন ৫টায় ছবি থাকে */
                ls.s('moi_staff_notices', L.slice(0, 50)); await audit('event', t + ' → ' + room.id);
                try { var _P = (window.top && window.top.MOIPush) || window.MOIPush; if (_P) _P.broadcast(t, b.slice(0, 120), { roomId: room.id }); } catch(e){}
                $('sheet').querySelector('div').innerHTML = '<div class="okbox" style="padding:24px 0"><div class="tick">✓</div><h2>ইভেন্ট পোস্ট হয়েছে</h2></div>';
                setTimeout(() => { $('sheet').classList.remove('on'); stack = []; go('home'); }, 1600);
            };
        };
    },
    async feedback(el){
        const TY = { suggestion: ['💡', 'পরামর্শ'], bug: ['🐞', 'বাগ'], payment: ['💳', 'পেমেন্ট'], account: ['👤', 'অ্যাকাউন্ট'], report: ['🚩', 'রিপোর্ট'], other: ['💬', 'অন্যান্য'] }, FACES = ['', '😞', '🙁', '😐', '🙂', '😍'];
        let tab = 'new', L = [];
        el.innerHTML = '<div class="tabs"><button data-t="new">🆕 নতুন</button><button data-t="done">✅ সমাধান</button><button data-t="all">সব</button></div><div id="fl"><div class="empty">লোড হচ্ছে…</div></div>';
        try { const q = await FB().db.collection('feedback').get(); q.forEach(d => L.push(Object.assign({ _id: d.id }, d.data()))); } catch(e){ $('fl').innerHTML = '<div class="empty">পড়া যায়নি</div>'; return; }
        L.sort((a, b) => (b.ts || 0) - (a.ts || 0));
        const when = ts => { const t = new Date(ts); return t.toLocaleDateString('bn-BD', { day: 'numeric', month: 'short', year: 'numeric' }) + ' • ' + t.toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' }); };
        const draw = () => {
            const items = L.filter(x => tab === 'all' || (tab === 'new' ? x.status !== 'done' : x.status === 'done'));
            $('fl').innerHTML = items.map((x, i) => { const t = TY[x.type] || ['💬', 'মেসেজ'];
                return '<div class="fcard"><div class="fh"><img src="' + esc(x.photo || '') + '" onerror="this.style.visibility=\'hidden\'" alt=""><div class="hm"><b>' + esc(x.name || 'ইউজার') + '</b><span>ID ' + esc(x.moiId || '') + '</span><span class="tm">' + when(x.ts) + '</span></div><div class="ftag">' + t[0] + ' ' + t[1] + (x.rating ? ' <span class="fface">' + FACES[x.rating] + '</span>' : '') + '</div></div>' +
                    '<p class="fm">' + esc(x.msg) + '</p>' +
                    (x.contact ? '<div class="pnum"><i>📞</i><span>' + esc(x.contact) + '</span><button data-cp="' + esc(x.contact) + '" aria-label="কপি">' + (window.CTL ? CTL.ICONS.copy : '⧉') + '</button></div>' : '') +
                    '<div class="row">' + (x.status === 'done' ? '<span class="chip">✅ সমাধান হয়েছে</span>' : '<button class="btn sm" data-ok="' + x._id + '">✓ সমাধান হয়েছে</button>') + '</div></div>'; }).join('') || '<div class="empty">কোনো ফিডব্যাক নেই</div>';
            el.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
            el.querySelectorAll('[data-cp]').forEach(b => b.onclick = () => { try { navigator.clipboard.writeText(b.dataset.cp); } catch(e){} toast('✅ কপি হয়েছে'); });
            el.querySelectorAll('[data-ok]').forEach(b => b.onclick = async () => { try { await FB().db.collection('feedback').doc(b.dataset.ok).set({ status: 'done', doneBy: me.uid, doneAt: Date.now() }, { merge: true }); const x = L.find(q => q._id === b.dataset.ok); if (x) x.status = 'done'; await audit('feedback_done', x ? (x.moiId || '') : ''); draw(); } catch(e){ toast('হয়নি'); } });
            if (el._srch) el._srch();
        };
        el.querySelectorAll('.tabs button').forEach(b => b.onclick = () => { tab = b.dataset.t; draw(); });
        addSearch(el, '.fcard', '🔍 নাম, ID বা লেখা দিয়ে খুঁজুন');
        draw();
    },
    appoint(el){
        let target = null;
        const isSeller = u => sellerReg().some(x => x.uid === u.uid) || u.role === 'distributor';
        el.innerHTML = '<label style="margin-top:0">ইউজারের ID</label><div class="row"><input id="sq" inputmode="numeric" placeholder="যেমন 123456"><button class="btn sm" id="sgo">খুঁজুন</button></div><div id="sres"></div>';
        $('sgo').onclick = async () => {
            target = null; $('sres').innerHTML = '';
            const r = await call('lookupUser', { target: $('sq').value.trim() }); if (!r) return;
            target = r; const done = isSeller(r), staff = r.role === 'superadmin' || r.role === 'developer';
            $('sres').innerHTML = '<div class="hrow"><img src="' + esc(r.photo || '') + '" onerror="this.style.visibility=\'hidden\'" alt=""><div class="hm"><b>' + esc(r.name || 'User') + '</b><span>ID ' + esc(r.moiId || '') + '</span>' + (done ? '<span class="chip">ইতোমধ্যে সেলার</span>' : staff ? '<span class="chip">স্টাফ</span>' : '') + '</div>' +
                '<button class="sbtn" id="mk"' + ((done || staff || r.isBanned) ? ' disabled' : '') + '><i>🛍️</i>সেলার</button></div>';
            $('mk').onclick = () => {
                sheet('<h3>সেলার বানাবেন?</h3><div class="user" style="justify-content:center;margin:10px 0"><img src="' + esc(r.photo || '') + '" onerror="this.style.visibility=\'hidden\'" alt=""><div style="text-align:left"><b>' + esc(r.name) + '</b><span>ID ' + esc(r.moiId || '') + '</span></div></div><p class="mut">ওকে চাপলে এই ইউজারের সেলার প্যানেল সঙ্গে সঙ্গে চালু হবে।</p><div class="row"><button class="btn ghost" id="no">বাতিল</button><button class="btn" id="yes">ওকে</button></div>');
                $('no').onclick = () => $('sheet').classList.remove('on');
                $('yes').onclick = async () => {
                    $('yes').disabled = true;
                    const x = await call('registerSeller', { target: r.uid }); if (!x){ $('yes').disabled = false; return; }
                    const L2 = sellerReg().filter(q => q.uid !== x.uid); L2.push({ uid: x.uid, id: x.moiId, name: x.name, photo: x.photo, phone: '', link: '', status: 'on' }); ls.s('moi_staff_sellers', L2); setReg(x.uid, 'distributor');
                    await audit('seller_add', x.moiId);
                    $('sheet').querySelector('div').innerHTML = '<div class="okbox" style="padding:24px 0"><div class="tick">✓</div><h2>সেলার হয়েছে</h2><p>' + esc(x.name) + ' এর সেলার প্যানেল চালু হয়েছে</p></div>';
                    setTimeout(() => { $('sheet').classList.remove('on'); stack = []; go('home'); }, 1900);
                };
            };
        };
    },
    soon1(el){ el.innerHTML = inf('এখানে হোমের ব্যানার ও ইভেন্ট বসানো যাবে। এখনো বানানো হয়নি — আসল সার্ভার এলে যোগ হবে।'); },
    soon2(el){ el.innerHTML = inf('ইউজাররা সাপোর্টে যে মেসেজ পাঠাবে তা এখানে আসবে। আসল ব্যাকএন্ড ছাড়া হবে না, তাই পরে।'); },
    give(el){
        let target = null;
        el.innerHTML = inf('ইউজার বা সেলারকে সরাসরি ডায়মন্ড দিন। এটা রিচার্জ গণ্য হয় না (SVIP পয়েন্ট বাড়ে না)। ওনারের ঠিক করা "একবারে" ও "দিনে" সীমার বেশি দেওয়া যায় না।') +
            '<div id="lim" class="hint"></div><div id="sb"></div><label>ডায়মন্ডের পরিমাণ</label><input id="ga" type="number" inputmode="numeric" placeholder="যেমন 500">' + hint('যত ডায়মন্ড দিতে চান লিখুন। সীমা পার হলে লাল বার্তা আসবে।') +
            '<label>নোট (ঐচ্ছিক)</label><input id="gn" placeholder="কেন দিচ্ছেন">' + hint('এটা শুধু রেকর্ডে থাকে, ইউজার দেখে না।') +
            '<button class="btn w" id="gg">🎁 ডায়মন্ড দিন</button>';
        call('getStaffLimits', {}).then(L => { if (L) $('lim').textContent = 'আপনার সীমা: একবারে ' + n0(L.perSend) + ' • দিনে ' + n0(L.perDay) + (me.role === 'developer' ? ' (ওনারের সীমা নেই)' : ''); });
        searchBox($('sb'), r => { target = r; });
        $('gg').onclick = async () => {
            if (!target) return toast('আগে ইউজার খুঁজুন'); const a = parseInt($('ga').value, 10); if (!(a > 0)) return toast('পরিমাণ লিখুন');
            if (!confirm(target.name + ' কে ' + n0(a) + ' 💎 দেবেন?')) return;
            const r = await call('officialGive', { target: target.uid, amount: a, note: $('gn').value }); if (!r) return;
            await audit('give', a + ' → ' + target.moiId); toast('✅ দেওয়া হয়েছে'); $('sres').innerHTML = ''; $('ga').value = '';
        };
    },
    async sellers(el){
        el.innerHTML = '<div class="empty">লোড হচ্ছে…</div>';
        let L = [];
        try { const q = me.role === 'developer' ? await FB().db.collection('users').where('role', '==', 'distributor').get() : await FB().db.collection('users').where('appointedBy', '==', me.uid).get(); q.forEach(d => { const u = d.data(); if (u.role === 'distributor') L.push(Object.assign({}, u, { uid: d.id })); }); } catch(e){ el.innerHTML = '<div class="empty">তালিকা আনা যায়নি</div>'; return; }
        L.sort((x, y) => (y.appointedAt || 0) - (x.appointedAt || 0));
        const reg = sellerReg();
        el.innerHTML = '<div class="stats" style="grid-template-columns:1fr"><div><span>' + (me.role === 'developer' ? 'মোট সেলার' : 'আপনার অধীনে সেলার') + '</span><b>' + n0(L.length) + ' জন</b></div></div>' +
            (L.map((u, i) => { const r = reg.find(x => x.uid === u.uid), off = r && r.status === 'off';
                return '<div class="hrow"><img src="' + esc(u.photo || '') + '" onerror="this.style.visibility=\'hidden\'" alt=""><div class="hm"><b>' + esc(u.name || 'User') + '</b><span>ID ' + esc(u.moiId || '') + '</span><span class="chip' + (off ? ' red' : '') + '">' + (off ? 'বন্ধ' : 'চালু') + '</span></div><button class="sbtn rm" data-r="' + i + '"><i>🚫</i>নামান</button></div>'; }).join('') || '<div class="empty">আপনি এখনো কাউকে সেলার বানাননি</div>');
        addSearch(el, '.hrow', '🔍 সেলারের নাম বা ID খুঁজুন');
        el.querySelectorAll('[data-r]').forEach(b => b.onclick = () => {
            const u = L[+b.dataset.r];
            sheet('<h3>সেলার থেকে নামাবেন?</h3><div class="user" style="justify-content:center;margin:10px 0"><img src="' + esc(u.photo || '') + '" onerror="this.style.visibility=\'hidden\'" alt=""><div style="text-align:left"><b>' + esc(u.name) + '</b><span>ID ' + esc(u.moiId || '') + '</span></div></div><p class="mut">ওকে চাপলে সে আর সেলার থাকবে না, তার সেলার প্যানেল বন্ধ হয়ে সাধারণ ইউজার হয়ে যাবে।</p><div class="row"><button class="btn ghost" id="no">বাতিল</button><button class="btn bad" id="yes">ওকে</button></div>');
            $('no').onclick = () => $('sheet').classList.remove('on');
            $('yes').onclick = async () => {
                $('yes').disabled = true;
                if (!await call('removeSeller', { target: u.uid })){ $('yes').disabled = false; return; }
                ls.s('moi_staff_sellers', sellerReg().filter(x => x.uid !== u.uid)); setReg(u.uid, null); await audit('seller_remove', u.moiId);
                $('sheet').classList.remove('on'); toast('✅ সেলার থেকে নামানো হয়েছে'); go('sellers', 1);
            };
        });
    },
    async reports(el){
        let tab = 'room', open = null;
        const DAYS = [[1, '১ দিন'], [3, '৩ দিন'], [30, '৩০ দিন'], [365, '১ বছর']];
        const ms = v => (v && v.toMillis ? v.toMillis() : +v) || 0;
        const left = ts => Math.max(1, Math.ceil((ts - Date.now()) / 864e5));
        const uc = {}, getU = async id => { if (!id) return {}; if (uc[id]) return uc[id]; try { const d = await FB().db.collection('users').doc(id).get(); uc[id] = d.exists ? Object.assign({ uid: id }, d.data()) : { uid: id }; } catch(e){ uc[id] = { uid: id }; } return uc[id]; };
        const img = (u, c) => '<img class="' + (c || '') + '" src="' + esc(u || '') + '" onerror="this.style.visibility=\'hidden\'" alt="">';
        const draw = async () => {
            el.innerHTML = '<div class="tabs t4"><button data-t="room">🏠 রুম রিপোর্ট</button><button data-t="id">👤 ID রিপোর্ট</button><button data-t="broom">⛔ ব্যান রুম</button><button data-t="bid">⛔ ব্যান ID</button></div><div id="rb"><div class="empty">লোড হচ্ছে…</div></div>';
            el.querySelectorAll('.tabs button').forEach(b => { b.classList.toggle('on', b.dataset.t === tab); b.onclick = () => { tab = b.dataset.t; open = null; draw(); }; });
            const box = $('rb');
            try {
                if (tab === 'broom' || tab === 'bid'){ await drawBans(box, tab); addSearch(el, '.hrow', '🔍 ব্যান করা ' + (tab === 'broom' ? 'রুমের নাম বা ID' : 'ইউজারের নাম বা ID') + ' খুঁজুন'); return; }
                const snap = await FB().db.collection('reports').get(), G = {};
                snap.forEach(d => { const r = Object.assign({ _id: d.id }, d.data()); if (r.status === 'done') return;
                    const kind = r.type || (r.roomId ? 'room' : 'id'); if (kind !== tab) return;
                    const key = kind === 'room' ? r.roomId : r.targetUid; if (!key) return;
                    (G[key] = G[key] || { key, rs: [] }).rs.push(r); });
                const L = Object.values(G).sort((x, y) => y.rs.length - x.rs.length);
                for (const g of L){
                    g.who = new Set(g.rs.map(r => r.reporterUid)); g.reasons = {}; g.rs.forEach(r => { g.reasons[r.reason] = (g.reasons[r.reason] || 0) + 1; });
                    if (tab === 'room'){ try { const d = await FB().db.collection('rooms').doc(g.key).get(); g.room = d.exists ? d.data() : {}; } catch(e){ g.room = {}; } g.owner = await getU(g.room.ownerUid || (g.room.owner && g.room.owner.uid)); }
                    else g.user = await getU(g.key);
                    for (const u of g.who) await getU(u);
                }
                box.innerHTML = L.map((g, i) => {
                    const head = tab === 'room'
                        ? img(g.room.logo, 'big') + '<div class="hm"><b>' + esc(g.room.name || 'রুম') + '</b><span>রুম ID ' + esc(g.key) + '</span><span>মালিক: ' + esc(g.owner.name || '—') + (g.owner.moiId ? ' • ID ' + esc(g.owner.moiId) : '') + '</span></div>'
                        : img(g.user.photo, 'big') + '<div class="hm"><b>' + esc(g.user.name || 'ইউজার') + '</b><span>ID ' + esc(g.user.moiId || '') + '</span></div>';
                    const isOpen = open === g.key;
                    let body = '';
                    if (isOpen){
                        body = '<div class="rbody"><div class="rsub">রিপোর্টের কারণ</div><div class="rchips">' + Object.keys(g.reasons).map(k => '<span class="chip">' + esc(k) + ' × ' + g.reasons[k] + '</span>').join('') + '</div>' +
                            '<div class="rsub">যারা রিপোর্ট করেছে (' + g.who.size + ' জন)</div>' +
                            [...g.who].map(uid => { const u = uc[uid] || {}, mine = g.rs.filter(r => r.reporterUid === uid), last = mine.sort((p, q) => ms(q.createdAt) - ms(p.createdAt))[0];
                                return '<div class="rrow">' + img(u.photo) + '<div class="hm"><b>' + esc(u.name || 'ইউজার') + '</b><span>ID ' + esc(u.moiId || '') + '</span><span class="tm">' + esc(last.reason) + (ms(last.createdAt) ? ' • ' + fmt(ms(last.createdAt)) : '') + '</span></div>' + (mine.length > 1 ? '<span class="chip">' + mine.length + ' বার</span>' : '') + '</div>'; }).join('') +
                            '<div class="rsub">শাস্তি দিন</div><div class="pun">' + DAYS.map(d => '<button class="btn bad" data-d="' + d[0] + '">' + d[1] + '</button>').join('') + '</div>' +
                            '<button class="btn ghost w" data-ign="1" style="margin-top:8px">উপেক্ষা করুন (কোনো শাস্তি নয়)</button></div>';
                    }
                    return '<div class="rcard" data-k="' + esc(g.key) + '"><div class="rhead" data-h="' + i + '">' + head + '<div class="rcnt"><b>' + g.rs.length + '</b><small>রিপোর্ট</small><small>' + g.who.size + ' জন</small></div></div>' + body + '</div>';
                }).join('') || '<div class="empty">কোনো রিপোর্ট নেই</div>';
                box.querySelectorAll('[data-h]').forEach(h => h.onclick = () => { const g = L[+h.dataset.h]; open = open === g.key ? null : g.key; draw(); });
                addSearch(el, '.rcard', '🔍 ' + (tab === 'room' ? 'রুমের নাম বা ID' : 'ইউজারের নাম বা ID') + ' দিয়ে খুঁজুন');
                const cur = L.find(g => g.key === open);
                box.querySelectorAll('[data-d]').forEach(b => b.onclick = () => confirmPun(cur, +b.dataset.d));
                const ig = box.querySelector('[data-ign]'); if (ig) ig.onclick = async () => { await closeReports(cur, 'ignore'); toast('✅ উপেক্ষা করা হয়েছে'); open = null; draw(); };
            } catch(e){ box.innerHTML = '<div class="empty">পড়া যায়নি</div>'; }
        };
        const closeReports = async (g, action) => { for (const r of g.rs){ try { await FB().db.collection('reports').doc(r._id).set({ status: 'done', action, by: me.uid }, { merge: true }); } catch(e){} } };
        const confirmPun = (g, days) => {
            const nm = tab === 'room' ? (g.room.name || 'রুম') : (g.user.name || 'ইউজার'), lbl = DAYS.find(d => d[0] === days)[1], top = Object.keys(g.reasons).sort((p, q) => g.reasons[q] - g.reasons[p])[0] || '';
            sheet('<h3>' + lbl + ' ব্যান করবেন?</h3><p style="margin:10px 0"><b>' + esc(nm) + '</b></p><p class="mut">' + g.rs.length + ' টি রিপোর্ট, ' + g.who.size + ' জন রিপোর্ট করেছে।' + (tab === 'room' ? ' রুম অনলাইন থেকে সরে যাবে, মালিক ব্যান-চিহ্ন দেখবে।' : ' ইউজার অ্যাপে ঢুকতে পারবে না।') + '</p><div class="row" style="margin-top:12px"><button class="btn ghost" id="no">বাতিল</button><button class="btn bad" id="yes">ওকে</button></div>');
            $('no').onclick = () => $('sheet').classList.remove('on');
            $('yes').onclick = async () => {
                $('yes').disabled = true;
                const r = tab === 'room' ? await call('banRoom', { roomId: g.key, days, reason: top }) : await call('banUser', { target: g.key, hours: days * 24, reason: top });
                if (!r){ $('yes').disabled = false; return; }
                await closeReports(g, 'ban' + days); await audit(tab === 'room' ? 'room_ban' : 'user_ban', g.key + ' ' + days + 'd');
                $('sheet').classList.remove('on'); toast('✅ ' + lbl + ' ব্যান করা হয়েছে'); open = null; draw();
            };
        };
        const drawBans = async (box, kind) => {
            const rows = [];
            if (kind === 'broom'){ const rs = await FB().db.collection('rooms').get(); rs.forEach(d => { const r = d.data(), u = ms(r.banUntil); if (u > Date.now()) rows.push({ k: 'room', id: d.id, name: r.name, sub: 'রুম ID ' + d.id, photo: r.logo, until: u, reason: r.banReason }); }); }
            else { const us = await FB().db.collection('users').where('isBanned', '==', true).get(); us.forEach(d => { const r = d.data(), u = ms(r.banExpiresAt); if (!u || u > Date.now()) rows.push({ k: 'id', id: d.id, name: r.name, sub: 'ID ' + (r.moiId || ''), photo: r.photo, until: u, reason: r.banReason }); }); }
            box.innerHTML = rows.map((x, i) => '<div class="hrow">' + img(x.photo) + '<div class="hm"><b>' + (x.k === 'room' ? '🏠 ' : '👤 ') + esc(x.name || '') + '</b><span>' + esc(x.sub) + '</span><span class="tm">' + (x.until ? left(x.until) + ' দিন বাকি' : 'চিরতরে') + (x.reason ? ' • ' + esc(x.reason) : '') + '</span></div><button class="sbtn" data-u="' + i + '"><i>✅</i>তুলুন</button></div>').join('') || '<div class="empty">' + (kind === 'broom' ? 'কোনো রুম ব্যান নেই' : 'কোনো ID ব্যান নেই') + '</div>';
            box.querySelectorAll('[data-u]').forEach(b => b.onclick = async () => { const x = rows[+b.dataset.u]; const r = x.k === 'room' ? await call('banRoom', { roomId: x.id, days: 0 }) : await call('unbanUser', { target: x.id }); if (r){ await audit('unban', x.id); toast('✅ ব্যান তোলা হয়েছে'); draw(); } });
        };
        draw();
    },
    ban(el){
        let t = null;
        el.innerHTML = inf('ইউজারকে ব্যান করুন বা ব্যান তুলে নিন। ব্যান হলে সে অ্যাপে কিছু করতে পারবে না। সময় "০" দিলে স্থায়ী ব্যান। কারণ লিখে রাখলে পরে দেখা যাবে।') +
            '<div id="sb"></div><div id="bx" style="display:none"><label>ব্যানের সময় (ঘণ্টা)</label><input id="bh" type="number" value="24">' + hint('২৪ = ১ দিন, ১৬৮ = ৭ দিন, ০ = চিরতরে।') + '<label>কারণ</label><input id="br" placeholder="কেন ব্যান">' +
            '<div class="two" style="margin-top:10px"><button class="btn bad" id="bb">ব্যান করুন</button><button class="btn ghost" id="bu">আনব্যান</button></div></div>';
        searchBox($('sb'), r => { t = r; $('bx').style.display = 'block'; });
        $('bb').onclick = async () => { if (!confirm('ব্যান করবেন?')) return; if (await call('banUser', { target: t.uid, hours: +$('bh').value || 0, reason: $('br').value })){ audit('ban', t.moiId + ' ' + $('bh').value + 'h'); toast('✅ ব্যান হয়েছে'); $('sgo').click(); } };
        $('bu').onclick = async () => { if (await call('unbanUser', { target: t.uid })){ audit('unban', t.moiId); toast('✅ আনব্যান'); $('sgo').click(); } };
    },
    roomban(el){
        el.innerHTML = inf('রুম বন্ধ করলে ওই রুম আর খোলা যায় না। রুমের নম্বর/ID লিখে "খুঁজুন" চাপুন, তারপর "বন্ধ" বা "আবার চালু" বাটন। (ডেমোতে রুমে চিহ্ন বসে, আসল সার্ভারে রুম পুরো বন্ধ হবে।)') +
            '<label>রুমের ID</label><div class="row"><input id="ri" placeholder="রুমের ID"><button class="btn sm" id="rf">খুঁজুন</button></div>' + hint('রুমের ভিতরে রুম-ইনফোতে ID কপি বাটন আছে।') + '<div id="rr"></div>';
        $('rf').onclick = async () => {
            const id = $('ri').value.trim(); if (!id) return; let s = null;
            try { s = await FB().db.collection('rooms').doc(id).get(); if (!s.exists){ const q = await FB().db.collection('rooms').where('roomId', '==', id).get(); q.forEach(d => { if (!s || !s.exists) s = d; }); } } catch(e){}
            if (!s || !s.exists) return toast('রুম পাওয়া যায়নি'); const r = s.data();
            $('rr').innerHTML = '<div class="card"><b>' + esc(r.name || r.title || 'রুম') + '</b><br><span class="mut">ID ' + esc(s.id) + '</span> ' + (r.closed ? '<span class="chip red">বন্ধ</span>' : '<span class="chip">চালু</span>') + '<div class="two" style="margin-top:10px"><button class="btn bad" id="rc">রুম বন্ধ</button><button class="btn ghost" id="ro">আবার চালু</button></div></div>';
            $('rc').onclick = async () => { await FB().db.collection('rooms').doc(s.id).set({ closed: true }, { merge: true }); audit('room_close', s.id); toast('✅ বন্ধ করা হয়েছে'); };
            $('ro').onclick = async () => { await FB().db.collection('rooms').doc(s.id).set({ closed: false }, { merge: true }); audit('room_open', s.id); toast('✅ চালু করা হয়েছে'); };
        };
    },
    notice(el){
        let img = '';
        el.innerHTML = inf('এখানে লিখলে সবার ইনবক্সের "সিস্টেম নোটিফিকেশন" পেজে খবরটা দেখা যাবে। নতুন ফিচার, ইভেন্ট বা সতর্কতা জানাতে ব্যবহার করুন। চাইলে একটা ছবি (ব্যানার) দিতে পারেন।') +
            '<label>ছবি / ব্যানার (ঐচ্ছিক)</label><div class="imgbox" id="nib"><div class="plus">＋<small>ছবি বসান</small></div></div><input type="file" id="nif" accept="image/*" hidden>' +
            '<label>শিরোনাম</label><input id="nt">' + hint('ছোট ও পরিষ্কার শিরোনাম। ইমোজি দিতে পারেন।') + '<label>বার্তা</label><textarea id="nb" rows="7"></textarea>' + hint('বিস্তারিত লিখুন। লাইন ভেঙে লিখলে যেমন লিখবেন তেমনই দেখাবে।') + '<button class="btn w" id="ns">📢 পোস্ট করুন</button>';
        $('nib').onclick = () => $('nif').click();
        $('nif').onchange = () => { const f = $('nif').files[0]; if (!f) return; const im = new Image(), u = URL.createObjectURL(f);
            im.onload = () => { const W = 800, k = Math.min(1, W / im.width), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
                img = c.toDataURL('image/jpeg', 0.62); URL.revokeObjectURL(u); $('nib').innerHTML = '<img src="' + img + '" alt="">'; };
            im.src = u; };
        $('ns').onclick = () => { const t = $('nt').value.trim(), b = $('nb').value.trim(); if (!t) return toast('শিরোনাম দিন'); const L = ls.g('moi_staff_notices', []); L.forEach(x => { if (x.img) x.keep = (x.keep || 0) + 1; }); const n = { id: 'sn' + Date.now(), title: t, body: b, ts: Date.now() }; if (img) n.img = img; L.unshift(n); let c = 0; L.forEach(x => { if (x.img && ++c > 5) delete x.img; });   /* ডকুমেন্টের সীমা: শুধু নতুন ৫টায় ছবি থাকে */
            ls.s('moi_staff_notices', L.slice(0, 50)); audit('notice', t); try { var _P = (window.top && window.top.MOIPush) || window.MOIPush; if (_P) _P.broadcast(t, b.slice(0, 120)); } catch(e){} toast('✅ পোস্ট হয়েছে'); $('nt').value = $('nb').value = ''; img = ''; $('nib').innerHTML = '<div class="plus">＋<small>ছবি বসান</small></div>'; };
    },

    uinfo(el){
        el.innerHTML = inf('ইউজারের ID দিয়ে তার সব তথ্য দেখুন: নাম, ডায়মন্ড, লেভেল, রোল, ব্যাজ। এখান থেকে VIP দিতে বা সরাতেও পারবেন।') + '<div id="sb"></div><div id="ux"></div>';
        searchBox($('sb'), r => {
            $('ux').innerHTML = '<div class="card"><span class="chip">লেভেল ' + r.level + '</span><span class="chip">দেশ ' + esc(r.country || '—') + '</span><span class="chip">ব্যাজ ' + esc((r.badges || []).join(', ') || '—') + '</span>' + hint('VIP দিলে ইউজারের রোল VIP হয়; সরালে সাধারণ ইউজার।') + '<div class="two"><button class="btn" id="vo">VIP দিন</button><button class="btn ghost" id="vf">VIP সরান</button></div></div>';
            $('vo').onclick = async () => { if (await call('setRole', { target: r.uid, role: 'vip' })){ audit('vip_on', r.moiId); toast('✅ VIP দেওয়া হয়েছে'); } };
            $('vf').onclick = async () => { if (await call('setRole', { target: r.uid, role: 'user' })){ audit('vip_off', r.moiId); toast('✅ VIP সরানো হয়েছে'); } };
        });
    },
    async hist(el){
        el.innerHTML = '<div class="empty">লোড হচ্ছে…</div>';
        let T = [], A = [];
        try { const q = await FB().db.collection('sellerLog').where('sellerUid', '==', me.uid).get(); q.forEach(d => T.push(d.data())); } catch(e){}
        try { const q = await FB().db.collection('staffLog').where('uid', '==', me.uid).get(); q.forEach(d => A.push(d.data())); } catch(e){}
        const SKIP = { give_seller: 1, money_sell_owner: 1 };
        const LBL = { seller_add: ['🛍️', 'সেলার নিয়োগ'], seller_remove: ['🚫', 'সেলার থেকে নামানো'], room_ban: ['🏠', 'রুম ব্যান'], user_ban: ['⛔', 'ID ব্যান'], unban: ['✅', 'ব্যান তোলা'], ban: ['⛔', 'ID ব্যান'], notice: ['📢', 'নোটিফিকেশন পাঠানো'], vip_on: ['👑', 'VIP দেওয়া'], vip_off: ['👑', 'VIP সরানো'], money_sell: ['🎫', 'মানি কার্ড বিক্রি'], official_add: ['👑', 'অফিশিয়াল নিয়োগ'], official_remove: ['🚫', 'অফিশিয়াল থেকে নামানো'], event: ['🎉', 'ইভেন্ট পোস্ট'], feedback_done: ['💬', 'ফিডব্যাক সমাধান'] };
        const rows = [];
        T.forEach(x => rows.push({ ts: x.ts, k: 't', x }));
        A.filter(x => !SKIP[x.action]).forEach(x => rows.push({ ts: x.ts, k: 'a', x }));
        rows.sort((p, q) => q.ts - p.ts);
        const now = Date.now(), d0 = new Date(); d0.setHours(0, 0, 0, 0);
        const sum = (type, from) => T.filter(x => x.type === type && x.ts >= from).reduce((a, x) => a + (x.amount || 0), 0);
        let tab = 'all';
        const when = ts => { const t = new Date(ts); return t.toLocaleDateString('bn-BD', { day: 'numeric', month: 'short', year: 'numeric' }) + ' • ' + t.toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' }); };
        const G = () => (window.CTL ? CTL.ICONS.gem : '💎'), K = () => (window.CTL ? CTL.ICONS.ticket : '🎫');
        const row = r => { const x = r.x;
            if (r.k === 'a'){ const l = LBL[x.action] || ['📝', x.action]; return '<div class="hrow"><div class="aic">' + l[0] + '</div><div class="hm"><b>' + esc(l[1]) + '</b><span>' + esc(x.text || '') + '</span><span class="tm">' + when(x.ts) + '</span></div></div>'; }
            const lab = { dia_out: 'ডায়মন্ড দিয়েছেন', dia_in: 'মালিকের কাছ থেকে ডায়মন্ড', money_in: 'মানি কার্ড পেয়েছেন', money_out: 'মালিকের কাছে বিক্রি' }[x.type] || x.type, neg = x.type !== 'money_in' && x.type !== 'dia_in', ic = x.type.indexOf('dia') === 0 ? G() : K();
            return '<div class="hrow"><img src="' + esc(x.otherPhoto || '') + '" onerror="this.style.visibility=\'hidden\'" alt=""><div class="hm"><b>' + esc(x.otherName || 'User') + '</b><span>ID ' + esc(x.otherMoiId || '') + '</span><span class="tm">' + when(x.ts) + '</span></div><div class="ha ' + (neg ? 'out' : 'in') + '"><i>' + ic + '</i><b>' + (neg ? '−' : '+') + n0(x.amount) + '</b><small>' + lab + '</small></div></div>'; };
        const draw = () => {
            const items = rows.filter(r => tab === 'all' || (tab === 't' ? r.k === 't' : r.k === 'a'));
            $('hl').innerHTML = items.map(row).join('') || '<div class="empty">এখনো কিছু নেই</div>';
            el.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
            if (el._srch) el._srch();
        };
        el.innerHTML = '<div class="stats"><div><span>আজ ডায়মন্ড</span><b>' + n0(sum('dia_out', d0.getTime())) + '</b></div><div><span>৭ দিন ডায়মন্ড</span><b>' + n0(sum('dia_out', now - 7 * 864e5)) + '</b></div><div><span>৩০ দিন ডায়মন্ড</span><b>' + n0(sum('dia_out', now - 30 * 864e5)) + '</b></div><div><span>কাজ (৩০ দিন)</span><b>' + A.filter(x => x.ts >= now - 30 * 864e5).length + '</b></div></div>' +
            '<div class="mrow"><i>' + K() + '</i>৩০ দিনে মানি কার্ড পেয়েছেন <b>' + n0(sum('money_in', now - 30 * 864e5)) + '</b></div>' +
            '<div class="mrow"><i>' + K() + '</i>৩০ দিনে মালিককে বিক্রি <b>' + n0(sum('money_out', now - 30 * 864e5)) + '</b></div>' +
            '<div class="tabs"><button data-t="all">সব</button><button data-t="t">লেনদেন</button><button data-t="a">কাজ</button></div><div id="hl"></div>';
        el.querySelectorAll('.tabs button').forEach(b => b.onclick = () => { tab = b.dataset.t; draw(); });
        addSearch(el, '.hrow', '🔍 নাম বা ID দিয়ে খুঁজুন');
        draw();
    },
    async log(el){
        el.innerHTML = inf('সব স্টাফ (সেলার, অফিশিয়াল, ওনার) যা করেছেন তার সম্পূর্ণ রেকর্ড। কিছু ভুল হলে কে করেছে এখান থেকে ধরা যায়।') + '<div class="card list" id="hl">লোড হচ্ছে…</div>';
        const L = await logs(); $('hl').innerHTML = L.map(x => '<div><span>' + esc(x.name) + ' <span class="chip">' + esc(x.role) + '</span><br><span class="mut">' + esc(x.action) + ' • ' + esc(x.text) + '</span></span><span class="mut">' + fmt(x.ts) + '</span></div>').join('') || '<span class="mut">কিছু নেই</span>';
    },
    async stats(el){
        el.innerHTML = inf('অ্যাপের মোটামুটি হিসাব: কতজন ইউজার, কতজন ব্যান, কতজন সেলার/অফিশিয়াল।') + '<div class="card list" id="st">লোড হচ্ছে…</div>';
        try {
            const s = await FB().db.collection('users').limit(1000).get(); let tot = 0, ban = 0, dia = 0; const by = {};
            s.forEach(d => { const u = d.data(); tot++; if (u.isBanned) ban++; dia += u.diamonds || 0; by[u.role] = (by[u.role] || 0) + 1; });
            $('st').innerHTML = '<div><span>মোট ইউজার</span><b>' + n0(tot) + '</b></div><div><span>ব্যান</span><b>' + ban + '</b></div><div><span>সেলার</span><b>' + (by.distributor || 0) + '</b></div><div><span>অফিশিয়াল</span><b>' + (by.superadmin || 0) + '</b></div><div><span>VIP</span><b>' + (by.vip || 0) + '</b></div>' + (R === 'owner' ? '<div><span>সব ইউজারের মোট ডায়মন্ড</span><b>' + n0(dia) + '</b></div>' : '');
        } catch(e){ $('st').textContent = 'পড়া যায়নি'; }
    }
};
async function logs(){ try { const s = await FB().db.collection('staffLog').get(), a = []; s.forEach(d => a.push(d.data())); return a.sort((x, y) => y.ts - x.ts).slice(0, 150); } catch(e){ return []; } }
function setReg(uid, role){ const g = ls.g('moi_staff_reg', {}); if (role) g[uid] = role; else delete g[uid]; ls.s('moi_staff_reg', g); }
function openWA(s){ const d = String(s.phone || '').replace(/\D/g, ''); const u = (s.link && /^https:\/\//.test(s.link)) ? s.link : (d ? 'https://wa.me/' + d : ''); if (u) window.open(u, '_blank'); else toast('নম্বর নেই'); }

/* ═════════ ওনার ═════════ */
const OWNER = {
    home(){
        const TK = window.CTL ? CTL.ICONS.ticket : '🎫';
        return '<div class="wal money"><span class="wi">' + TK + '</span><div><span>মানি কার্ড (জমা — বিক্রি হয় না)</span><b id="mon">' + n0(me.money || 0) + '</b></div></div>' +
        '<div class="wal"><img src="' + GEM + '" alt=""><div><span>ডায়মন্ড ব্যালেন্স</span><b id="bal">' + n0(me.diamonds) + '</b><small class="mut">এ পর্যন্ত তৈরি: ' + n0(me.createdDiamonds || 0) + '</small></div></div>' +
        '<div class="grid g4">' +
        stile('mint', '✨', 'ডায়মন্ড তৈরি', 'নতুন ডায়মন্ড বানিয়ে নিজের ব্যালেন্সে জমান। অ্যাপে ডায়মন্ড তৈরির এটাই একমাত্র জায়গা। কত তৈরি হলো তার হিসাবও থাকে।') +
        stile('ogive', '🎁', 'ডায়মন্ড দিন', 'অফিশিয়াল বা সেলারের ID খুঁজে নিজের ব্যালেন্স থেকে তাকে ডায়মন্ড দিন। তারা ওই ডায়মন্ড বিক্রি করবে।') +
        stile('appoint', '👑', 'অফিশিয়াল নিয়োগ', 'ID খুঁজে কাউকে অফিশিয়াল বানান। নিচে এখনকার সব অফিশিয়ালের তালিকা থাকে, সেখান থেকে "নামান" চেপে পদ থেকে সরাতে পারবেন।') +
        stile('sappoint', '🛍️', 'সেলার নিয়োগ', 'ID খুঁজে কাউকে সেলার বানান। বানালে সঙ্গে সঙ্গে তার সেলার প্যানেল চালু হয়।') +
        stile('goOff', '🛡️', 'অফিশিয়াল প্যানেল', 'অফিশিয়ালের সব কাজ আপনি নিজেই করতে পারবেন — এখান থেকে সেই প্যানেলে ঢুকুন।') +
        stile('goSel', '🏪', 'সেলার প্যানেল', 'সেলারের সব কাজ আপনি নিজেই করতে পারবেন — এখান থেকে সেই প্যানেলে ঢুকুন।') +
        stile('all', '🧩', 'সব কার্যকলাপ', 'অফিশিয়াল ও সেলাররা যা যা করছে — ডায়মন্ড রিচার্জ, মানি কার্ড বিক্রি, নিয়োগ, ব্যান — কে কাকে কী দিল সব এক জায়গায়, তারিখ ও সময়সহ।') + '</div>';
    },
    mint(el){ holdPage(el, { title: 'নতুন ডায়মন্ড তৈরি', top: () => '<div class="wal"><img src="' + GEM + '" alt=""><div><span>আপনার ডায়মন্ড ব্যালেন্স</span><b>' + n0(me.diamonds) + '</b><small class="mut">এ পর্যন্ত তৈরি: ' + n0(me.createdDiamonds || 0) + '</small></div></div>', max: false,
        fn: 'ownerMint', arg: (a) => ({ amount: a }), ok: a => '<h2>ডায়মন্ড তৈরি হয়েছে</h2><p>' + n0(a) + ' 💎 আপনার ব্যালেন্সে যোগ হয়েছে</p>', audit: 'mint' }); },
    ogive(el){ holdPage(el, { title: 'ডায়মন্ড দিন', top: () => '<div class="wal"><img src="' + GEM + '" alt=""><div><span>আপনার ডায়মন্ড ব্যালেন্স</span><b>' + n0(me.diamonds) + '</b></div></div>', search: true, max: true,
        fn: 'ownerGive', arg: (a, t) => ({ target: t.uid, amount: a }), ok: (a, t) => '<h2>ডায়মন্ড পাঠানো হয়েছে</h2><p>' + esc(t.name) + ' কে ' + n0(a) + ' 💎</p>', audit: 'owner_give' }); },
    goOff(el){ location.href = '?r=official&from=owner'; },
    goSel(el){ location.href = '?r=seller&from=owner'; },
    sappoint(el){ OFFICIAL.appoint(el); },
    async appoint(el){
        let target = null;
        el.innerHTML = '<label style="margin-top:0">ইউজারের ID</label><div class="row"><input id="sq" inputmode="numeric" placeholder="যেমন 123456"><button class="btn sm" id="sgo">খুঁজুন</button></div><div id="sres"></div><div class="rsub" style="margin-top:16px">এখনকার অফিশিয়াল</div><div id="ol"><div class="empty">লোড হচ্ছে…</div></div>';
        const setRoleReg = (u, on) => { setReg(u, on ? 'superadmin' : null); };
        const loadList = async () => {
            let O = []; try { const q = await FB().db.collection('users').where('role', '==', 'superadmin').get(); q.forEach(d => O.push(Object.assign({}, d.data(), { uid: d.id }))); } catch(e){}
            $('ol').innerHTML = O.map((u, i) => '<div class="hrow"><img src="' + esc(u.photo || '') + '" onerror="this.style.visibility=\'hidden\'" alt=""><div class="hm"><b>' + esc(u.name || 'User') + '</b><span>ID ' + esc(u.moiId || '') + '</span></div><button class="sbtn rm" data-r="' + i + '"><i>🚫</i>নামান</button></div>').join('') || '<div class="empty">এখনো কোনো অফিশিয়াল নেই</div>';
            addSearch(el, '#ol .hrow', '🔍 অফিশিয়ালের নাম বা ID খুঁজুন', $('ol'));
            el.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { const u = O[+b.dataset.r];
                sheet('<h3>অফিশিয়াল থেকে নামাবেন?</h3><div class="user" style="justify-content:center;margin:10px 0"><img src="' + esc(u.photo || '') + '" onerror="this.style.visibility=\'hidden\'" alt=""><div style="text-align:left"><b>' + esc(u.name) + '</b><span>ID ' + esc(u.moiId || '') + '</span></div></div><p class="mut">ওকে চাপলে সে আর অফিশিয়াল থাকবে না।</p><div class="row"><button class="btn ghost" id="no">বাতিল</button><button class="btn bad" id="yes">ওকে</button></div>');
                $('no').onclick = () => $('sheet').classList.remove('on');
                $('yes').onclick = async () => { $('yes').disabled = true; const r = await call('appointOfficial', { target: u.uid, on: false }); if (!r){ $('yes').disabled = false; return; } setRoleReg(u.uid, false); await audit('official_remove', u.moiId); $('sheet').classList.remove('on'); toast('✅ নামানো হয়েছে'); go('appoint', 1); }; });
        };
        $('sgo').onclick = async () => {
            target = null; $('sres').innerHTML = '';
            const r = await call('lookupUser', { target: $('sq').value.trim() }); if (!r) return; target = r;
            const done = r.role === 'superadmin', no = r.role === 'developer' || r.role === 'distributor';
            $('sres').innerHTML = '<div class="hrow"><img src="' + esc(r.photo || '') + '" onerror="this.style.visibility=\'hidden\'" alt=""><div class="hm"><b>' + esc(r.name || 'User') + '</b><span>ID ' + esc(r.moiId || '') + '</span>' + (done ? '<span class="chip">ইতোমধ্যে অফিশিয়াল</span>' : r.role === 'developer' ? '<span class="chip">ওনার</span>' : r.role === 'distributor' ? '<span class="chip">সেলার</span>' : '') + '</div><button class="sbtn" id="mk"' + ((done || no || r.isBanned) ? ' disabled' : '') + '><i>👑</i>অফিশিয়াল</button></div>';
            $('mk').onclick = () => {
                sheet('<h3>অফিশিয়াল বানাবেন?</h3><div class="user" style="justify-content:center;margin:10px 0"><img src="' + esc(r.photo || '') + '" onerror="this.style.visibility=\'hidden\'" alt=""><div style="text-align:left"><b>' + esc(r.name) + '</b><span>ID ' + esc(r.moiId || '') + '</span></div></div><p class="mut">ওকে চাপলে এই ইউজার অফিশিয়াল হবে, তার অফিশিয়াল প্যানেল চালু হবে।</p><div class="row"><button class="btn ghost" id="no">বাতিল</button><button class="btn" id="yes">ওকে</button></div>');
                $('no').onclick = () => $('sheet').classList.remove('on');
                $('yes').onclick = async () => { $('yes').disabled = true; const x = await call('appointOfficial', { target: r.uid, on: true }); if (!x){ $('yes').disabled = false; return; } setRoleReg(r.uid, true); await audit('official_add', r.moiId);
                    $('sheet').querySelector('div').innerHTML = '<div class="okbox" style="padding:24px 0"><div class="tick">✓</div><h2>অফিশিয়াল হয়েছে</h2><p>' + esc(r.name) + ' এর অফিশিয়াল প্যানেল চালু হয়েছে</p></div>'; setTimeout(() => { $('sheet').classList.remove('on'); go('appoint', 1); }, 1700); };
            };
        };
        loadList();
    },
    async all(el){
        el.innerHTML = '<div class="empty">লোড হচ্ছে…</div>';
        const getAll = async (col, n) => { try { const q = await FB().db.collection(col).orderBy('ts', 'desc').limit(n).get(); const a = []; q.forEach(d => a.push(d.data())); return a; } catch(e){ try { const q = await FB().db.collection(col).get(), a = []; q.forEach(d => a.push(d.data())); return a.sort((x, y) => y.ts - x.ts).slice(0, n); } catch(e2){ return []; } } };
        const [SL, ST] = await Promise.all([getAll('sellerLog', 300), getAll('staffLog', 300)]);
        const uc = {}, getU = async id => { if (!id) return {}; if (uc[id]) return uc[id]; try { const d = await FB().db.collection('users').doc(id).get(); uc[id] = d.exists ? Object.assign({ uid: id }, d.data()) : { uid: id }; } catch(e){ uc[id] = { uid: id }; } return uc[id]; };
        const STAFF = { distributor: 1, superadmin: 1, developer: 1 };
        const rows = [];
        for (const x of SL){
            if (x.type === 'dia_in') continue;
            if (x.type === 'money_in'){ const o = await getU(x.otherUid); if (STAFF[o.role]) continue; }
            rows.push({ ts: x.ts, k: 't', x });
        }
        const SKIP = { give_seller: 1, money_sell_owner: 1, money_sell: 1, recharge: 1 };
        ST.filter(x => !SKIP[x.action]).forEach(x => rows.push({ ts: x.ts, k: 'a', x }));
        rows.sort((p, q) => q.ts - p.ts);
        const lim = rows.slice(0, 400);
        for (const r of lim) await getU(r.k === 't' ? r.x.sellerUid : r.x.uid);
        const LBL = { seller_add: '🛍️ সেলার নিয়োগ দিয়েছে', seller_remove: '🚫 সেলার থেকে নামিয়েছে', official_add: '👑 অফিশিয়াল নিয়োগ দিয়েছে', official_remove: '🚫 অফিশিয়াল থেকে নামিয়েছে', room_ban: '🏠 রুম ব্যান করেছে', user_ban: '⛔ ID ব্যান করেছে', unban: '✅ ব্যান তুলেছে', event: '🎉 ইভেন্ট পোস্ট করেছে', feedback_done: '💬 ফিডব্যাক সমাধান করেছে', seller_contact: '📞 WhatsApp তথ্য বদলেছে' };
        const ROLE = { distributor: 'সেলার', superadmin: 'অফিশিয়াল', developer: 'ওনার' };
        const when = ts => { const t = new Date(ts); return t.toLocaleDateString('bn-BD', { day: 'numeric', month: 'short', year: 'numeric' }) + ' • ' + t.toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' }); };
        const desc = r => { const x = r.x;
            if (r.k === 'a') return (LBL[x.action] || ('📝 ' + x.action)) + (x.text ? ' — ' + esc(x.text) : '');
            const w = '<b>' + esc(x.otherName || 'User') + '</b> <span class="mut">(ID ' + esc(x.otherMoiId || '') + ')</span>';
            if (x.type === 'mint') return '✨ <b class="pos">' + n0(x.amount) + '</b> নতুন ডায়মন্ড তৈরি করেছে';
            if (x.type === 'dia_out') return '💎 ' + w + ' কে <b class="neg">' + n0(x.amount) + '</b> ডায়মন্ড দিয়েছে';
            if (x.type === 'money_out') return '🎫 ' + w + ' কে <b class="neg">' + n0(x.amount) + '</b> মানি কার্ড বিক্রি করেছে';
            if (x.type === 'money_in') return '🎫 ' + w + ' এর কাছ থেকে <b class="pos">' + n0(x.amount) + '</b> মানি কার্ড কিনেছে';
            return esc(x.type); };
        const d0 = new Date(); d0.setHours(0, 0, 0, 0); const T0 = d0.getTime();
        const roleOf = r => (uc[r.k === 't' ? r.x.sellerUid : r.x.uid] || {}).role || (r.x.role === 'seller' ? 'distributor' : r.x.role === 'official' ? 'superadmin' : '');
        const sumT = (fn) => lim.filter(r => r.k === 't' && r.ts >= T0 && fn(r)).reduce((a, r) => a + (r.x.amount || 0), 0);
        let tab = 'all';
        const draw = () => {
            const items = lim.filter(r => tab === 'all' || roleOf(r) === tab);
            $('al').innerHTML = items.map(r => { const u = uc[r.k === 't' ? r.x.sellerUid : r.x.uid] || {};
                return '<div class="hrow"><img src="' + esc(u.photo || '') + '" onerror="this.style.visibility=\'hidden\'" alt=""><div class="hm"><b>' + esc(u.name || r.x.name || 'স্টাফ') + ' <span class="chip">' + (ROLE[u.role] || ROLE[roleOf(r)] || '') + '</span></b><span>ID ' + esc(u.moiId || '') + '</span><span class="act">' + desc(r) + '</span><span class="tm">' + when(r.ts) + '</span></div></div>'; }).join('') || '<div class="empty">কিছু নেই</div>';
            el.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
            if (el._srch) el._srch();
        };
        el.innerHTML = '<div class="stats"><div><span>আজ সেলার রিচার্জ</span><b>' + n0(sumT(r => r.x.type === 'dia_out' && roleOf(r) === 'distributor')) + '</b></div><div><span>আজ অফিশিয়াল → সেলার</span><b>' + n0(sumT(r => r.x.type === 'dia_out' && roleOf(r) === 'superadmin')) + '</b></div><div><span>আজ মানি কার্ড বিক্রি</span><b>' + n0(sumT(r => r.x.type === 'money_out')) + '</b></div><div><span>আজ কাজ</span><b>' + lim.filter(r => r.k === 'a' && r.ts >= T0).length + '</b></div></div>' +
            '<div class="tabs"><button data-t="all">সব</button><button data-t="superadmin">👑 অফিশিয়াল</button><button data-t="distributor">🛍️ সেলার</button></div><div id="al"></div>';
        el.querySelectorAll('.tabs button').forEach(b => b.onclick = () => { tab = b.dataset.t; draw(); });
        addSearch(el, '#al .hrow', '🔍 স্টাফ বা ইউজারের নাম, ID খুঁজুন');
        draw();
    }
};
/* ওনার "সেলার/অফিশিয়াল" ট্যাপে ব্যাজ-ট্যাব */
function addSearch(el, itemSel, ph, after){
    if (el.querySelector('.sbar')) return;
    const w = document.createElement('div'); w.className = 'sbar'; w.innerHTML = '<input type="search" placeholder="' + (ph || '🔍 নাম বা ID দিয়ে খুঁজুন') + '">';
    const inp = w.firstChild, tabs = el.querySelector('.tabs');
    if (after) after.before(w); else if (tabs) tabs.after(w); else el.prepend(w);
    const run = () => { const q = inp.value.trim().toLowerCase(); el.querySelectorAll(itemSel).forEach(n => { n.style.display = (!q || n.textContent.toLowerCase().includes(q)) ? '' : 'none'; }); };
    inp.oninput = run; el._srch = run;
}
function payPop(o){
    let amt = '', busy = false, timer = 0;
    const bal = Number(me.money || 0);
    sheet('<div class="pp"><div class="user" style="justify-content:center"><img src="' + esc(o.photo || '') + '" onerror="this.style.visibility=\'hidden\'" alt=""><div style="text-align:left"><b>' + esc(o.name) + '</b><span>ID ' + esc(o.moiId || '') + '</span></div></div>' +
        '<div class="mut" style="margin-top:8px">আপনার মানি কার্ড: <b style="color:var(--gold)">' + n0(bal) + '</b></div><div class="disp" id="pd">0</div>' +
        '<div class="chips" style="justify-content:center"><button id="pmax">সব (MAX)</button></div>' +
        '<div class="pad">' + [1,2,3,4,5,6,7,8,9,'C',0,'⌫'].map(k => '<button data-k="' + k + '">' + k + '</button>').join('') + '</div>' +
        '<div class="holdwrap"><button class="hold2" id="ph" aria-label="পেমেন্ট"><svg viewBox="0 0 100 100"><circle class="trk" cx="50" cy="50" r="46"/><circle class="prg" cx="50" cy="50" r="46"/></svg><span class="tki">' + (window.CTL ? CTL.ICONS.ticket : '🎫') + '</span></button><div class="ht" id="pt">চেপে ধরুন · ৫ সেকেন্ড</div></div></div>');
    const upd = () => { $('pd').textContent = n0(amt || 0); };
    const box = $('sheet');
    box.querySelectorAll('.pad button').forEach(b => b.onclick = () => { const k = b.dataset.k; if (k === 'C') amt = ''; else if (k === '⌫') amt = amt.slice(0, -1); else if (amt.length < 9) amt = (amt + k).replace(/^0+/, ''); upd(); });
    $('pmax').onclick = () => { amt = String(Math.floor(bal)); upd(); };
    const hb = $('ph');
    const stop = () => { if (busy) return; clearTimeout(timer); hb.classList.remove('go'); $('pt').textContent = 'চেপে ধরুন · ৫ সেকেন্ড'; };
    hb.addEventListener('contextmenu', e => e.preventDefault());
    hb.addEventListener('pointerdown', () => {
        if (busy) return; const a = parseInt(amt, 10);
        if (!(a > 0)) return toast('পরিমাণ লিখুন'); if (a > bal) return toast('আপনার মানি কার্ড এর বেশি দেওয়া যাবে না');
        if (isSuspended()) return toast('আপনার সেলার অ্যাকাউন্ট বন্ধ আছে');
        hb.classList.add('go'); $('pt').textContent = 'ধরে রাখুন…';
        timer = setTimeout(async () => {
            busy = true; hb.classList.remove('go'); hb.classList.add('spin'); $('pt').textContent = 'পেমেন্ট হচ্ছে…';
            const r = await call('sellerSellMoney', { official: o.uid, money: a });
            hb.classList.remove('spin'); busy = false;
            if (!r){ $('pt').textContent = 'চেপে ধরুন · ৫ সেকেন্ড'; return; }
            await audit('money_sell', a + ' → ' + o.moiId); await refreshMe();
            box.querySelector('.pp').innerHTML = '<div class="okbox" style="padding:30px 0"><div class="tick">✓</div><h2>সফলভাবে পেমেন্ট হয়েছে</h2><p>' + esc(o.name) + ' কে ' + n0(a) + ' মানি কার্ড</p></div>';
            setTimeout(() => { box.classList.remove('on'); stack = []; go('home'); }, 1900);
        }, 5000);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => hb.addEventListener(ev, stop));
}
function ownPop(o){
    let amt = '', busy = false; const bal = Number(me.money || 0);
    sheet('<div class="pp"><div class="user" style="justify-content:center"><img src="' + esc(o.photo || '') + '" onerror="this.style.visibility=\'hidden\'" alt=""><div style="text-align:left"><b>' + esc(o.name) + '</b><span>ID ' + esc(o.moiId || '') + '</span></div></div>' +
        '<div class="mut" style="margin-top:8px">আপনার মানি কার্ড: <b style="color:var(--gold)">' + n0(bal) + '</b></div><div class="disp" id="pd">0</div>' +
        '<div class="chips" style="justify-content:center"><button id="pmax">সব (MAX)</button></div>' +
        '<div class="pad">' + [1,2,3,4,5,6,7,8,9,'C',0,'⌫'].map(k => '<button data-k="' + k + '">' + k + '</button>').join('') + '</div>' +
        '<div class="row" style="margin-top:10px"><button class="btn ghost" id="no">বাতিল</button><button class="btn" id="ok">ওকে</button></div></div>');
    const upd = () => { $('pd').textContent = n0(amt || 0); }, box = $('sheet');
    box.querySelectorAll('.pad button').forEach(b => b.onclick = () => { const k = b.dataset.k; if (k === 'C') amt = ''; else if (k === '⌫') amt = amt.slice(0, -1); else if (amt.length < 10) amt = (amt + k).replace(/^0+/, ''); upd(); });
    $('pmax').onclick = () => { amt = String(Math.floor(bal)); upd(); };
    $('no').onclick = () => box.classList.remove('on');
    $('ok').onclick = async () => {
        if (busy) return; const a = parseInt(amt, 10);
        if (!(a > 0)) return toast('পরিমাণ লিখুন'); if (a > bal) return toast('আপনার মানি কার্ডের বেশি দেওয়া যাবে না');
        busy = true; $('ok').disabled = true;
        const r = await call('officialSellMoney', { owner: o.uid, money: a });
        if (!r){ busy = false; $('ok').disabled = false; return; }
        await audit('money_sell_owner', a); await refreshMe();
        box.querySelector('.pp').innerHTML = '<div class="okbox" style="padding:30px 0"><div class="tick">✓</div><h2>সফলভাবে বিক্রি হয়েছে</h2><p>' + esc(o.name) + ' কে ' + n0(a) + ' মানি কার্ড</p></div>';
        setTimeout(() => { box.classList.remove('on'); stack = []; go('home'); }, 1900);
    };
}
function holdPage(el, o){
    let target = null, amt = '', busy = false;
    const bal = () => Number(me.diamonds || 0);
    el.innerHTML = o.top() +
        (o.search ? '<label style="margin-top:6px">অফিশিয়াল বা সেলারের ID</label><div class="row"><input id="sq" inputmode="numeric" placeholder="ID"><button class="btn sm" id="sgo">খুঁজুন</button></div><div id="sres"></div>' : '') +
        '<div class="disp" id="disp">0</div>' + (o.max ? '<div class="chips"><button id="gmax">সব (MAX)</button></div>' : '') +
        '<div class="pad">' + [1,2,3,4,5,6,7,8,9,'C',0,'⌫'].map(k => '<button data-k="' + k + '">' + k + '</button>').join('') + '</div>' +
        '<div class="holdwrap"><button class="hold2" id="hold" aria-label="নিশ্চিত"><svg viewBox="0 0 100 100"><circle class="trk" cx="50" cy="50" r="46"/><circle class="prg" cx="50" cy="50" r="46"/></svg><img src="' + GEM + '" alt=""></button><div class="ht" id="ht">চেপে ধরুন · ৫ সেকেন্ড</div></div>';
    if (o.search) $('sgo').onclick = async () => {
        target = null; $('sres').innerHTML = '';
        const r = await call('lookupUser', { target: $('sq').value.trim() }); if (!r) return;
        if (r.role !== 'superadmin' && r.role !== 'distributor'){ $('sres').innerHTML = '<div class="card warn" style="margin:8px 0;text-align:center">❌ এই ID অফিশিয়াল বা সেলার নয়</div>'; return; }
        target = r;
        $('sres').innerHTML = '<div class="hrow"><img src="' + esc(r.photo || '') + '" onerror="this.style.visibility=\'hidden\'" alt=""><div class="hm"><b>' + esc(r.name || '') + '</b><span>ID ' + esc(r.moiId || '') + '</span><span class="chip">' + (r.role === 'superadmin' ? 'অফিশিয়াল' : 'সেলার') + '</span></div></div>';
    };
    const upd = () => { $('disp').textContent = n0(amt || 0); };
    el.querySelectorAll('.pad button').forEach(b => b.onclick = () => { const k = b.dataset.k; if (k === 'C') amt = ''; else if (k === '⌫') amt = amt.slice(0, -1); else if (amt.length < 13) amt = (amt + k).replace(/^0+/, ''); upd(); });
    if (o.max) $('gmax').onclick = () => { amt = String(Math.floor(bal())); upd(); };
    const hb = $('hold'); let timer = 0;
    const stop = () => { if (busy) return; clearTimeout(timer); hb.classList.remove('go'); $('ht').textContent = 'চেপে ধরুন · ৫ সেকেন্ড'; };
    hb.addEventListener('contextmenu', e => e.preventDefault());
    hb.addEventListener('pointerdown', () => {
        if (busy) return;
        if (o.search && !target) return toast('আগে ID খুঁজুন');
        const a = parseInt(amt, 10); if (!(a > 0)) return toast('পরিমাণ লিখুন');
        if (o.max && a > bal()) return toast('আপনার ব্যালেন্সের বেশি দেওয়া যাবে না');
        hb.classList.add('go'); $('ht').textContent = 'ধরে রাখুন…';
        timer = setTimeout(async () => {
            busy = true; hb.classList.remove('go'); hb.classList.add('spin'); $('ht').textContent = 'হচ্ছে…';
            const r = await call(o.fn, o.arg(a, target)); hb.classList.remove('spin'); busy = false;
            if (!r){ $('ht').textContent = 'চেপে ধরুন · ৫ সেকেন্ড'; return; }
            await audit(o.audit, a + (target ? ' → ' + target.moiId : '')); await refreshMe();
            el.innerHTML = '<div class="okbox"><div class="tick">✓</div>' + o.ok(a, target) + '</div>';
            setTimeout(() => { stack = []; go('home'); }, 1800);
        }, 5000);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => hb.addEventListener(ev, stop));
}
function stile(k, ic, t, d, soon){ return '<div class="tile s' + (soon ? ' soon' : '') + '" data-go="' + k + '" role="button"><span class="i" data-info="' + esc(t) + '|' + esc(d) + '">i</span><span class="ic">' + ic + '</span><b>' + t + '</b></div>'; }
const PAGES = { seller: SELLER, official: OFFICIAL, owner: OWNER };
function tile(k, ic, t, d, soon, to){ return '<button class="tile' + (soon ? ' soon' : '') + '" data-go="' + k + '"' + (to ? ' data-to="' + to + '"' : '') + '><span class="ic">' + ic + '</span><b>' + t + '</b><span>' + d + '</span></button>'; }
const TITLES = { mint: 'ডায়মন্ড তৈরি', ogive: 'ডায়মন্ড দিন', all: 'সব কার্যকলাপ', sappoint: 'সেলার নিয়োগ', feedback: 'ফিডব্যাক', event: 'ইভেন্ট', osell: 'মানি বিক্রি', gives: 'সেলারকে ডায়মন্ড', appoint: 'সেলার নিয়োগ', sellm: 'মানি বিক্রি', send: 'রিচার্জ', hist: 'হিস্ট্রি', mine: 'আমার সেলার তথ্য', give: 'ডায়মন্ড দিন', sellers: 'সেলার লিস্ট', reports: 'রিপোর্ট ও ব্যান', ban: 'ইউজার ব্যান', roomban: 'রুম বন্ধ', notice: 'নোটিফিকেশন পোস্ট', uinfo: 'ইউজার তথ্য / VIP', stats: 'পরিসংখ্যান', log: 'অডিট লগ', soon1: 'ব্যানার / ইভেন্ট', soon2: 'সাপোর্ট মেসেজ', appoint: 'অফিশিয়াল নিয়োগ', limits: 'অফিশিয়ালের সীমা', mint: 'ডায়মন্ড তৈরি', gifts: 'গিফটের দাম', rate: 'ডায়মন্ড রেট', app: 'অ্যাপ সেটিংস' };

function go(k, replace){
    if (replace) stack.pop();
    stack.push(k);
    const P = PAGES[R], pg = $('pg');
    $('ttl').textContent = k === 'home' ? LABEL[R] + ' প্যানেল' : (TITLES[k] || k);
    if (k === 'home'){ pg.innerHTML = P.home(); }
    else { pg.innerHTML = ''; const f = P[k]; if (f){ const r = f(pg); if (typeof r === 'string') pg.innerHTML = r; } }
    pg.querySelectorAll('[data-info]').forEach(i => i.onclick = e => { e.stopPropagation(); const [t, d] = i.dataset.info.split('|'); sheet('<h3>' + t + '</h3><p class="mut" style="font-size:14px;line-height:1.6">' + d + '</p><button class="btn w" onclick="document.getElementById(\'sheet\').classList.remove(\'on\')">ঠিক আছে</button>'); });
    pg.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { if (b.dataset.to) location.href = '?r=' + b.dataset.to; else go(b.dataset.go); });
    pg.querySelectorAll('[data-open]').forEach(b => b.onclick = () => { if (b.dataset.open === R) toast('এটাই ওনার প্যানেল'); else location.href = '?r=' + b.dataset.open; });
    document.body.classList.toggle('sub', k !== 'home');
    if (k === 'home' && (R === 'official' || R === 'owner')) FB().db.collection('feedback').where('status', '==', 'new').get().then(q => { const t = document.querySelector('.tile[data-go=feedback]'); if (t && q.size){ const n = document.createElement('span'); n.className = 'nb'; n.textContent = q.size > 99 ? '99+' : q.size; t.appendChild(n); } }).catch(() => {});
    const tk = $('tk'); if (tk && window.CTL && CTL.ICONS) tk.innerHTML = CTL.ICONS.ticket;
    window.scrollTo(0, 0);
}
function back(){ if (stack.length > 1){ stack.pop(); const k = stack.pop(); go(k); } else location.href = (new URLSearchParams(location.search).get('from') === 'owner') ? '?r=owner' : '../../me/index.html'; }

function header(){
    const av = me.photo || '';
    $('me').innerHTML = '<div class="av"><img class="ph" src="' + esc(av) + '" alt=""></div><div><b>' + esc(me.name) + '</b>' + (window.MOIStaffBadge ? MOIStaffBadge({ uid: me.uid, role: me.role }, 22) : '') + '<small>' + LABEL[R] + '</small><span class="idl" id="idl">ID ' + esc(me.moiId || '') + '</span></div>';
    if (window.MOICrown) MOICrown.attachUser($('me').querySelector('.av'), { uid: me.uid, role: me.role });
    if (R === 'owner') $('idl').onclick = () => sheet('<h3>আপনার ৩ ব্যাজ</h3><div><img class="b" src="' + BD('owner') + '"><img class="b" src="' + BD('official') + '"><img class="b" src="' + BD('seller') + '"></div><p class="mut">অন্য ইউজার আপনার প্রোফাইলে শুধু এই ব্যাজ দেখবে — প্যানেল দেখবে না। প্যানেল শুধু আপনি খুলতে পারেন।</p>');
}

(window.MOIReady || Promise.resolve()).then(async () => {
    me = window.MOIAuth && MOIAuth.profile;
    if (!me && window.MOIAuth){ MOIAuth.require(); return; }
    if (me.role !== NEED[R] && me.role !== 'developer'){ document.body.innerHTML = '<div class="card" style="margin-top:60px;text-align:center"><h3>⛔ প্রবেশাধিকার নেই</h3><p class="mut">এই প্যানেল শুধু ' + LABEL[R] + 'দের জন্য।</p><a class="btn" href="../../me/index.html" style="text-decoration:none;display:inline-block">ফিরুন</a></div>'; return; }
    setReg(me.uid, me.role);
    await refreshMe();
    $('bk').onclick = back; header(); go('home');
    window.addEventListener('popstate', () => {});
});
})();
