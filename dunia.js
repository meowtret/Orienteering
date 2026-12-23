// dunia.js: membangkitkan medan, fitur, dan lintasan dari sebuah kode.
// Tidak menyentuh DOM, jadi bisa diuji dengan Node. Satuan meter; x = timur, y = utara.
(function (G) {
'use strict';
const C = 4;            // jarak titik grid ketinggian
const GR = 8;           // jarak grid pencari rute
const LARI = 4.4, JALAN = 1.9; // m/detik di jalan datar

const TINGKAT = {
  pemula:   { nama: 'Pemula',   ukuran: 800,  titik: 5,  kaki: [110, 250], dekatJalur: 32, jalur: 7, bukaan: .22, lebat: .55, relief: .7,  umpan: 0,  simbolSaja: false, posisi: true,  putarOtomatis: true,  catatOtomatis: true,  bantuan: 0,  jujur: true },
  menengah: { nama: 'Menengah', ukuran: 1000, titik: 7,  kaki: [140, 330], dekatJalur: 90, jalur: 6, bukaan: .16, lebat: .85, relief: .9,  umpan: 2,  simbolSaja: false, posisi: false, putarOtomatis: false, catatOtomatis: false, bantuan: 30, jujur: true },
  mahir:    { nama: 'Mahir',    ukuran: 1200, titik: 9,  kaki: [150, 440], dekatJalur: 999, jalur: 5, bukaan: .13, lebat: 1,   relief: 1.1, umpan: 6,  simbolSaja: true,  posisi: false, putarOtomatis: false, catatOtomatis: false, bantuan: 60, jujur: true },
  elite:    { nama: 'Elite',    ukuran: 1400, titik: 12, kaki: [120, 480], dekatJalur: 999, jalur: 4, bukaan: .1,  lebat: 1.25, relief: 1.3, umpan: 12, simbolSaja: true,  posisi: false, putarOtomatis: false, catatOtomatis: false, bantuan: null, jujur: false }
};
// kelas permukaan
const K = { HUTAN: 0, BUKA: 1, SEMIBUKA: 2, HIJAU1: 3, HIJAU2: 4, HIJAU3: 5, RAWA: 6, AIR: 7, JALUR: 8, SUNGAI: 9 };
const LAJU = [.85, .95, .85, .7, .4, .15, .42, 0, 1, .5]; // sesuai rentang ISOM: hutan 80-100%, hijau 60-80%, 20-60%, di bawah 20%
const NAMA_FITUR = {
  batu: 'Batu besar', tebing: 'Tebing', gundukan: 'Gundukan', cekungan: 'Cekungan kecil', kolam: 'Kolam',
  simpangJalur: 'Persimpangan jalan', simpangSungai: 'Pertemuan sungai', pondok: 'Pondok', pohon: 'Pohon besar'
};
const ARAH = ['utara', 'timur laut', 'timur', 'tenggara', 'selatan', 'barat daya', 'barat', 'barat laut'];

function acak(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hashTeks(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; }
function hash2(i, j, s) { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); h ^= h >>> 16; h = Math.imul(h, 2246822519); return ((h ^ h >>> 13) >>> 0) / 4294967296; }
const jepit = (v, a, b) => v < a ? a : v > b ? b : v;
const halus = t => t * t * (3 - 2 * t);

function derau(x, y, s) { // derau gradien, kira-kira -1..1
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
  const g = (a, b) => { const t = hash2(i + a, j + b, s) * 6.2831853; return Math.cos(t) * (u - a) + Math.sin(t) * (v - b); };
  const p = u * u * u * (u * (u * 6 - 15) + 10), q = v * v * v * (v * (v * 6 - 15) + 10);
  const a = g(0, 0), b = g(1, 0), c = g(0, 1), d = g(1, 1);
  return 1.5 * (a + (b - a) * p + (c - a) * q + (a - b - c + d) * p * q);
}
function fbm(x, y, s, n) { let a = 1, t = 0; for (let k = 0; k < n; k++) { t += a * derau(x, y, s + k * 17); x = x * 2.03 + 5.1; y = y * 2.03 + 1.7; a *= .46; } return t; }

class Tumpukan {
  constructor() { this.k = []; this.v = []; }
  get n() { return this.k.length; }
  isi(k, v) { const K = this.k, V = this.v; let i = K.length; K.push(k); V.push(v); while (i) { const p = i - 1 >> 1; if (K[p] <= k) break; K[i] = K[p]; V[i] = V[p]; i = p; } K[i] = k; V[i] = v; }
  ambil() { const K = this.k, V = this.v, r = V[0], k = K.pop(), v = V.pop(), n = K.length; if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && K[c + 1] < K[c]) c++; if (K[c] >= k) break; K[i] = K[c]; V[i] = V[c]; i = c; } K[i] = k; V[i] = v; } return r; }
}

