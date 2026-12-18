/* chat/story.js — স্টোরি: যোগ করা, ক্যামেরা, টেক্সট, ম্যাজিক, গান, ছবি-এডিট, অডিয়েন্স, দেখা।
   সংরক্ষণ: Firestore `stories/<uid>` একটাই ডকুমেন্ট `{items:[…]}` (ছবি সংকুচিত dataURL ~১০০KB, সর্বোচ্চ ৬টা),
   মেয়াদ ৩ দিন (দেখানোর সময় ফিল্টার; পুরনো আইটেম পরের পোস্টে মুছে যায়)। */
(function(){
'use strict';
const BG = ['linear-gradient(160deg,#7b5cff,#3d8bff)','linear-gradient(160deg,#ff7a45,#ff3d5a)','linear-gradient(160deg,#00c2a8,#2fd17a)','linear-gradient(160deg,#ffb020,#ff6a00)','linear-gradient(160deg,#232526,#414345)','linear-gradient(160deg,#c33764,#1d2671)','linear-gradient(160deg,#f857a6,#ff5858)','linear-gradient(160deg,#11998e,#38ef7d)'];
const MUSIC = ['শান্ত সকাল','ভালোবাসার সুর','বৃষ্টির দিন','পার্টি মুড','লো-ফাই চিল','ইসলামিক নাশিদ','পুরনো দিনের গান','ড্রাইভ বিট'];
const MAGIC = [['✨','ঝলমলে',0,'✨💫⭐'],['❤️','ভালোবাসা',6,'❤️💕💖'],['🌧','বৃষ্টি',5,'🌧💧☔'],['🎉','উৎসব',3,'🎉🎊🥳'],['🌙','রাত',4,'🌙⭐✨'],['🌿','প্রকৃতি',7,'🌿🍃🌸']];
const AUD = [['all','সবাই','fa-globe'],['contacts','কেবল আমার কন্টাক্টস','fa-user-group'],['only','নির্বাচিত পরিচিতিরা দেখতে পাবে','fa-user-check'],['except','নির্বাচিত পরিচিতিদের কাছ থেকে লুকান','fa-user-slash']];
const DAY = 3 * 864e5, MAXI = 6;
const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $ = s => document.querySelector(s);
const db = () => window.MOIFB && window.MOIFB.db;
let S = null, camStream = null, vwTimer = null;
const mine = () => window.me || {};
const fl = () => (window.__inboxFriends || []);
const AUDL = k => (AUD.find(a => a[0] === k) || AUD[0])[1];

function ov(cls){ let o = $('#stOv'); if (!o){ o = document.createElement('div'); o.id = 'stOv'; document.body.appendChild(o); } o.className = cls || ''; return o; }
function close(){ stopCam(); clearTimeout(vwTimer); const o = $('#stOv'); if (o) o.remove(); S = null; }
function stopCam(){ if (camStream){ camStream.getTracks().forEach(t => t.stop()); camStream = null; } }
const tt = m => (window.toast || alert)(m);

/* ---------- ১. যোগ করুন ---------- */
function openAdd(){
    S = { bg: 0, text: '', img: null, music: '', aud: 'all', pick: [], magic: null, ov: [], strokes: [] };
    const o = ov('add-scr');
    o.innerHTML = `<div class="sv-top"><button class="sv-x" onclick="Story.close()"><i class="fa-solid fa-xmark"></i></button><h2>একটা স্টোরি যোগ করুন</h2><span style="width:38px"></span></div>
    <div class="sv-tiles">
      <button class="sv-tile t-cam" onclick="Story.camera()"><i class="fa-solid fa-camera"></i>ক্যামেরা</button>
      <button class="sv-tile t-txt" onclick="Story.text()"><i class="fa-solid fa-font"></i>টেক্সট</button>
      <button class="sv-tile t-mag" onclick="Story.magic()"><i class="fa-solid fa-wand-magic-sparkles"></i>ম্যাজিকস্ট্যাটাস</button>
      <button class="sv-tile t-mus" onclick="Story.text(1)"><i class="fa-solid fa-music"></i>সঙ্গীত</button>
    </div>
    <div class="sv-gh"><span>গ্যালারি</span><button onclick="document.getElementById('stFile').click()">ছবি বাছুন</button></div>
    <div class="sv-grid"><button class="sv-g" onclick="document.getElementById('stFile').click()"><i class="fa-regular fa-images"></i>গ্যালারি খুলুন</button></div>
    <div class="sv-hint">স্টোরি ৩ দিন থাকবে, তারপর নিজে নিজে মুছে যাবে</div>
    <input type="file" id="stFile" accept="image/*" hidden>`;
    $('#stFile').onchange = e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => photoEd(r.result); r.readAsDataURL(f); };
}

/* ---------- ২. ক্যামেরা ---------- */
let facing = 'environment';
async function camera(){
    const o = ov('dk');
    o.innerHTML = `<video class="cam-v" id="camV" autoplay playsinline muted></video><div id="camE"></div>
    <div class="sv-top"><button class="sv-x" onclick="Story.add()"><i class="fa-solid fa-xmark"></i></button><span style="flex:1"></span><button class="sv-ic" onclick="this.classList.toggle('on');this.style.background=this.classList.contains('on')?'#ffb020':''"><i class="fa-solid fa-bolt"></i></button></div>
    <div class="cam-bot"><div class="cam-row"><button class="sv-ic" onclick="document.getElementById('stFile2').click()"><i class="fa-regular fa-images"></i></button><button class="shut" id="shut" onclick="Story.shoot()"></button><button class="sv-ic" onclick="Story.flip()"><i class="fa-solid fa-camera-rotate"></i></button></div>
    <div class="cam-md"><button onclick="toast('ভিডিও স্টোরি পরে আসবে')">ভিডিও</button><button class="on">ছবি</button></div></div><input type="file" id="stFile2" accept="image/*" hidden>`;
    $('#stFile2').onchange = e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { stopCam(); photoEd(r.result); }; r.readAsDataURL(f); };
    try {
        stopCam();
        camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing }, audio: false });
        $('#camV').srcObject = camStream;
    } catch(e){ $('#camE').innerHTML = '<div class="cam-err">ক্যামেরা চালু করা যায়নি।<br>ক্যামেরার অনুমতি দিন, অথবা নিচের গ্যালারি আইকন থেকে ছবি বাছুন।</div>'; }
}
function flip(){ facing = facing === 'environment' ? 'user' : 'environment'; camera(); }
function shoot(){
    const v = $('#camV'); if (!v || !v.videoWidth) return tt('ক্যামেরা তৈরি হয়নি');
    const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext('2d').drawImage(v, 0, 0); stopCam(); photoEd(c.toDataURL('image/jpeg', .9));
}

