// peta.js: menggambar peta orienteering dari data medan, lembar deskripsi titik, dan lintasan.
(function () {
'use strict';
const { K } = Dunia;
// Ukuran dan warna mengikuti ISOM 2017-2 dan definisi warna IOF revisi 4 (September 2024).
// Ukuran simbol di peta 1:15.000 dikali 15 menjadi meter di lapangan: 0,14 mm = 2,1 m. Perbesaran 1:10.000 (150%) menghasilkan ukuran lapangan yang sama.
// IOF hanya menetapkan CMYK; RGB di bawah adalah padanannya untuk layar.
const mm = v => v * 15;
const W = { ungu: '#aa4a9c', coklat: '#c15e26', biru: '#00a0dc', hitam: '#231f20', hijau: '#2bb24b' };
const WARNA = { [K.HUTAN]: [255, 255, 255], [K.BUKA]: [253, 191, 81], [K.SEMIBUKA]: [255, 221, 165], [K.HIJAU1]: [196, 226, 189], [K.HIJAU2]: [137, 204, 140], [K.HIJAU3]: [43, 178, 75], [K.RAWA]: [255, 255, 255], [K.AIR]: [0, 160, 220] };

function gambar(D, opsi = {}) {
  const k = opsi.skala || 2, S = D.S, c = document.createElement('canvas'); c.width = c.height = S * k;
  const g = c.getContext('2d'), X = x => x * k, Y = y => (S - y) * k; g.fillStyle = '#fff'; g.fillRect(0, 0, S * k, S * k);
  const garis = (p, w, warna, dash) => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))); g.lineWidth = w * k; g.strokeStyle = warna; g.setLineDash((dash || []).map(v => v * k)); g.stroke(); g.setLineDash([]); };
  g.lineJoin = g.lineCap = 'round';
  if (!opsi.konturSaja) {
    const lapis = (isi) => { const t = document.createElement('canvas'); t.width = t.height = S; const tg = t.getContext('2d'), im = tg.createImageData(S, S); isi(im.data); tg.putImageData(im, 0, 0); return t; }, kelas = new Uint8Array(S * S);
    for (let py = 0, o = 0; py < S; py++) for (let px = 0; px < S; px++) kelas[o++] = D.vegetasi(px + .5, S - py - .5);
    g.drawImage(lapis(d => { for (let i = 0, o = 0; i < kelas.length; i++, o += 4) { const w = WARNA[kelas[i]]; d[o] = w[0]; d[o + 1] = w[1]; d[o + 2] = w[2]; d[o + 3] = 255; } }), 0, 0, S * k, S * k);
    // pola di atas satu kelas: topeng kelas, lalu pola digambar hanya di dalamnya
    const pola = (kl, gambarPola) => { if (!kelas.includes(kl)) return; const c2 = document.createElement('canvas'); c2.width = c2.height = S * k; const h = c2.getContext('2d'); h.drawImage(lapis(d => { for (let i = 0; i < kelas.length; i++) if (kelas[i] === kl) d[i * 4 + 3] = 255; }), 0, 0, S * k, S * k); h.globalCompositeOperation = 'source-in'; const u = document.createElement('canvas'); u.width = u.height = S * k; gambarPola(u.getContext('2d')); h.drawImage(u, 0, 0); g.drawImage(c2, 0, 0); };
    pola(K.RAWA, h => { h.fillStyle = W.biru; for (let y = 0; y < S; y += mm(.3)) h.fillRect(0, y * k, S * k, mm(.1) * k); }); // 308
    pola(K.SEMIBUKA, h => { h.fillStyle = '#fff'; h.beginPath(); const a = mm(.71) * Math.SQRT1_2; for (let j = 0; j * a < S; j++) for (let i = j % 2; i * a < S; i += 2) { h.moveTo((i * a + mm(.2)) * k, j * a * k); h.arc(i * a * k, j * a * k, mm(.2) * k, 0, 7); } h.fill(); }); // 404
  }
  // kontur, interval 5 m; tiap kontur kelima lebih tebal (101, 102)
  const h = D._kontur || (D._kontur = Dunia.kontur(D, 5));
  const cincin = z => { if (!z.tutup) return false; let l = 0, x = 0, y = 0; const p = z.p, n = p.length; p.forEach((q, i) => { const e = p[(i + 1) % n]; l += Math.hypot(e[0] - q[0], e[1] - q[1]); x += q[0] / n; y += q[1] / n; }); return l < 100 && D.fitur.some(f => (f.jenis === 'gundukan' || f.jenis === 'cekungan') && Math.hypot(f.x - x, f.y - y) < 12); }; // simbol 109 dan 111 menggantikan kontur kecil di tempat yang sama
  for (const z of h) {
    if (cincin(z)) continue;
    const p = z.p, w = mm(z.L % 25 === 0 ? .25 : .14) * k; g.beginPath();
    if (z.tutup) { const n = p.length, m = i => [(p[i % n][0] + p[(i + 1) % n][0]) / 2, (p[i % n][1] + p[(i + 1) % n][1]) / 2]; const a = m(0); g.moveTo(X(a[0]), Y(a[1])); for (let i = 1; i <= n; i++) { const b = m(i); g.quadraticCurveTo(X(p[i % n][0]), Y(p[i % n][1]), X(b[0]), Y(b[1])); } }
    else { g.moveTo(X(p[0][0]), Y(p[0][1])); for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(X(p[i][0]), Y(p[i][1]), X((p[i][0] + p[i + 1][0]) / 2), Y((p[i][1] + p[i + 1][1]) / 2)); g.lineTo(X(p[p.length - 1][0]), Y(p[p.length - 1][1])); }
    g.lineWidth = w; g.strokeStyle = W.coklat; g.stroke();
    if (z.tutup && p.length > 6) { // garis kecil ke arah turun pada cekungan
      let mx = 0, my = 0; p.forEach(q => { mx += q[0]; my += q[1]; }); mx /= p.length; my /= p.length;
      if (D.tinggi(mx, my) < z.L) for (const f of [0, .25, .5, .75]) { const q = p[Math.floor(f * p.length)], e = Math.hypot(mx - q[0], my - q[1]) || 1; garis([q, [q[0] + (mx - q[0]) / e * mm(.4), q[1] + (my - q[1]) / e * mm(.4)]], mm(.14), W.coklat); }
    }
  }
  if (!opsi.konturSaja) {
    for (const p of D.kolam) { g.beginPath(); for (let t = 0; t < 6.3; t += .15) { const R = D.tepiKolam(p, t); g.lineTo(X(p.x + Math.cos(t) * R), Y(p.y + Math.sin(t) * R)); } g.closePath(); g.fillStyle = W.biru; g.fill(); g.lineWidth = mm(.18) * k; g.strokeStyle = W.hitam; g.stroke(); }
    for (const p of D.sungai) garis(p, mm(.18), W.biru); // 305
    g.lineCap = 'butt';
    for (const j of D.jalur) if (j.jenis === 'jalan') garis(j.p, mm(.35), W.hitam); else garis(j.p, mm(.25), W.hitam, [mm(2), mm(.25)]); // 503, 505
    for (const t of D.tebing) { garis(t.p, mm(.35), W.hitam); let sisa = 0; for (let i = 1; i < t.p.length; i++) { const [a, b] = [t.p[i - 1], t.p[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]); for (; sisa <= d; sisa += mm(.5)) { const x = a[0] + (b[0] - a[0]) * sisa / d, y = a[1] + (b[1] - a[1]) * sisa / d; garis([[x, y], [x - t.nx * mm(.5), y - t.ny * mm(.5)]], mm(.12), W.hitam); } sisa -= d; } } // 201
    for (const f of D.fitur) {
      const x = X(f.x), y = Y(f.y);
      const bulat = (R, w) => { g.beginPath(); g.arc(x, y, R * k, 0, 7); g.fillStyle = w; g.fill(); };
      if (f.jenis === 'batu') bulat(mm(f.r > 1.7 ? .3 : .2), W.hitam); // 205, 204
      if (f.jenis === 'gundukan') bulat(mm(.25), W.coklat); // 109
      if (f.jenis === 'cekungan') { const a = mm(.31) * k, b = mm(.31) * k; g.beginPath(); g.moveTo(x - a, y - b / 2); g.bezierCurveTo(x - a, y + b * .85, x + a, y + b * .85, x + a, y - b / 2); g.lineWidth = mm(.18) * k; g.strokeStyle = W.coklat; g.stroke(); } // 111, selalu menghadap utara
      if (f.jenis === 'pohon') { bulat(mm(.55), '#fff'); g.beginPath(); g.arc(x, y, mm(.36) * k, 0, 7); g.lineWidth = mm(.18) * k; g.strokeStyle = W.hijau; g.stroke(); } // 417
      if (f.jenis === 'pondok') { g.save(); g.translate(x, y); g.rotate(f.hadap); g.fillStyle = W.hitam; g.fillRect(-mm(.25) * k, -mm(.25) * k, mm(.5) * k, mm(.5) * k); g.restore(); } // 521
    }
  }
  for (let x = 100; x < S; x += 300) garis([[x, 0], [x, S]], mm(.12), W.biru); // 601: garis utara magnetis tiap 300 m
  g.strokeStyle = W.hitam; g.lineWidth = 2 * k; g.strokeRect(k, k, S * k - 2 * k, S * k - 2 * k);
  return c;
}

