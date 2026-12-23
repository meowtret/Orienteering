// papan.js: username dan ranking. Data ada di Supabase (lihat server/supabase.sql).
// Isi alamat dan kunci "publishable" di LAYANAN. Kunci itu memang boleh terlihat umum;
// JANGAN pernah menaruh kunci "secret" atau "service_role" di sini.
// Selama LAYANAN kosong, atau game dibuka di claude.ai, username dan ranking hanya ada di perangkat.
(function (G) {
'use strict';
const LAYANAN = { url: 'https://ucutslorzdeeonbqxhvj.supabase.co', kunci: 'sb_publishable_D2PFvcYItlP2mrrtsIl3lQ_E61mukPs' };
const VERSI = 2; // naikkan kalau pembuat medan di dunia.js berubah, supaya waktu di medan lama tidak dibandingkan dengan medan baru
const online = !!(LAYANAN.url && LAYANAN.kunci && !G.claude);
const S = { baca(k, d) { try { return JSON.parse(localStorage.getItem('titik-kontrol-' + k)) ?? d; } catch { return d; } }, tulis(k, v) { try { localStorage.setItem('titik-kontrol-' + k, JSON.stringify(v)); } catch { } } };
const PESAN = { nama: 'Username harus 3 sampai 16 karakter: huruf, angka, garis bawah, atau tanda hubung.', sandi: 'Kata sandi minimal 6 karakter.', dipakai: 'Username itu sudah dipakai. Pilih yang lain, atau masuk kalau itu milikmu.', salah: 'Username atau kata sandi salah.', terkunci: 'Terlalu banyak percobaan salah. Coba lagi 10 menit lagi.', penuh: 'Pendaftaran sedang ramai. Coba lagi satu jam lagi.', sesi: 'Kamu sudah keluar dari akun ini. Masuk lagi untuk mengirim hasil.', hasil: 'Hasil ini tidak dapat diterima ranking.', terlaluSering: 'Terlalu banyak hasil dalam satu jam. Hasil ini tidak masuk ranking.', jaringan: 'Ranking tidak bisa dihubungi. Periksa koneksi internetmu, lalu coba lagi.' };
class Galat extends Error { constructor(k) { super(PESAN[k] || PESAN.jaringan); this.kode = k; } }
const KUNCI_AKUN = online ? 'akun' : 'akunLokal';
let akun = S.baca(KUNCI_AKUN, null);
const setAkun = a => { akun = a; S.tulis(KUNCI_AKUN, a); };
async function panggil(f, isi) {
  let j; const henti = new AbortController(), t = setTimeout(() => henti.abort(), 12000);
  try { const r = await fetch(LAYANAN.url.replace(/\/+$/, '') + '/rest/v1/rpc/' + f, { method: 'POST', headers: { 'content-type': 'application/json', apikey: LAYANAN.kunci }, body: JSON.stringify(isi), signal: henti.signal }); if (!r.ok) throw 0; j = await r.json(); } catch { throw new Galat('jaringan'); } finally { clearTimeout(t); }
  if (j?.galat) throw new Galat(j.galat); return j;
}
const cekNama = n => { if (!/^[A-Za-z0-9_-]{3,16}$/.test(n)) throw new Galat('nama'); };

// ---------- ranking di perangkat
const urut = (b, nilai) => { b.sort(nilai); let no = 0; return b.map((x, i) => ({ ...x, no: i && nilai(b[i - 1], x) === 0 ? no : (no = i + 1), saya: x.nama === akun?.nama })); };
const lokal = {
  kirim(h) { const a = S.baca('hasilLokal', []), l = a.find(x => x.nama === akun.nama && ['versi', 'tingkat', 'kode', 'latihan'].every(k => x[k] === h[k])), poin = Math.round(1000 * h.acuan / h.waktu); if (l) { l.selesai++; if (h.waktu < l.waktu) Object.assign(l, { waktu: h.waktu, tempo: h.tempo, poin }); } else a.push({ ...h, nama: akun.nama, poin, selesai: 1 }); S.tulis('hasilLokal', a.slice(-500)); },
  lintasan(c) { const b = urut(S.baca('hasilLokal', []).filter(x => ['versi', 'tingkat', 'kode', 'latihan'].every(k => x[k] === c[k])), (p, q) => p.waktu - q.waktu); return { jumlah: b.length, baris: b }; },
  umum(tingkat) { const o = {}; for (const x of S.baca('hasilLokal', [])) if (x.tingkat === tingkat && x.versi === VERSI) (o[x.nama] ||= []).push(x.poin); const b = urut(Object.entries(o).map(([nama, p]) => ({ nama, lintasan: p.length, poin: p.sort((m, n) => n - m).slice(0, 5).reduce((m, n) => m + n, 0) })), (p, q) => q.poin - p.poin); return { jumlah: b.length, baris: b }; }
};

// ---------- hasil yang belum terkirim disimpan dan dikirim lagi nanti
const antre = { semua: () => S.baca('antre', []), simpan: a => S.tulis('antre', a.slice(-20)) };
const kirimSatu = h => panggil('tk_kirim', { p_token: akun.token, p_versi: h.versi, p_tingkat: h.tingkat, p_kode: h.kode, p_latihan: h.latihan, p_waktu: h.waktu, p_acuan: h.acuan, p_tempo: h.tempo });
let sedang = null;
function kirimAntrean() { return sedang ||= (async () => {
  try { for (const h of antre.semua().filter(x => x.nama === akun?.nama)) {
    try { await kirimSatu(h); } catch (e) { if (e.kode === 'sesi') setAkun(null); if (e.kode !== 'hasil' && e.kode !== 'terlaluSering') throw e; antre.simpan(antre.semua().filter(x => x.id !== h.id)); throw e; }
    antre.simpan(antre.semua().filter(x => x.id !== h.id));
  } } finally { sedang = null; } })(); }

// ---------- statistik untuk halaman admin: nomor acak per browser, tanpa menunggu dan tanpa mengganggu permainan
function catat(kejadian, tingkat) {
  if (!online) return;
  let id = S.baca('pengunjung', null); if (!/^[0-9a-f-]{36}$/.test(id || '')) { id = ([1e7] + -1e3 + -4e3 + -8e3 + -1e11).replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16)); S.tulis('pengunjung', id); }
  fetch(LAYANAN.url.replace(/\/+$/, '') + '/functions/v1/kunjung', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json', apikey: LAYANAN.kunci }, body: JSON.stringify({ id, kejadian, tingkat: tingkat || null, token: akun?.token || null }) }).catch(() => { });
}

G.Papan = {
  catat,
  online, VERSI, get nama() { return akun?.nama || null; },
  async daftar(nama, sandi) { cekNama(nama); if (!online) return setAkun({ nama }); if (sandi.length < 6) throw new Galat('sandi'); const j = await panggil('tk_daftar', { p_nama: nama, p_sandi: sandi }); setAkun(j); catat('akun'); },
  async masuk(nama, sandi) { cekNama(nama); const j = await panggil('tk_masuk', { p_nama: nama, p_sandi: sandi }); setAkun(j); catat('akun'); await kirimAntrean().catch(() => { }); },
  async keluar() { const t = akun?.token; setAkun(null); if (online && t) await panggil('tk_keluar', { p_token: t }).catch(() => { }); },
  async hapus(sandi) { if (online) await panggil('tk_hapus_akun', { p_token: akun.token, p_sandi: sandi }); else S.tulis('hasilLokal', S.baca('hasilLokal', []).filter(x => x.nama !== akun.nama)); antre.simpan(antre.semua().filter(x => x.nama !== akun.nama)); setAkun(null); },
  // h: {tingkat, kode, latihan, waktu, acuan, tempo}
  async kirim(h) { h = { ...h, versi: VERSI, waktu: Math.round(h.waktu * 10) / 10, acuan: Math.round(h.acuan * 10) / 10 }; if (!online) return lokal.kirim(h); if (sedang) await sedang.catch(() => { }); antre.simpan([...antre.semua(), { ...h, nama: akun.nama, id: Date.now() + '-' + Math.random() }]); await kirimAntrean(); },
  async lintasan(c) { c = { ...c, versi: VERSI }; return online ? panggil('tk_lintasan', { p_versi: VERSI, p_tingkat: c.tingkat, p_kode: c.kode, p_latihan: c.latihan, p_token: akun?.token || null }) : lokal.lintasan(c); },
  async umum(tingkat) { return online ? panggil('tk_umum', { p_versi: VERSI, p_tingkat: tingkat, p_token: akun?.token || null }) : lokal.umum(tingkat); }
};
if (online && akun) kirimAntrean().catch(() => { });
})(window);