/* ---------- ৩. টেক্সট / ম্যাজিক ---------- */
function text(openMusic){
    S.img = null; S.magic = S.magic || null;
    const o = ov('dk'); o.innerHTML = edHTML('text'); bindEd();
    if (openMusic) musicSheet();
}
function magic(){
    const o = ov('add-scr');
    o.innerHTML = `<div class="sv-top"><button class="sv-x" onclick="Story.add()"><i class="fa-solid fa-xmark"></i></button><h2>ম্যাজিকস্ট্যাটাস</h2><span style="width:38px"></span></div>
    <p style="margin:6px 18px;font-size:12.5px;opacity:.7">একটা থিম বাছুন — ইমোজি-ছড়ানো সুন্দর ব্যাকগ্রাউন্ড তৈরি হবে, তার উপর লিখুন।</p>
    <div class="mg-g">${MAGIC.map((m, i) => `<button class="mg-c" style="background:${BG[m[2]]}" onclick="Story.pickMagic(${i})"><b>${m[0]}</b>${m[1]}</button>`).join('')}</div>`;
}
function pickMagic(i){ S.magic = i; S.bg = MAGIC[i][2]; text(); }
function patHTML(){ if (S.magic == null) return ''; const e = [...MAGIC[S.magic][3].match(/\p{Extended_Pictographic}️?/gu)]; let s = ''; for (let i = 0; i < 90; i++) s += e[i % e.length]; return `<div class="ed-pat">${s}</div>`; }
function edHTML(kind){
    const photo = kind === 'photo';
    const bgStyle = photo ? `background-image:url(${S.img})` : `background:${BG[S.bg]}`;
    return `<div class="ed-bg" id="edBg" style="${bgStyle}"></div>${photo ? '<canvas class="dr-c" id="drC"></canvas><div id="ovL"></div>' : patHTML()}
    <div class="sv-top"><button class="sv-x" onclick="${photo ? 'Story.camera()' : 'Story.add()'}"><i class="fa-solid fa-xmark"></i></button>
      <span style="flex:1;text-align:center"><button class="mus-chip" id="musC" onclick="Story.musicSheet()"><i class="fa-solid fa-music"></i><span>${S.music ? E(S.music) : 'সঙ্গীত নির্বাচন করুন'}</span></button></span>
      ${photo ? '<span style="width:38px"></span>' : '<button class="sv-ic" style="background:#2f8bff" onclick="Story.send()"><i class="fa-solid fa-check"></i></button>'}</div>
    ${photo ? `<div class="ed-side"><button class="sv-ic" onclick="Story.addEmoji()"><i class="fa-regular fa-face-smile"></i></button><button class="sv-ic" onclick="Story.addText()"><b style="font-size:16px">A</b></button><button class="sv-ic" id="penB" onclick="Story.pen()"><i class="fa-solid fa-pencil"></i></button><button class="sv-ic" onclick="Story.addLoc()"><i class="fa-solid fa-location-dot"></i></button><button class="sv-ic" onclick="Story.addMention()"><b style="font-size:16px">@</b></button><button class="sv-ic" onclick="Story.camera()"><i class="fa-solid fa-camera"></i></button></div>` : '<textarea class="ed-ta" id="edTa" placeholder="কিছু লিখুন…" maxlength="300"></textarea>'}
    <div class="ed-bot">${photo ? '' : `<div class="sw-row">${BG.map((b, i) => `<span class="sw${i === S.bg ? ' on' : ''}" style="background:${b}" onclick="Story.setBg(${i})"></span>`).join('')}</div>`}
      <div class="ed-act"><button class="aud-pill" onclick="Story.audSheet()"><i class="fa-solid fa-user-group"></i><span id="audL">${AUDL(S.aud)}</span></button><button class="send-c" onclick="Story.send()"><i class="fa-solid fa-paper-plane"></i></button></div></div>`;
}
function bindEd(){ const t = $('#edTa'); if (t){ t.value = S.text || ''; t.oninput = () => { S.text = t.value; t.classList.toggle('big', t.value.length < 60); }; t.focus(); } }
function setBg(i){ S.bg = i; $('#edBg').style.background = BG[i]; document.querySelectorAll('.sw').forEach((s, k) => s.classList.toggle('on', k === i)); }

