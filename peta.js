// peta.js: menggambar peta orienteering dari data medan, lembar deskripsi titik, dan lintasan.
(function () {
'use strict';
const { K } = Dunia;
const W = { ungu: '#b0259c', coklat: '#c0621a', biru: '#1f9ad6', hitam: '#16140f' };
// putih = hutan mudah dilalui; hijau = makin lambat; kuning = terbuka
const WARNA = { [K.HUTAN]: [255, 255, 255], [K.BUKA]: [255, 197, 74], [K.SEMIBUKA]: [255, 227, 166], [K.HIJAU1]: [204, 235, 190], [K.HIJAU2]: [140, 208, 122], [K.HIJAU3]: [62, 160, 74], [K.RAWA]: [255, 255, 255], [K.AIR]: [120, 200, 238] };

function gambar(D, opsi = {}) {
  const k = opsi.skala || 2, S = D.S, c = document.createElement('canvas'); c.width = c.height = S * k;
  const g = c.getContext('2d'), X = x => x * k, Y = y => (S - y) * k; g.fillStyle = '#fff'; g.fillRect(0, 0, S * k, S * k);
  const garis = (p, w, warna, dash) => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))); g.lineWidth = w * k; g.strokeStyle = warna; g.setLineDash((dash || []).map(v => v * k)); g.stroke(); g.setLineDash([]); };
  g.lineJoin = g.lineCap = 'round';
  if (!opsi.konturSaja) {
    const t = document.createElement('canvas'); t.width = t.height = S; const tg = t.getContext('2d'), im = tg.createImageData(S, S), d = im.data;
    for (let py = 0, o = 0; py < S; py++) for (let px = 0; px < S; px++, o += 4) { const v = D.vegetasi(px + .5, S - py - .5), w = v === K.RAWA && py % 6 < 2 ? [96, 184, 228] : WARNA[v]; d[o] = w[0]; d[o + 1] = w[1]; d[o + 2] = w[2]; d[o + 3] = 255; }
    tg.putImageData(im, 0, 0); g.drawImage(t, 0, 0, S * k, S * k);
  }
  // kontur, interval 5 m; tiap kontur kelima lebih tebal
  const h = D._kontur || (D._kontur = Dunia.kontur(D, 5));
  for (const z of h) {
    const p = z.p, w = (z.L % 25 === 0 ? 2.2 : 1.3) * k; g.beginPath();
    if (z.tutup) { const n = p.length, m = i => [(p[i % n][0] + p[(i + 1) % n][0]) / 2, (p[i % n][1] + p[(i + 1) % n][1]) / 2]; const a = m(0); g.moveTo(X(a[0]), Y(a[1])); for (let i = 1; i <= n; i++) { const b = m(i); g.quadraticCurveTo(X(p[i % n][0]), Y(p[i % n][1]), X(b[0]), Y(b[1])); } }
    else { g.moveTo(X(p[0][0]), Y(p[0][1])); for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(X(p[i][0]), Y(p[i][1]), X((p[i][0] + p[i + 1][0]) / 2), Y((p[i][1] + p[i + 1][1]) / 2)); g.lineTo(X(p[p.length - 1][0]), Y(p[p.length - 1][1])); }
    g.lineWidth = w; g.strokeStyle = W.coklat; g.stroke();
    if (z.tutup && p.length > 6) { // garis kecil ke arah turun pada cekungan
      let mx = 0, my = 0; p.forEach(q => { mx += q[0]; my += q[1]; }); mx /= p.length; my /= p.length;
      if (D.tinggi(mx, my) < z.L) for (const f of [0, .25, .5, .75]) { const q = p[Math.floor(f * p.length)], e = Math.hypot(mx - q[0], my - q[1]) || 1; garis([q, [q[0] + (mx - q[0]) / e * 4, q[1] + (my - q[1]) / e * 4]], 1.3, W.coklat); }
    }
  }
  if (!opsi.konturSaja) {
    for (const p of D.kolam) { g.beginPath(); for (let t = 0; t < 6.3; t += .15) { const R = D.tepiKolam(p, t); g.lineTo(X(p.x + Math.cos(t) * R), Y(p.y + Math.sin(t) * R)); } g.closePath(); g.fillStyle = '#78c8ee'; g.fill(); g.lineWidth = 1.3 * k; g.strokeStyle = W.hitam; g.stroke(); }
    for (const p of D.sungai) garis(p, 2.4, W.biru);
    g.lineCap = 'butt';
    for (const j of D.jalur) if (j.jenis === 'jalan') garis(j.p, 3.4, W.hitam); else garis(j.p, 2.3, W.hitam, [13, 3]);
    for (const t of D.tebing) { garis(t.p, 3, W.hitam); for (const [x, y] of t.p) garis([[x, y], [x - t.nx * 5.5, y - t.ny * 5.5]], 1.5, W.hitam); }
    for (const f of D.fitur) {
      const x = X(f.x), y = Y(f.y);
      const bulat = (R, w) => { g.beginPath(); g.arc(x, y, R * k, 0, 7); g.fillStyle = w; g.fill(); };
      if (f.jenis === 'batu') bulat(f.r > 1.7 ? 3 : 2.4, W.hitam);
      if (f.jenis === 'gundukan') bulat(2.7, W.coklat);
      if (f.jenis === 'cekungan') { g.beginPath(); g.arc(x, y - 1 * k, 3.4 * k, 0, Math.PI); g.lineWidth = 1.8 * k; g.strokeStyle = W.coklat; g.stroke(); }
      if (f.jenis === 'pohon') { bulat(4, '#fff'); g.beginPath(); g.arc(x, y, 3.6 * k, 0, 7); g.lineWidth = 2 * k; g.strokeStyle = '#1f8a3a'; g.stroke(); }
      if (f.jenis === 'pondok') { g.save(); g.translate(x, y); g.rotate(f.hadap); g.fillStyle = W.hitam; g.fillRect(-3.8 * k, -3.8 * k, 7.6 * k, 7.6 * k); g.restore(); }
    }
  }
  for (let x = 125; x < S; x += 250) garis([[x, 0], [x, S]], .9, '#2b7fc0'); // garis utara
  g.strokeStyle = W.hitam; g.lineWidth = 2 * k; g.strokeRect(k, k, S * k - 2 * k, S * k - 2 * k);
  return c;
}

