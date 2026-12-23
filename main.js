// main.js: menu, gerak pelari, peta di tangan, pencatatan titik, dan hasil lomba.
{
'use strict';
const $ = i => document.getElementById(i), { TINGKAT, K, LAJU, LARI, JALAN, ARAH, jepit } = Dunia, TAU = Math.PI * 2;
const simpanan = { baca(k, d) { try { return JSON.parse(localStorage.getItem('titik-kontrol-' + k)) ?? d; } catch { return d; } }, tulis(k, v) { try { localStorage.setItem('titik-kontrol-' + k, JSON.stringify(v)); } catch { } } };
const jam = t => { t = Math.max(0, Math.round(t)); const h = t / 3600 | 0, m = (t / 60 | 0) % 60, s = String(t % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`; };
const km = m => m >= 1000 ? (m / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(m) + ' m';
const aman = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const selisih = a => { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI; };
const tenang = matchMedia('(prefers-reduced-motion: reduce)').matches;
const kini = new Date(), kodeHari = 'HARI-' + [kini.getFullYear(), String(kini.getMonth() + 1).padStart(2, '0'), String(kini.getDate()).padStart(2, '0')].join('-');
let sentuh = matchMedia('(pointer: coarse)').matches; const setSentuh = v => { sentuh = v; document.body.classList.toggle('sentuh', v); }; setSentuh(sentuh);

let D = null, V = null, gambarPeta = null, kunciDunia = '', pil = null, L = null, mode = 'menu';
const P = { rot: 0, cx: 0, cy: 0, z: 1, besar: false }; // peta di tangan

// ---------- menu
const KET = {
  pemula: '5 titik, sekitar 1 km, dekat jalan. Peta berputar sendiri, posisimu terlihat, ada pemandu.',
  menengah: '7 titik, sekitar 2 km. Posisi tidak terlihat, peta diputar sendiri dengan kompas.',
  mahir: '9 titik, sekitar 3 km, keluar dari jalan. Deskripsi hanya simbol, ada bendera pengecoh.',
  elite: '12 titik, sekitar 4 km. Tanpa bantuan. Salah catat tidak diberi tahu sampai finis.' };
$('tingkat').insertAdjacentHTML('beforeend', Object.entries(TINGKAT).map(([k, t]) => `<label><input type="radio" name="tingkat" id="t-${k}" value="${k}"><b>${t.nama}</b><span>${KET[k]}</span></label>`).join(''));
function isiMenu(p) { $('t-' + (TINGKAT[p.tingkat] ? p.tingkat : 'pemula')).checked = true; $('kode').value = p.kode; $('tempo').value = p.tempo; $('kualitas').value = p.kualitas; $('oMalam').checked = p.malam; $('oKabut').checked = p.kabut; $('oTanpaKompas').checked = p.tanpaKompas; $('oKontur').checked = p.kontur; }
function bacaMenu() { return { tingkat: document.querySelector('[name=tingkat]:checked').value, kode: $('kode').value.trim().toUpperCase() || kodeHari, tempo: $('tempo').value, kualitas: $('kualitas').value, malam: $('oMalam').checked, kabut: $('oKabut').checked, tanpaKompas: $('oTanpaKompas').checked, kontur: $('oKontur').checked }; }
const kodeBaru = () => Array.from({ length: 5 }, () => 'ABCDEFGHJKLMNPRSTUVWXYZ'[Math.random() * 23 | 0]).join('');
$('kodeAcak').onclick = () => { $('kode').value = kodeBaru(); };
$('atur').onchange = () => simpanan.tulis('pilihan', { ...bacaMenu(), kode: '', v: 2 });
$('atur').onsubmit = e => { e.preventDefault(); Suara.siap(); if (mode === 'menu') mulaiLomba(bacaMenu()); };
$('belajar').onclick = () => layarBelajar();

const jedaGambar = () => new Promise(r => setTimeout(r, 30));
async function siapkan(p) {
  const kunci = [p.kode, p.tingkat, p.kualitas, p.malam, p.kabut].join('|'); pil = p;
  if (kunci !== kunciDunia) {
    $('muat').hidden = false; $('muat').textContent = 'Menyiapkan medan…'; await jedaGambar();
    if (V) { V.buang(); V.R.forceContextLoss(); V = null; }
    D = Dunia.buat(p.kode, p.tingkat);
    const c = document.createElement('canvas'); $('panggung').replaceChildren(c); pasangKanvas(c);
    const kual = p.kualitas === 'otomatis' ? (sentuh ? 'ringan' : 'tinggi') : p.kualitas;
    try { V = await Adegan.buat(D, c, { ...p, kualitas: kual, otomatis: p.kualitas === 'otomatis', tenang, lapor: (a, b) => { $('muat').textContent = `Memuat gambar medan… ${a} dari ${b}`; } }); } catch (e) { console.error(e); $('muat').textContent = /Gagal memuat/.test(e.message) ? 'Gambar medan gagal dimuat. Periksa koneksi, lalu muat ulang halaman ini.' : 'Perangkat atau browser ini tidak mendukung grafis 3D (WebGL). Coba browser lain yang lebih baru.'; throw e; }
    ukur(); $('muat').textContent = 'Menanam pohon…'; await jedaGambar();
    const s = D.lintasan.start; for (let i = 0; i < 80 && V.muat(s.x, s.y); i++) if (i % 3 === 2) await jedaGambar(); V.hangatkan();
    kunciDunia = kunci;
  }
  gambarPeta = Peta.gambar(D, { skala: sentuh ? 1.5 : 2, konturSaja: p.kontur }); $('muat').hidden = true;
}
function ukur() { if (V) V.ukuran(innerWidth, innerHeight); }
addEventListener('resize', ukur);

async function mulaiLomba(p, pulih) {
  mode = 'muat'; await document.fonts?.ready; await siapkan(p); $('menu').hidden = true; $('layar').hidden = true; $('hud').hidden = false;
  const T = D.T, l = D.lintasan, a = Math.atan2(l.titik[0].x - l.start.x, l.titik[0].y - l.start.y);
  L = pulih || { x: l.start.x, y: l.start.y, arah: a, dongak: -.05, laju: 0, tenaga: 100, waktu: 0, hukuman: 0, catat: [], jejak: [[l.start.x, l.start.y, 0]], diam: [0], jauh: 0 };
  Object.assign(L, { tampil: 0, otomatis: false, langkah: 0, pesanSampai: 0 });
  P.rot = T.putarOtomatis ? L.arah : 0; P.zKecil = sentuh ? Math.min(innerWidth, innerHeight) < 500 ? .5 : .62 : .85; P.zBesar = Math.min(innerWidth, innerHeight) / 620; petaBesar(false); pusatkan();
  $('kompas').style.display = p.tanpaKompas ? 'none' : ''; $('tPosisi').hidden = T.bantuan === null || T.posisi; $('tPosisi').textContent = `Posisi saya (+${T.bantuan} dtk)`; $('pesan').hidden = true;
  hudSasaran(); mode = 'siap';
  $('mlJudul').textContent = `${T.nama}, medan ${D.kode}`; $('mlIsi').textContent = pulih ? 'Permainan dimuat ulang. Lombamu dilanjutkan dari posisi terakhir.' : `${l.titik.length} titik kontrol, ${km(l.lurus)} garis lurus. Rute acuan ${jam(l.acuan)}. Kamu berdiri di segitiga ungu pada peta.`;
  $('mlTombol').textContent = pulih ? 'Lanjutkan' : 'Ambil peta, mulai waktu'; L.tercatat = !!pulih; $('mulaiLayar').hidden = false; $('mlTombol').focus();
}
$('mlTombol').onclick = () => { if (!L.tercatat) { L.tercatat = true; Papan.catat('mulai', pil.tingkat); } Suara.siap(); $('mulaiLayar').hidden = true; mode = 'lari'; $('mlTombol').blur(); bunyi(660, .12); kunciMouse(); };

// ---------- suara
const bunyi = Suara.nada;
let sekitarNanti = 0; function suaraSekitar(t) { // diperbarui beberapa kali per detik
  if (t < sekitarNanti) return; sekitarNanti = t + 120; if (mode !== 'lari' || !L) return Suara.sekitar({ aktif: false });
  const g = D.garisSungai.dekat(L.x, L.y, 45), a = Math.atan2(g.x - L.x, g.y - L.y) - L.arah, ci = Math.floor(L.x / D.SELP), cj = Math.floor(L.y / D.SELP); let n = 0; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (D.pohon(ci + i, cj + j)) n++;
  Suara.sekitar({ aktif: true, permukaan: D.permukaan(L.x, L.y), laju: L.laju, tenaga: L.tenaga, malam: pil.malam, kabut: pil.kabut, lebat: Math.min(1, n / 16), dSungai: g.d, panSungai: Math.sin(a) * Math.min(1, g.d / 6) });
}
function aturVolume(v, sumber) { v = jepit(+v, 0, 100); Suara.setVolume(v / 100); simpanan.tulis('volume', v); for (const i of ['volume', 'jVolume']) if ($(i) && i !== sumber) $(i).value = v; }
$('volume').oninput = e => aturVolume(e.target.value, 'volume'); $('volume').onchange = () => { Suara.siap(); bunyi(880, .12); };

// ---------- masukan
const tombol = new Set(), joy = { x: 0, y: 0, id: null };
const kunciMouse = () => { if (sentuh || P.besar) return; try { const q = $('panggung').firstChild.requestPointerLock?.(); q?.catch?.(() => { }); } catch { } };
const lepasMouse = () => { if (document.pointerLockElement) document.exitPointerLock(); };
const toleh = (dx, dy, k) => { if (!L) return; L.arah = (L.arah + dx * k + TAU) % TAU; L.dongak = jepit(L.dongak - dy * k, -1.2, 1.1); };
function pasangKanvas(c) {
  let id = null, lx = 0, ly = 0, geser = 0;
  c.onpointerdown = e => { if (e.pointerType === 'touch' && !sentuh) setSentuh(true); if (mode !== 'lari') return; id = e.pointerId; lx = e.clientX; ly = e.clientY; geser = 0; if (P.besar && e.pointerType !== 'touch') petaBesar(false); try { c.setPointerCapture(id); } catch { } if (e.pointerType !== 'touch') kunciMouse(); };
  c.onpointermove = e => { if (mode !== 'lari') return; if (document.pointerLockElement === c) return toleh(jepit(e.movementX, -200, 200), jepit(e.movementY, -200, 200), .0021); if (e.pointerId !== id) return; geser += Math.abs(e.clientX - lx) + Math.abs(e.clientY - ly); toleh(e.clientX - lx, e.clientY - ly, e.pointerType === 'touch' ? .006 : .004); lx = e.clientX; ly = e.clientY; };
  c.onpointerup = c.onpointercancel = e => { if (e.pointerId !== id) return; id = null; if (e.type === 'pointerup' && mode === 'lari' && P.besar && geser < 12) petaBesar(false); }; // ketuk di luar peta menutupnya, geser tetap menoleh
}
addEventListener('keydown', e => {
  if (mode === 'menu' && e.code === 'Escape' && $('aTutup')) return tutupLayar();
  if (mode === 'jeda' && (e.code === 'KeyP' || e.code === 'Escape')) return lanjut();
  if (mode !== 'lari' || e.ctrlKey || e.metaKey) return;
  if (/^(Arrow|Space|Tab)/.test(e.code)) e.preventDefault(); if (e.repeat) return; tombol.add(e.code);
  switch (e.code) { case 'KeyM': case 'Tab': petaBesar(!P.besar); break; case 'KeyR': setOtomatis(!L.otomatis); break; case 'Space': catat(); break; case 'KeyN': luruskan(); break; case 'KeyH': tampilPosisi(); break; case 'KeyP': jeda(); break; case 'KeyW': case 'KeyS': setOtomatis(false); break; case 'Escape': if (P.besar) petaBesar(false); break; }
});
addEventListener('keyup', e => tombol.delete(e.code)); addEventListener('blur', () => tombol.clear());
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (mode === 'lari') jeda(); Suara.sekitar({ aktif: false }); } });
{ const t = $('tongkat'), i = t.firstChild, atur = e => { const r = t.getBoundingClientRect(); const R = r.width / 2; let x = (e.clientX - r.left - R) / (R * .74), y = (e.clientY - r.top - R) / (R * .74); const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } joy.x = x; joy.y = -y; i.style.transform = `translate(${x * R * .64}px,${y * R * .64}px)`; };
  t.onpointerdown = e => { joy.id = e.pointerId; t.setPointerCapture(e.pointerId); setOtomatis(false); atur(e); }; t.onpointermove = e => { if (e.pointerId === joy.id) atur(e); }; t.onpointerup = t.onpointercancel = () => { joy.id = null; joy.x = joy.y = 0; i.style.transform = ''; }; }
// Browser HP tidak membuat klik untuk jari kedua, jadi tombol lomba menanggapi sentuhan langsung supaya tetap bisa dipakai sambil memegang tongkat
for (const n of ['kanan', 'aksi', 'alatPeta']) { const el = $(n), jari = new Map(); el.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b && e.pointerType === 'touch') jari.set(e.pointerId, b); }); addEventListener('pointercancel', e => jari.delete(e.pointerId)); addEventListener('pointerup', e => { const b = jari.get(e.pointerId); if (!b) return; jari.delete(e.pointerId); const r = b.getBoundingClientRect(); if (e.clientX > r.left - 12 && e.clientX < r.right + 12 && e.clientY > r.top - 12 && e.clientY < r.bottom + 12) b.click(); }); el.addEventListener('touchend', e => { if (e.cancelable && e.target.closest('button')) e.preventDefault(); }, { passive: false }); }
function setOtomatis(v) { if (!L) return; L.otomatis = v; $('tLari').textContent = v ? 'Berhenti' : 'Lari otomatis'; }
$('tLari').onclick = () => setOtomatis(!L.otomatis); $('tCatat').onclick = () => catat(); $('tPeta').onclick = () => petaBesar(!P.besar); $('tJeda').onclick = () => jeda(); $('tPosisi').onclick = e => { e.currentTarget.blur(); tampilPosisi(); };

// ---------- peta di tangan
const kakiKe = () => D.T.jujur ? L.catat.filter(c => c.benar).length : Math.min(L.catat.length, D.lintasan.titik.length); // titik terakhir yang dianggap selesai
function pusatkan() { const u = D.lintasan.urutan, i = kakiKe(), a = u[i], b = u[Math.min(i + 1, u.length - 1)]; P.cx = (a.x + b.x) / 2; P.cy = (a.y + b.y) / 2; P.geser = false; const d = Math.hypot(a.x - b.x, a.y - b.y), w = $('petaBungkus').clientWidth || 300; if (!D.T.posisi && !P.besar) P.zKecil = jepit(w / (d + 110), .35, 1.4); }
function petaBesar(v) { P.besar = v; $('petaBungkus').classList.toggle('besar', v); $('alatPeta').hidden = !v; $('lembar').hidden = !v || innerWidth < 560 && D.T.jujur && !D.T.simbolSaja; $('tPeta').textContent = v ? 'Tutup peta' : 'Peta'; if (v) { lepasMouse(); isiLembar(); } }
function luruskan() { if (pil.tanpaKompas) return pesan('Latihan tanpa kompas: putar peta sendiri dengan mencocokkan medan.'); P.rot = L.arah; }
function tanjakan() { let n = 0; for (const r of D.lintasan.rute) { let h = null; for (const [x, y] of r.p) { const v = D.tinggi(x, y); if (h !== null && v > h) n += v - h; h = v; } } return Math.round(n / 5) * 5; }
function isiLembar() { // lembar deskripsi: A nomor, B kode, C benda yang mana, D benda, E benda kedua, F gabungan, G letak bendera, H lain-lain
  const l = D.lintasan, s = D.T.simbolSaja, k = D.T.jujur ? kakiKe() : -1, sel = a => a.map(x => `<td>${x}</td>`).join(''), S = Peta.SIM, n = l.titik.length, a = l.titik[n - 1], jauhFinis = Math.round(Math.hypot(a.x - l.finis.x, a.y - l.finis.y) / 10) * 10, kol = s ? 8 : 7;
  const baris = (A, B, q, teks) => sel(s ? [A, B, '', ...q, ''] : [A, B, ...q, teks]);
  $('lembar').innerHTML = `<table${s ? '' : ' class="berteks"'}><tr><td colspan="${kol}"><b>${D.T.nama}</b> &nbsp; ${(l.lurus / 1000).toFixed(1).replace('.', ',')} km &nbsp; ${l.tanjakan ??= tanjakan()} m</td></tr><tr class="tebal">${baris(Peta.svg(S.start), '', [Peta.svg(S.jalur), '', '', ''], 'Start, di jalan')}</tr>` + l.titik.map((t, i) => `<tr class="${i < k ? 'lalu' : i === k ? 'kini' : ''}${i % 3 === 2 || i === n - 1 ? ' tebal' : ''}">${baris(`<b>${t.no}</b>`, t.kode, Peta.simbol(t), t.teks)}</tr>`).join('') + `<tr><td colspan="${kol}" class="keFinis">${Peta.finis}<b>${jauhFinis} m</b></td></tr></table>`; }
$('alatPeta').onclick = e => { const a = e.target.dataset.a; if (!a) return; e.target.blur(); if (a === 'tutup') petaBesar(false); if (a === 'besar') zum(1.3); if (a === 'kecil') zum(1 / 1.3); if (a === 'kiri') P.rot += .26; if (a === 'kanan') P.rot -= .26; if (a === 'lurus') luruskan(); };
const zum = f => { const k = P.besar ? 'zBesar' : 'zKecil'; P[k] = jepit(P[k] * f, .25, 4); };
{ const b = $('peta'), jari = new Map(); let cubit = 0, gerak = 0;
  b.onpointerdown = e => { jari.set(e.pointerId, [e.clientX, e.clientY]); b.setPointerCapture(e.pointerId); gerak = 0; cubit = 0; };
  b.onpointermove = e => { const j = jari.get(e.pointerId); if (!j) return; const dx = e.clientX - j[0], dy = e.clientY - j[1]; j[0] = e.clientX; j[1] = e.clientY; gerak += Math.abs(dx) + Math.abs(dy); if (jari.size === 2) { const [p, q] = [...jari.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (cubit) zum(d / cubit); cubit = d; return; } const z = P.besar ? P.zBesar : P.zKecil, c = Math.cos(P.rot), s = Math.sin(P.rot); P.cx = jepit(P.cx - (dx * c - dy * s) / z, 0, D.S); P.cy = jepit(P.cy + (dx * s + dy * c) / z, 0, D.S); P.geser = true; };
  b.onpointerup = b.onpointercancel = e => { jari.delete(e.pointerId); cubit = 0; if (e.type === 'pointerup' && gerak < 6 && !P.besar) petaBesar(true); };
  b.addEventListener('wheel', e => { e.preventDefault(); zum(Math.exp(-e.deltaY * .0015)); }, { passive: false }); }
addEventListener('wheel', e => { if (mode === 'lari' && document.pointerLockElement) zum(Math.exp(-e.deltaY * .0015)); }, { passive: true });
function gambarTangan() {
  const c = $('peta'), dpr = Math.min(devicePixelRatio || 1, 2), w = c.clientWidth, h = c.clientHeight; if (!w) return; if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
  if (D.T.putarOtomatis && !pil.tanpaKompas) P.rot = L.arah; if (D.T.posisi && !P.geser) { P.cx = L.x; P.cy = L.y; }
  const g = c.getContext('2d'), z = P.besar ? P.zBesar : P.zKecil, co = Math.cos(P.rot), si = Math.sin(P.rot), k = gambarPeta.width / D.S;
  const ke = (x, y) => { const dx = x - P.cx, dy = y - P.cy; return [w / 2 + (dx * co - dy * si) * z, h / 2 - (dx * si + dy * co) * z]; };
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#e9e5d6'; g.fillRect(0, 0, w, h); g.save(); g.translate(w / 2, h / 2); g.rotate(-P.rot); g.scale(z / k, z / k); g.translate(-P.cx * k, -(D.S - P.cy) * k); g.imageSmoothingQuality = 'high'; g.drawImage(gambarPeta, 0, 0); g.restore();
  Peta.lintasan(g, D.lintasan, ke, z, 1, P.besar ? 34 : 18, D.S);
  if (D.T.posisi || L.tampil > 0) { const [x, y] = ke(L.x, L.y), a = L.arah - P.rot; g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, -12); g.lineTo(8, 9); g.lineTo(0, 5); g.lineTo(-8, 9); g.closePath(); g.fillStyle = '#e0261c'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); g.fill(); g.restore(); }
}
$('cincin').innerHTML = Array.from({ length: 24 }, (_, i) => `<path d="M0-46v${i % 6 ? 5 : 9}" transform="rotate(${i * 15})" stroke="#17251d" stroke-width="${i % 6 ? 1 : 2.4}"/>`).join('');

// ---------- pencatatan
function pesan(t, d = 5) { $('pesan').textContent = t; $('pesan').hidden = !t; if (L) L.pesanSampai = performance.now() + d * 1000; }
function hudSasaran() {
  const l = D.lintasan, n = l.titik.length, i = kakiKe(), t = l.titik[i]; let h;
  if (!D.T.jujur) h = `<span class="angka">${L.catat.length}</span><small>catatan<br>dari ${n} titik</small>`;
  else if (!t) h = `<span class="angka">Finis</span><small>lingkaran ganda</small>`;
  else { const s = Peta.simbol(t); h = `<span class="angka">${t.no}</span><small><b>Kode ${t.kode}</b>${D.T.simbolSaja ? '' : '<br>' + t.teks}</small>${D.T.simbolSaja ? s.join('') : ''}`; }
  $('sasaran').innerHTML = h;
}
const jr = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function catat(otomatis) {
  const l = D.lintasan, dekat = [...l.titik, ...l.umpan].map(t => [jr(t, L), t]).sort((a, b) => a[0] - b[0])[0], R = otomatis ? 4 : 3.4;
  if (jr(l.finis, L) < 4 && !otomatis) return sampaiFinis();
  if (!dekat || dekat[0] > R) { if (!otomatis) pesan('Tidak ada bendera dalam jangkauan. Mendekatlah sampai sekitar 3 meter.', 3); return; }
  const t = dekat[1], i = L.catat.filter(c => c.benar).length, benar = l.titik[i] === t; if (otomatis && !benar) return;
  const akhir = L.catat[L.catat.length - 1]; if (akhir && akhir.kode === t.kode) return pesan(`Kode ${t.kode} sudah tercatat.`, 3);
  L.catat.push({ kode: t.kode, benar, no: benar ? t.no : null, waktu: L.waktu + L.hukuman, jauh: L.jauh, n: L.jejak.length }); L.jejak.push([L.x, L.y, L.waktu]);
  if (benar) L.diam.push(0);
  if (!D.T.jujur) { bunyi(880, .18); pesan(`Tercatat: kode ${t.kode}. Cocokkan dengan lembar deskripsimu.`); }
  else if (benar) { bunyi(880, .1); setTimeout(() => bunyi(1175, .18), 110); const b = l.titik[i + 1]; pesan(b ? `Titik ${t.no} tercatat. Berikutnya titik ${b.no}, kode ${b.kode}.` : `Titik ${t.no} tercatat. Semua lengkap, sekarang ke finis.`); }
  else { bunyi(220, .35, .12, 'square'); const b = l.titik[i], sudah = l.titik.indexOf(t); pesan(sudah >= 0 && sudah < i ? `Titik ini sudah kamu catat tadi.` : b ? `Salah bendera: ini kode ${t.kode}, yang dicari ${b.kode}. Periksa lagi posisimu di peta.` : 'Semua titik sudah lengkap. Menuju finis.', 6); }
  if (benar || !D.T.jujur) pusatkan(); hudSasaran(); if (P.besar) isiLembar();
}
function sampaiFinis() { const n = D.lintasan.titik.length, b = L.catat.filter(c => c.benar).length; if (b < n && D.T.jujur) return pesan(`Belum lengkap. Kamu masih harus mencatat titik ${b + 1}.`, 4); selesai(b < n ? 'mp' : 'sah'); }
function tampilPosisi() { const T = D.T; if (T.bantuan === null || T.posisi || L.tampil > 0) return; L.hukuman += T.bantuan; L.tampil = 5; P.cx = L.x; P.cy = L.y; pesan(`Posisimu tampil di peta selama 5 detik. Waktu bertambah ${T.bantuan} detik.`); }
let ptAkhir = 0; function pandu(t) { // pemandu untuk tingkat pemula
  if (!D.T.posisi || t < L.pesanSampai || t - ptAkhir < 700) return; ptAkhir = t; const u = D.lintasan.urutan, b = u[kakiKe() + 1], d = jr(b, L), a = selisih(Math.atan2(b.x - L.x, b.y - L.y) - L.arah), nama = b.no ? `titik ${b.no}` : 'finis', s = D.permukaan(L.x, L.y); let q;
  if (L.jauh < 3) q = `Panah merah adalah kamu. Ikuti garis ungu ke ${nama}. ${sentuh ? 'Geser tongkat kiri untuk berlari.' : 'Tekan W untuk berlari, gerakkan mouse untuk menoleh.'}`;
  else if (d < 45) q = b.no ? `Sudah dekat, sekitar ${Math.round(d / 5) * 5} meter. Cari bendera jingga-putih: ${b.teks.toLowerCase()}.` : 'Gerbang FINIS sudah dekat.';
  else if (Math.abs(a) > .9) q = `Garis ke ${nama} ada di ${Math.abs(a) > 2.4 ? 'belakangmu' : a > 0 ? 'sebelah kananmu' : 'sebelah kirimu'}. ${Math.abs(a) > 2.4 ? 'Berbaliklah.' : 'Boleh memutar kalau kamu memang mengikuti jalan.'}`;
  else if (s === K.HIJAU2 || s === K.HIJAU3 || s === K.HIJAU1) q = 'Semak ini memperlambatmu. Di peta warnanya hijau, makin tua makin lebat.';
  else if (s === K.JALUR) q = `Kamu di jalan, garis hitam pada peta. Di sinilah lari paling cepat. Jarak ke ${nama}: ${km(d)}.`;
  else q = `Jarak ke ${nama}: ${km(d)}. Cocokkan bentuk bukit di depanmu dengan garis cokelat di peta.`;
  $('pesan').textContent = q; $('pesan').hidden = false;
}

// ---------- jeda dan layar
function buka(h, sempit) { lepasMouse(); tombol.clear(); $('layar').innerHTML = `<div class="lembaran ${sempit ? 'sempit' : ''}">${h}</div>`; $('layar').hidden = false; $('layar').querySelector('button')?.focus({ preventScroll: true }); }
function jeda() { if (mode !== 'lari') return; mode = 'jeda'; buka('<h2>Dijeda</h2><p>Waktu berhenti sampai kamu kembali.</p><label class="volume">Volume suara<input type="range" id="jVolume" min="0" max="100" step="5"></label><button class="utama" id="jLanjut">Lanjutkan lomba</button><button id="jBelajar">Cara membaca peta</button><button id="jUlang">Ulangi dari start</button><button id="jHenti">Akhiri dan lihat hasil</button>', 1); $('jVolume').value = $('volume').value; $('jVolume').oninput = e => aturVolume(e.target.value, 'jVolume'); $('jVolume').onchange = () => bunyi(880, .12); $('jLanjut').onclick = lanjut; $('jBelajar').onclick = () => layarBelajar(1); $('jUlang').onclick = () => mulaiLomba(pil); $('jHenti').onclick = () => selesai('henti'); }
function lanjut() { Suara.siap(); $('layar').hidden = true; mode = 'lari'; kunciMouse(); }
function layarBelajar(dariJeda) {
  const s = Peta.svg, kot = (d, w) => `<svg viewBox="0 0 46 34">${w ? `<rect width="46" height="34" fill="${w}"/>` : ''}${d || ''}</svg>`;
  const w = Peta.W, LG = [[kot(`<path d="M2 26q12-20 24-10t20-8M2 33q14-18 25-10t19-8" fill="none" stroke="${w.coklat}" stroke-width="2"/>`), 'Garis kontur, beda tinggi 5 m, tiap garis kelima lebih tebal. Rapat berarti terjal.'], [kot('', '#fff'), 'Putih: hutan yang bisa dilari, 80 sampai 100% kecepatan'], [kot('', '#fdbf51'), 'Kuning: lahan terbuka, cepat'], [kot('<g fill="#fff"><circle cx="8" cy="8" r="4"/><circle cx="23" cy="8" r="4"/><circle cx="38" cy="8" r="4"/><circle cx="15" cy="17" r="4"/><circle cx="31" cy="17" r="4"/><circle cx="8" cy="26" r="4"/><circle cx="23" cy="26" r="4"/><circle cx="38" cy="26" r="4"/></g>', '#ffdda5'), 'Kuning muda berbintik putih: semak rendah dengan pohon jarang'], [kot('<path d="M15 0h16v34H15z" fill="#89cc8c"/><path d="M31 0h15v34H31z" fill="#2bb24b"/>', '#c4e2bd'), 'Hijau: 60 sampai 80%, 20 sampai 60%, dan di bawah 20% kecepatan'], [kot(`<path d="M0 5h46M0 12h46M0 19h46M0 26h46" stroke="${w.biru}" stroke-width="2.3"/>`), 'Rawa, lambat'], [kot(`<path d="M2 24q12-16 22-8t20-8" fill="none" stroke="${w.biru}" stroke-width="2.7"/>`), 'Sungai kecil, bisa diseberangi'], [kot(`<ellipse cx="23" cy="17" rx="15" ry="10" fill="${w.biru}" stroke="${w.hitam}" stroke-width="2.5"/>`), 'Kolam bergaris tepi hitam, tidak bisa dilewati'], [kot(`<path d="M0 11h46" stroke="${w.hitam}" stroke-width="4.5"/><path d="M0 24h46" stroke="${w.hitam}" stroke-width="3.2" stroke-dasharray="20 3"/>`), 'Jalan dan jalan setapak'], [kot(`<circle cx="15" cy="17" r="3" fill="${w.hitam}"/><circle cx="31" cy="17" r="4.5" fill="${w.hitam}"/>`), 'Batu besar, dan yang lebih besar'], [kot(`<path d="M5 12h36M7 12v9M15 12v9M23 12v9M31 12v9M39 12v9" stroke="${w.hitam}" stroke-width="2"/><path d="M4 12h38" stroke="${w.hitam}" stroke-width="5"/>`), 'Tebing, tidak bisa dilewati. Garis kecil menunjuk ke bawah.'], [kot(`<circle cx="13" cy="17" r="3.8" fill="${w.coklat}"/><path d="M27 13c0 9 12 9 12 0" fill="none" stroke="${w.coklat}" stroke-width="2.7"/>`), 'Gundukan dan cekungan kecil'], [kot(`<rect x="8" y="13" width="8" height="8" fill="${w.hitam}"/><circle cx="33" cy="17" r="5.4" fill="none" stroke="${w.hijau}" stroke-width="2.7"/>`), 'Pondok dan pohon besar'], [kot(`<g fill="none" stroke="${w.ungu}" stroke-width="2"><path d="M12 17 2 11v12z"/><circle cx="23" cy="17" r="6"/><circle cx="38" cy="17" r="5"/><circle cx="38" cy="17" r="7.3"/></g>`), 'Start, titik kontrol, lalu finis. Benderanya tepat di tengah lingkaran.'], [kot(`<path d="M12 0v34M34 0v34" stroke="${w.biru}" stroke-width="1.8"/>`), 'Garis utara, jaraknya 300 m']];
  buka(`<h2>Cara membaca peta</h2><ol><li><b>Luruskan peta.</b> Putar peta sampai garis utaranya sejajar dengan jarum merah kompas. Yang ada di depanmu kini ada di bagian atas peta.</li><li><b>Pilih rute, bukan garis lurus.</b> Garis ungu hanya urutan. Memutar lewat jalan sering lebih cepat daripada menerobos hijau atau tanjakan.</li><li><b>Pilih titik serang.</b> Cari benda yang mudah ditemukan di dekat bendera, misalnya persimpangan, lalu berjalan pelan dari sana.</li><li><b>Periksa kode.</b> Nomor di atas bendera harus sama dengan kode di lembar deskripsi.</li></ol><div class="legenda">${LG.map(([a, b]) => `<div>${a}<span>${b}</span></div>`).join('')}</div>
  <h3>Lembar deskripsi</h3><p>Tiap baris menjelaskan satu titik. Contoh ini berarti titik 3, kode 47, batu besar, bendera di sisi timur laut. Kolom letak yang kosong berarti bendera ada di tengah benda, atau di tengah kaki tebing.</p><table class="contoh"><tr><td><b>3</b></td><td>47</td><td></td><td>${s(Peta.SIM.batu)}</td><td></td><td></td><td>${s(Peta.SIM.sisi(1))}</td><td></td></tr><tr><th>Nomor</th><th>Kode</th><th>Yang mana</th><th>Benda</th><th>Benda kedua</th><th>Gabungan</th><th>Letak</th><th>Lain</th></tr></table>
  <h3>Kendali</h3><p>${sentuh ? 'Tongkat kiri untuk bergerak, geser layar untuk menoleh, tombol Peta untuk memperbesar peta, Catat saat berada di bendera.' : 'W A S D bergerak, mouse atau panah kiri-kanan menoleh, Shift jalan pelan, R lari otomatis, M peta besar, Q dan E memutar peta, N meluruskan peta, Spasi mencatat titik, H menampilkan posisi, P jeda.'}</p><button class="utama" id="bTutup">${dariJeda ? 'Lanjutkan lomba' : 'Kembali ke menu'}</button>`);
  $('bTutup').onclick = dariJeda ? lanjut : () => { $('layar').hidden = true; }; $('layar').firstChild.scrollTop = 0;
}

// ---------- pemain dan ranking
const LATIHAN = { malam: 'malam', kabut: 'kabut', tanpaKompas: 'tanpa kompas', kontur: 'peta kontur' }, latihanDari = p => Object.keys(LATIHAN).filter(k => p[k]).join(','), namaLatihan = s => s ? ', ' + s.split(',').map(k => LATIHAN[k]).join(', ') : '';
const desimal = t => String(+t).replace('.', ',') + '×';
function segarkanPemain() { $('bAkun').textContent = Papan.nama || 'Buat akun atau masuk'; $('bAkun').title = Papan.nama ? 'Akunmu' : ''; }
function tabel(d, umum, maks = 50) {
  if (!d.baris.length) return `<p>${umum ? 'Belum ada hasil di tingkat ini.' : 'Belum ada hasil di lintasan ini.'} Jadilah yang pertama.</p>`;
  const b = d.baris.filter((x, i) => i < maks || x.saya);
  return `<table class="ranking"><thead><tr><th>No.</th><th>Pemain</th>${umum ? '<th>Lintasan</th><th>Poin</th>' : '<th>Tempo</th><th>Waktu</th><th>Poin</th>'}</tr></thead><tbody>${b.map((x, i) => `<tr class="${x.saya ? 'saya' : ''}${i === maks ? ' lompat' : ''}"><td>${+x.no}</td><td>${aman(x.nama)}${x.saya ? ' (kamu)' : ''}</td>${umum ? `<td>${+x.lintasan}</td><td>${+x.poin}</td>` : `<td>${desimal(x.tempo)}</td><td>${jam(+x.waktu)}</td><td>${+x.poin}</td>`}</tr>`).join('')}</tbody></table>${d.jumlah > b.length ? `<p class="kecil">${+d.jumlah} pemain seluruhnya.</p>` : ''}`;
}
function formAkun(el, beres) { // dipakai di menu dan di layar hasil
  let baru = true; const lukis = () => {
    el.innerHTML = `<form class="akun">${Papan.online ? `<div class="tab"><button type="button" aria-pressed="${baru}">Buat akun</button><button type="button" aria-pressed="${!baru}">Masuk</button></div>` : ''}<label>Username<input type="text" class="biasa" name="username" maxlength="16" autocomplete="username" autocapitalize="none" spellcheck="false" required></label>${Papan.online ? `<label>Kata sandi<input type="password" name="sandi" maxlength="72" autocomplete="${baru ? 'new-password' : 'current-password'}" required></label>` : ''}<p class="kecil">${!Papan.online ? 'Username dan ranking di sini hanya tersimpan di perangkat ini.' : baru ? 'Username terlihat oleh semua pemain. Minimal 6 karakter untuk kata sandi, dan jangan pakai kata sandi akunmu yang lain.' : 'Lupa kata sandi? Hubungi pengelola game.'}</p><p class="galat" role="alert" hidden></p><button class="utama">${!Papan.online ? 'Pakai username ini' : baru ? 'Buat akun' : 'Masuk'}</button></form>`;
    el.querySelectorAll('.tab button').forEach((b, i) => b.onclick = () => { baru = !i; lukis(); el.querySelector('input').focus(); });
    el.querySelector('form').onsubmit = async e => { e.preventDefault(); e.stopPropagation(); const f = e.target, g = f.querySelector('.galat'), b = f.querySelector('.utama'); if (b.disabled) return; b.disabled = true; g.hidden = true;
      try { await Papan[baru ? 'daftar' : 'masuk'](f.elements.username.value.trim(), f.elements.sandi?.value || ''); segarkanPemain(); beres(); } catch (x) { g.textContent = x.message; g.hidden = false; b.disabled = false; } };
  }; lukis();
}
const tutupLayar = () => { $('layar').hidden = true; $('layar').innerHTML = ''; if (mode === 'menu') $('menu').hidden = false; };
function layarAkun() {
  $('menu').hidden = true; // popup berdiri sendiri, menu baru tampil setelah ditutup
  buka(`<h2></h2>${Papan.nama ? '' : '<p>Dengan akun, hasil lombamu masuk ranking.</p>'}<div id="akunIsi"></div><button id="aTutup">${Papan.nama ? 'Kembali ke menu' : 'Main tanpa akun'}</button>`, 1); const h = $('layar').querySelector('h2'); $('aTutup').onclick = tutupLayar;
  if (!Papan.nama) { h.textContent = 'Akun pemain'; formAkun($('akunIsi'), tutupLayar); if (sentuh) document.activeElement?.blur(); else $('akunIsi').querySelector('input').focus({ preventScroll: true }); return; }
  h.textContent = Papan.nama; $('akunIsi').innerHTML = `<div class="akun"><button id="aKeluar">${Papan.online ? 'Keluar dari akun' : 'Ganti username'}</button><button id="aHapus">Hapus akun dan semua hasilnya</button></div>`;
  $('aKeluar').onclick = async () => { await Papan.keluar(); segarkanPemain(); layarAkun(); };
  $('aHapus').onclick = () => { $('akunIsi').innerHTML = `<form class="akun"><p>Username dan semua hasilmu di ranking akan dihapus. Ini tidak bisa dibatalkan.</p>${Papan.online ? '<label>Kata sandi<input type="password" name="sandi" autocomplete="current-password" required></label>' : ''}<p class="galat" role="alert" hidden></p><button>Hapus akun</button></form>`; $('akunIsi').querySelector('form').onsubmit = async e => { e.preventDefault(); const g = e.target.querySelector('.galat'); try { await Papan.hapus(e.target.elements.sandi?.value || ''); segarkanPemain(); tutupLayar(); } catch (x) { g.textContent = x.message; g.hidden = false; } }; };
}
function layarRanking() {
  const p = bacaMenu(); let umum = false, giliran = 0;
  buka(`<h2>Ranking</h2><div class="tab"><button aria-pressed="true">Lintasan ini</button><button aria-pressed="false">Umum</button></div><label>Tingkat<select id="rTingkat">${Object.entries(TINGKAT).map(([k, t]) => `<option value="${k}"${k === p.tingkat ? ' selected' : ''}>${t.nama}</option>`).join('')}</select></label><p class="kecil" id="rKet"></p><div id="rIsi" aria-live="polite"></div><button class="utama" id="rTutup">Kembali ke menu</button>`, 1);
  const muat = async () => { const n = ++giliran, t = $('rTingkat').value, el = $('rIsi'); $('rKet').textContent = (umum ? 'Jumlah poin dari 5 lintasan terbaik tiap pemain. Menyamai waktu acuan bernilai 1000 poin.' : `Medan ${p.kode}${namaLatihan(latihanDari(p))}. Ganti medan atau latihan di menu untuk melihat ranking lain.`) + (Papan.online ? '' : ' Ranking ini hanya mencatat pemain di perangkat ini.'); el.innerHTML = '<p>Memuat ranking…</p>';
    try { const d = await (umum ? Papan.umum(t) : Papan.lintasan({ tingkat: t, kode: p.kode, latihan: latihanDari(p) })); if (n === giliran && el.isConnected) el.innerHTML = tabel(d, umum); } catch (x) { if (n !== giliran || !el.isConnected) return; el.innerHTML = `<p class="galat">${aman(x.message)}</p><button>Coba lagi</button>`; el.querySelector('button').onclick = muat; } };
  const tab = $('layar').querySelectorAll('.tab button'); tab.forEach((b, i) => b.onclick = () => { umum = !!i; tab.forEach((q, j) => q.setAttribute('aria-pressed', i === j)); muat(); }); $('rTingkat').onchange = muat; $('rTutup').onclick = tutupLayar; muat();
}
document.body.classList.toggle('diClaude', !!window.claude); $('ketStatistik').hidden = !Papan.online; $('bAkun').onclick = layarAkun; $('bRanking').onclick = layarRanking; segarkanPemain();
function rankingHasil(el, h) { // h kosong kalau lomba tidak sah
  const c = { tingkat: pil.tingkat, kode: D.kode, latihan: latihanDari(pil) };
  const tampil = async catatan => { el.innerHTML = '<h3>Ranking lintasan ini</h3><p>Memuat ranking…</p>'; let isi; try { isi = tabel(await Papan.lintasan(c), false, 10); } catch (x) { isi = catatan ? '' : `<p class="galat">${aman(x.message)}</p>`; } if (el.isConnected) el.innerHTML = `<h3>Ranking lintasan ini</h3>${catatan ? `<p class="galat">${aman(catatan)}</p>` : ''}${isi}`; };
  const kirim = async () => { el.innerHTML = '<h3>Ranking lintasan ini</h3><p>Mengirim hasil…</p>'; h.nama = Papan.nama; try { await Papan.kirim(h); } catch (x) { segarkanPemain(); if (x.kode === 'sesi') return minta(x.message); return tampil(x.kode === 'jaringan' ? 'Hasilmu belum terkirim karena ranking tidak bisa dihubungi. Hasil disimpan dan dikirim lagi saat game dibuka berikutnya.' : x.message); } tampil(); };
  const minta = k => { const lama = h.nama; el.innerHTML = `<h3>Masukkan hasilmu ke ranking</h3>${k ? `<p>${aman(k)}</p>` : ''}<div></div>`; formAkun(el.lastChild, k ? () => Papan.nama === lama ? tampil() : kirim() : kirim); };
  if (!h) return tampil(); if (Papan.nama) kirim(); else minta();
}

// ---------- hasil
function selesai(status) {
  mode = 'hasil'; if (status === 'sah') Papan.catat('selesai', pil.tingkat); L.jejak.push([L.x, L.y, L.waktu]); bunyi(status === 'sah' ? 988 : 330, .5); $('hud').hidden = true; const l = D.lintasan, total = L.waktu + L.hukuman, sah = L.catat.filter(c => c.benar);
  const batas = [{ waktu: 0, jauh: 0, n: 0 }, ...sah]; if (status === 'sah') batas.push({ waktu: total, jauh: L.jauh, n: L.jejak.length });
  const kaki = batas.slice(1).map((b, i) => ({ nama: i < l.titik.length ? i + 1 : 'Finis', waktu: b.waktu - batas[i].waktu, jauh: b.jauh - batas[i].jauh, acuan: l.rute[i].waktu, diam: L.diam[i] || 0, a: batas[i].n, b: b.n }));
  const kunci = [D.kode, pil.tingkat, +pil.malam, +pil.kabut, +pil.tanpaKompas, +pil.kontur].join('|'), rekor = simpanan.baca('rekor', {}), lama = rekor[kunci]; if (status === 'sah' && (!lama || total < lama)) { rekor[kunci] = total; simpanan.tulis('rekor', rekor); }
  const rugi = kaki.map(k => [k.waktu - k.acuan, k]).sort((a, b) => b[0] - a[0])[0]; let ulas = '';
  if (rugi && rugi[0] > 15) { const k = rugi[1], ke = k.nama === 'Finis' ? 'finis' : 'titik ' + k.nama, rt = l.rute[kaki.indexOf(k)]; ulas = `Waktu paling banyak hilang menuju ${ke}: ${jam(rugi[0])} di atas acuan. ` + (k.diam > .4 * rugi[0] ? `Kamu berhenti ${jam(k.diam)} di sana. Coba baca kaki berikutnya sambil berlari di jalan.` : k.jauh > rt.jarak * 1.3 ? `Kamu menempuh ${km(k.jauh)}, rute acuan ${km(rt.jarak)}. Lihat di peta tempat rutemu mulai menyimpang.` : 'Jaraknya mirip acuan, jadi penyebabnya medan lambat atau berjalan pelan.'); } else if (kaki.length) ulas = 'Semua kaki dekat dengan rute acuan. Coba tingkat berikutnya atau tambah latihan khusus.';
  const judul = status === 'sah' ? 'Finis' : status === 'mp' ? 'Finis, tetapi titik tidak lengkap' : 'Lomba dihentikan', salah = L.catat.filter(c => !c.benar).map(c => c.kode);
  buka(`<h2>${judul}</h2><div class="hasil"><div><canvas id="petaHasil"></canvas><div class="putar"><button id="hPutar">Putar ulang</button><input type="range" id="hWaktu" min="0" max="1000" value="1000" aria-label="Waktu putar ulang"><span id="hJam" class="angka"></span></div><p class="kecil" style="margin-top:6px"><span class="warnai" style="background:#e0261c"></span>rutemu &nbsp; <span class="warnai" style="background:#1238b8"></span>rute acuan, tercepat menurut hitungan game</p></div>
  <div style="display:grid;gap:14px;align-content:start"><div class="angkaHasil"><div><span class="angka">${jam(total)}</span>waktumu${L.hukuman ? `, termasuk ${L.hukuman} dtk bantuan` : ''}</div><div><span class="angka">${jam(l.acuan)}</span>acuan</div>${status === 'sah' && lama ? `<div><span class="angka">${jam(Math.min(lama, total))}</span>${total < lama ? 'rekor baru' : 'rekormu'}</div>` : ''}</div>
  ${status !== 'sah' ? `<p>${sah.length} dari ${l.titik.length} titik tercatat benar.${status === 'mp' ? ` Pada lomba sungguhan hasil ini tidak sah.` : ''}</p>` : ''}${salah.length ? `<p>Bendera salah yang tercatat: kode ${salah.join(', ')}.</p>` : ''}<p>${ulas}</p><section id="hRanking" class="rankingHasil"></section>
  ${kaki.length ? `<table><thead><tr><th>Titik</th><th>Waktu</th><th>Acuan</th><th>Jarak</th><th>Berhenti</th></tr></thead><tbody>${kaki.map((k, i) => `<tr data-i="${i}"><td><button>${k.nama}</button></td><td>${jam(k.waktu)}</td><td>${jam(k.acuan)}</td><td>${km(k.jauh)}</td><td>${jam(k.diam)}</td></tr>`).join('')}</tbody></table><p class="kecil">Pilih satu baris untuk memperbesar kaki itu di peta.</p>` : ''}
  <div class="baris"><button class="utama" id="hUlang">Ulangi medan ini</button><button id="hBaru">Medan baru</button><button id="hMenu">Menu</button></div><p class="kecil">Medan ${aman(D.kode)}, tingkat ${D.T.nama}</p></div></div>`);
  rankingHasil($('hRanking'), status === 'sah' ? { tingkat: pil.tingkat, kode: D.kode, latihan: latihanDari(pil), waktu: total, acuan: l.acuan, tempo: +pil.tempo } : null);
  let pilih = -1, main = false, t = L.waktu, tl = 0; const c = $('petaHasil'), g = c.getContext('2d'), J = L.jejak, penuh = pil.kontur ? Peta.gambar(D, { skala: sentuh ? 1.5 : 2 }) : gambarPeta;
  function lukis() {
    const w = c.clientWidth, dpr = Math.min(devicePixelRatio || 1, 2); c.width = c.height = w * dpr; const k = pilih >= 0 ? kaki[pilih] : null; let q = k ? [l.urutan[pilih], l.urutan[pilih + 1]].map(o => [o.x, o.y]).concat(l.rute[pilih].p, J.slice(k.a, k.b)) : l.urutan.map(o => [o.x, o.y]).concat(J);
    let x0 = Infinity, x1 = -x0, y0 = x0, y1 = -x0; for (const [x, y] of q) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, z = w / (Math.max(x1 - x0, y1 - y0) + 150), ks = penuh.width / D.S;
    const ke = (x, y) => [w / 2 + (x - cx) * z, w / 2 - (y - cy) * z]; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#e9e5d6'; g.fillRect(0, 0, w, w); g.imageSmoothingQuality = 'high'; const o = ke(0, D.S); g.drawImage(penuh, o[0], o[1], D.S * z, D.S * z); g.fillStyle = '#ffffff40'; g.fillRect(0, 0, w, w); Peta.lintasan(g, l, ke, z, .8, 26, D.S);
    const gr = (p, s, wd, luar) => { for (const [a, b] of [[luar, wd + 2.5], [s, wd]]) { g.beginPath(); p.forEach(([x, y]) => g.lineTo(...ke(x, y))); g.strokeStyle = a; g.lineWidth = b; g.lineJoin = 'round'; g.stroke(); } };
    l.rute.forEach((r, i) => { if (pilih < 0 || pilih === i) gr(r.p, '#1238b8', 2.4, '#ffffffb0'); }); const sd = J.filter(j => j[2] <= t); gr(sd, '#e0261c', 2.8, '#ffffffd0');
    const e = sd[sd.length - 1]; if (e) { const [x, y] = ke(e[0], e[1]); g.beginPath(); g.arc(x, y, 6, 0, 7); g.fillStyle = '#e0261c'; g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.fill(); g.stroke(); } $('hJam').textContent = jam(t);
  }
  const langkah = n => { if (!main || !c.isConnected) return; t += (n - tl) / 1000 * Math.max(12, L.waktu / 25); tl = n; if (t >= L.waktu) { t = L.waktu; main = false; $('hPutar').textContent = 'Putar ulang'; } $('hWaktu').value = t / (L.waktu || 1) * 1000; lukis(); requestAnimationFrame(langkah); };
  $('hPutar').onclick = () => { main = !main; $('hPutar').textContent = main ? 'Berhenti' : 'Putar ulang'; if (main) { if (t >= L.waktu) t = pilih >= 0 ? J[Math.min(kaki[pilih].a, J.length - 1)][2] : 0; tl = performance.now(); requestAnimationFrame(langkah); } };
  $('hWaktu').oninput = e => { main = false; $('hPutar').textContent = 'Putar ulang'; t = e.target.value / 1000 * L.waktu; lukis(); };
  $('layar').querySelectorAll('tr[data-i]').forEach(r => r.onclick = () => { pilih = pilih === +r.dataset.i ? -1 : +r.dataset.i; $('layar').querySelectorAll('tr[data-i]').forEach(q => q.classList.toggle('pilih', +q.dataset.i === pilih)); lukis(); });
  $('hUlang').onclick = () => mulaiLomba(pil); $('hBaru').onclick = () => { pil = { ...pil, kode: kodeBaru() }; $('kode').value = pil.kode; mulaiLomba(pil); }; $('hMenu').onclick = keMenu; lukis();
}
function keMenu() { mode = 'menu'; L = null; $('layar').hidden = $('hud').hidden = true; $('menu').hidden = false; }

// ---------- gerak
function maju(dt) {
  let mx = (tombol.has('KeyD') ? 1 : 0) - (tombol.has('KeyA') ? 1 : 0) + joy.x, my = (tombol.has('KeyW') || tombol.has('ArrowUp') || L.otomatis ? 1 : 0) - (tombol.has('KeyS') || tombol.has('ArrowDown') ? 1 : 0) + joy.y, m = Math.hypot(mx, my);
  const pelan = tombol.has('ShiftLeft') || tombol.has('ShiftRight') || (joy.id !== null && m < .6), s = D.permukaan(L.x, L.y); let mau = 0, ux = 0, uy = 0, lr = 0;
  if (m > .12) { mx /= m; my /= m; const c = Math.cos(L.arah), n = Math.sin(L.arah); ux = my * n + mx * c; uy = my * c - mx * n; const g = D.gradien(L.x, L.y, 2.5); lr = g[0] * ux + g[1] * uy; mau = (pelan ? JALAN : LARI) * (my < -.3 ? .5 : 1) * Math.max(LAJU[s], .12) * D.lajuLereng(lr) * (L.tenaga > 30 ? 1 : .55 + .45 * L.tenaga / 30); mau = Math.max(mau, .5); L.ux = ux; L.uy = uy; }
  L.laju += (mau - L.laju) * Math.min(1, dt * 5); if (L.laju < .03 && !mau) L.laju = 0;
  if (L.laju) { const [x, y] = D.tabrak(L.x, L.y, L.x + (L.ux || 0) * L.laju * dt, L.y + (L.uy || 0) * L.laju * dt), d = Math.hypot(x - L.x, y - L.y); L.x = x; L.y = y; L.jauh += d; L.langkah += d; if (L.langkah > (pelan ? .8 : 1.35) * Math.max(.45, Math.min(1, L.laju / (pelan ? JALAN : LARI) + .1)) * Math.max(1, +pil.tempo)) { L.langkah = 0; Suara.langkah(s, pelan); } }
  L.tenaga = jepit(L.tenaga + dt * (!mau ? 1.3 : pelan ? .4 : -.045 * (1 + 8 * Math.max(0, lr))), 0, 100);
  L.waktu += dt; if (L.laju < .25) L.diam[L.diam.length - 1] += dt; const j = L.jejak[L.jejak.length - 1]; if (Math.hypot(j[0] - L.x, j[1] - L.y) > 2.5) L.jejak.push([Math.round(L.x * 10) / 10, Math.round(L.y * 10) / 10, Math.round(L.waktu * 10) / 10]);
}
function sudutMenu() { // arah kamera menu yang pandangannya ke gerbang start tidak tertutup pohon
  const f = D.lintasan.start, u = D.lintasan.titik[0], a0 = Math.atan2(u.x - f.x, u.y - f.y); let pilih = a0, nilai = -Infinity;
  for (let n = 0; n < 24; n++) { const a = a0 + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * .11, cx = f.x - Math.sin(a) * 8, cy = f.y - Math.cos(a) * 8; let d = 6; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const p = D.pohon(Math.floor(cx / D.SELP) + i, Math.floor(cy / D.SELP) + j); if (p) for (const e of [-1, 0, 4, 7]) d = Math.min(d, Math.hypot(p.x - cx - Math.sin(a) * e, p.y - cy - Math.cos(a) * e)); } const v = d - n * .04; if (v > nilai) { nilai = v; pilih = a; } }
  return pilih;
}
let akhir = 0, goyang = 0;
function bingkai(t) {
  requestAnimationFrame(bingkai); suaraSekitar(t); const dn = Math.min(.1, (t - akhir) / 1000); akhir = t; if (!V || mode === 'muat' || mode === 'hasil') return;
  if (mode === 'menu' || !L) { const f = D.lintasan.start, k = D._kamera || (D._kamera = sudutMenu()), a0 = k + (tenang ? 0 : Math.sin(t / 14000) * .1), geser = innerWidth > 759 ? .38 : 0, x = f.x - Math.sin(a0) * 8, y = f.y - Math.cos(a0) * 8; V.gambar(x, y, D.tinggi(x, y) + 2.3, a0 - geser, innerWidth > 759 ? .06 : -.28, dn); return; }
  if (mode === 'lari') {
    const k = (tombol.has('ArrowRight') ? 1 : 0) - (tombol.has('ArrowLeft') ? 1 : 0); if (k) toleh(k * dn, 0, 1.9); if (tombol.has('KeyQ')) P.rot += dn * 1.6; if (tombol.has('KeyE')) P.rot -= dn * 1.6;
    let s = dn * +pil.tempo; while (s > 0) { const q = Math.min(s, .05); maju(q); s -= q; } if (L.tampil > 0) L.tampil -= dn;
    if (D.T.catatOtomatis) catat(true); const lengkap = L.catat.filter(c => c.benar).length === D.lintasan.titik.length; if (lengkap && jr(D.lintasan.finis, L) < 3) return sampaiFinis();
    if (t > L.pesanSampai && !D.T.posisi) $('pesan').hidden = true; pandu(t);
    $('waktu').textContent = jam(Math.floor(L.waktu + L.hukuman)); $('tenaga').firstChild.style.width = L.tenaga + '%'; $('tenaga').firstChild.style.background = L.tenaga > 30 ? '#2f8f4e' : '#e0261c';
  }
  goyang += L.laju * dn * +pil.tempo * 2.3; const h = D.tinggi(L.x, L.y); L.h = L.h === undefined ? h : L.h + (h - L.h) * Math.min(1, dn * 12);
  V.gambar(L.x, L.y, L.h + 1.68 + (tenang ? 0 : Math.sin(goyang) * .035 * Math.min(1, L.laju / 2)), L.arah, L.dongak, dn); gambarTangan();
  $('jarum').setAttribute('transform', `rotate(${-L.arah * 180 / Math.PI})`); $('derajat').textContent = D.T.simbolSaja ? '' : (Math.round(L.arah * 180 / Math.PI) + 720) % 360 + '°';
}

// ---------- mulai
async function boot(d) {
  if (!d) Papan.catat('buka');
  const s = simpanan.baca('pilihan', {}), awal = { tingkat: 'pemula', tempo: '1.5', kualitas: 'otomatis', malam: false, kabut: false, tanpaKompas: false, kontur: false, ...s, ...(s.v === 2 ? {} : { kualitas: 'otomatis' }), kode: kodeHari };
  aturVolume(simpanan.baca('volume', 70)); isiMenu(d?.pil || awal); requestAnimationFrame(bingkai);
  if (d?.lari) return mulaiLomba(d.pil, d.lari);
  mode = 'muat'; await document.fonts?.ready; await siapkan({ ...bacaMenu() }); mode = 'menu'; if (!Papan.nama) layarAkun();
}
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ pil: mode === 'menu' ? bacaMenu() : pil, lari: L && ['lari', 'jeda', 'siap'].includes(mode) ? L : null }));
window.__uji = { get L() { return L; }, get D() { return D; }, get P() { return P; }, get V() { return V; }, get mode() { return mode; }, get pil() { return pil; }, tombol, maju, catat };
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
}
