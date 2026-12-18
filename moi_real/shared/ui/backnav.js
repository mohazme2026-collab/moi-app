/* shared/ui/backnav.js — Back বাটনের জন্য: খোলা পপআপ/শিট/মোডাল থাকলে সবচেয়ে ওপরেরটা বন্ধ করে (true ফেরত)।
   shell এটা প্রতিটি পেজে ঢুকিয়ে দেয়। কিছু বন্ধ না হলে false। */
(function(){
    if (window.MOIBack) return;
    var OPEN = ['active', 'show', 'on', 'open', 'is-open', 'visible', 'showing'];
    var CAND = '.modal-overlay,.overlay,[class*="overlay"],[class*="modal"],[class*="sheet"],[class*="popup"],[class*="dialog"],[class*="dlg"],[class*="panel"],[class*="drawer"],[class*="-ov"],[id$="Modal"],[id$="Sheet"],[id$="Overlay"],[id$="Panel"],[id$="Dlg"]';
    var KEEP = /(^|[\s_-])(seat|seats|toast|chat-msg|msg|bubble|tab|tabs|btn|nav|row|card)([\s_-]|$)/i;
    function isOpen(el){
        var has = false;
        for (var i = 0; i < OPEN.length; i++){ if (el.classList.contains(OPEN[i])){ has = true; break; } }
        if (!has) return false;
        var cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return false;
        var r = el.getBoundingClientRect();
        if (r.width < 40 || r.height < 40) return false;
        if (cs.position !== 'fixed' && cs.position !== 'absolute') return false;
        return true;
    }
    function z(el){ var n = parseInt(getComputedStyle(el).zIndex, 10); return isNaN(n) ? 0 : n; }
    function closeOne(el){
        /* ১) ভেতরে স্পষ্ট বন্ধ-বাটন থাকলে সেটা চাপ */
        var btn = el.querySelector('[data-close],[data-act="close"],.close,.cls,.x-btn,.btn-close,.xp-back,[aria-label="Close"],[aria-label="বন্ধ"]');
        if (btn && btn.offsetParent !== null){ try { btn.click(); } catch(e){} if (!isOpen(el)) return true; }
        /* ২) ব্যাকড্রপে চাপ (বাইরে চাপলে বন্ধ হওয়া পপআপ) */
        try { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window })); } catch(e){}
        if (!isOpen(el)) return true;
        /* ৩) শেষ উপায়: খোলা-ক্লাস সরানো */
        OPEN.forEach(function(c){ el.classList.remove(c); });
        return true;
    }
    window.MOIBack = function(){
        try {
            var all = document.querySelectorAll(CAND), best = null, bz = -1;
            for (var i = 0; i < all.length; i++){
                var el = all[i];
                if (el.closest && el.closest('[data-noback]')) continue;
                if (el.className && typeof el.className === 'string' && KEEP.test(el.className) && !/(sheet|modal|overlay|popup|dialog|panel)/i.test(el.className)) continue;
                if (!isOpen(el)) continue;
                var zz = z(el);
                if (zz >= bz){ best = el; bz = zz; }
            }
            if (!best) return false;
            return closeOne(best);
        } catch(e){ return false; }
    };
})();
