/* shell-fb.js — খোলের নিজস্ব হালকা Firebase (শুধু Auth + Realtime DB): কলের সিগন্যাল সব পেজের ওপরে চালু রাখার জন্য।
   ৩টা লাইব্রেরি দেরি করে (হোম পেজ আগে দেখানোর পর) লোড হয়। */
(function(){
    'use strict';
    var V = '10.14.1', B = 'https://www.gstatic.com/firebasejs/' + V + '/';
    var CFG = {
        apiKey: 'AIzaSyDtxLOf-428YB0wD7sMs5IJSNg2HuylJic', authDomain: 'moi-app-810b0.firebaseapp.com', projectId: 'moi-app-810b0',
        storageBucket: 'moi-app-810b0.firebasestorage.app', messagingSenderId: '320183247364', appId: '1:320183247364:web:978057743619216ccd0b51',
        databaseURL: 'https://moi-app-810b0-default-rtdb.asia-southeast1.firebasedatabase.app'
    };
    function load(src){ return new Promise(function(res, rej){ var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function(){ rej(new Error('load ' + src)); }; document.head.appendChild(s); }); }
    var ready = null;
    window.MOIShellFB = function(){
        if (ready) return ready;
        ready = (async function(){
            if (window.MOIFB && window.MOIFB.rtdb) return window.MOIFB;            /* টেস্ট/আগে থেকে থাকলে */
            await load(B + 'firebase-app-compat.js');
            await Promise.all([load(B + 'firebase-auth-compat.js'), load(B + 'firebase-database-compat.js')]);
            var app = firebase.apps.length ? firebase.app() : firebase.initializeApp(CFG);
            window.MOIFB = { app: app, auth: firebase.auth(), rtdb: firebase.database(), LIVE: 'moi-live', RTS: function(){ return firebase.database.ServerValue.TIMESTAMP; } };
            return window.MOIFB;
        })();
        ready.catch(function(){ ready = null; });
        return ready;
    };
})();
