/* shell-call.js — ১-টু-১ ভয়েস কল (অ্যাপ খোলা থাকলে)। খোলের ওপরে চলে, তাই যেকোনো পেজ বা রুমের ওপর ফুল-স্ক্রিন কল আসে।
   সিগন্যাল: Realtime DB  moi-live/calls/<id>  এবং  moi-live/incomingCall/<গ্রহীতার uid>
   ভয়েস: LiveKit (রুম "moi-call-<id>"), টোকেন Cloudflare Worker থেকে — Worker কলটি সত্যিই এই দুজনের কিনা যাচাই করে। */
(function(){
    'use strict';
    var WORKER = 'https://moi-api.mohazme2026.workers.dev';
    var RING_MS = 45000;
    var $ = function(id){ return document.getElementById(id); };
    var FB = null, myUid = '', cur = null, ringTimer = null, tickTimer = null, lk = null, lkRoom = null, ringer = null, offs = [];

    function css(){
        if ($('callCss')) return;
        var s = document.createElement('style'); s.id = 'callCss';
        s.textContent =
'#callUi{position:fixed;inset:0;z-index:100000;display:none;flex-direction:column;align-items:center;justify-content:space-between;padding:calc(60px + env(safe-area-inset-top,0px)) 24px calc(56px + env(safe-area-inset-bottom,0px));background:radial-gradient(circle at 50% 22%,#3b2a7a 0%,#1a1236 55%,#0b0620 100%);color:#fff;font-family:system-ui,-apple-system,"Noto Sans Bengali",sans-serif;text-align:center}' +
'#callUi.show{display:flex}' +
'#callUi .who{display:flex;flex-direction:column;align-items:center;gap:10px}' +
'#callUi .av{position:relative;width:132px;height:132px}#callUi .av img{width:100%;height:100%;border-radius:50%;object-fit:cover;border:3px solid rgba(255,255,255,.35);background:#2d2650}' +
'#callUi.ring .av::before,#callUi.ring .av::after{content:"";position:absolute;inset:-10px;border-radius:50%;border:2px solid rgba(255,207,90,.6);animation:cuPulse 1.6s ease-out infinite}#callUi.ring .av::after{animation-delay:.8s}' +
'@keyframes cuPulse{0%{transform:scale(.9);opacity:.9}100%{transform:scale(1.45);opacity:0}}' +
'#callUi .nm{font-size:24px;font-weight:800}#callUi .st{font-size:15px;opacity:.8}' +
'#callUi .acts{display:flex;gap:28px;align-items:center;justify-content:center}' +
'#callUi .cb{width:66px;height:66px;border-radius:50%;border:0;color:#fff;font-size:24px;display:flex;align-items:center;justify-content:center;cursor:pointer;background:rgba(255,255,255,.14)}' +
'#callUi .cb.on{background:#fff;color:#1a1236}#callUi .cb.red{background:#ef4444}#callUi .cb.green{background:#22c55e}' +
'#callUi .cl{font-size:12px;opacity:.75;margin-top:6px;display:block}' +
'#callUi .col{display:flex;flex-direction:column;align-items:center}' +
'#callUi .mini{position:absolute;top:calc(14px + env(safe-area-inset-top,0px));left:16px;width:40px;height:40px;font-size:18px}' +
'#callBar{position:fixed;left:0;right:0;top:0;z-index:100000;display:none;padding:calc(8px + env(safe-area-inset-top,0px)) 14px 8px;background:#16a34a;color:#fff;font:700 14px system-ui,-apple-system,"Noto Sans Bengali",sans-serif;text-align:center;cursor:pointer}' +
'#callBar.show{display:block}';
        document.head.appendChild(s);
    }
    function ui(){
        css(); if ($('callUi')) return;
        var d = document.createElement('div'); d.id = 'callUi';
        d.innerHTML = '<button class="cb mini" id="cuMini" aria-label="ছোট করুন">⌄</button>' +
            '<div class="who"><div class="av"><img id="cuImg" alt=""></div><div class="nm" id="cuNm">—</div><div class="st" id="cuSt">—</div></div>' +
            '<div class="acts" id="cuActs"></div>';
        document.body.appendChild(d);
        var b = document.createElement('div'); b.id = 'callBar'; b.innerHTML = '📞 কল চলছে — ফিরতে চাপুন · <span id="cbT">0:00</span>'; document.body.appendChild(b);
        b.onclick = function(){ $('callBar').classList.remove('show'); $('callUi').classList.add('show'); };
        $('cuMini').onclick = function(){ if (cur && cur.status === 'active'){ $('callUi').classList.remove('show'); $('callBar').classList.add('show'); } };
    }
    function btn(cls, icon, label, id){ return '<div class="col"><button class="cb ' + cls + '" id="' + id + '">' + icon + '</button><span class="cl">' + label + '</span></div>'; }
    function paint(){
        ui(); if (!cur) return;
        var u = $('callUi'); u.classList.add('show'); u.classList.toggle('ring', cur.status === 'ringing');
        $('cuImg').src = cur.peer.photo || ''; $('cuNm').textContent = cur.peer.name || 'User';
        var a = $('cuActs'); $('cuMini').style.display = cur.status === 'active' ? '' : 'none';
        if (cur.status === 'ringing' && cur.role === 'callee'){
            $('cuSt').textContent = 'ইনকামিং ভয়েস কল…';
            a.innerHTML = btn('red', '✕', 'বাতিল', 'cuNo') + btn('green', '✓', 'ধরুন', 'cuYes');
            $('cuNo').onclick = function(){ decline(); }; $('cuYes').onclick = function(){ accept(); };
        } else if (cur.status === 'ringing'){
            $('cuSt').textContent = 'কল করা হচ্ছে…';
            a.innerHTML = btn('red', '✕', 'কাটুন', 'cuEnd'); $('cuEnd').onclick = function(){ hangup(); };
        } else if (cur.status === 'active'){
            a.innerHTML = btn(cur.muted ? 'on' : '', cur.muted ? '🔇' : '🎙️', cur.muted ? 'আনমিউট' : 'মিউট', 'cuMute') +
                btn(cur.speaker ? 'on' : '', cur.speaker ? '🔊' : (cur.bt ? '🎧' : '📞'), cur.speaker ? 'স্পিকার' : (cur.bt ? 'ব্লুটুথ' : 'এয়ারফোন'), 'cuSpk') + btn('red', '✕', 'কাটুন', 'cuEnd');
            $('cuMute').onclick = function(){ toggleMute(); }; $('cuSpk').onclick = function(){ toggleSpeaker(); }; $('cuEnd').onclick = function(){ hangup(); };
            tick();
        } else { $('cuSt').textContent = cur.note || 'কল শেষ'; a.innerHTML = ''; }
    }
    function fmt(s){ return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
    function tick(){
        clearInterval(tickTimer);
        var f = function(){ if (!cur || cur.status !== 'active') return; var t = fmt(Math.floor((Date.now() - (cur.startedAt || Date.now())) / 1000)); if ($('cuSt')) $('cuSt').textContent = 'সংযুক্ত · ' + t; if ($('cbT')) $('cbT').textContent = t; };
        f(); tickTimer = setInterval(f, 1000);
    }

    /* ── রিংটোন (ফাইল ছাড়াই, WebAudio) ── */
    function startRing(incoming){
        stopRing();
        try {
            var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
            var ctx = new AC(), on = true;
            var beep = function(){
                if (!on) return;
                var t = ctx.currentTime;
                [[incoming ? 880 : 440, 0], [incoming ? 660 : 480, 0.18]].forEach(function(p){
                    var o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = p[0]; o.type = 'sine';
                    g.gain.setValueAtTime(0, t + p[1]); g.gain.linearRampToValueAtTime(incoming ? .35 : .15, t + p[1] + .02); g.gain.linearRampToValueAtTime(0, t + p[1] + .16);
                    o.connect(g); g.connect(ctx.destination); o.start(t + p[1]); o.stop(t + p[1] + .2);
                });
                if (incoming && navigator.vibrate) navigator.vibrate([300, 150, 300]);
            };
            beep(); var iv = setInterval(beep, 1800);
            ringer = { stop: function(){ on = false; clearInterval(iv); try { ctx.close(); } catch(e){} } };
        } catch(e){}
    }
    function stopRing(){ if (ringer){ ringer.stop(); ringer = null; } try { navigator.vibrate && navigator.vibrate(0); } catch(e){} }

    /* ── সিগন্যাল ── */
    function ref(p){ return FB.rtdb.ref(FB.LIVE + '/' + p); }
    function detach(){ offs.forEach(function(f){ try { f(); } catch(e){} }); offs = []; }
    function watchCall(id){
        var r = ref('calls/' + id), cb = function(s){
            var v = s.val(); if (!cur || cur.id !== id) return;
            if (!v){ if (cur.status !== 'ended') finish('কল শেষ'); return; }
            if (v.status === 'active' && cur.status !== 'active'){ cur.status = 'active'; cur.startedAt = Date.now(); stopRing(); clearTimeout(ringTimer); paint(); connectVoice(); }
            else if (v.status === 'declined'){ finish(cur.role === 'caller' ? 'কল ধরেননি' : 'কল শেষ'); }
            else if (v.status === 'busy'){ finish('ব্যস্ত আছেন'); }
            else if (v.status === 'missed'){ finish('মিসড কল'); }
            else if (v.status === 'ended'){ finish('কল শেষ'); }
        };
        r.on('value', cb); offs.push(function(){ r.off('value', cb); });
    }
    function finish(note){
        if (!cur) return;
        clearTimeout(ringTimer); clearInterval(tickTimer); stopRing();
        var id = cur.id, role = cur.role, peer = cur.peer;
        disconnectVoice(); detach();
        cur.status = 'ended'; cur.note = note; paint();
        $('callBar').classList.remove('show');
        setTimeout(function(){ if (cur && cur.id === id){ cur = null; var u = $('callUi'); if (u) u.classList.remove('show'); } }, 1400);
        if (role === 'caller'){ setTimeout(function(){ try { ref('calls/' + id).remove(); ref('incomingCall/' + peer.uid).remove(); } catch(e){} }, 3000); }
    }
    async function ensure(){
        if (FB) return FB;
        FB = await window.MOIShellFB();
        var u = FB.auth.currentUser;
        if (!u){ await new Promise(function(res){ var off = FB.auth.onAuthStateChanged(function(x){ if (x){ try { off(); } catch(e){} res(); } }); setTimeout(res, 8000); }); u = FB.auth.currentUser; }
        myUid = u ? u.uid : '';
        return FB;
    }

    /* ── ফোন করা ── */
    async function start(peerUid, name, photo, myName, myPhoto){
        try { await ensure(); } catch(e){ return { ok: false, why: 'নেটওয়ার্ক সমস্যা, আবার চেষ্টা করুন' }; }
        if (!myUid) return { ok: false, why: 'লগইন করা নেই' };
        if (cur) return { ok: false, why: 'আপনি আগে থেকেই একটি কলে আছেন' };
        if (peerUid === myUid) return { ok: false, why: 'নিজেকে কল করা যায় না' };
        var id = 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
        cur = { id: id, role: 'caller', peer: { uid: peerUid, name: name || 'User', photo: photo || '' }, status: 'ringing' };
        var now = Date.now();
        var meta = { id: id, from: myUid, fromName: myName || '', fromPhoto: myPhoto || '', to: peerUid, status: 'ringing', ts: now };
        try {
            await ref('calls/' + id).set(meta);
            await ref('incomingCall/' + peerUid).set({ id: id, from: myUid, fromName: myName || '', fromPhoto: myPhoto || '', ts: now });
            ref('calls/' + id + '/status').onDisconnect().set('ended');
        } catch(e){ cur = null; return { ok: false, why: 'কল শুরু করা যায়নি' }; }
        try { if (window.MOIPush) window.MOIPush.send(peerUid, { kind: 'call', title: (myName || 'MOI') + ' কল করছেন', body: '📞 ইনকামিং কল — ধরতে ট্যাপ করুন', data: { callId: id } }); } catch(e){}
        startRing(false); paint(); watchCall(id);
        ringTimer = setTimeout(function(){ if (cur && cur.id === id && cur.status === 'ringing'){ ref('calls/' + id + '/status').set('missed'); ref('incomingCall/' + peerUid).remove(); } }, RING_MS);
        return { ok: true, id: id };
    }

    /* ── ইনকামিং (সবসময় শোনা) ── */
    async function listenIncoming(){
        try { await ensure(); } catch(e){ setTimeout(listenIncoming, 15000); return; }
        if (!myUid){ setTimeout(listenIncoming, 5000); return; }
        ref('incomingCall/' + myUid).on('value', function(s){
            var v = s.val(); if (!v || !v.id) return;
            if (Date.now() - (v.ts || 0) > RING_MS + 5000){ ref('incomingCall/' + myUid).remove(); return; }
            try { var mm = JSON.parse(localStorage.getItem('moi_muted_' + myUid) || '{}'); if (mm[v.from]) return; } catch(e){}   /* মূক করা ব্যক্তির কলে রিং বা স্ক্রিন আসে না */
            if (cur){ if (cur.id !== v.id){ ref('calls/' + v.id + '/status').set('busy'); ref('incomingCall/' + myUid).remove(); } return; }
            cur = { id: v.id, role: 'callee', peer: { uid: v.from, name: v.fromName || 'User', photo: v.fromPhoto || '' }, status: 'ringing' };
            try { if (window.MOIShell) MOIShell.showCallOver(); } catch(e){}
            startRing(true); paint(); watchCall(v.id);
            ringTimer = setTimeout(function(){ if (cur && cur.id === v.id && cur.status === 'ringing') finish('মিসড কল'); }, RING_MS);
        });
    }
    function accept(){
        if (!cur || cur.role !== 'callee') return;
        stopRing();
        ref('calls/' + cur.id + '/status').set('active'); ref('incomingCall/' + myUid).remove();
        ref('calls/' + cur.id + '/status').onDisconnect().set('ended');
    }
    function decline(){ if (!cur) return; var id = cur.id; ref('calls/' + id + '/status').set('declined'); ref('incomingCall/' + myUid).remove(); finish('কল শেষ'); }
    function hangup(){
        if (!cur) return; var id = cur.id;
        if (cur.status === 'ringing' && cur.role === 'caller'){ ref('calls/' + id + '/status').set('ended'); ref('incomingCall/' + cur.peer.uid).remove(); }
        else ref('calls/' + id + '/status').set('ended');
        finish('কল শেষ');
    }

    /* ── ভয়েস (LiveKit) ── */
    function loadLK(){
        if (window.LivekitClient) return Promise.resolve(window.LivekitClient);
        return new Promise(function(res, rej){ var s = document.createElement('script'); s.src = 'vendor/livekit-client.umd.js'; s.onload = function(){ res(window.LivekitClient); }; s.onerror = function(){ rej(new Error('LK')); }; document.head.appendChild(s); });
    }
    async function connectVoice(){
        var id = cur && cur.id; if (!id) return;
        try {
            lk = await loadLK();
            var idt = await FB.auth.currentUser.getIdToken();
            var r = await fetch(WORKER + '/api/livekit-token', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + idt }, body: JSON.stringify({ callId: id, role: 'speaker' }) });
            if (!r.ok) throw new Error('token ' + r.status);
            var d = await r.json();
            var rm = new lk.Room({ audioCaptureDefaults: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
            rm.on(lk.RoomEvent.TrackSubscribed, function(t){ if (t.kind === 'audio'){ var el = t.attach(); el.style.display = 'none'; el.setAttribute('data-call', '1'); document.body.appendChild(el); } });
            rm.on(lk.RoomEvent.TrackUnsubscribed, function(t){ t.detach().forEach(function(e){ e.remove(); }); });
            rm.on(lk.RoomEvent.Disconnected, function(){ if (cur && cur.id === id && cur.status === 'active') hangup(); });
            await rm.connect(d.url, d.token);
            lkRoom = rm;
            try { await rm.startAudio(); } catch(e){}
            await rm.localParticipant.setMicrophoneEnabled(true);
            /* কল শুরুতে কানে লাগিয়ে কথা বলার মোড (ব্লুটুথ/হেডসেট থাকলে সেখানে); স্পিকার বাটনে লাউড */
            cur.speaker = false; routeAudio('start');
        } catch(e){
            console.warn('[MOI call] ভয়েস যুক্ত হয়নি', e);
            if (cur && cur.id === id){ cur.note = 'ভয়েস যুক্ত হয়নি — মাইকের অনুমতি/নেটওয়ার্ক দেখুন'; ref('calls/' + id + '/status').set('ended'); finish(cur.note); }
        }
    }
    /* ── অডিও আউটপুট: কান / লাউড / ব্লুটুথ (নেটিভ প্লাগইন AudioRoute; না থাকলে কিছু বদলায় না) ── */
    function AR(){ try { var C = window.Capacitor || (window.top && window.top.Capacitor) || {}; return (C.Plugins || {}).AudioRoute || (C.registerPlugin ? C.registerPlugin('AudioRoute') : null); } catch(e){ return null; } }
    function routeAudio(how){
        var p = AR(); if (!p || !cur) return;
        var call = how === 'start' ? p.start({ speaker: !!cur.speaker }) : p.setSpeaker({ speaker: !!cur.speaker });
        Promise.resolve(call).then(function(r){ if (cur){ cur.bt = !!(r && r.bluetooth); paint(); } }).catch(function(e){ console.warn('[MOI call] audio route', e); });
    }
    function toggleSpeaker(){
        if (!cur) return; cur.speaker = !cur.speaker;
        if (AR()) routeAudio('set'); else paint();
    }
    function disconnectVoice(){
        try { var p = AR(); if (p) p.stop(); } catch(e){}
        try { if (lkRoom) lkRoom.disconnect(); } catch(e){} lkRoom = null;
        [].forEach.call(document.querySelectorAll('audio[data-call]'), function(e){ e.remove(); });
    }
    function toggleMute(){
        if (!cur || !lkRoom) return; cur.muted = !cur.muted;
        try { lkRoom.localParticipant.setMicrophoneEnabled(!cur.muted); } catch(e){}
        paint();
    }

    window.MOICall = { start: start, accept: accept, decline: decline, hangup: hangup, get active(){ return !!cur; }, get state(){ return cur ? Object.assign({}, cur) : null; }, listen: listenIncoming };
    /* হোম পেজ আগে দেখানোর পর কল-শোনা চালু */
    setTimeout(listenIncoming, 2500);
})();
