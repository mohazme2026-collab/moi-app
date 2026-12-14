/* room/voice/voice.js — রুমে আসল ভয়েস (LiveKit) + কথা বলার আলো
   - রুমে ঢুকলে সার্ভার থেকে টোকেন নিয়ে LiveKit-এ যুক্ত হয়, সবাইকে শোনে
   - নিজের সিটে বসা + মাইক চালু (state.seats[..].mic) হলেই নিজের কণ্ঠ পাঠায়
   - যে কথা বলছে তার সিটে (.seat.speaking) আলোর রিং জ্বলে, কণ্ঠের জোর অনুযায়ী
   বাকি রুমের কোড (সিট, মাইক বাটন, মিউট) আগের মতোই থাকে — এই ফাইল শুধু তাদের সাথে জুড়ে বসে। */
(function(){
    'use strict';
    var WORKER = 'https://moi-api.mohazme2026.workers.dev';
    var LK = window.LivekitClient;
    if (!LK){ console.warn('[MOI voice] LiveKit লাইব্রেরি পাওয়া যায়নি — ভয়েস বন্ধ'); return; }

    var room = null, canSpeak = false, connecting = false, micBusy = false, deniedAt = 0, speaking = {};

    function me(){ return (typeof myProfile !== 'undefined' && myProfile) ? myProfile : null; }
    function rid(){ return (typeof ROOM_ID !== 'undefined' && ROOM_ID) ? String(ROOM_ID) : ''; }
    function seats(){ return (typeof state !== 'undefined' && state && state.seats) ? state.seats : []; }
    function mySeat(){ var m = me(), a = seats(); if (!m) return null; for (var i = 0; i < a.length; i++){ if (a[i] && a[i].uid === m.uid) return a[i]; } return null; }
    function toast(t, i){ try { if (window.MOI && MOI.toast) MOI.toast(t, i || '🎙️'); } catch(e){} }

    /* ── সার্ভার থেকে টোকেন নিয়ে যুক্ত হওয়া ── */
    async function connect(){
        if (room || connecting) return;
        var m = me(), id = rid();
        if (!m || !id || !window.MOIFB || !MOIFB.auth || !MOIFB.auth.currentUser) return;
        connecting = true;
        try {
            var idt = await MOIFB.auth.currentUser.getIdToken();
            var r = await fetch(WORKER + '/api/livekit-token', {
                method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + idt },
                body: JSON.stringify({ roomId: id, role: mySeat() ? 'speaker' : 'listener', name: m.name || '' })
            });
            if (!r.ok) throw new Error('token ' + r.status);
            var d = await r.json();
            var rm = new LK.Room({ dynacast: true, audioCaptureDefaults: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
            rm.on(LK.RoomEvent.TrackSubscribed, function(track){
                if (track.kind === 'audio'){ var el = track.attach(); el.style.display = 'none'; document.body.appendChild(el); }
            });
            rm.on(LK.RoomEvent.TrackUnsubscribed, function(track){ track.detach().forEach(function(e){ e.remove(); }); });
            rm.on(LK.RoomEvent.ActiveSpeakersChanged, function(list){
                speaking = {}; (list || []).forEach(function(p){ speaking[p.identity] = p; }); paint();
            });
            rm.on(LK.RoomEvent.Disconnected, function(){ room = null; speaking = {}; paint(); });
            await rm.connect(d.url, d.token);
            room = rm; canSpeak = !!d.speaker;
            try { await rm.startAudio(); } catch(e){}
            applyMic();
        } catch(e){ console.warn('[MOI voice] যুক্ত হওয়া যায়নি', e); }
        finally { connecting = false; }
    }

    /* ── নিজের মাইক: সিটে বসা ও মাইক চালু থাকলেই কণ্ঠ যাবে ── */
    async function applyMic(){
        if (!room || micBusy) return;
        var s = mySeat(), want = !!(s && s.mic), lp = room.localParticipant;
        if (s && !canSpeak){ try { room.disconnect(); } catch(e){} return; }   /* সিটে বসেছি কিন্তু টোকেনে কথা বলার অনুমতি ছিল না → সার্ভার যাচাই করে নতুন টোকেন নেবে */
        if (lp.isMicrophoneEnabled === want) return;
        if (want && Date.now() - deniedAt < 8000) return;   /* অনুমতি না পেলে বারবার চেষ্টা নয় */
        micBusy = true;
        try { await lp.setMicrophoneEnabled(want); }
        catch(e){ if (want){ deniedAt = Date.now(); toast('মাইকের অনুমতি দিন (ফোনের সেটিংস থেকে)'); } console.warn('[MOI voice] মাইক', e); }
        finally { micBusy = false; }
        var s2 = mySeat(); if (room && room.localParticipant.isMicrophoneEnabled !== !!(s2 && s2.mic)) applyMic();
    }

    function sync(){ if (!room) connect(); else applyMic(); }

    /* ── কথা বলার আলো ── */
    function esc(x){ return (window.CSS && CSS.escape) ? CSS.escape(x) : String(x).replace(/[^A-Za-z0-9_-]/g, ''); }
    function paint(){
        var all = document.querySelectorAll('.seat');
        for (var i = 0; i < all.length; i++){
            var el = all[i], uid = el.getAttribute('data-uid'), on = !!(uid && speaking[uid]);
            el.classList.toggle('speaking', on);
            var av = el.querySelector('.seat-avatar'); if (!av) continue;
            var g = av.querySelector('.vglow');
            if (on && !g){ g = document.createElement('i'); g.className = 'vglow'; av.appendChild(g); }
            else if (!on && g){ g.remove(); }
        }
    }
    setInterval(function(){          /* কণ্ঠের জোর অনুযায়ী আলোর তেজ */
        for (var uid in speaking){
            var g = document.querySelector('.seat[data-uid="' + esc(uid) + '"] .vglow');
            if (g) g.style.setProperty('--lvl', Math.min(1, (speaking[uid].audioLevel || 0) * 3).toFixed(2));
        }
    }, 100);

    /* ── বাকি রুমের কোডের সাথে জোড়া: সিট আঁকা ও মাইক বাটন বদলালেই আমরা জানব ── */
    function wrap(name, after){
        var f = window[name]; if (typeof f !== 'function') return;
        window[name] = function(){ var r = f.apply(this, arguments); try { after(); } catch(e){} return r; };
    }
    wrap('renderSeats', function(){ paint(); sync(); });
    wrap('updateMicButton', sync);
    setTimeout(sync, 400);
    setInterval(function(){ if (!room && !connecting) connect(); }, 2500);   /* প্রোফাইল পরে লোড হলেও যুক্ত হবে */

    function bye(){ try { if (room) room.disconnect(); } catch(e){} }
    window.addEventListener('pagehide', bye);
    window.addEventListener('beforeunload', bye);
    window.MOIVoiceLeave = bye;
    window.MOIVoice = { sync: sync, leave: bye, isConnected: function(){ return !!room; } };
})();