class Garis { // indeks ruas garis untuk mencari jarak terdekat
  constructor() { this.m = new Map(); this.s = []; }
  tambah(poli) {
    for (let i = 1; i < poli.length; i++) {
      const [ax, ay] = poli[i - 1], [bx, by] = poli[i], r = [ax, ay, bx, by]; this.s.push(r);
      const x0 = Math.floor(Math.min(ax, bx) / 16), x1 = Math.floor(Math.max(ax, bx) / 16), y0 = Math.floor(Math.min(ay, by) / 16), y1 = Math.floor(Math.max(ay, by) / 16);
      for (let q = y0; q <= y1; q++) for (let p = x0; p <= x1; p++) { const k = q * 4096 + p; let l = this.m.get(k); if (!l) this.m.set(k, l = []); l.push(r); }
    }
  }
  dekat(x, y, R) { // {d, x, y}; d = Infinity bila tidak ada dalam R
    let d = Infinity, hx = x, hy = y;
    const x0 = Math.floor((x - R) / 16), x1 = Math.floor((x + R) / 16), y0 = Math.floor((y - R) / 16), y1 = Math.floor((y + R) / 16);
    for (let q = y0; q <= y1; q++) for (let p = x0; p <= x1; p++) {
      const l = this.m.get(q * 4096 + p); if (!l) continue;
      for (const r of l) {
        const vx = r[2] - r[0], vy = r[3] - r[1], L = vx * vx + vy * vy;
        const t = L ? jepit(((x - r[0]) * vx + (y - r[1]) * vy) / L, 0, 1) : 0;
        const px = r[0] + t * vx, py = r[1] + t * vy, e = Math.hypot(x - px, y - py);
        if (e < d) { d = e; hx = px; hy = py; }
      }
    }
    return d <= R ? { d, x: hx, y: hy } : { d: Infinity, x, y };
  }
}
function lembutkan(p, n) {
  for (; n; n--) { if (p.length < 3) return p; const q = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1]; if (i) q.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25]); if (i < p.length - 2) q.push([a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } q.push(p[p.length - 1]); p = q; }
  return p;
}
const jarang = (p, k) => p.filter((_, i) => i % k === 0 || i === p.length - 1);