// lintasan ungu. ke(x,y) mengubah meter ke piksel; z = piksel per meter
function lintasan(g, L, ke, z, tebal = 1) {
  const R = Math.max(25 * z, 9), w = Math.max(3 * z, 1.6) * tebal, u = L.urutan, P = u.map(o => ke(o.x, o.y)); g.save();
  g.strokeStyle = g.fillStyle = W.ungu; g.lineWidth = w; g.globalAlpha = .88; g.lineJoin = 'round';
  for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), ra = i === 1 ? R * 1.05 : R, rb = i === P.length - 1 ? R * 1.1 : R; if (d < ra + rb + 3) continue; const x = (b[0] - a[0]) / d, y = (b[1] - a[1]) / d; g.beginPath(); g.moveTo(a[0] + x * ra, a[1] + y * ra); g.lineTo(b[0] - x * rb, b[1] - y * rb); g.stroke(); }
  { const [a, b] = P, t = Math.atan2(b[1] - a[1], b[0] - a[0]); g.beginPath(); for (let i = 0; i < 3; i++) g.lineTo(a[0] + Math.cos(t + i * 2.0944) * R * 1.05, a[1] + Math.sin(t + i * 2.0944) * R * 1.05); g.closePath(); g.stroke(); }
  g.font = `600 ${Math.max(34 * z, 13)}px Barlow, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 1; i < P.length; i++) {
    const [x, y] = P[i]; g.beginPath(); g.arc(x, y, i === P.length - 1 ? R * 1.1 : R, 0, 7); g.stroke();
    if (i === P.length - 1) { g.beginPath(); g.arc(x, y, R * .78, 0, 7); g.stroke(); break; }
    const a = P[i - 1], b = P[i + 1]; let vx = 2 * x - a[0] - b[0], vy = 2 * y - a[1] - b[1], e = Math.hypot(vx, vy); if (e < 1) { vx = 1; vy = -1; e = 1.41; }
    const nx = x + vx / e * R * 1.75, ny = y + vy / e * R * 1.75; g.save(); g.globalAlpha = 1; g.lineWidth = Math.max(5 * z, 3); g.strokeStyle = 'rgba(255,255,255,.75)'; g.strokeText(i, nx, ny); g.fillText(i, nx, ny); g.restore();
  }
  g.restore();
}

// simbol lembar deskripsi, mengikuti bentuk umum simbol IOF
const SIM = {
  batu: '<path d="M12 5 20 19H4Z" fill="currentColor"/>', tebing: '<path d="M3 8H21M5 8v8M9.7 8v8M14.3 8v8M19 8v8"/>',
  gundukan: '<circle cx="12" cy="12" r="4.5" fill="currentColor"/>', cekungan: '<path d="M5 7a7 9 0 0 0 14 0"/>',
  kolam: '<ellipse cx="12" cy="12" rx="9" ry="6.5"/><path d="M7 12q2.5-3 5 0t5 0"/>',
  simpangJalur: '<path d="M12 21v-8L5 4M12 13l7-9" stroke-dasharray="4 2"/>', simpangSungai: '<path d="M12 21v-7q-1-5-7-10M12 14q1-5 7-10"/>',
  pondok: '<rect x="6" y="6" width="12" height="12" fill="currentColor"/>', pohon: '<path d="M12 21v-7"/><circle cx="12" cy="9" r="5.5"/>',
  puncak: '<path d="M5 18 12 7l7 11"/><circle cx="12" cy="5" r="1.8" fill="currentColor"/>', dasar: '<path d="M5 6l7 11 7-11"/><circle cx="12" cy="19" r="1.8" fill="currentColor"/>', kaki: '<path d="M6 4v13h13"/><circle cx="11" cy="12" r="1.8" fill="currentColor"/>',
  sisi: s => `<g transform="rotate(${s * 45} 12 12)"><circle cx="12" cy="13" r="4.2"/><path d="M12 8.800V3"/><circle cx="12" cy="4" r="1.8" fill="currentColor"/></g>`
};
const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">${d || ''}</svg>`;
const simbol = t => [svg(SIM[t.jenis]), svg(t.sisi !== null ? SIM.sisi(t.sisi) : t.jenis === 'gundukan' ? SIM.puncak : t.jenis === 'cekungan' ? SIM.dasar : t.jenis === 'tebing' ? SIM.kaki : '')];
window.Peta = { gambar, lintasan, simbol, svg, SIM, W };
})();
