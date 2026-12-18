/* shared/core/wall.js — Photo Wall (সর্বোচ্চ ৮টা ব্যাকগ্রাউন্ড ছবি)
   ▸ ৮টা ছবি আলাদা ডকে: Firestore  userWall/<uid> = { photos:[…], n, updatedAt }
   ▸ users/<uid>.photoWall = শুধু প্রথম ছবি (তালিকায়/রুমে হালকা থাকে), photoWallN = মোট কয়টা
   ▸ রুম বা যেকোনো পেজ: MOIWall.get(uid) → Promise<[ছবি…]>   |   MOIWall.cached(uid) → এখনই যা আছে */
console.log('[MOI] wall.js loaded');
(function(){
    'use strict';
    const FB = window.MOIFB, MAX = 8, TTL = 60000, cache = {};
    const col = () => (FB && FB.db) ? FB.db.collection('userWall') : null;
    const clean = a => (Array.isArray(a) ? a : []).filter(s => typeof s === 'string' && s).slice(0, MAX);
    const userDoc = uid => { try { return (window.getUser && getUser(uid)) || null; } catch(e){ return null; } };

    /* এখনই যা আছে (নেটওয়ার্ক ছাড়া): ক্যাশ, না হলে ইউজার ডকের প্রথম ছবি */
    function cached(uid){
        if (cache[uid]) return cache[uid].list.slice();
        const u = userDoc(uid); return clean(u && u.photoWall);
    }
    async function get(uid, force){
        if (!uid) return [];
        const c = cache[uid];
        if (c && !force && Date.now() - c.t < TTL) return c.list.slice();
        let list = null;
        try { const C = col(); if (C){ const d = await C.doc(uid).get(); if (d.exists) list = clean((d.data() || {}).photos); } } catch(e){ console.warn('[wall] get', e && (e.code || e.message)); }
        if (list === null) list = clean((userDoc(uid) || {}).photoWall);     /* আগের ইউজার: পুরোনো photoWall থেকেই */
        cache[uid] = { t: Date.now(), list };
        return list.slice();
    }
    async function set(uid, list){
        list = clean(list);
        const C = col(); if (!C) throw new Error('no-db');
        if (list.length) await C.doc(uid).set({ photos: list, n: list.length, updatedAt: Date.now() });
        else await C.doc(uid).delete();
        cache[uid] = { t: Date.now(), list };
        return list.slice();
    }
    window.MOIWall = { MAX, get, set, cached };
})();
