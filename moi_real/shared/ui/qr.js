/* shared/ui/qr.js — ছোট QR জেনারেটর (বাইট মোড, ইসি লেভেল L, ভার্সন ১-৪, সর্বোচ্চ ৭৮ বাইট)। বাইরের লাইব্রেরি লাগে না। */
(function(){
'use strict';
const DC = [19, 34, 55, 80], EC = [7, 10, 15, 20];
function mul(a, b){ let r = 0; for (let i = 7; i >= 0; i--){ r = (r << 1) ^ ((r >> 7) * 0x11d); r ^= ((b >> i) & 1) * a; } return r & 255; }
function rs(data, deg){
    let d = new Array(deg).fill(0); d[deg - 1] = 1; let root = 1;
    for (let i = 0; i < deg; i++){ for (let j = 0; j < deg; j++){ d[j] = mul(d[j], root); if (j + 1 < deg) d[j] ^= d[j + 1]; } root = mul(root, 2); }
    const res = new Array(deg).fill(0);
    data.forEach(b => { const f = b ^ res.shift(); res.push(0); d.forEach((c, i) => { res[i] ^= mul(c, f); }); });
    return res;
}
function make(text){
    const bytes = Array.from(new TextEncoder().encode(text));
    let v = 0; while (v < 4 && bytes.length > DC[v] - 2) v++;
    if (v >= 4) return null; const ver = v + 1, size = 17 + 4 * ver, cap = DC[v];
    const bits = []; const put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push((x >> i) & 1); };
    put(4, 4); put(bytes.length, 8); bytes.forEach(b => put(b, 8));
    for (let i = 0; i < 4 && bits.length < cap * 8; i++) bits.push(0);
    while (bits.length % 8) bits.push(0);
    const cw = []; for (let i = 0; i < bits.length; i += 8) cw.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    for (let p = 0xec; cw.length < cap; p ^= 0xec ^ 0x11) cw.push(p);
    const all = cw.concat(rs(cw, EC[v]));
    const m = [], f = []; for (let y = 0; y < size; y++){ m.push(new Array(size).fill(0)); f.push(new Array(size).fill(false)); }
    const set = (x, y, d) => { m[y][x] = d ? 1 : 0; f[y][x] = true; };
    for (let i = 0; i < size; i++){ set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    [[3, 3], [size - 4, 3], [3, size - 4]].forEach(([cx, cy]) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++){ const x = cx + dx, y = cy + dy; if (x >= 0 && y >= 0 && x < size && y < size){ const d = Math.max(Math.abs(dx), Math.abs(dy)); set(x, y, d !== 2 && d !== 4); } } });
    if (ver > 1){ const c = size - 7; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(c + dx, c + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }
    const fmt = mask => { const data = (1 << 3) | mask; let r = data; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >> 9) * 0x537); const b = ((data << 10) | r) ^ 0x5412, g = i => ((b >> i) & 1) === 1;
        for (let i = 0; i <= 5; i++) set(8, i, g(i)); set(8, 7, g(6)); set(8, 8, g(7)); set(7, 8, g(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, g(i));
        for (let i = 0; i < 8; i++) set(size - 1 - i, 8, g(i)); for (let i = 8; i < 15; i++) set(8, size - 15 + i, g(i)); set(8, size - 8, true); };
    fmt(0);
    let i = 0;
    for (let right = size - 1; right >= 1; right -= 2){ if (right === 6) right = 5;
        for (let vert = 0; vert < size; vert++) for (let j = 0; j < 2; j++){ const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - vert : vert;
            if (!f[y][x] && i < all.length * 8){ m[y][x] = (all[i >> 3] >> (7 - (i & 7))) & 1; i++; } } }
    const M = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x, y) => x % 3 === 0, (x, y) => (x + y) % 3 === 0, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => x * y % 2 + x * y % 3 === 0, (x, y) => (x * y % 2 + x * y % 3) % 2 === 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0];
    const pen = g => { let p = 0; for (let a = 0; a < size; a++){ for (const row of [0, 1]){ let run = 1; for (let b = 1; b < size; b++){ const cur = row ? g[b][a] : g[a][b], pr = row ? g[b - 1][a] : g[a][b - 1]; if (cur === pr){ run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1; } } }
        for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) if (g[y][x] === g[y][x + 1] && g[y][x] === g[y + 1][x] && g[y][x] === g[y + 1][x + 1]) p += 3; return p; };
    let best = null, bp = 1e9, bm = 0;
    for (let k = 0; k < 8; k++){ const g = m.map(r => r.slice()); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!f[y][x] && M[k](x, y)) g[y][x] ^= 1; const p = pen(g); if (p < bp){ bp = p; best = g; bm = k; } }
    fmt(bm); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (f[y][x] && (y < 9 && x < 9 || y < 9 && x >= size - 8 || y >= size - 8 && x < 9)) best[y][x] = m[y][x];
    return { size, m: best };
}
function svg(text, px, fg, bg){
    const q = make(text); if (!q) return ''; const n = q.size + 8; let d = '';
    for (let y = 0; y < q.size; y++) for (let x = 0; x < q.size; x++) if (q.m[y][x]) d += 'M' + (x + 4) + ' ' + (y + 4) + 'h1v1h-1z';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + n + ' ' + n + '" width="' + px + '" height="' + px + '" shape-rendering="crispEdges"><rect width="' + n + '" height="' + n + '" fill="' + (bg || '#fff') + '"/><path d="' + d + '" fill="' + (fg || '#000') + '"/></svg>';
}
window.MOIQR = { make, svg };
})();
