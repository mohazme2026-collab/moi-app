/* shell.js — অ্যাপের "খোল": সব পেজ ভেতরের iframe-এ চলে, রুম আলাদা iframe-এ।
   ফলে অন্য পেজে গেলেও রুম (সিট + ভয়েস) বন্ধ হয় না; ভাসমান লোগো চাপলেই একই সিটে ফেরা যায়।
   Back বাটনও এখানে একজায়গা থেকে সামলানো হয়। */
(function(){
    'use strict';
    var $ = function(id){ return document.getElementById(id); };
    var appF = $('app'), roomF = $('room');
    var HOME = 'home/index.html';
    var curRoom = null, roomVisible = false, stack = [];
    try { MOIMin.clear(); } catch(e){}            /* নতুন সেশনে আগের ভাসমান লোগো থাকবে না */

    /* ── অ্যাপ খোলা থাকলে স্ক্রিন বন্ধ হবে না (ফোনের নেটিভ প্লাগইন, না থাকলে ব্রাউজারের Wake Lock) ── */
    (function keepAwake(){
        var lock = null;
        function native(){ try { var C = window.Capacitor || {}, P = C.Plugins || {}; return P.AudioRoute || (C.registerPlugin ? C.registerPlugin('AudioRoute') : null); } catch(e){ return null; } }
        async function on(){
            try { var k = native(); if (k && k.keepScreenOn){ await k.keepScreenOn(); return; } } catch(e){}
            try { if (navigator.wakeLock && !lock){ lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', function(){ lock = null; }); } } catch(e){}
        }
        on(); setTimeout(on, 1500); setTimeout(on, 5000);
        document.addEventListener('visibilitychange', function(){ if (!document.hidden) on(); });
        document.addEventListener('pointerdown', function(){ if (!lock && !native()) on(); }, true);
    })();

    function win(f){ try { return f.contentWindow; } catch(e){ return null; } }
    function path(w){ try { return w.location.pathname; } catch(e){ return ''; } }
    function backnavSrc(){ return new URL('shared/ui/backnav.js', location.href).href; }

    /* ── পেজ লোড হলে: লগইন/স্প্ল্যাশ হলে বাইরে বের করা, Back-সাহায্যকারী ঢোকানো, স্ট্যাক রাখা ── */
    function inject(w){
        try {
            if (w.MOIBack) return;
            var d = w.document, s = d.createElement('script'); s.src = backnavSrc(); (d.head || d.documentElement).appendChild(s);
        } catch(e){}
    }
    appF.addEventListener('load', function(){
        var w = win(appF); if (!w) return;
        var p = path(w), href = ''; try { href = w.location.href; } catch(e){}
        if (/\/(login|splash)\//.test(p)){ location.replace(href); return; }         /* লগইন সবসময় উপরের স্তরে (নেটিভ Google লগইনের জন্য) */
        if (/\/room\/index\.html$/.test(p)){                                          /* কোনো পেজ সরাসরি রুমের লিংকে গেলেও রুম আলাদা ফ্রেমে খুলবে */
            var rid = ''; try { rid = new URLSearchParams(w.location.search).get('room') || ''; } catch(e){}
            try { w.history.back(); } catch(e){}
            if (rid) openRoom(rid);
            return;
        }
        inject(w);
        if (stack.length >= 2 && stack[stack.length - 2] === href) stack.pop();
        else if (stack[stack.length - 1] !== href) stack.push(href);
    });
    roomF.addEventListener('load', function(){ var w = win(roomF); if (w && roomF.src && roomF.getAttribute('src') !== 'about:blank') inject(w); });

    /* ── রুম ── */
    function setShow(on){
        roomVisible = !!on; roomF.classList.toggle('show', roomVisible);
        try { var w = win(roomF); if (w && w.dispatchEvent) w.dispatchEvent(new Event(on ? 'moi:room-visible' : 'moi:room-hidden')); } catch(e){}
    }
    function openRoom(id){
        id = String(id || ''); if (!id) return;
        if (curRoom === id && roomF.getAttribute('src')){ showRoom(); return; }
        if (curRoom && curRoom !== id) closeRoom(true);         /* আরেক রুমে ঢুকলে আগেরটা থেকে বের */
        curRoom = id;
        roomF.setAttribute('src', 'room/index.html?room=' + encodeURIComponent(id));
        try { MOIMin.clear(); } catch(e){}
        setShow(true);
    }
    function showRoom(){
        if (!curRoom) return;
        try { MOIMin.clear(); } catch(e){}
        setShow(true);
    }
    /* ছোট করা: রুম চলতে থাকে, ভাসমান লোগো দেখা যায় */
    function minimize(){
        if (!curRoom) return;
        var w = win(roomF), name = '', logo = '';
        try { var ri = w.MOIRoomInfo ? w.MOIRoomInfo() : {}; name = ri.name || ''; logo = ri.logo || ''; } catch(e){}
        try { MOIMin.set({ id: curRoom, name: name, logo: logo }); MOIMin.show(); } catch(e){}
        setShow(false);
    }
    /* সত্যিকারের ছেড়ে যাওয়া: সিট/উপস্থিতি মুছে রুম বন্ধ */
    function closeRoom(silent){
        var w = win(roomF);
        try { if (w && w.MOILeave) w.MOILeave(); } catch(e){}
        try { if (w && w.MOIVoiceLeave) w.MOIVoiceLeave(); } catch(e){}
        curRoom = null; setShow(false);
        roomF.removeAttribute('src');
        try { roomF.contentWindow.location.replace('about:blank'); } catch(e){}
        try { MOIMin.clear(); } catch(e){}
    }

    /* ── Back বাটন ── */
    function exitDlg(on){ $('exitDlg').classList.toggle('show', !!on); }
    function exitApp(){
        var C = window.Capacitor, A = C && C.Plugins && C.Plugins.App;
        try { if (A && A.exitApp){ A.exitApp(); return; } } catch(e){}
        try { if (navigator.app && navigator.app.exitApp){ navigator.app.exitApp(); return; } } catch(e){}
        try { window.close(); } catch(e){}
    }
    $('exNo').onclick = function(){ exitDlg(false); };
    $('exYes').onclick = function(){ exitDlg(false); exitApp(); };
    $('exitDlg').addEventListener('click', function(e){ if (e.target === $('exitDlg')) exitDlg(false); });

    /* ইনকামিং কল এলে রুম ঢাকা থাকলে কল-পর্দা ওপরেই আসে (z-index বেশি), তাই আলাদা কিছু লাগে না */
    function showCallOver(){}

    function back(){
        if (window.MOICall && MOICall.active){ var cs = MOICall.state; if (cs && cs.status === 'active'){ var u = document.getElementById('callUi'); if (u && u.classList.contains('show')){ var m = document.getElementById('cuMini'); if (m) m.click(); return; } } else if (cs){ return; } }
        if ($('exitDlg').classList.contains('show')){ exitDlg(false); return; }
        if (roomVisible){
            var rw = win(roomF);
            try { if (rw && rw.MOIBackRoom && rw.MOIBackRoom()) return; } catch(e){}
            minimize(); return;                                       /* রুম থেকে Back = ছোট করা (অ্যাপ বন্ধ নয়) */
        }
        var w = win(appF);
        try { if (w && w.MOIBack && w.MOIBack()) return; } catch(e){}
        var st = null; try { st = w.history.state; } catch(e){}
        if (st && typeof st === 'object' && Object.keys(st).length){ try { w.history.back(); return; } catch(e){} }
        if (stack.length > 1){ try { w.history.back(); return; } catch(e){} }
        exitDlg(true);                                                /* হোম পেজ: "বের হবেন?" */
    }

    function hookNative(tries){
        var C = window.Capacitor, A = C && C.Plugins && C.Plugins.App;
        if (A && A.addListener){ try { A.addListener('backButton', function(){ back(); }); return; } catch(e){} }
        if (tries < 20) setTimeout(function(){ hookNative(tries + 1); }, 250);
    }
    hookNative(0);

    window.MOIShell = { showCallOver: showCallOver, openRoom: openRoom, showRoom: showRoom, minimize: minimize, closeRoom: closeRoom, back: back,
        get roomId(){ return curRoom; }, get roomVisible(){ return roomVisible; } };
})();