/* ---------- ৪. ছবি-এডিটর ---------- */
function photoEd(data){
    S.img = data; S.ov = []; S.strokes = []; S.penOn = false;
    const o = ov('dk'); o.innerHTML = edHTML('photo'); initDraw();
}
function initDraw(){
    const c = $('#drC'); if (!c) return; const r = c.getBoundingClientRect(); c.width = r.width; c.height = r.height;
    const g = c.getContext('2d'); g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = '#fff';
    let cur = null;
    const pt = e => { const b = c.getBoundingClientRect(), t = e.touches ? e.touches[0] : e; return [(t.clientX - b.left) / b.width, (t.clientY - b.top) / b.height]; };
    const dn = e => { if (!S.penOn) return; e.preventDefault(); cur = [pt(e)]; };
    const mv = e => { if (!cur) return; e.preventDefault(); const p = pt(e), l = cur[cur.length - 1]; cur.push(p); g.beginPath(); g.moveTo(l[0] * c.width, l[1] * c.height); g.lineTo(p[0] * c.width, p[1] * c.height); g.stroke(); };
    const up = () => { if (cur && cur.length > 1) S.strokes.push(cur); cur = null; };
    c.addEventListener('pointerdown', dn); c.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    c.style.pointerEvents = 'none';
}
function pen(){ S.penOn = !S.penOn; const c = $('#drC'); c.style.pointerEvents = S.penOn ? 'auto' : 'none'; $('#penB').style.background = S.penOn ? '#2f8bff' : ''; }
function putOv(txt, size){ const id = S.ov.length; S.ov.push({ t: txt, x: .5, y: .45 + (id % 4) * .06, s: size }); drawOv(); }
function drawOv(){
    const L = $('#ovL'); if (!L) return;
    L.innerHTML = S.ov.map((v, i) => `<div class="ov-i" data-i="${i}" style="left:${v.x * 100}%;top:${v.y * 100}%;font-size:${v.s}px">${E(v.t)}</div>`).join('');
    L.querySelectorAll('.ov-i').forEach(el => {
        const i = +el.dataset.i; el.style.pointerEvents = 'auto';
        el.onpointerdown = e => { el.setPointerCapture(e.pointerId); const b = L.getBoundingClientRect();
            el.onpointermove = m => { S.ov[i].x = (m.clientX - b.left) / b.width; S.ov[i].y = (m.clientY - b.top) / b.height; el.style.left = S.ov[i].x * 100 + '%'; el.style.top = S.ov[i].y * 100 + '%'; }; };
        el.ondblclick = () => { S.ov.splice(i, 1); drawOv(); };
    });
}
function addEmoji(){ sheet(`<h3>ইমোজি</h3><div style="display:grid;grid-template-columns:repeat(6,1fr);gap:6px;font-size:30px;text-align:center">${'😀😍😂🥰😎🤩😭🙏👍🔥❤️🎉✨🌹🌙☀️🌈💯🎂🕌🤲🥳😇🤗'.match(/\p{Extended_Pictographic}️?/gu).map(e => `<span onclick="Story.closeSheet();Story.putOv('${e}',54)" style="cursor:pointer">${e}</span>`).join('')}</div>`); }
function ask(title, ph, cb){ sheet(`<h3>${title}</h3><input id="askI" placeholder="${ph}" style="width:100%;height:44px;border-radius:12px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;padding:0 12px;font:15px system-ui,sans-serif;outline:0"><button class="sh-ok" id="askB">যোগ করুন</button>`);
    $('#askB').onclick = () => { const v = $('#askI').value.trim(); closeSheet(); if (v) cb(v); }; $('#askI').focus(); }
