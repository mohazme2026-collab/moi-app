/* chat/inside.js — চ্যাটের ভিতরের নতুন ডিজাইনের DOM বদল */
(function(){
'use strict';
const $ = id => document.getElementById(id);
function build(){
    const f = $('chatFooter'); if (!f || f.dataset.in) return; f.dataset.in = 1;
    const box = f.querySelector('.input-box'), mic = $('micBtn'), inp = $('messageInput');
    inp.placeholder = 'মেসেজ';
    const img = document.createElement('label'); img.className = 'ib-img'; img.setAttribute('for', 'imageInput'); img.innerHTML = '<i class="fa-regular fa-image"></i>';
    const plus = document.createElement('button'); plus.className = 'ib-plus'; plus.innerHTML = '<i class="fa-solid fa-plus"></i>';
    box.appendChild(img); box.appendChild(plus);
    plus.onclick = e => { e.stopPropagation(); const o = $('ibMenu'); if (o){ o.remove(); return; }
        const m = document.createElement('div'); m.className = 'ib-menu'; m.id = 'ibMenu';
        m.innerHTML = '<label for="videoInput" onclick="setTimeout(()=>document.getElementById(\'ibMenu\')&&document.getElementById(\'ibMenu\').remove(),200)"><i class="fa-solid fa-video"></i>ভিডিও পাঠান</label><button onclick="document.getElementById(\'ibMenu\').remove();cxGiftSheet()"><i class="fa-solid fa-gift"></i>ডায়মন্ড উপহার</button>';
        f.appendChild(m); };
    document.addEventListener('click', e => { const m = $('ibMenu'); if (m && !m.contains(e.target)) m.remove(); });
    f.appendChild(mic); mic.removeAttribute('onclick');
    const sync = () => { const has = inp.value.trim().length > 0; mic.innerHTML = has ? '<i class="fa-solid fa-paper-plane"></i>' : '<i class="fa-solid fa-microphone"></i>'; mic.dataset.send = has ? 1 : ''; };
    inp.addEventListener('input', sync); inp.addEventListener('keyup', sync);
    mic.addEventListener('click', () => { if (mic.dataset.send){ sendText(); setTimeout(sync, 30); } });
    f.style.position = 'relative';
}
function avatars(){
    const body = $('chatBody'); if (!body) return;
    const fix = () => body.querySelectorAll('.msg-wrap:not([data-av])').forEach(w => {
        w.dataset.av = 1; const out = w.classList.contains('outgoing');
        const src = out ? ((window.me && window.me.photo) || '') : ($('chatAvatar') && $('chatAvatar').src) || '';
        const im = document.createElement('img'); im.className = 'mav'; im.src = src; im.onerror = () => { im.src = window.GUEST_AVATAR || ''; }; w.appendChild(im);
    });
    new MutationObserver(fix).observe(body, { childList: true }); fix();
}
function init(){ build(); avatars(); }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
