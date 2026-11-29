/* MOI সার্ভার (Cloudflare Worker) — ধাপ ১
   /health               → চালু আছে কিনা
   /api/time             → সার্ভারের আসল সময় (র‍্যাংকের কাউন্টডাউনের জন্য)
   /api/voice-selftest   → LiveKit-এর চাবি ঠিক আছে কিনা (কোনো গোপন তথ্য দেখায় না)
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

export default {
    async fetch(req, env){
        const url = new URL(req.url);
        if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors() });

        if (url.pathname === '/health') return json({ ok: true, service: 'moi-api', time: Date.now() });
        if (url.pathname === '/api/time') return json({ now: Date.now() });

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
            const roomId = String(body.roomId || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
            if (!roomId) return json({ error: 'ROOM_REQUIRED' }, 400);
            const speaker = body.role === 'speaker';
            const name = String(body.name || user.name || '').slice(0, 40);
            const token = await livekitToken(env, user.sub, name, {
                room: 'moi-' + roomId, roomJoin: true, canSubscribe: true, canPublish: speaker, canPublishData: true
            }, 21600);
            return json({ token, url: env.LIVEKIT_URL, room: 'moi-' + roomId, identity: user.sub, speaker });
        }
        return json({ error: 'NOT_FOUND' }, 404);
    }
};