function addText(){ ask('লেখা', 'কিছু লিখুন…', v => putOv(v, 28)); }
function addLoc(){ ask('লোকেশন', 'যেমন: ঢাকা', v => putOv('📍 ' + v, 20)); }
function addMention(){ const f = fl(); if (!f.length) return tt('বন্ধু নেই'); sheet(`<h3>কাকে ট্যাগ করবেন?</h3>${f.slice(0, 30).map(x => `<div class="sh-o" onclick="Story.closeSheet();Story.putOv('@${E(x.name).replace(/'/g, '')}',22)"><img src="${E(x.photo)}">${E(x.name)}</div>`).join('')}`); }

/* ---------- শিট: গান / অডিয়েন্স ---------- */
function sheet(h){ closeSheet(); const b = document.createElement('div'); b.className = 'sh-bk'; b.id = 'shBk'; b.innerHTML = '<div class="sh">' + h + '</div>'; b.onclick = e => { if (e.target === b) closeSheet(); }; $('#stOv').appendChild(b); }
function closeSheet(){ const b = $('#shBk'); if (b) b.remove(); }
function musicSheet(){
    sheet(`<h3>সঙ্গীত নির্বাচন করুন</h3><p>স্টোরিতে গানের নাম দেখাবে</p>${MUSIC.map(m => `<div class="sh-o${S.music === m ? ' on' : ''}" onclick="Story.setMusic('${m}')"><span class="mus-n"><i class="fa-solid fa-music"></i></span>${m}<span class="rd"><i class="fa-solid fa-check"></i></span></div>`).join('')}<button class="sh-ok" onclick="Story.setMusic('')">${S.music ? 'গান সরান' : 'বন্ধ করুন'}</button>`);
}
function setMusic(m){ S.music = m; closeSheet(); const c = $('#musC span'); if (c) c.textContent = m || 'সঙ্গীত নির্বাচন করুন'; }
function audSheet(){
    sheet(`<h3>এই স্টোরি কে কে দেখতে পাবে</h3><p>বন্ধুদের তালিকা থেকে বাছাই করা যাবে</p>${AUD.map(a => `<div class="sh-o${S.aud === a[0] ? ' on' : ''}" onclick="Story.setAud('${a[0]}')"><i class="fa-solid ${a[2]}" style="width:22px;text-align:center"></i>${a[1]}<span class="rd"><i class="fa-solid fa-check"></i></span></div>`).join('')}`);
}
function setAud(k){
    S.aud = k;
    if (k === 'only' || k === 'except'){
        const f = fl();
        sheet(`<h3>${k === 'only' ? 'যারা দেখতে পাবে' : 'যাদের কাছ থেকে লুকাবেন'}</h3><p>একাধিক বাছুন</p>${f.map(x => `<div class="sh-o${S.pick.includes(x.uid) ? ' on' : ''}" onclick="Story.togPick('${E(x.uid)}',this)"><img src="${E(x.photo)}">${E(x.name)}<span class="rd"><i class="fa-solid fa-check"></i></span></div>`).join('')}<button class="sh-ok" onclick="Story.audDone()">ঠিক আছে (${S.pick.length})</button>`);
    } else audDone();
}
function togPick(u, el){ const i = S.pick.indexOf(u); i < 0 ? S.pick.push(u) : S.pick.splice(i, 1); el.classList.toggle('on'); const b = $('.sh-ok'); if (b) b.textContent = 'ঠিক আছে (' + S.pick.length + ')'; }
function audDone(){ closeSheet(); const l = $('#audL'); if (l) l.textContent = AUDL(S.aud) + ((S.aud === 'only' || S.aud === 'except') && S.pick.length ? ' (' + S.pick.length + ')' : ''); }

