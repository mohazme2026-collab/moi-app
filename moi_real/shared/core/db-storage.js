/* shared/core/db-storage.js — ছবি আপলোড।
   Firebase Storage থাকলে সেখানে, না থাকলে (Spark প্ল্যান) ছোট করে সংকুচিত (compress) করে সরাসরি ডেটাবেসে। */
console.log('[MOI] db-storage.js loaded');

(function(){
    'use strict';
    const FB = window.MOIFB;

    /* ছবিকে maxDim পিক্সেলে ছোট করে JPEG বানায়; maxBytes-এর নিচে না আসা পর্যন্ত মান কমায়। */
    function fit(dataUrl, maxDim, maxBytes){
        return new Promise((resolve) => {
            if (!dataUrl || String(dataUrl).indexOf('data:image') !== 0) return resolve(dataUrl);
            const img = new Image();
            img.onload = () => {
                try {
                    let w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
                    const k = Math.min(1, maxDim / Math.max(w, h));
                    w = Math.max(1, Math.round(w * k)); h = Math.max(1, Math.round(h * k));
                    const c = document.createElement('canvas'); c.width = w; c.height = h;
                    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h);
                    let q = 0.82, out = c.toDataURL('image/jpeg', q);
                    while (out.length * 0.75 > maxBytes && q > 0.3){ q -= 0.12; out = c.toDataURL('image/jpeg', q); }
                    resolve(out);
                } catch(e){ resolve(dataUrl); }
            };
            img.onerror = () => resolve(dataUrl);
            img.src = dataUrl;
        });
    }

    const MOIStorage = {
        fit,
        /* Storage থাকলে লিংক, না থাকলে সংকুচিত dataURL — কখনোই ব্যর্থ বলে না (ছবি পড়া না গেলে মূল মান) */
        async uploadDataUrl(path, dataUrl, maxDim, maxBytes){
            if (!dataUrl || String(dataUrl).indexOf('data:') !== 0) return dataUrl;
            const small = await fit(dataUrl, maxDim || 720, maxBytes || 120000);
            if (!FB || !FB.storage) return small;
            try {
                const ref = FB.storage.ref(path);
                const snap = await ref.putString(small, 'data_url');
                return await snap.ref.getDownloadURL();
            } catch(e){ console.warn('[storage] upload failed, using inline', e); return small; }
        },
        profile: (uid, d) => MOIStorage.uploadDataUrl('users/' + uid + '/profile_' + Date.now() + '.jpg', d, 480, 70000),
        roomLogo: (id, d) => MOIStorage.uploadDataUrl('rooms/' + id + '/logo_' + Date.now() + '.jpg', d, 480, 70000),
        chatMedia: (chatId, d, md, mb) => MOIStorage.uploadDataUrl('chat/' + chatId + '/' + Date.now() + '_' + Math.random().toString(36).slice(2, 6), d, md || 1024, mb || 180000),
        roomWallpaper: (id, d) => MOIStorage.uploadDataUrl('rooms/' + id + '/wallpaper_' + Date.now() + '.jpg', d, 1080, 260000)
    };
    window.MOIStorage = MOIStorage;
})();
