/* shared/theme/subskin.js — Me-এর ভিতরের পেজগুলোর (Visitor, Host, Feedback, Level, Profile, Edit…) থিম
   এই পেজগুলোর ডিজাইন গাঢ় সবুজ-টিল; তাই এখানে থিম এভাবে বসে:
   ▸ Black → পুরো কালো ব্যাকগ্রাউন্ড (বাটন/কার্ড আগের মতো রঙিন)
   ▸ White → পুরো সাদা ব্যাকগ্রাউন্ড, লেখা কালো; ছবি/অ্যাভাটার নিজের আসল রঙে, বাটন রঙিন
   থিম বদলালে (Me → Settings → Theme) এই পেজেও সাথে সাথে বদলায় (storage event) */
(function(){
    'use strict';
    const LEGACY = { golden: 'black', lagoon: 'black', orchid: 'black', royal: 'black', pink: 'light' };
    function current(){ let t = 'light'; try { t = localStorage.getItem('moi_theme') || 'light'; } catch(e){} t = LEGACY[t] || t; return (t === 'black' || t === 'light') ? t : 'light'; }
    const FLIP = 'invert(1) hue-rotate(180deg)';
    const CSS = {
        black: 'html,html body{background:#050507!important}[class$="-bg"],[class*="-bg "]{background:#050507!important}',
        light: 'html{background:#000!important;filter:' + FLIP + '}html body{background:#000!important}[class$="-bg"],[class*="-bg "]{background:none!important}' +
               'img,video,canvas,picture,[style*="background-image"],.av,.cov,.ph,.avatar,svg image,.lvb,.rbtn svg,.mx-dot,.lv-go,.a-sell span,.x-max,.t-wal,.h-btn u{filter:' + FLIP + '}'
    };
    /* এই পেজগুলোর নিজস্ব গাঢ়-সোনালি/টিল ডিজাইন আছে — উল্টে দিলে লেখা-রঙ মেলে না (কালো লেখা বাদামি কার্ডে)।
       তাই সাদা থিমেও আসল ডিজাইন থাকে; প্রোফাইল পেজ নিজের সাদা-থিম রঙ নিজের CSS থেকে নেয় (myprofile.css [data-theme=light])। */
    const OWN = /\/me\/(level\/|profile\/(contrib|myprofile))/.test(location.pathname);
    function apply(){
        const t = current(), de = document.documentElement;
        de.setAttribute('data-theme', t);
        let st = document.getElementById('moiSubSkin');
        if (!st){ st = document.createElement('style'); st.id = 'moiSubSkin'; (document.head || de).appendChild(st); }
        st.textContent = (OWN && t === 'light') ? '' : CSS[t];
        let m = document.querySelector('meta[name="theme-color"]');
        if (!m){ m = document.createElement('meta'); m.name = 'theme-color'; (document.head || de).appendChild(m); }
        m.content = t === 'black' ? '#050507' : '#f4f5fa';
    }
    apply();
    window.addEventListener('storage', e => { if (e.key === 'moi_theme') apply(); });
    window.addEventListener('message', e => { if (e.data && e.data.moiTheme) apply(); });
})();