/* ---------- পাঠানো ---------- */
function flatten(){
    return new Promise(res => {
        const W = 540, H = 960, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
        const img = new Image(); img.onload = () => {
            const k = Math.max(W / img.width, H / img.height), w = img.width * k, h = img.height * k; g.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
            g.lineCap = g.lineJoin = 'round'; g.lineWidth = 5 * (W / 390); g.strokeStyle = '#fff';
            S.strokes.forEach(s => { g.beginPath(); s.forEach((p, i) => i ? g.lineTo(p[0] * W, p[1] * H) : g.moveTo(p[0] * W, p[1] * H)); g.stroke(); });
            S.ov.forEach(v => { g.font = '700 ' + v.s * (W / 390) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 6; g.fillText(v.t, v.x * W, v.y * H); });
            res(c.toDataURL('image/jpeg', .8));
        }; img.onerror = () => res(S.img); img.src = S.img;
    });
}
async function send(){
    const u = mine(); if (!u.uid || !db()) return tt('লগইন লাগবে');
    const isPhoto = !!S.img;
    if (!isPhoto && !(S.text || '').trim()) return tt('কিছু লিখুন');
    const btn = document.querySelector('.send-c,.sv-ic[onclick="Story.send()"]'); if (btn) btn.disabled = true;
    try {
        const now = Date.now();
        const it = { id: 's' + now.toString(36), t: now, exp: now + DAY, type: isPhoto ? 'photo' : 'text', music: S.music || '', aud: S.aud, pick: (S.aud === 'only' || S.aud === 'except') ? S.pick : [] };
        if (isPhoto){ const d = await flatten(); it.img = window.MOIStorage ? await MOIStorage.fit(d, 720, 100000) : d; }
        else { it.text = S.text.trim(); it.bg = S.bg; if (S.magic != null) it.pat = MAGIC[S.magic][3]; }
        const ref = db().collection('stories').doc(u.uid);
        const old = await ref.get(); const cur = ((old.exists && old.data().items) || []).filter(x => x.exp > now);
        cur.push(it); await ref.set({ items: cur.slice(-MAXI), updated: now });
        close(); tt('স্টোরি যোগ হয়েছে'); load(true);
    } catch(e){ console.warn(e); tt('স্টোরি পাঠানো যায়নি'); if (btn) btn.disabled = false; }
}

/* ---------- লোড ও সারি ---------- */
const cache = {}; let lastLoad = 0;
function canSee(it, owner){ const m = mine().uid; if (owner === m) return true; const a = it.aud || 'all', p = it.pick || []; return a === 'only' ? p.includes(m) : a === 'except' ? !p.includes(m) : true; }
async function load(force){
    const u = mine(); if (!u.uid || !db()) return;
    if (!force && Date.now() - lastLoad < 60000) return; lastLoad = Date.now();
    const ids = [u.uid].concat(fl().map(f => f.uid).slice(0, 12));
    await Promise.all(ids.map(async id => { try { const d = await db().collection('stories').doc(id).get(); const now = Date.now();
        cache[id] = d.exists ? (d.data().items || []).filter(x => x.exp > now && canSee(x, id)) : []; } catch(e){ cache[id] = []; } }));
    window.dispatchEvent(new Event('moi-story'));
}
const seenKey = () => 'moi_story_seen_' + (mine().uid || '');
function seenMap(){ try { return JSON.parse(localStorage.getItem(seenKey()) || '{}'); } catch(e){ return {}; } }
function info(id){ const a = cache[id] || []; if (!a.length) return null; const s = seenMap()[id] || 0; return { n: a.length, seen: a[a.length - 1].t <= s }; }

