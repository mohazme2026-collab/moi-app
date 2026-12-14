/* shared/ui/prewarm.js — পরের পেজগুলো আগে থেকে (ফাঁকা সময়ে) ক্যাশে এনে রাখে, ফলে ট্যাপ করলে পেজ সাথে সাথে খোলে।
   ব্যবহার: <script src="…/shared/ui/prewarm.js" data-warm="../room/index.html,../chat/index.html" defer></script>
   • শুধু HTML + তার JS/CSS (ছবি নয়), সার্ভিস ওয়ার্কার নিজে থেকেই ক্যাশে রাখে (sw.js)।
   • ধীর নেট (2G) বা ডাটা-সেভার চালু থাকলে কিছুই করে না; একসাথে ২টার বেশি ডাউনলোড নয়; ২.৫ সেকেন্ড পরে ফাঁকা সময়ে শুরু।
   • ওয়ালেট/ডায়মন্ডের ডাটা এখানে আসে না — শুধু অ্যাপের কোড। */
(function(){
    'use strict';
    try {
        var me = document.currentScript; if (!me) return;
        var list = (me.getAttribute('data-warm') || '').split(',').map(function(s){ return s.trim(); }).filter(Boolean);
        if (!list.length || !window.fetch) return;
        var c = navigator.connection || {};
        if (c.saveData || /(^|-)2g$/.test(c.effectiveType || '')) return;
        var flag = 'moi_warm_' + location.pathname; try { if (sessionStorage.getItem(flag)) return; sessionStorage.setItem(flag, '1'); } catch(e){}
        var base = location.href, seen = {}, queue = [], active = 0, total = 0, MAX = 60;
        function abs(u, from){ try { return new URL(u, from).href; } catch(e){ return null; } }
        function enqueue(u){ if (!u || seen[u] || total >= MAX) return; if (u.indexOf(location.origin) !== 0) return; if (!/\.(html|js|css)(\?|$)/i.test(u)) return; seen[u] = 1; total++; queue.push(u); pump(); }
        function done(){ active--; pump(); }
        function pump(){
            while (active < 2 && queue.length){
                var u = queue.shift(); active++;
                fetch(u, { priority: 'low' }).then(function(r){ return r.ok && /\.html(\?|$)/i.test(r.url) ? r.text().then(function(t){ scan(t, r.url); }) : null; }).catch(function(){}).then(done);
            }
        }
        function scan(html, from){
            var re = /(?:src|href)=["']([^"'#]+)["']/g, m;
            while ((m = re.exec(html))){ var u = abs(m[1], from); if (u && /\.(js|css)(\?|$)/i.test(u)) enqueue(u); }
        }
        function start(){ list.forEach(function(p){ enqueue(abs(p, base)); }); }
        var go = function(){ if (window.requestIdleCallback) requestIdleCallback(start, { timeout: 4000 }); else start(); };
        setTimeout(go, 2500);
    } catch(e){}
})();
