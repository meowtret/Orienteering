// Dashboard admin. Pemeriksaan login dan hak akses terjadi di Supabase (server/admin.sql);
// berkas ini terbuka untuk umum dan tidak memuat rahasia apa pun.
(function () {
'use strict';
const LAYANAN = { url: 'https://ucutslorzdeeonbqxhvj.supabase.co', kunci: 'sb_publishable_D2PFvcYItlP2mrrtsIl3lQ_E61mukPs' };
const $ = i => document.getElementById(i), SIMPAN = 'titik-kontrol-admin';
const PESAN = { nama: 'Username 3 sampai 32 karakter: huruf, angka, titik, garis bawah, atau tanda hubung.', sandi: 'Kata sandi minimal 10 karakter.', kode: 'Kode salah atau sudah lewat 30 menit. Buat kode baru di Supabase.', salah: 'Username atau kata sandi salah.', terkunci: 'Terlalu banyak percobaan salah. Coba lagi 10 menit lagi.', sesi: 'Sesi sudah habis. Masuk lagi.', jaringan: 'Server tidak bisa dihubungi. Periksa koneksi internet, lalu coba lagi.' };
let token = sessionStorage.getItem(SIMPAN), hari = 30, D = null, giliran = 0;
async function panggil(f, isi) {
  let j; try { const r = await fetch(LAYANAN.url + '/rest/v1/rpc/' + f, { method: 'POST', headers: { 'content-type': 'application/json', apikey: LAYANAN.kunci }, body: JSON.stringify(isi), signal: AbortSignal.timeout(15000) }); if (!r.ok) throw 0; j = await r.json(); } catch { throw Object.assign(new Error(PESAN.jaringan), { kode: 'jaringan' }); }
  if (j.galat) throw Object.assign(new Error(PESAN[j.galat] || PESAN.jaringan), { kode: j.galat }); return j;
}
// semua teks dari server masuk lewat textContent
function el(t, a, ...anak) { const e = document.createElement(t); for (const k in a) if (k === 'style') e.style.cssText = a[k]; else e.setAttribute(k, a[k]); e.append(...anak.map(x => x instanceof Node ? x : String(x))); return e; }
const isiDengan = (i, ...x) => $(i).replaceChildren(...x), n = x => (+x).toLocaleString('id-ID');
const Z = { timeZone: 'Asia/Makassar' }, tgl = d => new Date(d + 'T00:00:00Z').toLocaleDateString('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const saat = t => t ? new Date(t).toLocaleString('id-ID', { ...Z, day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-';
const jam = s => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, d = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${d}` : `${m}:${d}`; };
function tabel(judul, baris, kosong) { // judul diawali # berarti kolom angka
  if (!baris.length) return el('p', { class: 'kecil' }, kosong); const a = judul.map(x => x[0] === '#');
  return el('table', {}, el('thead', {}, el('tr', {}, ...judul.map((x, i) => el('th', a[i] ? { class: 'n' } : {}, a[i] ? x.slice(1) : x)))), el('tbody', {}, ...baris.map(b => el('tr', {}, ...b.map((x, i) => el('td', a[i] ? { class: 'n' } : {}, x))))));
}
const batang = (b, kosong) => { if (!b.length) return el('p', { class: 'kecil' }, kosong); const m = Math.max(...b.map(x => x[1])); return el('div', { class: 'batang' }, ...b.flatMap(([k, v]) => [el('span', {}, k), el('span', {}, el('i', { style: `width:${v / m * 78}%` }), n(v))])); };

// ---------- grafik kolom bertumpuk
const svg = (t, a, x) => { const e = document.createElementNS('http://www.w3.org/2000/svg', t); for (const k in a) e.setAttribute(k, a[k]); if (x !== undefined) e.textContent = x; return e; };
function grafik() {
  const g = $('grafik'), h = D.harian, W = Math.max(280, g.clientWidth), H = 230, kiri = 34, bawah = 26, atas = 10, maks = Math.max(...h.map(x => x.berakun + x.tanpa));
  let p = 1; while (maks / p > 4) p *= p.toString()[0] === '2' ? 2.5 : 2; const puncak = Math.max(p * Math.ceil(maks / p), 1);
  const y = v => H - bawah - v / puncak * (H - bawah - atas), lb = (W - kiri) / h.length, w = Math.min(24, Math.max(2, lb - 2)), s = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `Pengunjung per hari selama ${h.length} hari terakhir. Angkanya ada di tabel di bawah.` });
  for (let v = 0; v <= puncak; v += p) { s.append(svg('line', { x1: kiri, x2: W, y1: y(v), y2: y(v), stroke: v ? '#2a4a3a' : '#5a7a68' }), svg('text', { x: kiri - 8, y: y(v) + 4, 'text-anchor': 'end' }, n(v))); }
  const kolom = (x, y0, y1, warna, bulat) => { if (y0 - y1 < .5) return; const r = bulat ? Math.min(4, w / 2, y0 - y1) : 0; s.append(svg('path', { d: `M${x} ${y0}V${y1 + r}Q${x} ${y1} ${x + r} ${y1}H${x + w - r}Q${x + w} ${y1} ${x + w} ${y1 + r}V${y0}Z`, fill: warna })); };
  const tiap = Math.ceil(h.length / Math.max(2, Math.floor((W - kiri) / 74)));
  h.forEach((d, i) => { const x = kiri + lb * i + (lb - w) / 2, a = d.berakun, t = d.tanpa; kolom(x, y(0), y(a), 'var(--akun)', !t); kolom(x, y(a) - (a ? 2 : 0), y(a + t), 'var(--tanpa)', true); if ((h.length - 1 - i) % tiap === 0) s.append(svg('text', { x: Math.min(x + w / 2, W - 20), y: H - 6, 'text-anchor': 'middle' }, tgl(d.hari))); });
  const garis = svg('rect', { y: atas, height: H - bawah - atas, width: lb, fill: '#ffffff14', visibility: 'hidden' }), tip = el('div', { id: 'tip' }); tip.hidden = true; s.append(garis); g.replaceChildren(s, tip);
  const tunjuk = i => { const d = h[i]; garis.setAttribute('x', kiri + lb * i); garis.setAttribute('visibility', 'visible'); const br = (v, k, c) => el('div', {}, ...(c ? [el('i', { style: 'background:' + c })] : []), el('b', {}, n(v)), ' ' + k); tip.replaceChildren(el('div', {}, tgl(d.hari)), br(d.berakun, 'punya akun', 'var(--akun)'), br(d.tanpa, 'tanpa akun', 'var(--tanpa)'), br(d.daftar, 'mendaftar')); tip.hidden = false; const x = kiri + lb * (i + .5); tip.style.left = (x + 12 + tip.offsetWidth > W ? Math.max(0, x - 12 - tip.offsetWidth) : x + 12) + 'px'; };
  s.onpointermove = s.onpointerdown = e => { const r = s.getBoundingClientRect(), i = Math.floor(((e.clientX - r.left) / r.width * W - kiri) / lb); if (i >= 0 && i < h.length) tunjuk(i); }; s.onpointerleave = () => { tip.hidden = true; garis.setAttribute('visibility', 'hidden'); };
}

// ---------- isi
const NAMA = { hp: 'HP', tablet: 'Tablet', komputer: 'Komputer', lain: 'Lainnya' }, TINGKAT = { pemula: 'Pemula', menengah: 'Menengah', mahir: 'Mahir', elite: 'Elite' }, LATIHAN = { malam: 'malam', kabut: 'kabut', tanpaKompas: 'tanpa kompas', kontur: 'peta kontur' };
const tempat = (p, k) => k ? `${k}, ${p}` : p || 'Belum diketahui';
function lukisPemain() { const c = $('cari').value.trim().toLowerCase(), b = D.pemain.filter(x => x.nama.toLowerCase().includes(c)); isiDengan('pemain', tabel(['Username', 'Mendaftar', 'Terakhir aktif', 'Lokasi', '#Lintasan', '#Lomba selesai'], b.map(x => [x.nama, saat(x.dibuat), saat(x.terakhir), tempat(x.provinsi, x.kota), n(x.lintasan), n(x.selesai)]), c ? 'Tidak ada username yang cocok.' : 'Belum ada pemain yang mendaftar.')); }
function lukis() {
  const t = D.total, kotak = (v, k, s) => el('div', {}, el('b', {}, n(v)), k, el('span', { class: 'kecil' }, s));
  $('ket').textContent = `Diperbarui ${saat(Date.now())} WITA` + (t.sejak ? `. Kunjungan dicatat sejak ${saat(t.sejak)}.` : '. Belum ada kunjungan yang tercatat.');
  isiDengan('angka', kotak(t.terdaftar, 'Pemain terdaftar', 'punya akun'), kotak(t.tanpaAkun, 'Belum mendaftar', `${n(t.tanpaAkunMain)} di antaranya pernah berlomba`), kotak(t.pengunjung, 'Total pengunjung', `${n(t.hariIni)} datang hari ini`), kotak(t.selesai, 'Lomba selesai', `dari ${n(t.mulai)} yang dimulai`));
  document.querySelectorAll('#rentang button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.h === hari)); grafik();
  isiDengan('tHarian', tabel(['Tanggal', '#Punya akun', '#Tanpa akun', '#Mendaftar'], [...D.harian].reverse().map(x => [tgl(x.hari), n(x.berakun), n(x.tanpa), n(x.daftar)]), ''));
  const p = new Map(); for (const x of D.lokasi) { const k = x.provinsi || 'Belum diketahui'; p.set(k, (p.get(k) || 0) + x.jumlah); } const u = [...p].sort((a, b) => b[1] - a[1]), sisa = u.slice(9); if (sisa.length) u.splice(9, Infinity, [`${sisa.length} lokasi lain`, sisa.reduce((m, x) => m + x[1], 0)]);
  isiDengan('lokasi', batang(u, 'Belum ada kunjungan di rentang ini.')); $('dKota').hidden = !D.lokasi.length; isiDengan('tKota', tabel(['Kota', 'Provinsi', '#Pengunjung', '#Punya akun'], D.lokasi.map(x => [x.kota || '-', x.provinsi || 'Belum diketahui', n(x.jumlah), n(x.berakun)]), ''));
  isiDengan('perangkat', batang(D.perangkat.map(x => [NAMA[x.nama] || 'Lainnya', x.jumlah]), 'Belum ada kunjungan di rentang ini.'));
  isiDengan('tingkat', tabel(['Tingkat', '#Dimulai', '#Selesai'], Object.entries(TINGKAT).map(([k, v]) => [v, n(D.tingkat[k]?.mulai || 0), n(D.tingkat[k]?.selesai || 0)]), ''));
  lukisPemain(); isiDengan('hasil', tabel(['Waktu kirim', 'Pemain', 'Tingkat', 'Medan', 'Latihan', '#Waktu', '#Poin'], D.hasil.map(x => [saat(x.dibuat), x.nama, TINGKAT[x.tingkat] || x.tingkat, x.kode, x.latihan ? x.latihan.split(',').map(k => LATIHAN[k] || k).join(', ') : '-', jam(x.waktu), n(x.poin)]), 'Belum ada hasil.'));
}
async function muat() {
  const g = ++giliran; $('galat').hidden = true; $('data').classList.add('muat'); $('segar').disabled = true;
  try { const d = await panggil('adm_ringkasan', { p_token: token, p_hari: hari }); if (g !== giliran || !token) return; D = d; $('masuk').hidden = true; $('isi').hidden = false; lukis(); }
  catch (x) { if (g !== giliran) return; if (x.kode === 'sesi') { lupakan(); return layarMasuk(false, x.message); } $('masuk').hidden = true; $('isi').hidden = false; $('galat').textContent = x.message; $('galat').hidden = false; }
  finally { if (g === giliran) { $('data').classList.remove('muat'); $('segar').disabled = false; } }
}
function lupakan() { token = null; D = null; sessionStorage.removeItem(SIMPAN); for (const i of ['angka', 'grafik', 'tHarian', 'lokasi', 'tKota', 'perangkat', 'tingkat', 'pemain', 'hasil']) $(i).replaceChildren(); }

// ---------- masuk dan pemasangan sandi
let pasang = false;
function layarMasuk(p, pesan) {
  pasang = p; const f = $('fMasuk').elements; $('isi').hidden = true; $('masuk').hidden = false; $('lKode').hidden = $('lUlang').hidden = $('mBuka').hidden = !p; f.kode.required = f.ulang.required = p; f.sandi.value = f.ulang.value = f.kode.value = ''; f.sandi.autocomplete = p ? 'new-password' : 'current-password';
  $('mJudul').textContent = p ? 'Pasang sandi admin' : 'Admin Simulator Orienteering'; $('mKet').textContent = p ? 'Jalankan select orienteering.kode_admin(); di SQL Editor Supabase, lalu salin kodenya ke sini. Kode berlaku 30 menit dan hanya sekali pakai. Sandi minimal 10 karakter.' : 'Masuk untuk melihat statistik pemain.';
  $('mTombol').textContent = p ? 'Simpan dan masuk' : 'Masuk'; $('mGanti').textContent = p ? 'Kembali ke halaman masuk' : 'Baru pertama kali atau lupa sandi'; $('mGalat').hidden = !pesan; $('mGalat').textContent = pesan || ''; (p ? f.kode : f.nama).focus();
}
$('mGanti').onclick = () => layarMasuk(!pasang);
$('fMasuk').onsubmit = async e => {
  e.preventDefault(); const f = e.target.elements, g = $('mGalat'), b = $('mTombol'), tolak = m => { g.textContent = m; g.hidden = false; }; if (b.disabled) return; g.hidden = true;
  if (pasang && f.sandi.value !== f.ulang.value) return tolak('Kedua kata sandi tidak sama.'); b.disabled = true;
  try { const j = await panggil(pasang ? 'adm_pasang' : 'adm_masuk', { ...(pasang ? { p_kode: f.kode.value } : {}), p_nama: f.nama.value.trim(), p_sandi: f.sandi.value }); token = j.token; sessionStorage.setItem(SIMPAN, token); f.sandi.value = f.ulang.value = f.kode.value = ''; await muat(); } catch (x) { tolak(x.message); } finally { b.disabled = false; }
};
$('keluar').onclick = () => { const t = token; lupakan(); layarMasuk(false); panggil('adm_keluar', { p_token: t }).catch(() => { }); };
$('segar').onclick = muat; $('cari').oninput = () => D && lukisPemain();
$('rentang').onclick = e => { const h = +e.target.dataset?.h; if (h && h !== hari) { hari = h; muat(); } };
let tunda; addEventListener('resize', () => { clearTimeout(tunda); tunda = setTimeout(() => D && grafik(), 120); });
if (token) muat(); else layarMasuk(false);
})();