/* ---------- দেখার পেজ ---------- */
function agoS(t){ const m = Math.max(1, Math.round((Date.now() - t) / 60000)); return m < 60 ? m + ' মিনিট আগে' : m < 1440 ? Math.round(m / 60) + ' ঘণ্টা আগে' : Math.round(m / 1440) + ' দিন আগে'; }
function view(owner, startId){
    const items = cache[owner] || []; if (!items.length) return;
    const own = owner === mine().uid, f = fl().find(x => x.uid === owner) || {};
    const name = own ? 'আমার স্টোরি' : (f.name || ''), photo = own ? mine().photo : f.photo;
    let i = 0; const o = ov('dk');
    o.innerHTML = `<div class="vw-bars">${items.map(() => '<i><b></b></i>').join('')}</div>
    <div class="vw-hd"><img src="${E(photo)}" onerror="this.style.visibility='hidden'"><div><div class="n">${E(name)}</div><div class="t" id="vwT"></div></div><span class="sp"></span>${own ? '<button class="sv-ic" onclick="Story.del()"><i class="fa-regular fa-trash-can"></i></button>' : ''}<button class="sv-ic" onclick="Story.close()"><i class="fa-solid fa-xmark"></i></button></div>
    <div id="vwBody"></div><div class="vw-tap"><div onclick="Story.step(-1)"></div><div onclick="Story.step(1)"></div></div>
    ${own ? '' : '<div class="vw-bot"><input id="vwIn" placeholder="আপনার ম্যাসেজ" onfocus="Story.hold(1)" onblur="Story.hold(0)" onkeydown="if(event.key===\'Enter\')Story.reply()"><button class="sv-ic" style="background:none;font-size:30px;color:#ff3d5a" onclick="Story.reply(\'❤️\')"><i class="fa-solid fa-heart"></i></button></div>'}`;
    S = { view: { owner, items, i: 0 } };
    const k = startId ? items.findIndex(x => x.id === startId) : -1;
    show(k > 0 ? k : 0);
}
function show(i){
    const V = S && S.view; if (!V) return; clearTimeout(vwTimer);
    if (i < 0) i = 0; if (i >= V.items.length){ const m = seenMap(); m[V.owner] = V.items[V.items.length - 1].t; try { localStorage.setItem(seenKey(), JSON.stringify(m)); } catch(e){} close(); window.dispatchEvent(new Event('moi-story')); return; }
    V.i = i; const it = V.items[i];
    try { const m = mine().uid; if (m && V.owner !== m && db()) db().collection('storyviews').doc(V.owner + '_' + it.id + '_' + m).set({ owner: V.owner, sid: it.id, viewer: m, ts: Date.now() }); } catch(e){}
    $('#vwBody').innerHTML = (it.type === 'photo' ? `<div class="ed-bg" style="background-image:url(${it.img});background-color:#000;background-size:cover"></div>` : `<div class="ed-bg" style="background:${BG[it.bg] || BG[0]}"></div>${it.pat ? `<div class="ed-pat">${[...it.pat.match(/\p{Extended_Pictographic}️?/gu)].reduce((s, e, k, a) => s + e.repeat(1), '').repeat(30)}</div>` : ''}<div class="vw-cap">${E(it.text)}</div>`) + (it.music ? `<div class="vw-mus"><span class="mus-chip"><i class="fa-solid fa-music"></i>${E(it.music)}</span></div>` : '');
    $('#vwT').textContent = agoS(it.t);
    document.querySelectorAll('.vw-bars i').forEach((b, k) => { b.className = k < i ? 'done' : ''; const x = b.firstChild; x.style.transition = 'none'; x.style.width = k < i ? '100%' : '0'; });
    const cur = document.querySelectorAll('.vw-bars i b')[i]; void cur.offsetWidth; cur.style.transition = 'width 5s linear'; cur.style.width = '100%';
    vwTimer = setTimeout(() => show(i + 1), 5000);
}
function step(d){ if (S && S.view) show(S.view.i + d); }
function hold(on){ if (!S || !S.view) return; if (on){ clearTimeout(vwTimer); document.querySelectorAll('.vw-bars i b')[S.view.i].style.transition = 'none'; } else show(S.view.i); }
async function del(){
    const V = S.view, it = V.items[V.i], u = mine().uid;
    try { const ref = db().collection('stories').doc(u); const d = await ref.get(); const a = ((d.exists && d.data().items) || []).filter(x => x.id !== it.id); await ref.set({ items: a, updated: Date.now() }); cache[u] = a.filter(x => x.exp > Date.now()); } catch(e){}
    close(); tt('স্টোরি মুছে গেছে'); window.dispatchEvent(new Event('moi-story'));
}