function buat(kode, idTingkat) {
  const T = TINGKAT[idTingkat], S = T.ukuran, N = S / C + 1, seed = hashTeks(kode.toUpperCase() + '|' + idTingkat), r = acak(seed);
  const s = seed % 100000;
  // 1. ketinggian mentah
  const H = new Float32Array(N * N), arah = r() * 6.283, tx = Math.cos(arah), ty = Math.sin(arah);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i * C, y = j * C, wx = x + 40 * derau(x / 190, y / 190, s + 91), wy = y + 40 * derau(x / 190, y / 190, s + 92);
    const b = fbm(wx / 300, wy / 300, s, 5);
    H[j * N + i] = 70 + T.relief * (34 * b + 8 * derau(wx / 85, wy / 85, s + 7) + 42 * ((x / S - .5) * tx + (y / S - .5) * ty));
  }
  // 2. isi cekungan agar air selalu mengalir keluar, lalu hitung aliran
  const asli = H.slice(), induk = new Int32Array(N * N).fill(-1), urut = [], sudah = new Uint8Array(N * N), q = new Tumpukan();
  for (let i = 0; i < N; i++) for (const k of [i, (N - 1) * N + i, i * N, i * N + N - 1]) if (!sudah[k]) { sudah[k] = 1; q.isi(H[k], k); }
  while (q.n) {
    const k = q.ambil(), i = k % N, j = (k - i) / N; urut.push(k);
    for (let dj = -1; dj < 2; dj++) for (let di = -1; di < 2; di++) {
      const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= N || b >= N) continue;
      const m = b * N + a; if (sudah[m]) continue;
      const naik = .008 + .07 * Math.max(0, .45 + derau(a * C / 34, b * C / 34, s + 61)); // agar sungai di lahan datar berkelok
      sudah[m] = 1; induk[m] = k; if (H[m] < H[k] + naik) H[m] = H[k] + naik; q.isi(H[m], m);
    }
  }
  const alir = new Float32Array(N * N).fill(1);
  for (let n = urut.length - 1; n >= 0; n--) if (induk[urut[n]] >= 0) alir[induk[urut[n]]] += alir[urut[n]];
  const rawa = new Float32Array(N * N);
  for (let k = 0; k < N * N; k++) rawa[k] = jepit((H[k] - asli[k] - 1) / 1.4, 0, 1) * jepit(.55 + 2 * derau((k % N) * C / 75, (k / N | 0) * C / 75, s + 71), 0, 1);

  const D = { kode: kode.toUpperCase(), tingkat: idTingkat, T, S, N, C, H, seed, K, fitur: [], kolam: [], tebing: [], sungai: [], jalur: [] };
  const contoh = (A, x, y) => { x = jepit(x / C, 0, N - 1.001); y = jepit(y / C, 0, N - 1.001); const i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * N + i; return (A[k] * (1 - u) + A[k + 1] * u) * (1 - v) + (A[k + N] * (1 - u) + A[k + N + 1] * u) * v; };
  D.tinggi = (x, y) => contoh(H, x, y);
  D.gradien = (x, y, e = 4) => [(contoh(H, x + e, y) - contoh(H, x - e, y)) / (2 * e), (contoh(H, x, y + e) - contoh(H, x, y - e)) / (2 * e)];

  // 3. sungai
  const gs = D.garisSungai = new Garis(), ambang = 34000 / (C * C), diSungai = new Uint8Array(N * N), anak = new Uint8Array(N * N), simpangSungai = [];
  for (let k = 0; k < N * N; k++) if (alir[k] > ambang && induk[k] >= 0) anak[induk[k]] = 1;
  const hulu = []; for (let k = 0; k < N * N; k++) if (alir[k] > ambang && !anak[k]) hulu.push(k);
  const panjang = k => { let n = 0; while (k >= 0) { n++; k = induk[k]; } return n; };
  hulu.map(k => [panjang(k), k]).sort((a, b) => b[0] - a[0]).forEach(([, k]) => {
    let p = [], temu = false; while (k >= 0) { p.push([k % N * C, (k / N | 0) * C]); if (diSungai[k]) { temu = true; break; } diSungai[k] = 1; k = induk[k]; }
    if (p.length < 10) return;
    p = jarang(p, 4);
    if (temu) { const e = p[p.length - 1], t = gs.dekat(e[0], e[1], 40); if (t.d < 40) { p[p.length - 1] = [t.x, t.y]; if (p.length > 8) simpangSungai.push([t.x, t.y]); } }
    p = lembutkan(p, 3); D.sungai.push(p); gs.tambah(p);
  });
  // 4. vegetasi: dua medan derau dengan ambang kuantil, agar proporsinya terjaga
  const A = new Float32Array(N * N), B = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i * C, y = j * C; A[j * N + i] = fbm(x / 170, y / 170, s + 301, 3); B[j * N + i] = fbm(x / 120, y / 120, s + 501, 4); }
  const kuantil = (X, f) => { const z = Float32Array.from(X).sort(); return z[Math.floor((1 - f) * (z.length - 1))]; };
  const a1 = kuantil(A, T.bukaan), a2 = kuantil(A, T.bukaan + .07), b3 = kuantil(B, .045 * T.lebat), b2 = kuantil(B, .12 * T.lebat), b1 = kuantil(B, .26 * T.lebat);
  D.vegetasi = (x, y) => { // tanpa jalur dan sungai
    for (const p of D.kolam) if (dalamKolam(p, x, y)) return K.AIR;
    if (contoh(rawa, x, y) > .5) return K.RAWA;
    const a = contoh(A, x, y); if (a > a1) return K.BUKA; if (a > a2) return K.SEMIBUKA;
    const b = contoh(B, x, y); return b > b3 ? K.HIJAU3 : b > b2 ? K.HIJAU2 : b > b1 ? K.HIJAU1 : K.HUTAN;
  };
  const tepiKolam = (p, t) => p.r * (1 + .22 * Math.sin(2 * t + p.f) + .1 * Math.sin(3 * t + 2 * p.f));
  function dalamKolam(p, x, y, f = 1) { const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy); return d < p.r * 1.4 && d < f * tepiKolam(p, Math.atan2(dy, dx)); }
  D.tepiKolam = tepiKolam;

  // 5. fitur titik dan perubahan bentuk lahan
  const F = D.fitur, acakTitik = m => [m + r() * (S - 2 * m), m + r() * (S - 2 * m)];
  const lereng = (x, y) => Math.hypot(...D.gradien(x, y, 8));
  const jauh = (x, y, R) => F.every(f => Math.hypot(f.x - x, f.y - y) > R);
  const taruh = (jenis, n, syarat, buatnya) => { for (let c = 0; c < n * 60 && n > 0; c++) { const [x, y] = acakTitik(55); if (!syarat(x, y)) continue; const f = Object.assign({ jenis, x, y }, buatnya(x, y)); F.push(f); n--; } };
  const ubah = (x, y, R, fn) => { for (let j = Math.max(0, Math.ceil((y - R) / C)); j <= Math.min(N - 1, (y + R) / C); j++) for (let i = Math.max(0, Math.ceil((x - R) / C)); i <= Math.min(N - 1, (x + R) / C); i++) { const d = Math.hypot(i * C - x, j * C - y); if (d <= R) H[j * N + i] = fn(H[j * N + i], d, i * C, j * C); } };
  const luas = S * S / 1e6;
  taruh('kolam', Math.round(2 + 1.5 * luas), (x, y) => lereng(x, y) < .11 && gs.dekat(x, y, 40).d > 40 && jauh(x, y, 90), (x, y) => {
    const p = { x, y, r: 11 + r() * 10, f: r() * 6 }; let lv = Infinity;
    for (let t = 0; t < 6.28; t += .3) lv = Math.min(lv, D.tinggi(x + Math.cos(t) * p.r * 1.3, y + Math.sin(t) * p.r * 1.3));
    p.muka = lv - .3; D.kolam.push(p);
    ubah(x, y, p.r * 2.4, (h, d, gx, gy) => { const e = d / tepiKolam(p, Math.atan2(gy - y, gx - x)); return e < 1 ? p.muka - 1.4 * (1 - e * e) - .15 : h + (p.muka + .25 - h) * (1 - halus(jepit((e - 1) / .7, 0, 1))); });
    return { r: p.r };
  });
  const bebas = R => (x, y) => jauh(x, y, R) && gs.dekat(x, y, 26).d > 26 && D.vegetasi(x, y) !== K.RAWA;
  taruh('gundukan', Math.round(5 + 5 * luas), (x, y) => bebas(50)(x, y) && lereng(x, y) < .2, (x, y) => { const t = 3 + r() * 1.6; ubah(x, y, 14, (h, d) => h + t * halus(1 - d / 14)); return {}; });
  taruh('cekungan', Math.round(3 + 4 * luas), (x, y) => bebas(50)(x, y) && lereng(x, y) < .12, (x, y) => { const t = 3 + r(); ubah(x, y, 15, (h, d) => h - t * halus(1 - d / 15)); return {}; });
  taruh('tebing', Math.round(3 + 6 * luas), (x, y) => bebas(48)(x, y) && lereng(x, y) > .13, (x, y) => {
    const g = D.gradien(x, y, 8), L = Math.hypot(...g), nx = g[0] / L, ny = g[1] / L, sx = -ny, sy = nx, l = 8 + r() * 9, p = [];
    ubah(x, y, l + 16, (h, d, gx, gy) => { const u = (gx - x) * sx + (gy - y) * sy, v = (gx - x) * nx + (gy - y) * ny, e = 1 - jepit((Math.abs(u) - l) / 8, 0, 1); return v > 0 && v < 14 ? h + 3.4 * e * halus(jepit(v / 3, 0, 1)) * (1 - halus(jepit((v - 5) / 9, 0, 1))) : h; });
    for (let u = -l; u <= l + .01; u += l / 4) { const w = 2.2 * Math.sin(u / l * 2 + 1) - 1.6; p.push([x + sx * u + nx * w * .4, y + sy * u + ny * w * .4]); }
    D.tebing.push({ p, nx, ny }); return { nx, ny };
  });
  const gt = D.garisTebing = new Garis(); D.tebing.forEach(t => gt.tambah(t.p));
  { // palung sungai: satu kali per titik grid
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const d = gs.dekat(i * C, j * C, 9).d; if (d < 9) H[j * N + i] -= 1.5 * halus(1 - d / 9); }
  }
  // 6. jalur
  const M = Math.floor(S / GR) + 1, gj = D.garisJalur = new Garis(), selJalur = new Uint8Array(M * M), simpang = [];
  const hM = new Float32Array(M * M); const perbaruiHM = () => { for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) hM[j * M + i] = D.tinggi(i * GR, j * GR); }; perbaruiHM();
  const larang = new Uint8Array(M * M);
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const x = i * GR, y = j * GR; if (D.kolam.some(p => dalamKolam(p, x, y, 1.15)) || gt.dekat(x, y, 6).d < 6 || i === 0 || j === 0 || i === M - 1 || j === M - 1) larang[j * M + i] = 1; }
  function cari(ax, ay, bx, by, biaya, hMin) { // A*: biaya(sel dari, sel ke, jarak)
    const g = new Float64Array(M * M).fill(Infinity), ib = new Int32Array(M * M).fill(-1), tutup = new Uint8Array(M * M), Q = new Tumpukan();
    const sel = (x, y) => { let i = jepit(Math.round(x / GR), 1, M - 2), j = jepit(Math.round(y / GR), 1, M - 2); if (larang[j * M + i]) for (let R = 1; R < 5; R++) for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { const p = i + a, q = j + b; if (p > 0 && q > 0 && p < M - 1 && q < M - 1 && !larang[q * M + p]) return q * M + p; } return j * M + i; };
    const m = sel(ax, ay), t = sel(bx, by), ti = t % M, tj = t / M | 0; g[m] = 0; Q.isi(0, m);
    while (Q.n) {
      const k = Q.ambil(); if (k === t) break; if (tutup[k]) continue; tutup[k] = 1; const i = k % M, j = k / M | 0;
      for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { if (!a && !b) continue; const p = i + a, w = j + b; if (p < 0 || w < 0 || p >= M || w >= M) continue; const n = w * M + p; if (larang[n] || tutup[n]) continue; const d = GR * (a && b ? 1.4142 : 1), c = g[k] + biaya(k, n, d); if (c < g[n]) { g[n] = c; ib[n] = k; Q.isi(c + hMin * GR * Math.hypot(p - ti, w - tj), n); } }
    }
    if (g[t] === Infinity) return null; const p = []; for (let k = t; k >= 0; k = ib[k]) p.push(k); return { biaya: g[t], sel: p.reverse() };
  }
  const bJalur = (a, b, d) => { const l = Math.abs(hM[b] - hM[a]) / d; return d * (selJalur[b] ? .4 : 1 + 60 * l * l + .5 * hash2(b, 3, s)); };
  const pinggir = sisi => { const u = (.15 + .7 * r()) * S; return [[8, u], [S - 8, u], [u, 8], [u, S - 8]][sisi]; };
  const buatJalur = (a, b, jenis) => {
    const h = cari(a[0], a[1], b[0], b[1], bJalur, .4); if (!h) return;
    let ruas = [], bag = [];
    const tutupBag = () => { if (bag.length > 3) ruas.push(bag); bag = []; };
    h.sel.forEach(k => { const lama = selJalur[k]; bag.push([k % M * GR, (k / M | 0) * GR, lama]); if (lama) { if (bag.length > 1) tutupBag(); bag = [[k % M * GR, (k / M | 0) * GR, 1]]; } }); tutupBag();
    ruas = ruas.filter(b => b.length > 3);
    for (const b of ruas) {
      let p = jarang(b, 2).map(v => [v[0], v[1]]);
      for (const u of [0, p.length - 1]) if (b[u ? b.length - 1 : 0][2]) { const t = gj.dekat(p[u][0], p[u][1], 24); if (t.d < 24) { p[u] = [t.x, t.y]; if (simpang.every(z => Math.hypot(z[0] - t.x, z[1] - t.y) > 25)) simpang.push([t.x, t.y]); } }
      p = lembutkan(p, 3); D.jalur.push({ p, jenis }); gj.tambah(p);
    }
    for (const k of h.sel) selJalur[k] = 1;
  };
  buatJalur(pinggir(0), pinggir(1), 'jalan'); buatJalur(pinggir(2), pinggir(3), 'setapak');
  for (let i = 2; i < T.jalur; i++) buatJalur(i % 2 ? acakTitik(90) : pinggir(i % 4), acakTitik(90), 'setapak');
  // 7. fitur yang bergantung pada jalur
  taruh('pondok', 2 + Math.round(luas * 2), (x, y) => { const d = gj.dekat(x, y, 20).d; return d > 9 && d < 18 && jauh(x, y, 60) && gs.dekat(x, y, 14).d > 14 && lereng(x, y) < .16 && D.vegetasi(x, y) !== K.RAWA; }, (x, y) => { const t = gj.dekat(x, y, 20); return { hadap: Math.atan2(t.x - x, t.y - y) }; });
  taruh('pohon', 3 + Math.round(luas * 2), (x, y) => D.vegetasi(x, y) === K.BUKA && bebas(45)(x, y) && gj.dekat(x, y, 7).d > 7, () => ({}));
  const syaratBatu = (x, y) => bebas(24)(x, y) && gj.dekat(x, y, 6).d > 6;
  taruh('batu', Math.round(12 * luas), (x, y) => syaratBatu(x, y) && gj.dekat(x, y, 28).d < 28, () => ({ r: 1.3 + r() * .9 }));
  taruh('batu', Math.round(24 * luas), syaratBatu, () => ({ r: 1.2 + r() * 1.1 }));
  simpang.forEach(([x, y]) => F.push({ jenis: 'simpangJalur', x, y })); simpangSungai.forEach(([x, y]) => F.push({ jenis: 'simpangSungai', x, y }));

  // 8. permukaan dan laju
  D.permukaan = (x, y) => { const v = D.vegetasi(x, y); if (v === K.AIR) return v; if (gj.dekat(x, y, 2).d < 1.6) return K.JALUR; if (gs.dekat(x, y, 2).d < 1.1) return K.SUNGAI; return v; };
  D.lajuLereng = m => Math.exp(-3.2 * Math.abs(m + .04)) * 1.13; // turun landai sedikit lebih cepat
  const benda = F.filter(f => f.jenis === 'batu' || f.jenis === 'pondok' || f.jenis === 'pohon').map(f => ({ x: f.x, y: f.y, r: f.jenis === 'batu' ? f.r * .95 : f.jenis === 'pondok' ? 3 : .9 }));
  // 9. pohon hutan: dihitung dari posisi sel, jadi tidak perlu disimpan
  const SELP = 5, peluang = [.4, .008, .06, .5, .55, .6, .06, 0], tembolok = new Map();
  D.SELP = SELP;
  D.pohon = (i, j) => {
    const key = (i + 100) * 8192 + j + 100; if (tembolok.has(key)) return tembolok.get(key);
    let o = null; const x = (i + .12 + .76 * hash2(i, j, s + 11)) * SELP, y = (j + .12 + .76 * hash2(i, j, s + 12)) * SELP;
    if (x > -210 && y > -210 && x < S + 210 && y < S + 210) { /* di luar batas hanya untuk pemandangan */ const v = D.vegetasi(x, y), u = hash2(i, j, s + 13); if (u < peluang[v] && gj.dekat(x, y, 3).d > 2.4 && gs.dekat(x, y, 2).d > 1.6 && gt.dekat(x, y, 3).d > 3 && F.every(f => Math.abs(f.x - x) > 9 || Math.abs(f.y - y) > 9 || Math.hypot(f.x - x, f.y - y) > (f.jenis === 'pondok' || f.jenis === 'pohon' ? 8 : 3.4)) && (!D.bendera || D.bendera.every(b => Math.hypot(b.x - x, b.y - y) > 2.6))) { const w = hash2(i, j, s + 14); o = { x, y, v, jenis: v === K.RAWA ? 2 : v >= K.HIJAU1 ? (w < .55 ? 3 : w < .85 ? 0 : 2) : (w < .5 ? 0 : w < .82 ? 1 : w < .92 ? 2 : 3), s: .8 + .5 * hash2(i, j, s + 15) }; } }
    if (tembolok.size > 60000) tembolok.clear(); tembolok.set(key, o); return o;
  };
  // benturan: menggeser posisi keluar dari benda padat
  D.tabrak = (x0, y0, x, y) => {
    x = jepit(x, 3, S - 3); y = jepit(y, 3, S - 3);
    const dorong = (bx, by, R) => { const d = Math.hypot(x - bx, y - by); if (d < R) { const e = d || 1; x = bx + (x - bx) / e * R; y = by + (y - by) / e * R; } };
    for (const b of benda) if (Math.abs(b.x - x) < 5 && Math.abs(b.y - y) < 5) dorong(b.x, b.y, b.r + .35);
    const ci = Math.floor(x / SELP), cj = Math.floor(y / SELP); for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) { const p = D.pohon(i, j); if (p) dorong(p.x, p.y, .28 * p.s + .3); }
    const t = gt.dekat(x, y, 1.3); if (t.d < 1.3) dorong(t.x, t.y, 1.3);
    if (D.kolam.some(p => dalamKolam(p, x, y))) return D.kolam.some(p => dalamKolam(p, x0, y)) ? D.kolam.some(p => dalamKolam(p, x, y0)) ? [x0, y0] : [x, y0] : [x0, y];
    return [x, y];
  };
  // 10. rute acuan tercepat
  perbaruiHM();
  const lajuSel = new Float32Array(M * M); for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const x = i * GR, y = j * GR; lajuSel[j * M + i] = selJalur[j * M + i] && gj.dekat(x, y, 9).d < 9 ? 1 : gs.dekat(x, y, 4).d < 4 ? .65 : Math.max(.08, LAJU[D.vegetasi(x, y)]); }
  const bRute = (a, b, d) => d / (LARI * .5 * (lajuSel[a] + lajuSel[b]) * D.lajuLereng((hM[b] - hM[a]) / d));
  D.rute = (a, b) => { const h = cari((a.px ?? a.x), (a.py ?? a.y), (b.px ?? b.x), (b.py ?? b.y), bRute, 1 / (LARI * 1.13)); if (!h) return null; const p = h.sel.map(k => [k % M * GR, (k / M | 0) * GR]); p[0] = [a.x, a.y]; p[p.length - 1] = [b.x, b.y]; const l = lembutkan(p, 2); let j = 0; for (let i = 1; i < l.length; i++) j += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); return { waktu: h.biaya, jarak: j, p: l }; };

  // 11. lintasan
  const calon = F.filter(f => f.x > 50 && f.y > 50 && f.x < S - 50 && f.y < S - 50).map(f => {
    let dx = 0, dy = 0, sisi = null, tambahan = '';
    const pilihSisi = R => { const k = Math.floor(r() * 8); sisi = k; dx = Math.sin(k * Math.PI / 4) * R; dy = Math.cos(k * Math.PI / 4) * R; tambahan = (f.jenis === 'kolam' ? ', tepi ' : ', sisi ') + ARAH[k]; };
    if (f.jenis === 'batu') pilihSisi(f.r + 1); else if (f.jenis === 'pondok') pilihSisi(4.2); else if (f.jenis === 'pohon') pilihSisi(2);
    else if (f.jenis === 'kolam') { pilihSisi(1); const p = D.kolam.find(p => p.x === f.x && p.y === f.y), t = Math.atan2(dy, dx), R = tepiKolam(p, t) + 1.6; dx = Math.cos(t) * R; dy = Math.sin(t) * R; }
    else if (f.jenis === 'tebing') { dx = -f.nx * 3; dy = -f.ny * 3; tambahan = ', kaki tebing'; }
    else if (f.jenis === 'gundukan') tambahan = '';
    else if (f.jenis === 'simpangSungai' || f.jenis === 'simpangJalur') { dx = 1.6; dy = 1.2; }
    const x = f.x + dx, y = f.y + dy;
    return { x, y, px: f.jenis === 'tebing' ? f.x - f.nx * 13 : x, py: f.jenis === 'tebing' ? f.y - f.ny * 13 : y, fx: f.x, fy: f.y, jenis: f.jenis, sisi, teks: NAMA_FITUR[f.jenis] + tambahan, dj: gj.dekat(x, y, 100).d };
  }).filter(c => { const v = D.vegetasi(c.x, c.y); return v !== K.AIR && v !== K.HIJAU3 && (T.lebat > 1 || v !== K.HIJAU2); });
  const jr = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const titikJalur = []; for (const j of D.jalur) for (let i = 4; i < j.p.length - 4; i += 6) { const [x, y] = j.p[i]; if (x > 90 && y > 90 && x < S - 90 && y < S - 90 && jauh(x, y, 14)) titikJalur.push({ x, y }); }
  let terbaik = null;
  for (let longgar = 0; longgar < 4 && !terbaik; longgar++) {
    const boleh = calon.filter(c => c.dj < T.dekatJalur + longgar * 30), [k0, k1] = [T.kaki[0] - longgar * 20, T.kaki[1] + longgar * 60];
    for (let c = 0; c < 160; c++) {
      const start = titikJalur[Math.floor(r() * titikJalur.length)]; if (!start) break;
      const l = [start]; let nilai = 0;
      for (let n = 0; n < T.titik; n++) {
        const a = l[l.length - 1], b = l[l.length - 2]; let pil = null, np = -Infinity;
        for (let u = 0; u < 14; u++) {
          const z = boleh[Math.floor(r() * boleh.length)]; if (!z) break; const d = jr(a, z);
          if (d < k0 || d > k1 || l.some(o => jr(o, z) < 75)) continue;
          let v = r() * .8; if (b) { const c1 = ((a.x - b.x) * (z.x - a.x) + (a.y - b.y) * (z.y - a.y)) / (jr(a, b) * d); v -= c1 < -.8 ? 2 : c1 > .9 ? .5 : 0; }
          if (l.some(o => o.jenis === z.jenis)) v -= .35; if (n > T.titik - 3) v -= jr(z, start) / 400;
          if (v > np) { np = v; pil = z; }
        }
        if (!pil) { nilai = -Infinity; break; } nilai += np; l.push(pil);
      }
      if (nilai === -Infinity) continue;
      const akhir = l[l.length - 1]; let fin = null, fv = Infinity;
      for (const t of titikJalur) { const d = jr(t, akhir); if (d < 60 || d > 260 || jr(t, start) < 25 || l.slice(1).some(o => jr(o, t) < 40)) continue; const v = Math.abs(d - 120) + jr(t, start) * .5; if (v < fv) { fv = v; fin = t; } }
      if (!fin) continue; nilai -= fv / 200;
      if (!terbaik || nilai > terbaik.nilai) terbaik = { nilai, l, fin };
    }
    if (terbaik) { // pastikan setiap kaki dapat dicapai
      const l = [...terbaik.l, terbaik.fin], rr = []; for (let i = 1; i < l.length; i++) rr.push(D.rute(l[i - 1], l[i]));
      if (rr.some(x => !x)) terbaik = null; else terbaik.rute = rr;
    }
  }
  if (!terbaik) return null;
  const kodeBebas = []; for (let i = 31; i < 100; i++) if (i !== 66 && i !== 68 && i !== 86 && i !== 89 && i !== 98 && i !== 99) kodeBebas.push(i);
  const ambilKode = () => kodeBebas.splice(Math.floor(r() * kodeBebas.length), 1)[0];
  const titik = terbaik.l.slice(1).map((c, i) => ({ ...c, no: i + 1, kode: ambilKode() }));
  const umpan = [];
  for (const c of calon.map(c => [r(), c]).sort((a, b) => a[0] - b[0]).map(z => z[1])) { if (umpan.length >= T.umpan) break; const d = Math.min(...titik.map(t => jr(t, c))); if (d > 38 && d < 140 && umpan.every(u => jr(u, c) > 40) && jr(c, terbaik.fin) > 40 && jr(c, terbaik.l[0]) > 40) umpan.push({ ...c, kode: ambilKode() }); }
  const start = { x: terbaik.l[0].x, y: terbaik.l[0].y }, finis = { x: terbaik.fin.x, y: terbaik.fin.y };
  const urutan = [start, ...titik, finis]; let lurus = 0; for (let i = 1; i < urutan.length; i++) lurus += jr(urutan[i - 1], urutan[i]);
  D.lintasan = { start, titik, finis, umpan, urutan, lurus, rute: terbaik.rute, acuan: terbaik.rute.reduce((a, b) => a + b.waktu, 0) };
  D.bendera = [...titik, ...umpan, start, finis]; tembolok.clear();
  return D;
}
function buatPasti(kode, tingkat) { // beberapa kode tidak menghasilkan lintasan; turunkan kode turunannya secara tetap
  for (let i = 0; i < 20; i++) { const d = buat(i ? kode + '~' + i : kode, tingkat); if (d) { d.kode = kode.toUpperCase(); return d; } }
  throw new Error('Medan tidak dapat dibuat');
}

