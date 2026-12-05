/* shared/ui/loading.js — "লোড হচ্ছে" ঘুরন্ত চাকা (ডাটাবেস থেকে ডাটা আসতে সময় লাগলে দেখায়)
   ব্যবহার:  el.innerHTML = MOILoad.html();      ← চাকা বসায়
            MOILoad.html('ছোট লেখা')            ← লেখাসহ
   ডাটা এলে নিজের জায়গার লেখা বদলে দিলেই চাকা চলে যায়। CSS নিজে থেকেই বসে (আলাদা ফাইল লাগে না)। */
(function(){
    'use strict';
    if (!document.getElementById('moiLoadCss')) {
        var st = document.createElement('style'); st.id = 'moiLoadCss';
        st.textContent = '.moi-load{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:46px 0;color:inherit;opacity:.8;font:600 13px sans-serif}' +
            '.moi-load i{width:34px;height:34px;border-radius:50%;border:3.5px solid rgba(160,160,160,.35);border-top-color:#22c9a0;animation:moiSpin .7s linear infinite}' +
            '@keyframes moiSpin{to{transform:rotate(360deg)}}';
        (document.head || document.documentElement).appendChild(st);
    }
    window.MOILoad = { html: function(t){ return '<div class="moi-load"><i></i>' + (t ? '<span>' + String(t).replace(/[<>&]/g, '') + '</span>' : '') + '</div>'; } };
})();