/* ---------- রিপ্লাই / লাইক → চ্যাটে যায় ---------- */
function thumb(it){
    return new Promise(res => {
        if (it.type !== 'photo') return res('');
        const i = new Image(); i.onload = () => { try { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const k = Math.max(64 / i.width, 64 / i.height); g.drawImage(i, (64 - i.width * k) / 2, (64 - i.height * k) / 2, i.width * k, i.height * k); res(c.toDataURL('image/jpeg', .6)); } catch(e){ res(''); } }; i.onerror = () => res(''); i.src = it.img;
    });
}
async function reply(text){
    const V = S && S.view; if (!V) return; const it = V.items[V.i], inp = $('#vwIn');
    const msg = text || (inp && inp.value.trim()); if (!msg) return; if (inp) inp.value = '';
    if (typeof window.pushMsg !== 'function') return tt('চ্যাট চালু নেই');
    const f = fl().find(x => x.uid === V.owner) || {};
    const st = { o: V.owner, id: it.id, exp: it.exp, nm: f.name || '', ty: it.type, bg: it.bg || 0, tx: (it.text || '').slice(0, 40), th: await thumb(it) };
    const prev = window.currentChatUid; window.currentChatUid = V.owner;
    try { window.pushMsg({ type: 'text', content: msg, story: st }); } finally { window.currentChatUid = prev; }
    tt(msg === '❤️' ? '❤️ লাইক পাঠানো হয়েছে' : 'পাঠানো হয়েছে');
}
function openRef(owner, id){
    const a = cache[owner] || []; if (a.some(x => x.id === id)) view(owner, id); else tt('স্টোরি আর উপলভ্য নেই');
}
function refHTML(st, isMe){
    const live = st.exp > Date.now() && ((cache[st.o] || []).some(x => x.id === st.id) || !loaded());
    const th = st.th ? `<img src="${E(st.th)}" style="width:42px;height:42px;border-radius:8px;object-fit:cover">` : `<span style="width:42px;height:42px;border-radius:8px;flex:0 0 auto;display:flex;align-items:center;justify-content:center;background:${BG[st.bg] || BG[0]};color:#fff;font-size:9px;overflow:hidden;padding:2px;text-align:center">${E((st.tx || '').slice(0, 14))}</span>`;
    if (!live) return `<div class="quote-box story-q dead"><i class="fa-solid fa-clock-rotate-left"></i><span>স্টোরি আর উপলভ্য নেই</span></div>`;
    return `<div class="quote-box story-q" onclick="Story.openRef('${E(st.o)}','${E(st.id)}')">${th}<div><div class="qn">${E(isMe ? (st.nm || '') : (mine().name || ''))}-এর স্টোরি</div><div class="qt">স্টোরি দেখুন</div></div></div>`;
}
const loaded = () => lastLoad > 0;

/* ---------- হোম-সারি থেকে ডাকা ---------- */
function tapMine(){ const a = cache[mine().uid] || []; a.length ? view(mine().uid) : openAdd(); }
window.Story = { reply, openRef, refHTML, _photo: photoEd, add: openAdd, open: openAdd, tapMine, view, info, load, close, camera, flip, shoot, text, magic, pickMagic, setBg, pen, putOv, addEmoji, addText, addLoc, addMention, closeSheet, musicSheet, setMusic, audSheet, setAud, togPick, audDone, send, step, hold, del };
})();