// lintasan ungu (701 sampai 706), dicetak timpa: warna dikalikan supaya detail peta di bawahnya tetap terbaca.
// ke(x,y) mengubah meter ke piksel; z = piksel per meter; maksAngka membatasi ukuran nomor pada peta kecil di layar
function lintasan(g, L, ke, z, tebal = 1, maksAngka = Infinity, S = 0) {
  const R = Math.max(mm(2.5) * z, 8), w = Math.max(mm(.35) * z, 1.5) * tebal, u = L.urutan, P = u.map(o => ke(o.x, o.y)), rF = [R * 4 / 5, R * 6 / 5], sela = mm(.2) * z; g.save();
  const segi = R * (6 / 5) * 2 / Math.sqrt(3); // segitiga bersisi 6 mm: jari-jari luar 3,46 mm
  g.globalCompositeOperation = 'multiply'; g.strokeStyle = g.fillStyle = W.ungu; g.lineWidth = w; g.lineJoin = 'miter';
  for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), ra = (i === 1 ? segi : R) + sela, rb = (i === P.length - 1 ? rF[1] : R) + sela; if (d < ra + rb + 2) continue; const x = (b[0] - a[0]) / d, y = (b[1] - a[1]) / d; g.beginPath(); g.moveTo(a[0] + x * ra, a[1] + y * ra); g.lineTo(b[0] - x * rb, b[1] - y * rb); g.stroke(); }
  { const [a, b] = P, t = Math.atan2(b[1] - a[1], b[0] - a[0]); g.beginPath(); for (let i = 0; i < 3; i++) g.lineTo(a[0] + Math.cos(t + i * 2.0944) * segi, a[1] + Math.sin(t + i * 2.0944) * segi); g.closePath(); g.stroke(); }
  const tinggi = Math.min(Math.max(mm(4) * z, 9), maksAngka); g.font = `${tinggi / .716}px Arial, Helvetica, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const O = ke(0, 0), U = ke(1, 0).map((v, i) => v - O[i]), V = ke(0, 1).map((v, i) => v - O[i]), det = U[0] * V[1] - U[1] * V[0], luar = (x, y) => { if (!S) return 0; const p = x - O[0], q = y - O[1], a = (p * V[1] - q * V[0]) / det, b = (U[0] * q - U[1] * p) / det, m = tinggi * .7 / z; return a < m || b < m || a > S - m || b > S - m ? 9 : 0; };
  for (let i = 1; i < P.length; i++) {
    const [x, y] = P[i]; if (i === P.length - 1) { for (const q of rF) { g.beginPath(); g.arc(x, y, q, 0, 7); g.stroke(); } break; }
    g.beginPath(); g.arc(x, y, R, 0, 7); g.stroke();
    // nomor di luar lingkaran, di arah yang paling jauh dari garis lintasan dan titik lain
    const lebar = tinggi * .78 * String(i).length / 2; let bagus = null;
    for (let t = 0; t < 16; t++) { const a = t * Math.PI / 8, c = Math.cos(a), n = Math.sin(a), j = R + w + Math.abs(c) * lebar + Math.abs(n) * tinggi / 2 + tinggi * .12, nx = x + c * j, ny = y + n * j; let v = 0; for (const q of [P[i - 1], P[i + 1]]) { const e = Math.hypot(q[0] - x, q[1] - y) || 1; v += Math.max(0, (c * (q[0] - x) + n * (q[1] - y)) / e) ** 2; } P.forEach((q, m) => { if (m !== i) v += 3 * Math.max(0, 1 - Math.hypot(q[0] - nx, q[1] - ny) / (R * 1.2 + tinggi)); }); v += .05 * Math.abs(n) + luar(nx, ny); if (!bagus || v < bagus[0] - 1e-6) bagus = [v, nx, ny]; }
    g.fillText(i, bagus[1], bagus[2] + tinggi / 2);
  }
  g.restore();
}

// simbol lembar deskripsi menurut IOF Control Descriptions 2024. Bentuknya diolah dari svg-control-descriptions (ISC, Per Liedman).
const SIM = {
  batu: '<path d="M0-50 57.7 50H-57.7Z" fill="currentColor" stroke="none"/>', tebing: '<path d="M-70 20V-20H70V20M-23.3 20V-15M23.3 20V-15"/>',
  gundukan: '<circle r="30" fill="currentColor" stroke="none"/>', cekungan: '<path d="M-50-50C-75 0-40 45 0 45 40 45 75 0 50-50"/>',
  kolam: '<path d="M-65-45V-55C-65-75-39-75-39-55-39-35-13-35-13-55-13-75 13-75 13-55 13-35 39-35 39-55 39-75 65-75 65-55V-45M-40-10C-60 30-32 66 0 66 32 66 60 30 40-10"/>',
  jalur: '<path d="M-75 75-39 39M-18 18 18-18M39-39 75-75"/>', sungai: '<path d="M-60-80-70-70C-90-50-70-30-50-50-30-70-10-50-30-30-50-10-30 10-10-10 10-30 30-10 10 10-10 30 10 50 30 30 50 10 70 30 50 50 30 70 50 90 70 70L80 60"/>',
  pondok: '<path d="M-50-50H50V50H-50Z" fill="currentColor" stroke="none"/>', pohon: '<path d="M0 40V70M0-70-37 35H37Z"/>', simpang: '<path d="M55-70-55 70M-55-70 0 0"/>',
  sisi: s => `<g transform="rotate(${s * 45})"><circle cy="20" r="55" stroke-width="10"/><circle cy="-65" r="13" fill="currentColor" stroke="none"/></g>`,
  tepi: s => `<g transform="rotate(${s * 45})"><circle r="55" stroke-width="10"/><path d="M0-35V-75"/></g>`,
  start: '<path d="M-56-65V65L57 0Z"/>'
};
const svg = d => `<svg viewBox="-100 -100 200 200" fill="none" stroke="currentColor" stroke-width="12.5" aria-hidden="true">${d || ''}</svg>`;
// [D, E, F, G]: benda, benda kedua, gabungan, letak bendera. Kosong berarti bendera di tengah benda, atau di tengah kaki tebing.
const simbol = t => { const s = { simpangJalur: 'jalur', simpangSungai: 'sungai' }[t.jenis]; return (s ? [SIM[s], SIM[s], SIM.simpang, ''] : [SIM[t.jenis], '', '', t.sisi === null ? '' : (t.jenis === 'kolam' ? SIM.tepi : SIM.sisi)(t.sisi)]).map(d => d && svg(d)); };
const finis = '<svg class="finis" viewBox="-780 -90 1560 180" fill="none" stroke="currentColor" stroke-width="12.5" aria-hidden="true"><circle cx="-700" r="70"/><circle cx="700" r="70"/><circle cx="700" r="48"/><path d="M-555-70-625 0-555 70M555-70 625 0 555 70"/></svg>';
window.Peta = { gambar, lintasan, simbol, svg, SIM, W, finis };
})();
