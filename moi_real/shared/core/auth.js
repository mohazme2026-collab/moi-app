/* shared/core/auth.js — লগইন/লগআউট/বর্তমান ইউজার (Firebase Authentication)
   ▸ Google  ▸ Facebook  ▸ Phone OTP  ▸ Guest (Anonymous)
   লগইন সফল হলে: users/{uid} ডক নিশ্চিত → লাইভ সিঙ্ক চালু → রোল অনুযায়ী পেজ */
console.log('[MOI] auth.js loaded');

(function(){
    'use strict';
    const FB = window.MOIFB, S = window.MOISync;
    const LIVE = FB && FB.LIVE;
    const LOGIN_URL = new URL('../../login/index.html', (document.currentScript && document.currentScript.src) || location.href).href;
    const readUser = () => { try { return JSON.parse(localStorage.getItem('moi_user')) || null; } catch(e){ return null; } };
    const putUser = u => { try { localStorage.setItem('moi_user', JSON.stringify(u)); } catch(e){} };
    const dropUser = () => { try { localStorage.removeItem('moi_user'); } catch(e){} };
    const PANEL = { developer: 'admin/developer/index.html', superadmin: 'admin/superadmin/index.html', distributor: 'admin/distributor/index.html' };

    let boot = null, bootUid = undefined, lastDia = null, lastXp = null, presenceStarted = false;
    let resolveFirst; const first = new Promise(r => { resolveFirst = r; });
    const profileOf = uid => ((S && S.peek('moi_demo_users')) || {})[uid] || null;

    /* এই ফোনে মনে রাখা অ্যাকাউন্ট (Settings → Account Switching): লগইন হলেই নিচে যোগ হয়, সর্বোচ্চ ৫টা */
    const ACC_KEY = 'moi_accounts', MAX_ACC = 5;
    function recordAccount(p, u){
        try {
            if (!p || !u || u.isAnonymous || p.role === 'guest') return;
            const list = JSON.parse(localStorage.getItem(ACC_KEY) || '[]') || [];
            const prov = (u.providerData && u.providerData[0] && u.providerData[0].providerId) || '';
            const e = { uid: p.uid, name: p.name || 'User', photo: p.photo || '', moiId: p.moiId || '', email: u.email || '', provider: prov };
            const i = list.findIndex(a => a.uid === p.uid);
            if (i >= 0) list[i] = Object.assign({}, list[i], e); else if (list.length < MAX_ACC) list.push(Object.assign(e, { auth: null }));
            localStorage.setItem(ACC_KEY, JSON.stringify(list));
        } catch(e){}
    }
    function writeSession(p, fbUser){
        if (!p) return;
        recordAccount(p, fbUser);
        const cur = readUser() || {};
        putUser(Object.assign({}, cur, {
            uid: p.uid || fbUser.uid, name: p.name || 'User', photo: p.photo || '', email: '',
            country: p.country || '', voice: p.voice || '', moiId: p.moiId || '',
            role: p.role || 'user', diamonds: p.diamonds || 0, isGuest: !!fbUser.isAnonymous || p.role === 'guest',
            myRoomUid: p.myRoomUid || ''
        }));
    }

    function startPresence(uid){
        if (presenceStarted) return; presenceStarted = true;
        const ref = FB.rtdb.ref(LIVE + '/presence/' + uid);
        FB.rtdb.ref('.info/connected').on('value', s => {
            if (s.val() !== true) return;
            ref.onDisconnect().update({ online: false, lastSeen: FB.RTS() });
            ref.update({ online: true, lastSeen: FB.RTS() });
        });
        const tick = () => FB.db.collection('users').doc(uid).update({ lastSeen: FB.TS() }).catch(() => {});
        tick(); setInterval(tick, 120000);
    }

    function bootstrap(u){
        const id = u ? u.uid : null;
        if (boot && bootUid === id) return boot;
        bootUid = id; boot = doBootstrap(u);
        return boot;
    }
    /* Cloud Functions (Blaze) ছাড়া চালাতে: প্রোফাইল ডক সরাসরি Firestore-এ বানানো (Firestore রুল খোলা থাকতে হবে) */
    async function clientEnsureProfile(u){
        const db = FB.db, FV = firebase.firestore.FieldValue;
        const isGuest = !!u.isAnonymous;
        const ref = db.collection('users').doc(u.uid);
        for (let i = 0; i < 8; i++){
            const moiId = String(100000 + Math.floor(Math.random() * 900000));
            const idRef = db.collection('moiIds').doc(moiId);
            try {
                await db.runTransaction(async t => {
                    const s = await t.get(ref);
                    if (s.exists) return;
                    const idSnap = await t.get(idRef);
                    if (idSnap.exists) throw new Error('ID_TAKEN');
                    t.set(idRef, { uid: u.uid });
                    t.set(ref, {
                        uid: u.uid, moiId,
                        name: (u.displayName || '').replace(/[<>]/g, '').trim().slice(0, 24) || (isGuest ? 'Guest ' : 'User ') + moiId.slice(-4),
                        photo: u.photoURL || (window.MOI_AVATAR ? MOI_AVATAR(u.uid) : ''),
                        bio: '', country: '', gender: '', birthday: '', voice: '',
                        role: isGuest ? 'guest' : 'user', isGuest,
                        badges: [], crown: '', ownedCrowns: [], frame: 'basic',
                        diamonds: 0, level: 1, xp: 0, giftsSent: 0, giftsReceived: 0,
                        myRoomUid: '', myRoomId: '', distributorId: null,
                        isBanned: false, banReason: null, banExpiresAt: null,
                        profileComplete: false,
                        createdAt: FV.serverTimestamp(), lastSeen: FV.serverTimestamp(), lastActiveRoomId: ''
                    });
                });
                return;
            } catch(e){ if (!e || e.message !== 'ID_TAKEN') throw e; }
        }
        throw new Error('MOI ID বানানো যায়নি, আবার চেষ্টা করুন');
    }

    async function doBootstrap(u){
        if (!u){
            S.stop(); presenceStarted = false; lastDia = lastXp = null;
            dropUser();
            resolveFirst(null); return null;
        }
        /* ১) প্রোফাইল ডক আছে কিনা — না থাকলে সার্ভার বানাবে (moiId সহ) */
        let snap = null;
        try { snap = await FB.db.collection('users').doc(u.uid).get(); } catch(e){}
        if (!snap || !snap.exists){
            try { await MOIEco.call('ensureProfile', { name: u.displayName || '', photo: u.photoURL || '' }); }
            catch(e){ console.warn('[auth] ensureProfile ফাংশন নেই — ক্লায়েন্ট থেকে প্রোফাইল বানানো হচ্ছে', e); await clientEnsureProfile(u); }
        }
        /* ২) লাইভ সিঙ্ক চালু */
        await S.start(u.uid, ['moi_demo_users', 'moi_demo_rooms']);
        S.startKV();
        const p = profileOf(u.uid);
        if (p && p.isBanned && !(p.banExpiresAt && (p.banExpiresAt.toMillis ? p.banExpiresAt.toMillis() : +p.banExpiresAt) < Date.now())){ await MOIAuth.signOut(true); throw Object.assign(new Error('BANNED'), { code: 'BANNED', profile: p }); }
        writeSession(p, u);
        if (p){ lastDia = p.diamonds; lastXp = p.xp; }
        startPresence(u.uid);
        S.watch('moi_notifs_' + u.uid);
        resolveFirst(u);
        try { if (window.MOIAuth && MOIAuth.snapAccount) setTimeout(() => MOIAuth.snapAccount().catch(() => {}), 2500); } catch(e){}
        return p;
    }

    /* ইউজার ডক বদলালে সেশন ও UI আপডেট */
    window.addEventListener('moi:sync', e => {
        if (!e.detail || e.detail.key !== 'moi_demo_users') return;
        const u = FB.auth.currentUser; if (!u) return;
        const p = profileOf(u.uid); if (!p) return;
        if (p.isBanned && !(p.banExpiresAt && (p.banExpiresAt.toMillis ? p.banExpiresAt.toMillis() : +p.banExpiresAt) < Date.now())){ MOIAuth.signOut(true); return; }
        writeSession(p, u);
        if (lastDia !== null && p.diamonds !== lastDia){ lastDia = p.diamonds; window.dispatchEvent(new CustomEvent('moi:diamonds', { detail: { balance: p.diamonds } })); }
        if (lastXp !== null && p.xp !== lastXp){ lastXp = p.xp; window.dispatchEvent(new CustomEvent('moi:xp')); }
    });

    const MOIAuth = {
        ready: first,                                  /* প্রথম অবস্থা জানা গেলে (ইউজার বা null) */
        get user(){ return FB && FB.auth.currentUser; },
        get profile(){ return this.user ? profileOf(this.user.uid) : null; },
        get role(){ const p = this.profile; return (p && p.role) || (this.user && this.user.isAnonymous ? 'guest' : 'user'); },
        get isGuest(){ return !this.user || this.user.isAnonymous || this.role === 'guest'; },
        panelFor: role => PANEL[role] || null,
        /* লগইন সম্পন্ন হয়ে প্রোফাইল লোড না হওয়া পর্যন্ত অপেক্ষা */
        async whenReady(){
            const u = FB.auth.currentUser; if (!u) return null;
            return bootstrap(u);
        },
        /* পেজ গার্ড: লগইন না থাকলে লগইনে পাঠায় */
        async require(){
            const u = await first;
            if (!u){ location.replace(LOGIN_URL); return new Promise(() => {}); }
            return u;
        },
        /* opts.hint = যে Google ইমেইলে ঢুকতে চাই (অ্যাকাউন্ট বদলানোর সময়) */
        async google(opts){
            opts = opts || {};
            /* APK (Android অ্যাপ): নেটিভ Google লগইন — ব্রাউজার রিডাইরেক্ট চলে না */
            const C = window.Capacitor || (function(){ try { return window.top.Capacitor; } catch(e){ return null; } })(), NP = C && C.Plugins && C.Plugins.FirebaseAuthentication;
            if (C && C.isNativePlatform && C.isNativePlatform() && NP){
                /* আগের Google অ্যাকাউন্ট নিজে বেছে নেওয়া বন্ধ: আগে নেটিভ অবস্থা মুছে দিই, তাহলে ফোনের সব Google অ্যাকাউন্টের তালিকা আসে */
                try { await NP.signOut(); } catch(e){}
                const r = await NP.signInWithGoogle({ skipNativeAuth: true });
                const tok = r && r.credential && r.credential.idToken;
                if (!tok){ const er = new Error('Google টোকেন পাওয়া যায়নি'); er.code = 'auth/internal-error'; throw er; }
                await FB.auth.signInWithCredential(firebase.auth.GoogleAuthProvider.credential(tok));
                return this.whenReady();
            }
            const prov = new firebase.auth.GoogleAuthProvider();
            prov.setCustomParameters(Object.assign({ prompt: 'select_account' }, opts.hint ? { login_hint: opts.hint } : {}));   /* সবসময় অ্যাকাউন্ট বাছার তালিকা */
            try { await FB.auth.signInWithPopup(prov); }
            catch(e){
                if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment'){ await FB.auth.signInWithRedirect(prov); return; }
                throw e;
            }
            return this.whenReady();
        },
        async facebook(){
            const prov = new firebase.auth.FacebookAuthProvider();
            try { await FB.auth.signInWithPopup(prov); }
            catch(e){
                if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment'){ await FB.auth.signInWithRedirect(prov); return; }
                throw e;
            }
            return this.whenReady();
        },
        async guest(){ await FB.auth.signInAnonymously(); return this.whenReady(); },
        /* Email + Password: আগে লগইন, না থাকলে নতুন অ্যাকাউন্ট */
        async email(em, pw){
            try { await FB.auth.signInWithEmailAndPassword(em, pw); }
            catch(e){
                if (['auth/user-not-found', 'auth/invalid-credential', 'auth/invalid-login-credentials'].indexOf(e.code) < 0) throw e;
                try { await FB.auth.createUserWithEmailAndPassword(em, pw); }
                catch(e2){ if (e2.code === 'auth/email-already-in-use'){ const er = new Error('ভুল পাসওয়ার্ড'); er.code = 'auth/wrong-password'; throw er; } throw e2; }
            }
            return this.whenReady();
        },
        /* Phone OTP: ১) phoneStart  ২) phoneConfirm */
        async phoneStart(e164, containerId){
            if (this._verifier){ try { this._verifier.clear(); } catch(e){} }
            this._verifier = new firebase.auth.RecaptchaVerifier(containerId, { size: 'invisible' });
            this._confirm = await FB.auth.signInWithPhoneNumber(e164, this._verifier);
            return true;
        },
        async phoneConfirm(code){
            if (!this._confirm) throw new Error('আগে কোড পাঠান');
            await this._confirm.confirm(code);
            return this.whenReady();
        },
        async signOut(silent){
            try { const u = FB.auth.currentUser; if (u) await FB.rtdb.ref(LIVE + '/presence/' + u.uid).update({ online: false, lastSeen: FB.RTS() }); } catch(e){}
            S.stop(); dropUser();
            await FB.auth.signOut();
            /* APK: ফোনের নেটিভ Google লগইনও মুছি — নইলে আবার Google চাপলে আগের আইডিতে নিজে ঢুকে যায় */
            try { const C = window.Capacitor || (function(){ try { return window.top.Capacitor; } catch(e){ return null; } })(), NP = C && C.Plugins && C.Plugins.FirebaseAuthentication; if (C && C.isNativePlatform && C.isNativePlatform() && NP) await NP.signOut(); } catch(e){}
            if (!silent) location.href = LOGIN_URL;
        }
    };

    /* ═══ একাধিক অ্যাকাউন্ট (সর্বোচ্চ ৫টা) — Google-এ আবার লগইন ছাড়া বদলানো ═══
       Firebase নিজের লগইন-রেকর্ড ফোনের IndexedDB-তে রাখে (তাতে refresh token থাকে)। প্রতিটা অ্যাকাউন্টের সেই রেকর্ড এখানে
       আলাদা করে রাখা হয়; বদলানোর সময় ওই রেকর্ড ফিরিয়ে অ্যাপ রিলোড হয় — Firebase নিজে ঠিক ইউজারে ঢুকে যায়। */
    const accList = () => { try { return JSON.parse(localStorage.getItem(ACC_KEY) || '[]') || []; } catch(e){ return []; } };
    const accSave = a => { try { localStorage.setItem(ACC_KEY, JSON.stringify(a)); } catch(e){} };
    const idbRec = () => new Promise(res => {
        try {
            const rq = indexedDB.open('firebaseLocalStorageDb');
            rq.onupgradeneeded = e => { try { e.target.transaction.abort(); } catch(x){} };   /* ডেটাবেস না থাকলে বানিয়ো না (Firebase-এর কাঠামো নষ্ট হবে) */
            rq.onerror = () => res(null);
            rq.onsuccess = () => {
                const d = rq.result;
                if (!d.objectStoreNames.contains('firebaseLocalStorage')){ d.close(); return res(null); }
                res(d);
            };
        } catch(e){ res(null); }
    });
    async function readAuthRec(uid){
        const d = await idbRec();
        if (d){
            const r = await new Promise(res => {
                try {
                    const q = d.transaction('firebaseLocalStorage').objectStore('firebaseLocalStorage').getAll();
                    q.onsuccess = () => res((q.result || []).find(x => x && /^firebase:authUser:/.test(x.fbase_key || '') && x.value && x.value.uid === uid) || null);
                    q.onerror = () => res(null);
                } catch(e){ res(null); }
            });
            d.close(); if (r) return r;
        }
        try {   /* পুরোনো ফোনে localStorage-এ থাকলে */
            for (let i = 0; i < localStorage.length; i++){
                const k = localStorage.key(i);
                if (/^firebase:authUser:/.test(k)){ const v = JSON.parse(localStorage.getItem(k)); if (v && v.uid === uid) return { fbase_key: k, value: v, ls: 1 }; }
            }
        } catch(e){}
        return null;
    }
    async function writeAuthRec(r){
        if (r.ls){ localStorage.setItem(r.fbase_key, JSON.stringify(r.value)); return true; }
        const d = await idbRec(); if (!d) return false;
        const ok = await new Promise(res => {
            try {
                const tx = d.transaction('firebaseLocalStorage', 'readwrite');
                tx.objectStore('firebaseLocalStorage').put({ fbase_key: r.fbase_key, value: r.value });
                tx.oncomplete = () => res(true); tx.onerror = () => res(false); tx.onabort = () => res(false);
            } catch(e){ res(false); }
        });
        d.close(); return ok;
    }
    /* এখনকার অ্যাকাউন্টের Firebase লগইন-রেকর্ড তালিকার এন্ট্রিতে জমানো (এন্ট্রি আগে writeSession বানায়) */
    async function snapAccount(){
        const u = FB && FB.auth.currentUser; if (!u || u.isAnonymous) return false;
        const rec = await readAuthRec(u.uid); if (!rec) return false;
        const list = accList(), i = list.findIndex(a => a.uid === u.uid); if (i < 0) return false;
        list[i] = Object.assign({}, list[i], { fb: rec }); accSave(list); return true;
    }
    /* অন্য অ্যাকাউন্টে যাওয়া: তার রেকর্ড বসিয়ে অ্যাপ রিলোড। সফল না হলে false (তখন Google-এ লগইন লাগবে) */
    async function switchAccount(uid){
        const a = accList().find(x => x.uid === uid); if (!a || !a.fb) return false;
        try { const cu = FB.auth.currentUser; if (cu) await Promise.race([FB.rtdb.ref(LIVE + '/presence/' + cu.uid).update({ online: false, lastSeen: FB.RTS() }), new Promise(r => setTimeout(r, 1200))]); } catch(e){}
        await snapAccount().catch(() => {});                 /* বর্তমানটার সতেজ রেকর্ড রাখা */
        if (!(await writeAuthRec(a.fb))) return false;
        try { localStorage.removeItem('moi_user'); } catch(e){}
        setTimeout(() => { try { (window.top || window).location.reload(); } catch(e){ location.reload(); } }, 120);
        return true;
    }
    MOIAuth.snapAccount = snapAccount; MOIAuth.switchAccount = switchAccount;
    window.MOIAuth = MOIAuth;
    window.MOIReady = first;

    if (FB){
        FB.auth.onAuthStateChanged(u => { bootstrap(u).catch(err => { console.error('[auth] bootstrap', err); resolveFirst(null); }); });
    } else resolveFirst(null);
})();
