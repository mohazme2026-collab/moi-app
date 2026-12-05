/* shared/core/gamelive.js — গেমগুলোর জন্য আসল (লাইভ) ডেটা: সবার বাজি ও আজকের র‍্যাংকিং। কোনো নকল ইউজার নেই। */
(function(){
    'use strict';
    function FB(){ return window.MOIFB; }
    function today(){ var d = new Date(Date.now()); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
    window.MOIGL = {
        /* একটা রাউন্ডের সব বাজি লাইভ শোনে। cb(map) — map: uid → {uid,name,photo,bets:{item:amount}} */
        watch: function(game, idx, cb){
            var ref;
            try { ref = FB().rtdb.ref(FB().LIVE + '/' + game + '/rounds/R' + idx + '/bets'); } catch(e){ return function(){}; }
            var fn = ref.on('value', function(s){ try { cb(s.val() || {}); } catch(e){ console.warn(e); } }, function(){});
            return function(){ try { ref.off('value', fn); } catch(e){} };
        },
        /* আজকের সেরা জয়ীরা (আসল)। cb([{uid,name,photo,p}]) */
        rank: function(game, cb){
            try {
                FB().rtdb.ref(FB().LIVE + '/' + game + '/dailyWins/' + today()).get().then(function(s){
                    var v = s.val() || {}, L = [];
                    Object.keys(v).forEach(function(k){ if (v[k] && v[k].amount > 0) L.push({ uid: k, name: v[k].name || 'User', photo: v[k].photo || '', p: v[k].amount }); });
                    L.sort(function(a, b){ return b.p - a.p; }); cb(L.slice(0, 10));
                }).catch(function(){ cb([]); });
            } catch(e){ cb([]); }
        },
        today: today
    };
})();
