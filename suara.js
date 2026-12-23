// suara.js: semua suara dibuat dengan perhitungan saat game dibuka, tanpa berkas audio.
// Resep.* menghasilkan Float32Array sehingga bisa diuji dengan Node.
(function (G) {
'use strict';
const { K, acak, jepit } = G.Dunia;
// ---------- alat bantu sintesis
function saring(x, sr, f, q, jenis) { // biquad: lp, hp, bp; f boleh fungsi waktu (detik)
  const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0, b0, b1, b2, a1, a2; const tetap = typeof f !== 'function';
  for (let i = 0; i < x.length; i++) {
    if (i === 0 || (!tetap && i % 32 === 0)) { const w = 2 * Math.PI * Math.min(sr * .45, tetap ? f : f(i / sr)) / sr, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al; a1 = -2 * c / a0; a2 = (1 - al) / a0; if (jenis === 'lp') { b1 = (1 - c) / a0; b0 = b2 = b1 / 2; } else if (jenis === 'hp') { b1 = -(1 + c) / a0; b0 = b2 = -b1 / 2; } else { b0 = al / a0; b1 = 0; b2 = -b0; } }
    const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v;
  }
  return y;
}
const derau = (n, r) => Float32Array.from({ length: n }, () => r() * 2 - 1);
const selubung = (x, sr, naik, turun) => { for (let i = 0; i < x.length; i++) { const t = i / sr; x[i] *= t < naik ? t / naik : Math.exp(-(t - naik) / turun); } return x; };
const tambah = (a, b, g, mulai = 0) => { for (let i = 0; i < b.length && i + mulai < a.length; i++) if (i + mulai >= 0) a[i + mulai] += b[i] * g; return a; };
const puncak = (x, p) => { let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); const n = Math.min(200, x.length); for (let i = 0; i < x.length; i++) { x[i] *= p / (m || 1); if (i > x.length - n) x[i] *= (x.length - i) / n; } return x; };
const hentak = (sr, r, f, kuat) => { const x = new Float32Array(sr * .14 | 0); let fase = 0; for (let i = 0; i < x.length; i++) { const t = i / sr; fase += 2 * Math.PI * (f * (1 + 1.1 * Math.exp(-t * 60))) / sr; x[i] = Math.sin(fase) * Math.exp(-t * 34) * kuat; } return x; };
// butiran: banyak letupan derau pendek, untuk kerikil dan daun kering
function butir(sr, r, dur, n, f0, f1, pj, bentuk) { const x = new Float32Array(sr * dur | 0); for (let i = 0; i < n; i++) { const m = sr * (.006 + .001 * r() * 1000) | 0, L = Math.max(24, sr * pj * (.4 + 1.2 * r()) | 0), b = saring(selubung(derau(L, r), sr, .0004, pj * .35), sr, f0 * Math.pow(f1 / f0, r()), 1.6, 'bp'), t = r(); tambah(x, b, (.25 + r() * r() * 1.3) * bentuk(t), t * (x.length - m) | 0); } return x; }
const gelembung = (sr, f, naik, d) => { const x = new Float32Array(sr * d | 0); let a = 0; for (let i = 0; i < x.length; i++) { const t = i / sr; a += 2 * Math.PI * f * (1 + naik * t / d) / sr; x[i] = Math.sin(a) * Math.exp(-t / d * 4.5) * Math.min(1, t * 900); } return x; };
const duaTahap = t => Math.exp(-Math.pow((t - .12) / .12, 2)) + .75 * Math.exp(-Math.pow((t - .5) / .2, 2)); // tumit lalu ujung kaki

const Resep = {
  jalur(sr, r) { const x = new Float32Array(sr * .26 | 0); tambah(x, hentak(sr, r, 72 + 14 * r(), 1), .95); tambah(x, selubung(saring(derau(sr * .07 | 0, r), sr, 900, .8, 'lp'), sr, .002, .016), 1.1); tambah(x, butir(sr, r, .2, 34, 1300, 4600, .006, duaTahap), .75); return puncak(x, .8); },
  hutan(sr, r) { const x = new Float32Array(sr * .34 | 0); tambah(x, hentak(sr, r, 62 + 10 * r(), 1), .6); tambah(x, butir(sr, r, .3, 95, 1500, 7500, .0055, duaTahap), 1.15); tambah(x, selubung(saring(derau(sr * .22 | 0, r), sr, 3200, .7, 'bp'), sr, .015, .055), .55); if (r() < .3) tambah(x, selubung(saring(derau(sr * .03 | 0, r), sr, 2300, 3, 'bp'), sr, .0004, .005), 3, sr * (.03 + .1 * r()) | 0); return puncak(x, .8); },
  rumput(sr, r) { const x = new Float32Array(sr * .32 | 0); tambah(x, hentak(sr, r, 58 + 8 * r(), 1), .5); const n = saring(saring(derau(sr * .3 | 0, r), sr, t => 2600 + 4200 * Math.sin(Math.min(1, t / .22) * Math.PI), .8, 'bp'), sr, 1100, .7, 'hp'); tambah(x, selubung(n, sr, .05, .075), 1.7); return puncak(x, .62); },
  semak(sr, r) { const x = new Float32Array(sr * .5 | 0); tambah(x, hentak(sr, r, 60, 1), .4); tambah(x, butir(sr, r, .46, 130, 1100, 6200, .011, t => Math.sin(Math.PI * Math.pow(t, .6))), 1); const n = saring(derau(sr * .45 | 0, r), sr, t => 1700 + 2600 * r() * Math.exp(-t * 3), .6, 'bp'); tambah(x, selubung(n, sr, .06, .12), 1); if (r() < .6) for (let i = 0; i < 2; i++) tambah(x, selubung(saring(derau(sr * .04 | 0, r), sr, 1500 + 1300 * r(), 4, 'bp'), sr, .0003, .006), 3.6, sr * (.05 + .25 * r()) | 0); return puncak(x, .85); },
  rawa(sr, r) { const x = new Float32Array(sr * .42 | 0); tambah(x, hentak(sr, r, 52, 1), .55); const n = saring(derau(sr * .34 | 0, r), sr, t => 260 + 900 * Math.pow(Math.min(1, t / .26), 2), 3.2, 'bp'); tambah(x, selubung(n, sr, .05, .1), 2.4); for (let i = 0; i < 6; i++) tambah(x, gelembung(sr, 240 + 420 * r(), .9, .035 + .03 * r()), .3, sr * (.1 + .24 * r()) | 0); tambah(x, selubung(saring(derau(sr * .08 | 0, r), sr, 1500, .7, 'bp'), sr, .002, .02), .6); return puncak(x, .75); },
  air(sr, r) { const x = new Float32Array(sr * .62 | 0); const a = saring(derau(sr * .55 | 0, r), sr, t => 900 + 4300 * Math.exp(-t * 7), .55, 'bp'); tambah(x, selubung(a, sr, .008, .11), 1.7); tambah(x, selubung(saring(derau(sr * .16 | 0, r), sr, 480, .8, 'lp'), sr, .004, .045), 1.5); for (let i = 0; i < 16; i++) tambah(x, gelembung(sr, 480 + 1500 * r(), .5 + r(), .018 + .035 * r()), .1 + .3 * r(), sr * (.05 + .45 * r() * r()) | 0); tambah(x, butir(sr, r, .5, 26, 2600, 8000, .005, t => 1 - t), .4, sr * .08 | 0); return puncak(x, .85); },
  // putaran tanpa sambungan: ujung dicampur silang dengan awal
  putar(x, sr, d) { const n = sr * d | 0, y = x.slice(0, x.length - n); for (let i = 0; i < n; i++) { const t = i / n; y[i] = x[i] * Math.sqrt(t) + x[y.length + i] * Math.sqrt(1 - t); } return y; },
  gemericik(sr, r) { const n = sr * 7 | 0, d = derau(n, r), x = saring(d, sr, 620, .6, 'bp'); for (let i = 0; i < n; i++) x[i] *= .55; tambah(x, saring(d, sr, 2400, .5, 'bp'), .22); for (let i = 0; i < 420; i++) tambah(x, gelembung(sr, 380 * Math.pow(5, r()), .2 + .8 * r(), .02 + .05 * r()), .05 + .2 * r() * r(), r() * n | 0); return puncak(Resep.putar(x, sr, .8), .7); },
  angin(sr, r) { const n = sr * 11 | 0, a = saring(derau(n, r), sr, 420, .5, 'lp'), b = saring(derau(n, r), sr, 2900, .45, 'bp'); const p = [r() * 6, r() * 6, r() * 6]; for (let i = 0; i < n; i++) { const t = i / sr, e = .55 + .22 * Math.sin(t * .57 + p[0]) + .16 * Math.sin(t * 1.27 + p[1]) + .08 * Math.sin(t * 2.6 + p[2]); a[i] = a[i] * 1.5 * e + b[i] * .5 * e * e; } return puncak(Resep.putar(a, sr, 1.5), .6); },
  gesek(sr, r) { const x = butir(sr, r, 3.4, 900, 1100, 6500, .012, () => 1); tambah(x, saring(derau(x.length, r), sr, 2600, .5, 'bp'), .35); return puncak(Resep.putar(x, sr, .4), .6); },
  jangkrik(sr, r) { const n = sr * 5 | 0, x = new Float32Array(n); for (const [f, laju, g, fz] of [[4350, 2.4, .5, 0], [4720, 1.8, .34, .3], [3900, 3, .22, .6]]) for (let i = 0; i < n; i++) { const t = i / sr, k = (t * laju + fz) % 1; if (k < .42) x[i] += g * Math.sin(2 * Math.PI * f * t) * Math.pow(Math.sin(Math.PI * k / .42), .5) * Math.pow(Math.max(0, Math.sin(2 * Math.PI * 31 * t)), 1.5); } return puncak(x, .5); }, // semua laju bulat dalam 5 detik
  burung(sr, r, jenis) { const d = [.9, 1.3, .7, 1.7][jenis], x = new Float32Array(sr * d | 0), nada = (t0, l, f0, f1, g, getar = 0) => { let a = 0; const m = t0 * sr | 0, n = l * sr | 0; for (let i = 0; i < n && m + i < x.length; i++) { const u = i / n, f = f0 + (f1 - f0) * u + getar * Math.sin(u * l * 2 * Math.PI * 28); a += 2 * Math.PI * f / sr; x[m + i] += (Math.sin(a) + .18 * Math.sin(2 * a)) * g * Math.pow(Math.sin(Math.PI * u), .7); } };
    if (jenis === 0) for (let i = 0; i < 5; i++) nada(i * .15, .09, 3600 + 500 * r(), 2700, .8 - i * .08); if (jenis === 1) { nada(0, .34, 2050, 2350, .9); nada(.45, .6, 2350, 1500, .9, 40); } if (jenis === 2) nada(0, .62, 4300, 5000, .7, 420); if (jenis === 3) for (let i = 0; i < 4; i++) nada(i * .4, .22, 640, 560, .9 - .1 * i);
    return puncak(x, .5); },
  napas(sr, r) { const n = sr * .8 | 0, x = saring(derau(n, r), sr, 900, .8, 'bp'), y = saring(derau(n, r), sr, 1900, 1.1, 'bp'); for (let i = 0; i < n; i++) { const t = i / n; x[i] = x[i] * (t < .4 ? 0 : Math.sin(Math.PI * (t - .4) / .6)) * 1.1 + y[i] * (t < .36 ? Math.sin(Math.PI * t / .36) : 0) * .6; } return puncak(x, .5); }
};

// ---------- pemutar
const NAMA = { [K.HUTAN]: 'hutan', [K.BUKA]: 'rumput', [K.SEMIBUKA]: 'rumput', [K.HIJAU1]: 'semak', [K.HIJAU2]: 'semak', [K.HIJAU3]: 'semak', [K.RAWA]: 'rawa', [K.AIR]: 'air', [K.JALUR]: 'jalur', [K.SUNGAI]: 'air' };
const KERAS = { jalur: .5, hutan: .55, rumput: .5, semak: .62, rawa: .6, air: .72 };
let AC = null, induk = null, volume = .7, kaki = 1, isi = null, lp = null, burungNanti = 0, napasNanti = 0, terakhir = '';
const kerasnya = v => 2.6 * v * v; // telinga mendengar secara logaritmis
function siap() { // dipanggil dari klik pemain, karena browser melarang suara sebelum itu
  try {
    if (!AC) { AC = new (G.AudioContext || G.webkitAudioContext)(); induk = AC.createGain(); induk.gain.value = kerasnya(volume); const k = AC.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 4; induk.connect(k).connect(AC.destination); racik(); }
    if (AC.state !== 'running') AC.resume()?.catch?.(() => { });
  } catch { AC = null; }
}
const penyangga = x => { const b = AC.createBuffer(1, x.length, AC.sampleRate); b.getChannelData(0).set(x); return b; };
async function racik() { // dibuat bertahap supaya gambar tidak tersendat
  const sr = AC.sampleRate, r = acak(20261223), tunggu = async () => { if (performance.now() - mulai > 9) { await new Promise(o => setTimeout(o, 4)); mulai = performance.now(); } }; let mulai = performance.now(); isi = {}; lp = {};
  for (let v = 0; v < 5; v++) for (const n of ['jalur', 'hutan', 'rumput', 'semak', 'rawa', 'air']) { (isi[n] ||= []).push(penyangga(Resep[n](sr, r))); await tunggu(); }
  isi.napas = [penyangga(Resep.napas(sr, r)), penyangga(Resep.napas(sr, r))]; isi.burung = [0, 1, 2, 3].map(j => penyangga(Resep.burung(sr, r, j)));
  for (const n of ['angin', 'gemericik', 'gesek', 'jangkrik']) { await tunggu(); const s = AC.createBufferSource(), g = AC.createGain(), p = AC.createStereoPanner?.() || AC.createGain(); s.buffer = penyangga(Resep[n](sr, r)); s.loop = true; g.gain.value = 0; s.connect(g).connect(p).connect(induk); s.start(); lp[n] = { g, p }; }
}
function mainkan(b, keras, laju = 1, geser = 0, lp1 = 0) { if (!AC || AC.state !== 'running' || !b) return; const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = b; s.playbackRate.value = laju; g.gain.value = keras; let u = s.connect(g); if (lp1) { const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp1; u = u.connect(f); } if (AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.value = jepit(geser, -1, 1); u = u.connect(p); } u.connect(induk); s.start(); }
let giliran = 0, langkahAkhir = -1;
function langkah(permukaan, pelan) { const n = NAMA[permukaan]; terakhir = n; kaki = -kaki; if (!isi?.[n]?.length) return; if (AC.currentTime - langkahAkhir < .11) return; langkahAkhir = AC.currentTime; const a = isi[n]; giliran += 1 + Math.floor(Math.random() * Math.max(1, a.length - 1)); const lebat = permukaan === K.HIJAU3 ? 1.25 : permukaan === K.HIJAU1 ? .72 : 1;
  mainkan(a[giliran % a.length], KERAS[n] * lebat * (pelan ? .5 : 1) * (.85 + .3 * Math.random()), (pelan ? .9 : 1) * (.92 + .16 * Math.random()), kaki * .16); if (permukaan === K.HIJAU2 || permukaan === K.HIJAU3) mainkan(isi.hutan?.[giliran % 5], .2, 1, -kaki * .1); }
const ke = (n, v, d = .25, pan) => { const l = lp?.[n]; if (!l) return; l.g.gain.setTargetAtTime(v, AC.currentTime, d); if (pan !== undefined && l.p.pan) l.p.pan.setTargetAtTime(jepit(pan, -.8, .8), AC.currentTime, .15); };
// s: {aktif, permukaan, laju, tenaga, malam, kabut, lebat (0..1 tutupan pohon), dSungai, panSungai}
function sekitar(s) {
  if (!AC || !lp) return; if (!s.aktif) { for (const n in lp) ke(n, 0, .15); return; }
  const gerak = jepit(s.laju / 2.2, 0, 1), semak = { [K.HIJAU1]: .3, [K.HIJAU2]: .6, [K.HIJAU3]: 1 }[s.permukaan] || 0, t = AC.currentTime;
  ke('angin', (s.kabut ? .08 : .2) * (.55 + .45 * s.lebat), 1.2); ke('gesek', .42 * semak * gerak, .09);
  ke('gemericik', s.dSungai < 45 ? .5 * Math.pow(1 - s.dSungai / 45, 2.2) : 0, .3, s.panSungai); ke('jangkrik', s.malam ? .16 : 0, .8);
  if (!s.malam && t > burungNanti) { if (burungNanti && isi.burung) { const jauh = Math.random(), j = Math.random() * 4 | 0; mainkan(isi.burung[j], (.05 + .16 * (1 - jauh)) * (.35 + .65 * s.lebat), .85 + .3 * Math.random(), Math.random() * 1.6 - .8, 7000 - 4500 * jauh); } burungNanti = t + 2.5 + Math.random() * 7; }
  if (s.tenaga < 45 && t > napasNanti && isi.napas) { mainkan(isi.napas[giliran % 2], .1 + .38 * (1 - s.tenaga / 45), .95 + .1 * Math.random()); napasNanti = t + .95 + .9 * s.tenaga / 45; }
}
function nada(f, d, v = .16, jenis = 'sine') { siap(); if (!AC) return; try { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime; o.type = jenis; o.frequency.value = f; g.gain.setValueAtTime(v * 1.6, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(induk); o.start(); o.stop(t + d); } catch { } }
G.Suara = { siap, langkah, sekitar, nada, setVolume(v) { volume = jepit(v, 0, 1); if (AC) induk.gain.setTargetAtTime(kerasnya(volume), AC.currentTime, .05); }, get volume() { return volume; }, Resep, NAMA, get _() { return { AC, induk, isi, lp, terakhir }; } };
})(typeof window === 'undefined' ? globalThis : window);
