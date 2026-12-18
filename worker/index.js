/* MOI সার্ভার (Cloudflare Worker) — ধাপ ১
   /health               → চালু আছে কিনা
   /api/time             → সার্ভারের আসল সময় (র‍্যাংকের কাউন্টডাউনের জন্য)
   /api/voice-selftest   → LiveKit-এর চাবি ঠিক আছে কিনা (কোনো গোপন তথ্য দেখায় না)
   /api/translate        → অ্যাপের লেখা অনুবাদ (Workers AI, ক্যাশসহ)
   /api/livekit-token    → লগইন করা ইউজারকে ভয়েস রুমের টোকেন দেয়
   গোপন চাবি LIVEKIT_API_SECRET শুধু Cloudflare Secret-এ থাকে। */

const enc = new TextEncoder();
const b64u = (buf) => {
    const b = buf instanceof ArrayBuffer ? new Uint8Array(buf) : (typeof buf === 'string' ? enc.encode(buf) : buf);
    let s = ''; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const b64uToBytes = (s) => {
    s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '=';
    const bin = atob(s); const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
};
const json = (obj, status = 200, extra = {}) => new Response(JSON.stringify(obj), {
    status, headers: Object.assign({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }, cors(), extra)
});
function cors(){
    return { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST, OPTIONS' };
}

/* ── LiveKit টোকেন (JWT, HS256) ── */
async function signHS256(payload, secret){
    const head = b64u(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const body = b64u(JSON.stringify(payload));
    const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const sig = await crypto.subtle.sign('HMAC', key, enc.encode(head + '.' + body));
    return head + '.' + body + '.' + b64u(sig);
}
async function livekitToken(env, identity, name, grant, ttlSec){
    const now = Math.floor(Date.now() / 1000);
    return signHS256({ iss: env.LIVEKIT_API_KEY, sub: identity, name: name || identity, nbf: now - 5, exp: now + (ttlSec || 21600), video: grant }, env.LIVEKIT_API_SECRET);
}

/* ── Firebase লগইন টোকেন যাচাই (RS256) ── */
let jwksCache = { at: 0, keys: null };
async function getJwks(){
    if (jwksCache.keys && Date.now() - jwksCache.at < 3600e3) return jwksCache.keys;
    const r = await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com');
    if (!r.ok) throw new Error('JWKS_FETCH');
    const j = await r.json(); jwksCache = { at: Date.now(), keys: j.keys || [] };
    return jwksCache.keys;
}
async function verifyFirebase(idToken, env){
    const parts = String(idToken || '').split('.'); if (parts.length !== 3) throw new Error('BAD_TOKEN');
    const head = JSON.parse(new TextDecoder().decode(b64uToBytes(parts[0])));
    const pay = JSON.parse(new TextDecoder().decode(b64uToBytes(parts[1])));
    if (head.alg !== 'RS256') throw new Error('BAD_ALG');
    const jwk = (await getJwks()).find(k => k.kid === head.kid); if (!jwk) throw new Error('NO_KEY');
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64uToBytes(parts[2]), enc.encode(parts[0] + '.' + parts[1]));
    if (!ok) throw new Error('BAD_SIG');
    const now = Math.floor(Date.now() / 1000), pid = env.FIREBASE_PROJECT_ID;
    if (pay.aud !== pid || pay.iss !== 'https://securetoken.google.com/' + pid) throw new Error('BAD_CLAIMS');
    if (!pay.sub || pay.exp < now || pay.iat > now + 300) throw new Error('EXPIRED');
    return pay;
}

/* ── সহজ রেট-লিমিট (প্রতি ইউজার, প্রতি মিনিটে ৩০ বার) ── */
const hits = new Map();
function limited(uid){
    const m = Math.floor(Date.now() / 60000), k = uid + ':' + m, n = (hits.get(k) || 0) + 1;
    hits.set(k, n); if (hits.size > 5000) hits.clear();
    return n > 30;
}


/* ── অনুবাদ (Workers AI) — /api/translate: { to:'en', texts:[...] } → { tr:[...] } ──
   অ্যাপের স্বয়ংক্রিয় ভাষা-বদল (shared/i18n/auto.js) এটা ডাকে। একই লেখা একই ভাষায় আবার এলে Cloudflare ক্যাশ থেকে আসে (AI খরচ হয় না)। */
const TR_LANG = { en:'en', ar:'ar', id:'id', th:'th', vi:'vi', tr:'tr', pt:'pt', bn:'bn', hi:'hi', ru:'ru', es:'es', ur:'ur', ne:'ne', ms:'ms', fil:'tl', zh:'zh', ja:'ja', ko:'ko', fr:'fr', de:'de', fa:'fa' };
async function handleTranslate(req, env, ctx){
    if (!env.AI) return json({ error: 'AI_NOT_READY' }, 503);
    let b = {};
    if (req.method === 'GET'){ const q = new URL(req.url).searchParams; b = { to: q.get('to'), texts: [q.get('t') || ''] }; }     /* ব্রাউজারে পরীক্ষা: /api/translate?to=en&t=হ্যালো */
    else if (req.method === 'POST'){ try { b = await req.json(); } catch (e){} }
    else return json({ error: 'METHOD' }, 405);
    const to = TR_LANG[String(b.to || '')]; if (!to) return json({ error: 'BAD_LANG' }, 400);
    const texts = Array.isArray(b.texts) ? b.texts.slice(0, 30).map(x => String(x == null ? '' : x).slice(0, 320)) : [];
    if (!texts.length) return json({ tr: [] });
    const ip = req.headers.get('cf-connecting-ip') || 'x';
    if (limited('tr:' + ip)) return json({ error: 'RATE_LIMIT' }, 429);   /* প্রতি ব্যাচে ৩০টা লেখা, মিনিটে ৩০ ব্যাচ পর্যন্ত */
    const cache = caches.default;
    const out = await Promise.all(texts.map(async t => {
        if (!t.trim()) return t;
        const from = /[ঀ-৿]/.test(t) ? 'bn' : 'en';
        if (from === to) return t;
        const key = new Request('https://moi-tr.cache/' + to + '/' + encodeURIComponent(t));
        try { const hit = await cache.match(key); if (hit) return await hit.text(); } catch (e){}
        try {
            const r = await env.AI.run('@cf/meta/m2m100-1.2b', { text: t, source_lang: from, target_lang: to });
            const v = r && typeof r.translated_text === 'string' ? r.translated_text : '';
            if (!v) return '';
            try { ctx.waitUntil(cache.put(key, new Response(v, { headers: { 'cache-control': 'public, max-age=2592000' } }))); } catch (e){}
            return v;
        } catch (e){ return ''; }
    }));
    return json({ tr: out });
}

/* ── ডাটা অটো-ডিলিট (Cron — প্রতি ৩ ঘণ্টায়) ──
   সার্ভিস অ্যাকাউন্ট (FIREBASE_SA সিক্রেট) দিয়ে Realtime DB-র পুরোনো অস্থায়ী তথ্য মোছে।
   (Firestore-এর মেসেজ/লেনদেন/রিপোর্ট মোছে Firestore TTL — expireAt ফিল্ড দেখে, কনসোলে পলিসি চালু থাকলে) */
function pemToBuf(pem){ const b = pem.replace(/-----[^-]+-----/g, '').replace(/\s+/g, ''); return b64uToBytes(b.replace(/\+/g, '-').replace(/\//g, '_')); }
async function googleToken(sa, scope){
    const now = Math.floor(Date.now() / 1000);
    const head = b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
    const body = b64u(JSON.stringify({ iss: sa.client_email, scope, aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3300 }));
    const key = await crypto.subtle.importKey('pkcs8', pemToBuf(sa.private_key), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
    const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, enc.encode(head + '.' + body));
    const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: 'grant_type=' + encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer') + '&assertion=' + head + '.' + body + '.' + b64u(sig) });
    if (!r.ok) throw new Error('GTOKEN_' + r.status);
    return (await r.json()).access_token;
}
async function cleanup(env){
    if (!env.FIREBASE_SA) return { skipped: 'NO_SA' };
    const sa = JSON.parse(env.FIREBASE_SA);
    const tok = await googleToken(sa, 'https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email');
    const base = (env.RTDB_URL || 'https://moi-app-810b0-default-rtdb.asia-southeast1.firebasedatabase.app').replace(/\/$/, '') + '/moi-live/';
    const A = 'access_token=' + encodeURIComponent(tok);
    const get = async (path, q) => { const r = await fetch(base + path + '.json?' + (q ? q + '&' : '') + A); if (!r.ok) throw new Error('GET_' + path + '_' + r.status); return r.json(); };
    const nullOut = async (path, keys) => { for (let i = 0; i < keys.length; i += 200){ const o = {}; keys.slice(i, i + 200).forEach(k => { o[k] = null; }); await fetch(base + path + '.json?' + A, { method: 'PATCH', body: JSON.stringify(o) }); } };
    const out = {}, now = Date.now();
    const old = async (path, ms) => { const v = await get(path, 'orderBy=' + encodeURIComponent('"ts"') + '&endAt=' + (now - ms)); const ks = v ? Object.keys(v) : []; if (ks.length) await nullOut(path, ks); return ks.length; };
    try { out.calls = await old('calls', 3600e3); } catch (e){ out.calls = String(e.message); }                 /* শেষ হওয়া কল: ১ ঘণ্টা পর */
    try { out.incoming = await old('incomingCall', 300e3); } catch (e){ out.incoming = String(e.message); }       /* অমীমাংসিত রিং: ৫ মিনিট পর */
    /* গেমের রাউন্ড (বাজির তথ্য): শুধু সর্বশেষ ৩০০টা রাখে */
    for (const g of ['game', 'fruit', 'gedi', 'rocket', 'ludo', 'jackpot', 'horse']){
        try {
            const v = await get(g + '/rounds', 'shallow=true'); const ks = v ? Object.keys(v) : [];
            const num = k => parseInt(String(k).replace(/\D/g, ''), 10) || 0;
            ks.sort((a, b) => num(a) - num(b));
            const del = ks.slice(0, Math.max(0, ks.length - 300));
            if (del.length) await nullOut(g + '/rounds', del);
            out[g] = del.length;
        } catch (e){ out[g] = String(e.message); }
    }
    /* সিস্টেম নোটিফিকেশন: ৩০ দিন পর */
    try {
        const users = await get('notifications', 'shallow=true'); let n = 0;
        for (const u of Object.keys(users || {}).slice(0, 300)){ n += await old('notifications/' + u, 30 * 864e5); }
        out.notifications = n;
    } catch (e){ out.notifications = String(e.message); }
    return out;
}

/* ── পুশ নোটিফিকেশন (FCM) — ফোন বন্ধ থাকলেও উপরে দেখায় ── */
let saCache = null;
async function saToken(env){
    if (saCache && saCache.exp > Date.now() + 60000) return saCache.tok;
    const sa = JSON.parse(env.FIREBASE_SA);
    const tok = await googleToken(sa, 'https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/firebase.messaging https://www.googleapis.com/auth/datastore');
    saCache = { tok, exp: Date.now() + 3000 * 1000 };
    return tok;
}
const rtdbBase = env => (env.RTDB_URL || 'https://moi-app-810b0-default-rtdb.asia-southeast1.firebasedatabase.app').replace(/\/$/, '') + '/moi-live/';
async function userRole(env, uid, tok){
    const r = await fetch('https://firestore.googleapis.com/v1/projects/' + env.FIREBASE_PROJECT_ID + '/databases/(default)/documents/users/' + encodeURIComponent(uid) + '?mask.fieldPaths=role', { headers: { authorization: 'Bearer ' + tok } });
    if (!r.ok) return '';
    const j = await r.json(); return (j.fields && j.fields.role && j.fields.role.stringValue) || '';
}
let lastFcmErr = '';
async function sendOne(env, tok, token, m){
    const dat = Object.assign({}, m.data, { title: m.title, body: m.body });
    /* কল: শুধু ডেটা-মেসেজ → অ্যাপের নিজস্ব সার্ভিস পুরো-স্ক্রিন কল দেখায়। বাকি সব: সাধারণ নোটিফিকেশন */
    const msg = m.kind === 'call'
        ? { token, data: dat, android: { priority: 'HIGH', ttl: '40s' } }
        : { token, notification: { title: m.title, body: m.body }, data: m.data,
            android: { priority: 'HIGH', ttl: '86400s', notification: { channel_id: 'moi_default', sound: 'default', tag: m.tag || undefined } } };
    const r = await fetch('https://fcm.googleapis.com/v1/projects/' + env.FIREBASE_PROJECT_ID + '/messages:send', { method: 'POST', headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify({ message: msg }) });
    if (r.ok) return 'ok';
    let t = ''; try { t = await r.text(); } catch (e) {}
    lastFcmErr = r.status + ' ' + t.replace(/\s+/g, ' ').slice(0, 220);
    return (r.status === 404 || /UNREGISTERED/.test(t)) ? 'dead' : 'err';
}
async function handlePush(req, env){
    if (req.method !== 'POST') return json({ error: 'METHOD' }, 405);
    if (!env.FIREBASE_SA) return json({ error: 'SERVER_NOT_READY' }, 500);
    const auth = req.headers.get('authorization') || '', idToken = auth.replace(/^Bearer\s+/i, '');
    let user; try { user = await verifyFirebase(idToken, env); } catch (e){ return json({ error: 'UNAUTHORIZED' }, 401); }
    if (limited(user.sub)) return json({ error: 'RATE_LIMIT' }, 429);
    let b = {}; try { b = await req.json(); } catch (e) {}
    const kind = ['chat', 'call', 'notice', 'admin', 'feedback', 'test'].indexOf(b.kind) >= 0 ? b.kind : 'notice';
    const toUid = String(b.toUid || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64) || (b.toUid === '*' ? '*' : '');
    const title = String(b.title || 'MOI').slice(0, 60), body = String(b.body || '').slice(0, 160);
    const data = { kind, fromUid: user.sub }; const d = b.data || {};
    ['callId', 'chatUid', 'chatName', 'roomId', 'fid'].forEach(k => { if (d[k] != null) data[k] = String(d[k]).slice(0, 80); });
    const tok = await saToken(env), base = rtdbBase(env), A = 'access_token=' + encodeURIComponent(tok);
    let targets = [];   /* [{uid, token}] */
    if (kind === 'feedback'){
        /* ইউজারের ফিডব্যাক → সব অফিশিয়াল/ওনারের কাছে (ডকুমেন্টটা সত্যিই এই ইউজারের ও টাটকা হতে হবে) */
        const fid = String(d.fid || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40); if (!fid) return json({ error: 'NO_FID' }, 400);
        const fr = await fetch('https://firestore.googleapis.com/v1/projects/' + env.FIREBASE_PROJECT_ID + '/databases/(default)/documents/feedback/' + fid, { headers: { authorization: 'Bearer ' + tok } });
        if (!fr.ok) return json({ error: 'NO_FEEDBACK' }, 404);
        const fj = await fr.json(), f = fj.fields || {};
        if (!f.uid || f.uid.stringValue !== user.sub || Date.now() - Number((f.ts && f.ts.integerValue) || 0) > 120000) return json({ error: 'NOT_YOURS' }, 403);
        const qr = await fetch('https://firestore.googleapis.com/v1/projects/' + env.FIREBASE_PROJECT_ID + '/databases/(default)/documents:runQuery', { method: 'POST', headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json' },
            body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'users' }], where: { fieldFilter: { field: { fieldPath: 'role' }, op: 'IN', value: { arrayValue: { values: [{ stringValue: 'developer' }, { stringValue: 'superadmin' }] } } } }, select: { fields: [{ fieldPath: 'role' }] }, limit: 50 } }) });
        const rows = qr.ok ? await qr.json() : [];
        for (const row of rows){ const nm = row.document && row.document.name; if (!nm) continue; const su = nm.split('/').pop(); if (su === user.sub) continue;
            const mr = await fetch(base + 'pushTokens/' + su + '.json?' + A); const mine = mr.ok ? (await mr.json() || {}) : {};
            Object.keys(mine).forEach(k => targets.push({ uid: su, key: k })); }
        targets = targets.slice(0, 100);
    } else if (b.toUid === '*' || kind === 'admin'){
        const role = await userRole(env, user.sub, tok);
        if (role !== 'developer' && role !== 'superadmin') return json({ error: 'NOT_STAFF' }, 403);
        const all = await (await fetch(base + 'pushTokens.json?' + A)).json() || {};
        Object.keys(all).forEach(u => Object.keys(all[u] || {}).forEach(k => targets.push({ uid: u, key: k })));
        targets = targets.slice(0, 400);
    } else {
        if (!toUid || (toUid === user.sub && kind !== 'test')) return json({ ok: true, sent: 0 });
        if (kind === 'call'){
            const callId = String(d.callId || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
            const r = await fetch(base + 'calls/' + callId + '.json?auth=' + encodeURIComponent(idToken));
            const c = r.ok ? await r.json() : null;
            if (!c || c.from !== user.sub || c.to !== toUid || c.status !== 'ringing') return json({ error: 'NOT_YOUR_CALL' }, 403);
        }
        /* মূক: প্রাপক এই প্রেরককে মূক করে রাখলে ফোনে নোটিফিকেশন/কল-রিং পাঠানো হয় না (মেসেজ ভিতরে থাকে) */
        if (kind === 'chat' || kind === 'call'){
            try {
                const mu = await fetch('https://firestore.googleapis.com/v1/projects/' + env.FIREBASE_PROJECT_ID + '/databases/(default)/documents/chatMeta/' + encodeURIComponent(toUid) + '/with/' + encodeURIComponent(user.sub) + '?mask.fieldPaths=muted', { headers: { authorization: 'Bearer ' + tok } });
                if (mu.ok){ const j = await mu.json(); if (j.fields && j.fields.muted && j.fields.muted.booleanValue === true) return json({ ok: true, sent: 0, why: 'MUTED' }); }
            } catch (e) {}
        }
        const mr = await fetch(base + 'pushTokens/' + toUid + '.json?' + A);
        if (!mr.ok) return json({ ok: false, sent: 0, why: 'DB_READ_' + mr.status });
        const mine = await mr.json() || {};
        Object.keys(mine).forEach(k => targets.push({ uid: toUid, key: k }));
    }
    let sent = 0, dead = 0; lastFcmErr = '';
    for (const t of targets){
        const token = t.key.replace(/~/g, ':');   /* RTDB কী-তে ':' এর বদলে '~' রাখা হয় */
        const res = await sendOne(env, tok, token, { title, body, data, kind, tag: kind === 'chat' ? 'chat_' + user.sub : undefined });
        if (res === 'ok') sent++;
        else if (res === 'dead'){ dead++; await fetch(base + 'pushTokens/' + t.uid + '/' + encodeURIComponent(t.key) + '.json?' + A, { method: 'DELETE' }); }
    }
    return json({ ok: true, sent, dead, targets: targets.length, why: sent ? '' : (targets.length ? 'FCM ' + lastFcmErr : 'NO_TOKEN') });
}

export default {
    async fetch(req, env, ctx){
        const url = new URL(req.url);
        if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors() });

        if (url.pathname === '/api/cleanup-now' && req.headers.get('x-cron-key') && env.CRON_KEY && req.headers.get('x-cron-key') === env.CRON_KEY) return json(await cleanup(env));
        if (url.pathname.indexOf('/v/') === 0){
            const id = decodeURIComponent(url.pathname.slice(3)).replace(/[^A-Za-z0-9_\-]/g, '').slice(0, 60);
            const intent = 'intent://v/' + id + '#Intent;scheme=moi;package=com.moi.app;end';
            const html = '<!doctype html><html lang="bn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
              + '<title>MOI-তে একটি ভিডিও</title><meta property="og:title" content="MOI-তে একটি ভিডিও দেখুন"><meta property="og:description" content="MOI অ্যাপে খুলে পুরো ভিডিওটা দেখুন, কমেন্ট ও ভয়েস রুমে যোগ দিন।"><meta property="og:type" content="website">'
              + '<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:linear-gradient(160deg,#150a3a,#0e7f6e);font-family:system-ui,sans-serif;color:#fff;text-align:center}.c{padding:28px;max-width:360px}h1{font-size:22px;margin:12px 0 6px}p{opacity:.8;line-height:1.5}a{display:block;margin:12px 0;padding:14px;border-radius:16px;text-decoration:none;font-weight:700;color:#fff;background:linear-gradient(90deg,#ff9d3d,#ff5d8f)}a.s{background:rgba(255,255,255,.14)}.l{font-size:54px}</style></head><body><div class="c"><div class="l">🎬</div><h1>MOI-তে একটি ভিডিও আপনার জন্য</h1><p>ভিডিওটা দেখতে MOI অ্যাপ লাগবে। অ্যাপ থাকলে নিচের বাটনে খুলুন, না থাকলে আগে ডাউনলোড করুন।</p>'
              + '<a href="' + intent + '">অ্যাপে খুলুন</a><a class="s" href="https://github.com/mohazme2026-collab/moi-app/releases/latest">অ্যাপ ডাউনলোড করুন</a></div>'
              + '<script>setTimeout(function(){if(/Android/i.test(navigator.userAgent))location.href="' + intent + '"},400)</script></body></html>';
            return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public,max-age=300' } });
        }
        if (url.pathname === '/health') return json({ ok: true, service: 'moi-api', time: Date.now() });
        if (url.pathname === '/api/time') return json({ now: Date.now() });
        if (url.pathname === '/api/push'){ try { return await handlePush(req, env); } catch (e){ return json({ error: 'PUSH_FAILED', why: String(e && e.message).slice(0, 80) }, 500); } }

        if (url.pathname === '/api/translate'){ try { return await handleTranslate(req, env, ctx); } catch (e){ return json({ error: 'TRANSLATE_FAILED' }, 500); } }

        /* LiveKit-এর চাবি ঠিক আছে কিনা: রুমের তালিকা চেয়ে দেখা */
        if (url.pathname === '/api/voice-selftest'){
            if (!env.LIVEKIT_API_SECRET) return json({ livekit: 'error', why: 'SECRET_MISSING' }, 500);
            try {
                const t = await livekitToken(env, 'selftest', 'selftest', { roomList: true }, 60);
                const r = await fetch(env.LIVEKIT_URL.replace('wss://', 'https://') + '/twirp/livekit.RoomService/ListRooms', {
                    method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + t }, body: '{}'
                });
                if (r.ok) return json({ livekit: 'ok' });
                return json({ livekit: 'error', status: r.status, why: r.status === 401 ? 'KEY_OR_SECRET_WRONG' : 'OTHER' }, 502);
            } catch (e){ return json({ livekit: 'error', why: 'NETWORK' }, 502); }
        }

        if (url.pathname === '/api/livekit-token'){
            if (req.method !== 'POST') return json({ error: 'METHOD' }, 405);
            if (!env.LIVEKIT_API_SECRET) return json({ error: 'SERVER_NOT_READY' }, 500);
            const auth = req.headers.get('authorization') || '';
            let user;
            try { user = await verifyFirebase(auth.replace(/^Bearer\s+/i, ''), env); }
            catch (e){ return json({ error: 'UNAUTHORIZED' }, 401); }
            if (limited(user.sub)) return json({ error: 'RATE_LIMIT' }, 429);
            let body = {}; try { body = await req.json(); } catch (e) {}
            const idToken = auth.replace(/^Bearer\s+/i, '');
            const rtdb = (env.RTDB_URL || 'https://moi-app-810b0-default-rtdb.asia-southeast1.firebasedatabase.app').replace(/\/$/, '');
            const read = async (path) => {
                const r = await fetch(rtdb + '/moi-live/' + path + '.json?auth=' + encodeURIComponent(idToken));
                if (!r.ok) throw new Error('RTDB_' + r.status);
                return r.json();
            };
            const name = String(body.name || user.name || '').slice(0, 40);
            /* ── ১-টু-১ কল: শুধু কলের দুজন; কল চালু/রিং অবস্থায় থাকতে হবে ── */
            if (body.callId){
                const callId = String(body.callId).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
                let c; try { c = await read('calls/' + callId); } catch (e){ return json({ error: 'CALL_CHECK_FAILED' }, 502); }
                if (!c || (c.from !== user.sub && c.to !== user.sub)) return json({ error: 'NOT_YOUR_CALL' }, 403);
                if (c.status !== 'active' && c.status !== 'ringing') return json({ error: 'CALL_ENDED' }, 410);
                const token = await livekitToken(env, user.sub, name, { room: 'moi-call-' + callId, roomJoin: true, canSubscribe: true, canPublish: true, canPublishData: false }, 3600);
                return json({ token, url: env.LIVEKIT_URL, room: 'moi-call-' + callId, identity: user.sub, speaker: true });
            }
            const roomId = String(body.roomId || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
            if (!roomId) return json({ error: 'ROOM_REQUIRED' }, 400);
            /* ── রুম: কথা বলার অনুমতি পাবে শুধু যার সিট আছে — ক্লায়েন্ট "speaker" চাইলেও সার্ভার সিট যাচাই করে ── */
            let speaker = false;
            if (body.role === 'speaker'){
                try {
                    const seats = await read('rooms/' + roomId + '/seats');
                    const arr = Array.isArray(seats) ? seats : Object.values(seats || {});
                    speaker = arr.some(s => s && s.uid === user.sub);
                } catch (e){ speaker = false; }
            }
            const token = await livekitToken(env, user.sub, name, {
                room: 'moi-' + roomId, roomJoin: true, canSubscribe: true, canPublish: speaker, canPublishData: true
            }, 21600);
            return json({ token, url: env.LIVEKIT_URL, room: 'moi-' + roomId, identity: user.sub, speaker });
        }
        return json({ error: 'NOT_FOUND' }, 404);
    },
    async scheduled(event, env, ctx){ ctx.waitUntil(cleanup(env).then(r => console.log('cleanup', JSON.stringify(r))).catch(e => console.log('cleanup failed', String(e && e.message)))); }
};
