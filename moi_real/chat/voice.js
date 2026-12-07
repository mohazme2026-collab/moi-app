/* chat/voice.js — মাইক চেপে ধরে ভয়েস: ছেড়ে দিলে পাঠায় · ট্রাশে ছাড়লে বাতিল · "১"-এ ছাড়লে শুধু একবার শোনা · লকে ছাড়লে হ্যান্ড-ফ্রি */
(function(){
'use strict';
const $ = id => document.getElementById(id);
let ov = null, st = null, tick = null;
const fmt = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
function bars(n){ let h = ''; for (let i = 0; i < n; i++) h += '<i></i>'; return h; }
function show(){
    ov = document.createElement('div'); ov.id = 'vrOv';
    ov.innerHTML = `<div class="vr-bub" id="vrB"><div class="vr-wave" id="vrW">${bars(18)}</div><span class="vr-t" id="vrT">0:00</span></div>
      <div class="vr-hint" id="vrH">পাঠানোর জন্য রিলিজ করা</div>
      <div class="vr-row"><div class="vr-c" id="vrDel"><i class="fa-solid fa-trash"></i></div><div class="vr-c" id="vrOnce"><b>1</b></div><div class="vr-c" id="vrLock"><i class="fa-solid fa-lock-open"></i></div></div>
      <div class="vr-pill"><i class="fa-solid fa-microphone"></i></div><div class="vr-dot" id="vrDot"></div>`;
    document.body.appendChild(ov);
    tick = setInterval(() => {
        const s = Math.floor((Date.now() - st.t0) / 1000); $('vrT').textContent = fmt(s);
        document.querySelectorAll('#vrW i').forEach(b => { b.style.height = (4 + Math.random() * 20) + 'px'; });
    }, 160);
}
function hit(x, y){
    const f = (id, k) => { const r = $(id).getBoundingClientRect(); return Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2)) < 44 ? k : null; };
    return f('vrDel', 'del') || f('vrOnce', 'once') || f('vrLock', 'lock');
}
const HINT = { del: 'বাতিল করতে ছাড়ুন', once: 'শুধু একবার পড়া যাবে হিসেবে সেট করতে ছেড়ে দিন', lock: 'হ্যান্ড ফ্রি করতে ছেড়ে দিন', '': 'পাঠানোর জন্য রিলিজ করা' };
function move(x, y){
    if (!st || st.locked) return;
    const d = $('vrDot'); if (d){ d.style.left = x + 'px'; d.style.top = y + 'px'; }
    const k = hit(x, y) || ''; st.over = k;
    $('vrH').textContent = HINT[k]; $('vrB').classList.toggle('red', k === 'del');
    [['vrDel', 'del'], ['vrOnce', 'once'], ['vrLock', 'lock']].forEach(a => $(a[0]).classList.toggle('on', k === a[1]));
}
function end(send, once){
    clearInterval(tick); tick = null;
    if (ov){ ov.remove(); ov = null; }
    const was = st; st = null;
    if (!was) return;
    if (send){ window.__voiceOnce = !!once; stopRecording(); } else cancelRecording();
}
function lockMode(){
    st.locked = true; clearInterval(tick);
    st.tick2 = tick = setInterval(() => { const s = Math.floor((Date.now() - st.t0) / 1000); const t = $('vrT'); if (t) t.textContent = fmt(s); document.querySelectorAll('#vrW i').forEach(b => { b.style.height = (4 + Math.random() * 20) + 'px'; }); }, 160);
    $('vrH').textContent = 'রেকর্ড হচ্ছে… পাঠাতে তীর চাপুন';
    ov.querySelector('.vr-row').remove(); ov.querySelector('.vr-pill').remove(); $('vrDot').remove();
    const lk = document.createElement('div'); lk.className = 'vr-lk';
    lk.innerHTML = '<button class="tr"><i class="fa-solid fa-trash"></i></button><button class="sd"><i class="fa-solid fa-paper-plane"></i></button>';
    ov.appendChild(lk);
    lk.querySelector('.tr').onclick = () => end(false); lk.querySelector('.sd').onclick = () => end(true, false);
}
async function down(e){
    const mic = e.currentTarget; if (mic.dataset.send) return;
    e.preventDefault(); if (st || (typeof isRec !== 'undefined' && isRec)) return;
    st = { t0: Date.now(), over: '', locked: false, start: Date.now() };
    try { mic.setPointerCapture(e.pointerId); } catch(_){}
    await startRecording();
    if (typeof isRec === 'undefined' || !isRec){ st = null; return; }
    if (!st) { cancelRecording(); return; }
    st.t0 = Date.now(); show(); move(e.clientX, e.clientY);
}
function up(e){
    if (!st) return;
    if (!ov){ const was = st; st = null; try { cancelRecording(); } catch(_){} (window.toast || alert)('ভয়েসের জন্য মাইক চেপে ধরে রাখুন'); return; }
    if (st.locked) return;
    const k = st.over;
    if (k === 'lock') return lockMode();
    if (k === 'del') return end(false);
    end(true, k === 'once');
}
function init(){
    const mic = $('micBtn'); if (!mic || mic.dataset.vr) return; mic.dataset.vr = 1; mic.style.touchAction = 'none';
    mic.addEventListener('pointerdown', down);
    mic.addEventListener('pointermove', e => move(e.clientX, e.clientY));
    mic.addEventListener('pointerup', up); mic.addEventListener('pointercancel', up);
    mic.addEventListener('contextmenu', e => e.preventDefault());
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else setTimeout(init, 0);
})();
