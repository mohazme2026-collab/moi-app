/* shared/i18n/auto.js — পুরো অ্যাপের স্বয়ংক্রিয় ভাষা বদল
   ▸ ইউজার Settings → Language থেকে যে ভাষা বাছে (localStorage 'moi_lang', ডিফল্ট bn), সব পেজের লেখা সেই ভাষায় হয়ে যায়
   ▸ কী অনুবাদ হয়: বাংলা যেকোনো লেখা (UI, রুমের নাম/টপিক ইত্যাদি) · en-ui.js-এর ইংরেজি UI লেখা · [data-tr] এর ভিতরের যেকোনো লেখা
   ▸ কী হয় না: input/textarea, <code>, [data-notr], ইংরেজি নাম (যেমন "Rahim")
   ▸ অনুবাদ আসে ওয়ার্কার /api/translate থেকে (Workers AI); একবার অনুবাদ হলে ফোনে জমা থাকে (localStorage moi_tr_<ভাষা>)
   ▸ JS থেকে: MOIAuto.tr('লেখা') → Promise<অনুবাদ>   |   MOIAuto.apply() → আবার সব মিলিয়ে নেয় */
(function(){
    'use strict';
    if (window.MOIAuto) return;
    const WORKER = 'https://moi-api.mohazme2026.workers.dev';
    const CODES = ['en', 'ar', 'id', 'th', 'vi', 'tr', 'pt', 'bn', 'hi', 'ru', 'es', 'ur', 'ne', 'ms', 'fil', 'zh', 'ja', 'ko', 'fr', 'de', 'fa'];
    const BN = /[ঀ-৿]/, LET = /[A-Za-zঀ-৿]/, NUM = /[0-9০-৯]+(?:[.,][0-9০-৯]+)?/g;
    const BNDIG = { '০': 0, '১': 1, '২': 2, '৩': 3, '৪': 4, '৫': 5, '৬': 6, '৭': 7, '৮': 8, '৯': 9 };
    const EN = new Set(window.MOI_EN_UI || []);
    const ENT = new Set(); EN.forEach(s => { try { ENT.add(String(s).replace(NUM, '#')); } catch(e){} });   /* সংখ্যা বাদে ছাঁচ: "with 10 times" ও "with 5 times" একই */
    const EXCL = 'script,style,textarea,input,select,code,pre,svg,noscript,[data-notr],[contenteditable="true"]';
    const ATTRS = ['placeholder', 'title', 'aria-label'];
    let L = 'bn', cache = {}, bad = {}, failUntil = 0;

    const getLang = () => { try { const l = localStorage.getItem('moi_lang'); if (l && CODES.indexOf(l) >= 0) return l; } catch(e){} return 'bn'; };
    function loadCache(){ try { cache = JSON.parse(localStorage.getItem('moi_tr_' + L) || '{}') || {}; } catch(e){ cache = {}; } }
    let saveT = null;
    function saveCache(){
        clearTimeout(saveT);
        saveT = setTimeout(() => {
            try {
                const ks = Object.keys(cache); let s = JSON.stringify(cache);
                if (s.length > 800000){ ks.slice(0, Math.floor(ks.length / 2)).forEach(k => delete cache[k]); s = JSON.stringify(cache); }
                localStorage.setItem('moi_tr_' + L, s);
            } catch(e){}
        }, 900);
    }

    /* ── সংখ্যা সরিয়ে ছাঁচ বানানো: "৫ মিনিট" ও "৯ মিনিট" একই অনুবাদ ব্যবহার করে ── */
    const SENT = i => String(9101 + i * 101);
    function toAscii(n){ return n.replace(/[০-৯]/g, d => BNDIG[d]); }
    function template(t){
        const nums = []; const k = t.replace(NUM, m => { nums.push(toAscii(m)); return SENT(nums.length - 1); });
        return { k, nums };
    }
    function fill(tr, nums){
        let out = tr.replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 1632)).replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 1776));
        for (let i = 0; i < nums.length; i++){ if (out.indexOf(SENT(i)) < 0) return null; out = out.split(SENT(i)).join(nums[i]); }
        return out;
    }

    /* ── কোন লেখা অনুবাদ হবে ── */
    function need(t, scoped){
        if (!t || t.length > 700 || !LET.test(t)) return false;
        if (BN.test(t)) return L !== 'bn';
        if (L === 'en') return false;
        return scoped || EN.has(t) || ENT.has(t.replace(NUM, '#'));
    }
    /* ৩০০ অক্ষরের বেশি লেখা বাক্য ধরে ভাগ করা */
    function parts(t){
        if (t.length <= 280) return [t];
        const ss = t.split(/(?<=[.!?।])\s+/), out = []; let cur = '';
        ss.forEach(s => { if ((cur + ' ' + s).length > 280 && cur){ out.push(cur); cur = s; } else cur = cur ? cur + ' ' + s : s; });
        if (cur) out.push(cur); return out.flatMap(p => p.length > 300 ? p.match(/.{1,280}/g) : [p]);
    }
    /* একটা লেখার অনুবাদ (সব অংশ ক্যাশে থাকলে), নইলে null + অনুরোধের তালিকায় */
    function lookup(t){
        const ps = parts(t), res = [];
        for (const p of ps){
            const tp = template(p), hit = cache[tp.k];
            if (hit == null){ if (!bad[L + tp.k]) queue(tp.k); return null; }
            const f = fill(hit, tp.nums); if (f == null) return null; res.push(f);
        }
        return res.join(' ');
    }

    /* ── অনুরোধ জমা করে ওয়ার্কারে পাঠানো ── */
    const pending = new Set(); let flushT = null, flying = false, waiting = new Set();
    function queue(k){ pending.add(k); clearTimeout(flushT); flushT = setTimeout(flush, 260); }
    async function token(){ try { const u = window.MOIFB && MOIFB.auth && MOIFB.auth.currentUser; return u ? await u.getIdToken() : ''; } catch(e){ return ''; } }
    async function flush(){
        if (flying || !pending.size) return;
        if (Date.now() < failUntil){ clearTimeout(flushT); flushT = setTimeout(flush, failUntil - Date.now() + 50); return; }
        flying = true;
        const items = Array.from(pending).slice(0, 30); items.forEach(i => pending.delete(i));
        const tag = L;
        try {
            const idt = await token();
            const r = await fetch(WORKER + '/api/translate', { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, idt ? { authorization: 'Bearer ' + idt } : {}), body: JSON.stringify({ to: tag, texts: items }) });
            if (!r.ok) throw new Error('HTTP ' + r.status);
            const j = await r.json(); const trs = (j && j.tr) || [];
            if (tag === L){
                items.forEach((k, i) => { const v = trs[i]; if (typeof v === 'string' && v && fill(v, template(k).nums) != null) cache[k] = v; else bad[tag + k] = 1; });
                saveCache();
            }
        } catch(e){ failUntil = Date.now() + 20000; items.forEach(k => pending.add(k)); }
        flying = false;
        const todo = Array.from(waiting); waiting = new Set(); todo.forEach(redo);
        if (pending.size){ clearTimeout(flushT); flushT = setTimeout(flush, 120); }
    }

    /* ── লেখার নোড ── */
    const meta = new WeakMap();      /* নোড → { o: আসল লেখা, t: আমার বসানো লেখা } */
    function scoped(el){ return !!(el && el.closest && el.closest('[data-tr]')); }
    function procText(n){
        const par = n.parentElement; if (!par || par.closest(EXCL)) return;
        const m = meta.get(n), cur = n.nodeValue, o = (m && cur === m.t) ? m.o : cur;
        const lead = o.match(/^\s*/)[0], tail = o.match(/\s*$/)[0], t = o.trim();
        if (!need(t, scoped(par))){ if (m && cur === m.t && cur !== o) n.nodeValue = o; meta.set(n, { o, t: o }); return; }
        const hit = lookup(t);
        if (hit != null){ const nv = lead + hit + tail; if (cur !== nv) n.nodeValue = nv; meta.set(n, { o, t: nv }); }
        else { meta.set(n, { o, t: cur }); waiting.add(n); }
    }
    const ameta = new WeakMap();     /* element → { attr: {o, t} } */
    function procAttr(el, a){
        const cur = el.getAttribute(a); if (cur == null) return;
        if (el.closest && el.closest('[data-notr]')) return;
        const em = ameta.get(el) || {}, m = em[a], o = (m && cur === m.t) ? m.o : cur, t = o.trim();
        if (!need(t, scoped(el))){ if (m && cur === m.t && cur !== o) el.setAttribute(a, o); em[a] = { o, t: o }; ameta.set(el, em); return; }
        const hit = lookup(t);
        if (hit != null){ if (cur !== hit) el.setAttribute(a, hit); em[a] = { o, t: hit }; }
        else { em[a] = { o, t: cur }; waiting.add({ el, a }); }
        ameta.set(el, em);
    }
    function redo(x){ if (x && x.nodeType === 3){ if (x.isConnected) procText(x); } else if (x && x.el && x.el.isConnected) procAttr(x.el, x.a); }

    function scan(root){
        root = root || document.documentElement; if (!root) return;
        if (root.nodeType === 3){ procText(root); return; }
        if (root.nodeType !== 1 && root.nodeType !== 9) return;
        const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null); let n;
        while ((n = w.nextNode())) procText(n);
        const q = (root.nodeType === 9 ? root.documentElement : root);
        if (q.querySelectorAll){ q.querySelectorAll('[placeholder],[title],[aria-label]').forEach(e => ATTRS.forEach(a => procAttr(e, a))); }
        if (q.getAttribute) ATTRS.forEach(a => procAttr(q, a));
    }

    /* ── DOM বদল ধরা ── */
    const dirty = new Set(); let dirtyT = null;
    function mark(x){ dirty.add(x); if (!dirtyT) dirtyT = setTimeout(() => { dirtyT = null; const a = Array.from(dirty); dirty.clear(); a.forEach(x => { if (x && x.nodeType === 2) return; if (x && x.el) procAttr(x.el, x.a); else if (x && x.isConnected !== false) scan(x); }); }, 40); }
    function watch(){
        if (!window.MutationObserver) return;
        new MutationObserver(recs => {
            for (const r of recs){
                if (r.type === 'characterData') mark(r.target);
                else if (r.type === 'attributes') mark({ el: r.target, a: r.attributeName });
                else r.addedNodes.forEach(n => { if (n.nodeType === 1 || n.nodeType === 3) mark(n); });
            }
        }).observe(document.documentElement, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ATTRS });
    }

    /* ── ভাষা বদল ── */
    function apply(){
        const nl = getLang(); if (nl !== L){ L = nl; bad = {}; loadCache(); }
        try { document.documentElement.setAttribute('lang', L === 'fil' ? 'fil' : L); } catch(e){}
        waiting = new Set(); scan(document.documentElement);
    }
    /* JS থেকে সরাসরি অনুবাদ: MOIAuto.tr('লেখা') */
    function trOne(text){
        return new Promise(res => {
            const t = String(text == null ? '' : text).trim(); if (!need(t, true)) return res(text);
            let n = 0; const tick = () => { const h = lookup(t); if (h != null) return res(h); if (++n > 40) return res(text); setTimeout(tick, 250); }; tick();
        });
    }
    window.MOIAuto = { apply, tr: trOne, get lang(){ return L; }, CODES };

    function start(){
        L = getLang(); loadCache(); apply(); watch();
        window.addEventListener('moi:lang', apply);
        window.addEventListener('storage', e => { if (e.key === 'moi_lang') apply(); else if (e.key === 'moi_tr_' + L){ loadCache(); clearTimeout(start._t); start._t = setTimeout(() => scan(document.documentElement), 200); } });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