// garis kontur dengan marching squares, dirangkai menjadi polyline
function kontur(D, jarak) {
  const { H, N, C } = D; let lo = Infinity, hi = -Infinity; for (const h of H) { if (h < lo) lo = h; if (h > hi) hi = h; }
  const hasil = [];
  for (let L = Math.ceil(lo / jarak) * jarak; L <= hi; L += jarak) {
    const lv = L + .0013, sambung = new Map(), pos = new Map();
    const titik = (k, x, y) => { if (!pos.has(k)) pos.set(k, [x, y]); return k; };
    const hub = (a, b) => { (sambung.get(a) || sambung.set(a, []).get(a)).push(b); (sambung.get(b) || sambung.set(b, []).get(b)).push(a); };
    for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) {
      const k = j * N + i, a = H[k] - lv, b = H[k + 1] - lv, c = H[k + N + 1] - lv, d = H[k + N] - lv, m = (a > 0) | (b > 0) << 1 | (c > 0) << 2 | (d > 0) << 3; if (!m || m === 15) continue;
      const bw = () => titik(2 * k, (i + a / (a - b)) * C, j * C), kn = () => titik(2 * (k + 1) + 1, (i + 1) * C, (j + b / (b - c)) * C), at = () => titik(2 * (k + N), (i + d / (d - c)) * C, (j + 1) * C), kr = () => titik(2 * k + 1, i * C, (j + a / (a - d)) * C);
      switch (m) { case 1: case 14: hub(kr(), bw()); break; case 2: case 13: hub(bw(), kn()); break; case 3: case 12: hub(kr(), kn()); break; case 4: case 11: hub(kn(), at()); break; case 6: case 9: hub(bw(), at()); break; case 7: case 8: hub(kr(), at()); break; case 5: hub(kr(), at()); hub(bw(), kn()); break; case 10: hub(kr(), bw()); hub(kn(), at()); break; }
    }
    const pakai = new Set(), jalan = a => { const p = [a]; pakai.add(a); for (let k = a; ;) { const n = sambung.get(k).find(z => !pakai.has(z)); if (n === undefined) break; pakai.add(n); p.push(n); k = n; } return p; };
    for (const [k, v] of sambung) if (v.length === 1 && !pakai.has(k)) hasil.push({ L, tutup: false, p: jalan(k).map(z => pos.get(z)) });
    for (const k of sambung.keys()) if (!pakai.has(k)) { const p = jalan(k).map(z => pos.get(z)); if (p.length > 4) hasil.push({ L, tutup: true, p }); }
  }
  return hasil;
}
G.Dunia = { buat: buatPasti, kontur, TINGKAT, K, LAJU, LARI, JALAN, ARAH, NAMA_FITUR, hash2, hashTeks, acak, jepit, derau };
})(typeof window === 'undefined' ? globalThis : window);
