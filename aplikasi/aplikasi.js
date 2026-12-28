'use strict';
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const urut = (a, b) => a.nama.localeCompare(b.nama, 'id');
const iOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const terpasang = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ingat = { baca: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, tulis: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* abaikan */ } } };

let akun = null, D = {}, pasang = null, berkasSiap = null, alirKamera = null, kameraKe = 0, fotoSementara = null;
const S = { sekolah: '', periode: '', bulan: '', cari: null };
const GOL = { Siaga: '#2F6B3A', Penggalang: '#A81E1E', Penegak: '#8F6106' };

/* ---------- gambar ---------- */
const garis = (p, u = 24) => `<svg aria-hidden="true" width="${u}" height="${u}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const G = {
  kiri: garis('<path d="M15 5 8 12l7 7"/>'), kanan: garis('<path d="m9 5 7 7-7 7"/>'), silang: garis('<path d="M6 6l12 12M18 6 6 18"/>'),
  tambah: garis('<path d="M12 5v14M5 12h14"/>', 20), cari: garis('<circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/>', 22),
  putar: garis('<path d="M4 11c1-5 5-7 8-7s6 2 7.500 5M20 4v5h-5M20 13c-1 5-5 7-8 7s-6-2-7.500-5M4 20v-5h5"/>', 26),
};
const MENU = [['beranda', 'Beranda', '<path d="M4 11l8-7 8 7v9H4z"/>'], ['jadwal', 'Jadwal', '<path d="M4 6h16v14H4zM4 10.500h16M8 3.500V7M16 3.500V7"/>'],
  ['murid', 'Murid', '<circle cx="9" cy="8" r="4"/><path d="M2 20c0-4.500 3-6 7-6s7 1.500 7 6M16 4.500c3 .5 3 6.500 0 7M18.500 14.500C21 15.500 22 17 22 20"/>'], ['rekap', 'Rekap', '<path d="M4 20h16M7 16v-5M12 16V5M17 16V8"/>']];
function lambang(gol) {
  const w = GOL[gol] || '#4A2C17', k = '#FBF6EA';
  const i = gol === 'Siaga' ? `<path d="M28 15 43 39H13z" fill="${k}"/><path d="m28 26 7 13H21z" fill="${w}"/><path d="m25 11 3 4 3-4" fill="none" stroke="${k}" stroke-width="2.500" stroke-linecap="round"/>`
    : gol === 'Penggalang' ? `<circle cx="28" cy="28" r="13" fill="none" stroke="${k}" stroke-width="3"/><path d="m28 18 4 10-4 10-4-10z" fill="${k}"/><circle cx="28" cy="28" r="2" fill="${w}"/>`
    : gol === 'Penegak' ? `<path d="M29 12c8 9 10 14 8 19-2 6-15 6-17 0-2-5 2-7 2-12 3 2 5 1 7-7z" fill="${k}"/><path d="M29 24c4 4 4 10-1 10-4 0-4-5 1-10z" fill="${w}"/><path d="m17 38 22 5M39 38l-22 5" stroke="${k}" stroke-width="3" stroke-linecap="round"/>`
    : `<path d="M14 40V26l14-9 14 9v14z" fill="${k}"/><path d="M25 40v-9h6v9z" fill="${w}"/>`;
  return `<svg aria-hidden="true" width="48" height="48" viewBox="0 0 56 56"><circle cx="28" cy="28" r="28" fill="${w}"/>${i}</svg>`;
}
const PEMANDANGAN = '<svg aria-hidden="true" viewBox="0 0 390 200"><path d="M0 130 110 22l76 72 76-64 128 112v58H0z" fill="#CFA76E"/><path d="M0 156c100-24 290-24 390 0v44H0z" fill="#4A2C17"/><path d="m137 146 58-74 58 74z" fill="#B3201C"/><path d="m195 84-15 62h30z" fill="#4A2C17"/></svg>';

/* ---------- alat bantu tampilan ---------- */
const kepala = (j, { sub = '', balik = '', kanan = '' } = {}) => `<header class="kepala ${balik ? 'kembali' : ''}">${balik ? `<a class="ikon panah" href="${balik}" aria-label="Kembali" style="color:inherit">${G.kiri}</a>` : ''}<div class="baris"><div><h1>${j}</h1>${sub ? `<p class="sub">${sub}</p>` : ''}</div>${kanan}</div></header>`;
const isian = (n, l, a = '') => `<div class="isian"><label for="${n}">${l}</label><input id="${n}" name="${n}" ${a}></div>`;
const pilih = (n, isi, ada, kol) => `<div class="pilihan" style="grid-template-columns:repeat(${kol},minmax(0,1fr))">${isi.map(([v, t]) => `<label><input type="radio" name="${n}" value="${v}" ${String(ada) === String(v) ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>`;
const opsiSekolah = () => D.sekolah.map((s) => `<option value="${s.id}" ${s.id === S.sekolah ? 'selected' : ''}>${esc(s.nama)}</option>`).join('');
let jamPesan;
function pesan(t) { const p = $('#pesan'); p.textContent = t; p.classList.add('tampil'); clearTimeout(jamPesan); jamPesan = setTimeout(() => p.classList.remove('tampil'), 2400); }
let fokusLama = null;
function lembar(html) { const l = $('#lembar'); if (l.hidden) fokusLama = document.activeElement; l.innerHTML = `<div class="kotak" role="dialog" aria-modal="true">${html}</div>`; l.hidden = false; const f = l.querySelector('h2'); if (f) { f.tabIndex = -1; f.style.outline = 'none'; f.focus(); } }
function tutup() { const l = $('#lembar'); if (l.hidden) return; l.hidden = true; l.innerHTML = ''; berkasSiap = null; if (fokusLama?.isConnected) fokusLama.focus(); }
const ke = (r) => { if (location.hash === '#/' + r) gambar(); else location.hash = '#/' + r; };
const ganti = (r) => { history.replaceState(null, '', '#/' + r); gambar(); };

/* ---------- data ---------- */
async function muat() {
  const [sekolah, jadwal, murid, sesi] = await Promise.all(['sekolah', 'jadwal', 'murid', 'sesi'].map((t) => Simpanan.semua(t, akun.id)));
  D = { sekolah: sekolah.sort(urut), jadwal, murid: murid.sort(urut), sesi };
  if (!D.sekolah.some((s) => s.id === S.sekolah)) S.sekolah = D.sekolah[0]?.id || '';
}
async function simpan(isi) { await Simpanan.tulis(isi); await muat(); }
const sekolahDari = (id) => D.sekolah.find((s) => s.id === id);
const muridDi = (id, semua) => D.murid.filter((m) => m.sekolah === id && (semua || m.aktif));
const jadwalAktif = () => D.jadwal.filter((j) => j.aktif).sort((a, b) => a.hari - b.hari || a.mulai.localeCompare(b.mulai));
const sesiDari = (id) => D.sesi.find((s) => s.id === id);
const sesiBaru = (j, tgl) => ({ id: `${j.id}_${tgl}`, akun: akun.id, jadwal: j.id, sekolah: j.sekolah, namaSekolah: sekolahDari(j.sekolah).nama, gol: j.gol, mulai: j.mulai, selesai: j.selesai, tgl, status: 'berjalan', alasan: '', jamFoto: '', absen: {}, diubah: '' });
const sekarang = () => new Date().toISOString();
// Jadwal lampau tanpa foto dicatat 'terlewat' supaya kelihatan di rekap. j.cek = tanggal pertama yang belum diperiksa.
async function catatTerlewat() {
  const t = hariIni(), sesi = [], jadwal = [];
  for (const j of jadwalAktif()) {
    if (j.cek >= t) continue;
    for (let d = j.cek || t; d < t; d = tambahHari(d, 1)) {
      if (hariKe(d) !== j.hari) continue;
      const s = sesiDari(`${j.id}_${d}`);
      if (!s || (s.status === 'berjalan' && !s.jamFoto)) sesi.push({ ...(s || sesiBaru(j, d)), status: 'terlewat' });
    }
    jadwal.push({ ...j, cek: t });
  }
  if (jadwal.length) await simpan({ sesi, jadwal });
}
const hitung = (s) => { const n = { H: 0, I: 0, A: 0 }; Object.values(s.absen).forEach((x) => n[x]++); return n; };

/* ---------- layar ---------- */
const catatanPasang = () => terpasang() ? '' : iOS
  ? `<div class="catat"><b>Pasang SIAP dulu.</b> Di iPhone, data di Safari terpisah dari aplikasi yang dipasang. Daftar setelah SIAP ada di Layar Utama.<br><button class="teks" data-a="caraPasang">Lihat cara pasang</button></div>`
  : `<button class="teks tengah" data-a="caraPasang">Pasang di layar utama</button>`;
const LAYAR = {
  masuk: { bebas: 1, html: () => `<div class="pemandangan">${PEMANDANGAN}<div><h1>SIAP</h1><p>Sistem Informasi Absensi Pramuka</p></div></div>
    <form class="badan" data-f="masuk">${isian('siapa', 'Email atau nomor HP', 'autocomplete="username" autocapitalize="none" required')}${isian('sandi', 'Kata sandi', 'type="password" autocomplete="current-password" required')}
    <p class="galat" role="alert" hidden></p><button class="tombol">Masuk</button><div class="antara"><a class="teks tenang" href="#/lupa">Lupa kata sandi?</a><a class="teks" href="#/daftar">Daftar</a></div>${catatanPasang()}<button type="button" class="teks tenang tengah" data-a="pulihkan">Pulihkan dari cadangan</button></form>` },
  daftar: { bebas: 1, html: () => kepala('Daftar', { sub: 'Akun disimpan di HP ini', balik: '#/masuk' }) + `<form class="badan" data-f="daftar">${isian('nama', 'Nama lengkap', 'autocomplete="name" maxlength="80" required')}${isian('hp', 'Nomor HP', 'type="tel" autocomplete="tel" maxlength="20" required')}${isian('email', 'Email', 'type="email" autocomplete="email" maxlength="120" required')}${isian('sandi', 'Kata sandi, minimal 8 karakter', 'type="password" autocomplete="new-password" minlength="8" required')}
    <p class="galat" role="alert" hidden></p><button class="tombol">Buat akun</button></form>` },
  lupa: { bebas: 1, html: () => kepala('Atur ulang sandi', { sub: 'Isi email dan nomor HP yang dulu didaftarkan di HP ini', balik: '#/masuk' }) + `<form class="badan" data-f="lupa">${isian('email', 'Email', 'type="email" autocomplete="email" required')}${isian('hp', 'Nomor HP', 'type="tel" autocomplete="tel" required')}${isian('sandi', 'Kata sandi baru, minimal 8 karakter', 'type="password" autocomplete="new-password" minlength="8" required')}
    <p class="galat" role="alert" hidden></p><button class="tombol">Simpan sandi baru</button></form>` },

  beranda: { nav: 0, html: () => {
    const t = hariIni(), h = hariKe(t), kini = jadwalAktif().filter((j) => j.hari === h);
    const panggil = akun.nama.split(' ')[0], inisial = akun.nama.split(/\s+/).slice(0, 2).map((x) => x[0]).join('').toUpperCase();
    const kartu = kini.map((j) => {
      const s = sesiDari(`${j.id}_${t}`), nama = esc(sekolahDari(j.sekolah).nama); let bawah;
      if (s?.status === 'selesai') { const n = hitung(s); bawah = `<p><b>Selesai.</b> ${n.H} hadir, ${n.I} izin, ${n.A} alfa</p><a class="tombol kedua" href="#/absen/${s.id}">Ubah absen</a>`; }
      else if (s?.status === 'libur') bawah = `<p><b>Tidak mengajar.</b> ${esc(s.alasan)}</p><button class="tombol kedua" data-a="batalLibur" data-id="${s.id}">Batalkan</button>`;
      else bawah = `<a class="tombol" href="#/${s?.jamFoto ? 'absen' : 'foto'}/${j.id}_${t}">${s?.jamFoto ? 'Lanjutkan absen' : 'Mulai sesi'}</a>`;
      return `<div><div class="saku"><svg class="tutup" aria-hidden="true" viewBox="0 0 342 52" preserveAspectRatio="none"><path d="M0 20Q0 0 20 0h302q20 0 20 20v8l-161 20q-10 2-20 0L0 28z" fill="#CDA970"/></svg><i class="kancing"></i><div><h2>${nama}</h2><p>${jam(j.mulai)}–${jam(j.selesai)}</p></div>${bawah}</div>${!s || (s.status === 'berjalan' && !s.jamFoto) ? `<button class="teks tenang tengah" style="width:100%" data-a="libur" data-id="${j.id}_${t}">Tidak mengajar hari ini</button>` : ''}</div>`;
    }).join('');
    const lain = jadwalAktif().filter((j) => j.hari !== h).map((j) => ({ ...j, beda: (j.hari - h + 7) % 7 })).sort((a, b) => a.beda - b.beda || a.mulai.localeCompare(b.mulai)).slice(0, 3);
    return kepala(`Halo, Kak ${esc(panggil)}`, { sub: tglPanjang(t, false), kanan: `<a class="ikon isi" href="#/profil" aria-label="Profil" style="text-decoration:none">${esc(inisial)}</a>` }) + `<div class="badan">${kartu || `<div class="kosong"><p>${D.jadwal.some((j) => j.aktif) ? 'Tidak ada jadwal mengajar hari ini.' : 'Belum ada jadwal. Mulai dengan menambah sekolah pertamamu.'}</p>${D.jadwal.some((j) => j.aktif) ? '' : `<a class="tombol" href="#/jadwal-isi">${G.tambah}Tambah jadwal</a>`}</div>`}
      ${lain.length ? `<h2 class="kecil">Berikutnya</h2>${lain.map((j) => `<div class="baris-sekolah">${lambang(j.gol)}<span><b>${esc(sekolahDari(j.sekolah).nama)}</b><span class="kecil">${HARI[j.hari]}, ${jam(j.mulai)}</span></span></div>`).join('')}` : ''}</div>`;
  } },

  jadwal: { nav: 1, html: () => kepala('Jadwal') + `<div class="badan ada-kaki">${jadwalAktif().map((j) => `<a class="baris-sekolah" href="#/jadwal-isi/${j.id}" style="color:inherit;text-decoration:none">${lambang(j.gol)}<span><b>${esc(sekolahDari(j.sekolah).nama)}</b><span class="kecil">${HARI[j.hari]}, ${jam(j.mulai)}–${jam(j.selesai)}</span></span></a>`).join('') || '<div class="kosong">Belum ada jadwal.</div>'}</div><div class="kaki"><a class="tombol" href="#/jadwal-isi">${G.tambah}Tambah jadwal</a></div>` },
  'jadwal-isi': { html: (id) => {
    const j = D.jadwal.find((x) => x.id === id), v = j || { hari: 1, mulai: '14:00', selesai: '15:30', gol: '', catatan: '' };
    return kepala(j ? 'Ubah jadwal' : 'Tambah jadwal', { balik: '#/jadwal' }) + `<form class="badan" data-f="jadwal" data-id="${j ? j.id : ''}">${isian('sekolah', 'Sekolah', `list="ds" maxlength="80" autocomplete="off" required value="${j ? esc(sekolahDari(j.sekolah).nama) : ''}"`)}<datalist id="ds">${D.sekolah.map((s) => `<option value="${esc(s.nama)}">`).join('')}</datalist>
      <div class="isian"><span class="label">Hari</span>${pilih('hari', [[1, 'Sen'], [2, 'Sel'], [3, 'Rab'], [4, 'Kam'], [5, 'Jum'], [6, 'Sab']], v.hari, 6)}</div>
      <div class="dua">${isian('mulai', 'Mulai', `type="time" required value="${v.mulai}"`)}${isian('selesai', 'Selesai', `type="time" required value="${v.selesai}"`)}</div>
      <div class="isian"><span class="label">Golongan (opsional)</span>${pilih('gol', [['Siaga', 'Siaga'], ['Penggalang', 'Penggalang'], ['Penegak', 'Penegak']], v.gol, 3)}</div>
      ${v.catatan ? isian('catatan', 'Catatan', `maxlength="200" value="${esc(v.catatan)}"`) : '<button type="button" class="teks" data-a="bukaCatatan">Tambah catatan</button>'}
      <p class="galat" role="alert" hidden></p><button class="tombol">Simpan</button>${j ? `<button type="button" class="teks tengah" data-a="henti" data-id="${j.id}">Hentikan jadwal ini</button>` : ''}</form>`;
  } },

  murid: { nav: 2, html: () => {
    if (!D.sekolah.length) return kepala('Murid') + `<div class="badan"><div class="kosong"><p>Tambah jadwal dulu, lalu isi murid sekolahnya.</p><a class="tombol" href="#/jadwal-isi">${G.tambah}Tambah jadwal</a></div></div>`;
    const semua = muridDi(S.sekolah, true), aktif = semua.filter((m) => m.aktif), keluar = semua.filter((m) => !m.aktif);
    const baris = (m) => `<a class="murid" data-nama="${esc(m.nama.toLowerCase())}" href="#/murid-ubah/${m.id}" style="color:inherit;text-decoration:none"><span>${esc(m.nama)}</span><span class="kecil">${esc(m.kelas)}</span></a>`;
    return kepala('Murid', { sub: `${aktif.length} orang`, kanan: `<button class="ikon isi" data-a="cari" aria-label="Cari murid">${G.cari}</button>` }) + `<div class="badan ada-kaki"><select data-u="sekolah" aria-label="Sekolah">${opsiSekolah()}</select>${S.cari !== null ? `<input id="cari" type="search" data-i="cari" aria-label="Cari nama" placeholder="Cari nama" value="${esc(S.cari)}">` : ''}
      <div class="daftar">${aktif.map(baris).join('') || '<div class="kosong">Belum ada murid di sekolah ini.</div>'}</div>${keluar.length ? `<h2 class="kecil">Tidak aktif</h2><div class="daftar">${keluar.map(baris).join('')}</div>` : ''}</div><div class="kaki"><a class="tombol" href="#/murid-isi/${S.sekolah}">${G.tambah}Tambah murid</a></div>`;
  }, siap: () => { if (S.cari !== null) saring(); } },
  'murid-isi': { html: (id) => { const s = sekolahDari(id); if (!s) return null; return kepala('Tambah murid', { sub: esc(s.nama), balik: '#/murid' }) + `<form class="badan" data-f="murid" data-id="${s.id}"><div class="isian"><label for="nama">Tulis atau tempel nama, satu per baris</label><textarea id="nama" name="nama" rows="9" data-i="hitungNama" autocapitalize="words" spellcheck="false" required></textarea></div>${isian('kelas', 'Kelas (opsional)', 'maxlength="20" autocomplete="off"')}<p class="galat" role="alert" hidden></p><button class="tombol" id="simpanMurid">Simpan</button></form>`; } },
  'murid-ubah': { html: (id) => { const m = D.murid.find((x) => x.id === id); if (!m) return null; return kepala('Ubah murid', { sub: esc(sekolahDari(m.sekolah).nama), balik: '#/murid' }) + `<form class="badan" data-f="muridUbah" data-id="${m.id}">${isian('nama', 'Nama', `maxlength="80" required value="${esc(m.nama)}"`)}${isian('kelas', 'Kelas (opsional)', `maxlength="20" value="${esc(m.kelas)}"`)}<p class="galat" role="alert" hidden></p><button class="tombol">Simpan</button><button type="button" class="teks tengah" data-a="aktif" data-id="${m.id}">${m.aktif ? 'Nonaktifkan murid ini' : 'Aktifkan lagi'}</button>${m.aktif ? '<p class="kecil tengah">Riwayat absennya tetap ada di rekap.</p>' : ''}</form>`; } },

  foto: { html: (id) => {
    const [jid, tgl] = id.split('_'), j = D.jadwal.find((x) => x.id === jid);
    if (!j || !j.aktif || tgl !== hariIni() || j.hari !== hariKe(tgl) || sesiDari(id)?.jamFoto) return null;
    return `<div class="kamera" data-id="${id}"><div class="atas"><a class="ikon" href="#/beranda" aria-label="Tutup kamera" style="color:#fff">${G.silang}</a><h1>Foto kehadiran</h1></div><div class="layar"><p style="padding:24px">Membuka kamera…</p></div><div class="cap"><div><b>${esc(sekolahDari(j.sekolah).nama)}</b><small>${tglPanjang(tgl)}</small></div><strong id="jamKamera">${jam(jamIni())}</strong></div><div id="alatKamera"></div><input id="berkasFoto" type="file" accept="image/*" capture="user" data-u="berkasFoto" hidden></div>`;
  }, siap: () => bukaKamera('user') },

  absen: { html: (id) => {
    const s = sesiDari(id); if (!s || !s.jamFoto) return null;
    const m = D.murid.filter((x) => x.sekolah === s.sekolah && (s.status === 'selesai' && Object.keys(s.absen).length ? s.absen[x.id] : x.aktif || s.absen[x.id]));
    if (!m.length) return kepala('Absen murid', { sub: esc(s.namaSekolah), balik: '#/beranda' }) + `<div class="badan"><div class="kosong"><p>Fotomu sudah tersimpan. Sekolah ini belum punya daftar murid.</p><a class="tombol" href="#/murid-isi/${s.sekolah}">${G.tambah}Tambah murid</a></div></div>`;
    return kepala('Absen murid', { sub: `${esc(s.namaSekolah)}, ${tglPendek(s.tgl)}`, balik: s.tgl === hariIni() ? '#/beranda' : '#/kehadiran' }) + `<div class="kepala" style="padding-top:8px"><div class="antara"><span class="kecil" id="sudah" aria-live="polite"></span><button class="teks" data-a="semuaHadir" data-id="${s.id}">Semua hadir</button></div></div><div class="badan ada-kaki" style="padding-top:4px"><div class="daftar">${m.map((x) => `<div class="absen" data-m="${x.id}"><span>${esc(x.nama)}</span><div class="tiga" role="group" aria-label="${esc(x.nama)}">${[['H', 'Hadir'], ['I', 'Izin'], ['A', 'Alfa']].map(([k, t]) => `<button data-a="tandai" data-id="${s.id}" data-s="${k}" aria-pressed="${s.absen[x.id] === k}">${t}</button>`).join('')}</div></div>`).join('')}</div></div><div class="kaki"><button class="tombol" id="simpanAbsen" data-a="simpanAbsen" data-id="${s.id}">Simpan</button></div>`;
  }, siap: () => hitungAbsen() },

  rekap: { nav: 3, html: () => {
    if (!D.sekolah.length) return kepala('Rekap') + `<div class="badan">${tab(0)}<div class="kosong">Rekap muncul setelah ada sesi yang selesai.</div></div>`;
    const r = rekapMurid();
    return kepala('Rekap', { kanan: unduh('murid', r.baris.length) }) + `<div class="badan" style="padding-top:14px">${tab(0)}<div class="dua"><select data-u="sekolah" aria-label="Sekolah">${opsiSekolah()}</select><select data-u="periode" aria-label="Periode">${daftarPeriode().map((p) => `<option value="${p.id}" ${p.id === S.periode ? 'selected' : ''}>${p.nama}</option>`).join('')}</select></div><p class="kecil">${r.sesi} sesi selesai</p>${r.baris.length ? `<table><thead><tr><th scope="col">Nama</th><th scope="col">Hadir</th><th scope="col">Izin</th><th scope="col">Alfa</th><th scope="col">%</th></tr></thead><tbody>${r.baris.map((b) => `<tr><th scope="row">${esc(b.nama)}</th><td>${b.H}</td><td>${b.I}</td><td>${b.A}</td><td>${b.persen}%</td></tr>`).join('')}</tbody></table>` : '<div class="kosong">Belum ada absen di periode ini.</div>'}</div>`;
  } },
  kehadiran: { nav: 3, html: () => {
    const s = sesiBulan(), [y, m] = S.bulan.split('-').map(Number);
    return kepala('Rekap', { kanan: unduh('guru', s.length) }) + `<div class="badan" style="padding-top:14px;gap:14px">${tab(1)}<div class="antara" style="margin:0 -10px"><button class="ikon" data-a="bulan" data-n="-1" aria-label="Bulan sebelumnya">${G.kiri}</button><h2 style="font-size:16px">${BULAN[m - 1]} ${y}</h2><button class="ikon" data-a="bulan" data-n="1" aria-label="Bulan berikutnya">${G.kanan}</button></div><div class="daftar">${s.map((x) => `<button class="sesi" data-a="lihatSesi" data-id="${x.id}"><img class="gambar" alt="" data-foto="${x.jamFoto ? x.id : ''}"><span><b>${esc(x.namaSekolah)}</b><span class="kecil">${tglPendek(x.tgl)}</span></span><em>${x.status === 'libur' ? 'Tidak mengajar' : x.status === 'terlewat' ? 'Terlewat' : x.status === 'berjalan' ? 'Belum diabsen' : jam(x.jamFoto)}</em></button>`).join('') || '<div class="kosong">Belum ada sesi di bulan ini.</div>'}</div></div>`;
  }, siap: async () => { for (const i of document.querySelectorAll('[data-foto]')) { if (!i.dataset.foto) { i.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg"/%3E'; continue; } const f = await Simpanan.ambil('foto', i.dataset.foto); if (f) i.src = f.data; } } },

  profil: { html: () => kepala('Profil', { balik: '#/beranda' }) + `<div class="badan"><div><b>${esc(akun.nama)}</b><p class="kecil">${esc(akun.email)}<br>${esc(akun.hp)}</p></div>
    <div class="catat"><b>Data hanya ada di HP ini.</b> Buat cadangan secara berkala dan simpan di tempat lain, misalnya Google Drive, supaya aman kalau HP hilang atau rusak.${ingat.baca('siap_cadang_' + akun.id) ? `<br>Cadangan terakhir: ${tglPanjang(ingat.baca('siap_cadang_' + akun.id))}` : ''}</div>
    <button class="tombol" data-a="cadang">Buat cadangan</button><button class="tombol kedua" data-a="pulihkan">Pulihkan dari cadangan</button>${terpasang() ? '' : '<button class="tombol kedua" data-a="caraPasang">Pasang di layar utama</button>'}<button class="tombol kedua" data-a="keluar">Keluar</button><button class="teks tengah" data-a="hapusAkun">Hapus akun dan semua data</button></div>` },
};
const tab = (n) => `<div class="tab"><a href="#/rekap" ${n === 0 ? 'aria-current="page"' : ''}>Murid</a><a href="#/kehadiran" ${n === 1 ? 'aria-current="page"' : ''}>Kehadiranku</a></div>`;
const unduh = (j, ada) => ada ? `<button class="ikon isi" style="width:auto;padding:0 18px" data-a="unduh" data-j="${j}">Unduh</button>` : '';

/* ---------- rekap ---------- */
function daftarPeriode() {
  const [y, m] = hariIni().split('-').map(Number), sem = (t, g) => g ? { id: `${t}-1`, nama: `Jan–Jun ${t}`, a: `${t}-01-01`, b: `${t}-06-30` } : { id: `${t}-2`, nama: `Jul–Des ${t}`, a: `${t}-07-01`, b: `${t}-12-31` };
  const p = []; let t = y, g = m <= 6; for (let i = 0; i < 4; i++) { p.push(sem(t, g)); if (g) { t--; g = false; } else g = true; }
  const b = hariIni().slice(0, 7); p.splice(1, 0, { id: 'bulan', nama: `${BULAN[m - 1]} ${y}`, a: b + '-01', b: b + '-31' }); p.push({ id: 'semua', nama: 'Semua waktu', a: '0', b: '9' });
  return p;
}
function rekapMurid() {
  const p = daftarPeriode().find((x) => x.id === S.periode), sesi = D.sesi.filter((s) => s.sekolah === S.sekolah && s.status === 'selesai' && s.tgl >= p.a && s.tgl <= p.b);
  const baris = D.murid.filter((m) => m.sekolah === S.sekolah).map((m) => { const n = { H: 0, I: 0, A: 0 }; sesi.forEach((s) => { if (s.absen[m.id]) n[s.absen[m.id]]++; }); const j = n.H + n.I + n.A; return { nama: m.nama, kelas: m.kelas, ...n, j, rasio: j ? n.H / j : 0, persen: j ? Math.round(n.H / j * 100) : 0 }; }).filter((b) => b.j);
  return { baris, sesi: sesi.length, periode: p.nama };
}
const sesiBulan = () => D.sesi.filter((s) => s.tgl.startsWith(S.bulan) && (s.status !== 'berjalan' || s.jamFoto)).sort((a, b) => b.tgl.localeCompare(a.tgl) || b.mulai.localeCompare(a.mulai));
async function buatRekap(jenis, bentuk) {
  const bersih = (t) => t.replace(/–/g, '-').replace(/[^\p{L}\p{N} ._-]/gu, '').trim();
  if (jenis === 'murid') {
    const r = rekapMurid(), sek = sekolahDari(S.sekolah).nama, info = [`Sekolah: ${sek}`, `Periode: ${r.periode}, ${r.sesi} sesi selesai`, `Guru: ${akun.nama}`], nama = bersih(`Rekap murid ${sek} ${r.periode}`);
    if (bentuk === 'xlsx') return new File([buatExcel([['Rekap absen murid'], ...info.map((x) => [x]), [], ['Nama', 'Kelas', 'Hadir', 'Izin', 'Alfa', 'Persentase hadir'], ...r.baris.map((b) => [b.nama, b.kelas, b.H, b.I, b.A, { persen: b.rasio }])], 5, [40, 10, 9, 9, 9, 18])], nama + '.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const kn = { halign: 'right' };
    return new File([await buatPdf({ judul: 'Rekap absen murid', info, kepala: ['Nama', 'Kelas', ...['Hadir', 'Izin', 'Alfa', '% hadir'].map((content) => ({ content, styles: kn }))], baris: r.baris.map((b) => [b.nama, b.kelas, b.H, b.I, b.A, b.persen + '%']), kolom: { 2: kn, 3: kn, 4: kn, 5: kn } })], nama + '.pdf', { type: 'application/pdf' });
  }
  const s = sesiBulan().reverse(), [y, m] = S.bulan.split('-').map(Number), per = `${BULAN[m - 1]} ${y}`, nama = bersih(`Rekap mengajar ${akun.nama} ${per}`);
  const info = [`Guru: ${akun.nama}`, `Bulan: ${per}`, `${s.filter((x) => x.status === 'selesai').length} sesi selesai, ${s.filter((x) => x.status === 'libur').length} tidak mengajar, ${s.filter((x) => x.status === 'terlewat').length} terlewat`];
  const status = (x) => x.status === 'selesai' ? 'Selesai' : x.status === 'libur' ? `Tidak mengajar: ${x.alasan}` : x.status === 'terlewat' ? 'Terlewat' : 'Belum diabsen';
  if (bentuk === 'xlsx') return new File([buatExcel([['Rekap kehadiran guru'], ...info.map((x) => [x]), [], ['Tanggal', 'Sekolah', 'Jadwal', 'Jam foto', 'Status', 'Hadir', 'Izin', 'Alfa'], ...s.map((x) => { const n = hitung(x), ok = x.status === 'selesai'; return [tglPanjang(x.tgl), x.namaSekolah, `${jam(x.mulai)}–${jam(x.selesai)}`, jam(x.jamFoto), status(x), ok ? n.H : '', ok ? n.I : '', ok ? n.A : '']; })], 5, [26, 26, 14, 10, 28, 8, 8, 8])], nama + '.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const foto = await Promise.all(s.map(async (x) => x.jamFoto ? (await Simpanan.ambil('foto', x.id))?.data : null));
  return new File([await buatPdf({ judul: 'Rekap kehadiran guru', info, kepala: ['Foto', 'Tanggal', 'Sekolah', 'Jam foto', 'Status'], baris: s.map((x) => { const n = hitung(x); return ['', tglPanjang(x.tgl), x.namaSekolah, jam(x.jamFoto), status(x) + (x.status === 'selesai' ? `\n${n.H} hadir, ${n.I} izin, ${n.A} alfa` : '')]; }), kolom: { 0: { cellWidth: 30 } }, foto })], nama + '.pdf', { type: 'application/pdf' });
}
function tawarkan(f) {
  const bagi = navigator.canShare?.({ files: [f] });
  lembar(`<h2>Berkas siap</h2><p class="kecil" style="overflow-wrap:anywhere">${esc(f.name)}</p>${bagi ? '<button class="tombol" data-a="bagikan">Bagikan</button>' : ''}<button class="tombol ${bagi ? 'kedua' : ''}" data-a="simpanBerkas">Simpan ke perangkat</button><button class="teks tenang tengah" data-a="tutup">Tutup</button>`); berkasSiap = f;
}

/* ---------- kamera ---------- */
function matikanKamera() { kameraKe++; alirKamera?.getTracks().forEach((t) => t.stop()); alirKamera = null; }
async function bukaKamera(arah) {
  matikanKamera(); fotoSementara = null; const ini = kameraKe, layar = $('.kamera .layar'), alat = $('#alatKamera'); if (!layar) return;
  alat.className = ''; alat.innerHTML = ''; layar.innerHTML = '<p style="padding:24px">Membuka kamera…</p>';
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('tanpa kamera');
    const a = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: arah, width: { ideal: 1280 }, height: { ideal: 960 } } });
    if (ini !== kameraKe) { a.getTracks().forEach((t) => t.stop()); return; }
    alirKamera = a; layar.innerHTML = `<video class="${arah === 'user' ? 'cermin' : ''}" autoplay muted playsinline></video>`; const v = layar.firstChild; v.srcObject = a; await v.play().catch(() => {});
    alat.className = 'alat'; alat.innerHTML = `<span></span><button class="rana" data-a="jepret" aria-label="Ambil foto"></button><button class="ikon" style="justify-self:end;color:#fff" data-a="balikKamera" data-n="${arah === 'user' ? 'environment' : 'user'}" aria-label="Ganti kamera depan atau belakang">${G.putar}</button>`;
  } catch (e) {
    if (ini !== kameraKe) return;
    layar.innerHTML = `<div style="padding:28px"><p>${e.name === 'NotAllowedError' ? 'Izin kamera belum diberikan. Izinkan kamera untuk SIAP di pengaturan HP, lalu coba lagi.' : 'Kamera tidak bisa dibuka di dalam SIAP.'}</p></div>`;
    alat.className = 'dua'; alat.innerHTML = '<button class="tombol kedua" data-a="balikKamera" data-n="user">Coba lagi</button><button class="tombol" data-a="kameraHp">Pakai kamera HP</button>';
  }
}
function olahFoto(sumber, w, h) {
  const id = $('.kamera').dataset.id, [jid, tgl] = id.split('_');
  if (tgl !== hariIni()) { pesan('Hari sudah berganti. Mulai lagi dari Beranda.'); ganti('beranda'); return; }
  const j = D.jadwal.find((x) => x.id === jid), k = Math.min(1, 1080 / Math.max(w, h)), W = Math.round(w * k), H = Math.round(h * k), pita = Math.max(64, Math.round(W * .13));
  const c = document.createElement('canvas'); c.width = W; c.height = H + pita; const g = c.getContext('2d'), pukul = jamIni();
  g.fillStyle = '#25150A'; g.fillRect(0, 0, W, H + pita); g.drawImage(sumber, 0, 0, W, H);
  g.fillStyle = '#fff'; g.textBaseline = 'middle'; const f = pita * .3, x = pita * .3;
  g.font = `700 ${f * 1.5}px Bitter, serif`; const lj = g.measureText(jam(pukul) + ' WIB').width; g.textAlign = 'right'; g.fillText(jam(pukul) + ' WIB', W - x, H + pita / 2);
  g.textAlign = 'left'; g.font = `700 ${f}px Jakarta, sans-serif`; g.fillText(sekolahDari(j.sekolah).nama, x, H + pita * .34, W - lj - 3 * x); g.font = `500 ${f * .85}px Jakarta, sans-serif`; g.fillText(tglPanjang(tgl), x, H + pita * .7, W - lj - 3 * x);
  let q = .82, data = c.toDataURL('image/jpeg', q); while (data.length > 4e5 && q > .4) data = c.toDataURL('image/jpeg', q -= .1);
  matikanKamera(); fotoSementara = { data, pukul };
  $('.kamera .layar').innerHTML = `<img class="hasil" alt="Hasil foto kehadiran" src="${data}">`; $('#jamKamera').textContent = jam(pukul);
  $('#alatKamera').className = 'dua'; $('#alatKamera').innerHTML = '<button class="tombol kedua" data-a="balikKamera" data-n="user">Ulangi</button><button class="tombol" data-a="pakaiFoto">Pakai foto</button>';
}

/* ---------- absen ---------- */
function hitungAbsen() { const b = [...document.querySelectorAll('.absen')], n = b.filter((x) => x.querySelector('[aria-pressed=true]')).length; if (!b.length) return; $('#sudah').textContent = `${n} dari ${b.length} sudah diabsen`; $('#simpanAbsen').classList.toggle('pudar', n < b.length); }
let antre = Promise.resolve();
const catatSesi = (s) => { antre = antre.then(() => Simpanan.tulis({ sesi: [s] })).catch(() => pesan('Absen gagal disimpan. Periksa sisa ruang di HP.')); return antre; };
function saring() { const q = (S.cari || '').toLowerCase().trim(); document.querySelectorAll('.murid').forEach((m) => { m.hidden = !m.dataset.nama.includes(q); }); }
const bacaNama = (t) => { const ada = new Set(); return t.split(/\r?\n/).map((x) => x.replace(/^\s*\d+\s*[.)\t]\s*/, '').replace(/\s+/g, ' ').trim().slice(0, 80)).filter((x) => x && !ada.has(x.toLowerCase()) && ada.add(x.toLowerCase())); };

/* ---------- tindakan ---------- */
const AKSI = {
  tutup,
  bukaCatatan(el) { el.outerHTML = isian('catatan', 'Catatan', 'maxlength="200"'); $('#catatan').focus(); },
  libur(el) { lembar(`<h2>Tidak mengajar</h2><p class="kecil">${tglPanjang(el.dataset.id.split('_')[1])}</p><form data-f="libur" data-id="${el.dataset.id}" style="display:contents">${isian('alasan', 'Alasan', 'maxlength="120" placeholder="Contoh: sekolah libur" required')}<button class="tombol">Simpan</button></form><button class="teks tenang tengah" data-a="tutup">Batal</button>`); },
  async batalLibur(el) { const s = sesiDari(el.dataset.id); await simpan({ sesi: [{ ...s, status: 'berjalan', alasan: '', diubah: sekarang() }] }); gambar(); },
  henti(el) { lembar(`<h2>Hentikan jadwal ini?</h2><p>Jadwal hilang dari daftar. Absen, foto, dan rekapnya tetap tersimpan.</p><button class="tombol" data-a="hentiYa" data-id="${el.dataset.id}">Hentikan</button><button class="teks tenang tengah" data-a="tutup">Batal</button>`); },
  async hentiYa(el) { const j = D.jadwal.find((x) => x.id === el.dataset.id); await simpan({ jadwal: [{ ...j, aktif: false }] }); tutup(); ganti('jadwal'); },
  cari() { S.cari = S.cari === null ? '' : null; gambar(); $('#cari')?.focus(); },
  async aktif(el) { const m = D.murid.find((x) => x.id === el.dataset.id); await simpan({ murid: [{ ...m, aktif: !m.aktif }] }); pesan(m.aktif ? 'Murid dinonaktifkan' : 'Murid aktif lagi'); ganti('murid'); },
  jepret() { const v = $('.kamera video'); if (!v?.videoWidth) return pesan('Kamera belum siap'); olahFoto(v, v.videoWidth, v.videoHeight); },
  balikKamera(el) { bukaKamera(el.dataset.n); },
  kameraHp() { $('#berkasFoto').click(); },
  async pakaiFoto(el) {
    if (!fotoSementara) return; el.disabled = true; const id = $('.kamera').dataset.id, j = D.jadwal.find((x) => x.id === id.split('_')[0]);
    const s = { ...(sesiDari(id) || sesiBaru(j, id.split('_')[1])), status: 'berjalan', jamFoto: fotoSementara.pukul, diubah: sekarang() };
    try { await simpan({ foto: [{ id, akun: akun.id, data: fotoSementara.data }], sesi: [s] }); } catch (e) { el.disabled = false; throw e; }
    fotoSementara = null; ganti('absen/' + id);
  },
  tandai(el) { const s = sesiDari(el.dataset.id), b = el.closest('.absen'); s.absen[b.dataset.m] = el.dataset.s; b.classList.remove('terlewat'); b.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === el)); s.diubah = new Date().toISOString(); catatSesi(s); hitungAbsen(); },
  semuaHadir(el) { const s = sesiDari(el.dataset.id); document.querySelectorAll('.absen').forEach((b) => { s.absen[b.dataset.m] = 'H'; b.classList.remove('terlewat'); b.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x.dataset.s === 'H')); }); s.diubah = new Date().toISOString(); catatSesi(s); hitungAbsen(); },
  async simpanAbsen(el) {
    const kurang = [...document.querySelectorAll('.absen')].filter((b) => !b.querySelector('[aria-pressed=true]'));
    if (kurang.length) { kurang.forEach((b) => b.classList.add('terlewat')); kurang[0].scrollIntoView({ block: 'center', behavior: 'smooth' }); return pesan(`${kurang.length} murid belum diabsen`); }
    await antre; const s = sesiDari(el.dataset.id); await simpan({ sesi: [{ ...s, status: 'selesai', diubah: new Date().toISOString() }] }); pesan('Absen tersimpan'); ganti(s.tgl === hariIni() ? 'beranda' : 'kehadiran');
  },
  bulan(el) { const [y, m] = S.bulan.split('-').map(Number), d = new Date(Date.UTC(y, m - 1 + Number(el.dataset.n), 1)); S.bulan = d.toISOString().slice(0, 7); gambar(); },
  async lihatSesi(el) { const s = sesiDari(el.dataset.id), f = s.jamFoto && await Simpanan.ambil('foto', s.id), n = hitung(s); lembar(`<h2>${esc(s.namaSekolah)}</h2><p class="kecil">${tglPanjang(s.tgl)}, ${jam(s.mulai)}–${jam(s.selesai)}</p>${f ? `<img alt="Foto kehadiran" src="${f.data}">` : ''}<p>${s.status === 'libur' ? 'Tidak mengajar: ' + esc(s.alasan) : s.status === 'terlewat' ? 'Terlewat: tidak ada foto dan absen pada hari itu.' : `${n.H} hadir, ${n.I} izin, ${n.A} alfa`}</p>${s.jamFoto ? `<a class="tombol kedua" href="#/absen/${s.id}">${s.status === 'selesai' ? 'Ubah absen' : 'Lanjutkan absen'}</a>` : ''}${s.status === 'terlewat' ? `<button class="tombol kedua" data-a="libur" data-id="${s.id}">Tandai tidak mengajar</button>` : ''}<button class="teks tenang tengah" data-a="tutup">Tutup</button>`); },
  unduh(el) { muatPdf().catch(() => {}); lembar(`<h2>Unduh rekap</h2><button class="tombol" data-a="buat" data-j="${el.dataset.j}" data-b="pdf">PDF</button><button class="tombol kedua" data-a="buat" data-j="${el.dataset.j}" data-b="xlsx">Excel</button><button class="teks tenang tengah" data-a="tutup">Batal</button>`); },
  async buat(el) { el.disabled = true; el.textContent = 'Menyiapkan…'; try { tawarkan(await buatRekap(el.dataset.j, el.dataset.b)); } catch (e) { tutup(); throw e; } },
  async bagikan() { const f = berkasSiap; try { await navigator.share({ files: [f] }); tutup(); catatCadangan(f); } catch (e) { if (e.name !== 'AbortError') pesan('Belum bisa dibagikan. Coba Simpan ke perangkat.'); } },
  simpanBerkas() { const f = berkasSiap, u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); tutup(); catatCadangan(f); },
  async cadang(el) { el.disabled = true; try { const isi = { aplikasi: 'SIAP', versi: 1, dibuat: new Date().toISOString(), akun: [await Simpanan.ambil('akun', akun.id)] }; for (const t of TABEL.slice(1)) isi[t] = await Simpanan.semua(t, akun.id); tawarkan(new File([JSON.stringify(isi)], `Cadangan SIAP ${hariIni()}.json`, { type: 'application/json' })); } finally { el.disabled = false; } },
  pulihkan() { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.style.display = 'none'; i.onchange = () => { pulihkan(i.files[0]).catch((e) => { console.error(e); pesan(e.pesan || 'Berkas cadangan tidak bisa dibaca'); }); i.remove(); }; document.body.append(i); i.click(); },
  async caraPasang() {
    if (pasang) { const p = pasang; pasang = null; p.prompt(); return; }
    lembar(iOS ? '<h2>Pasang di iPhone</h2><ol><li>Buka alamat SIAP ini di <b>Safari</b>.</li><li>Ketuk tombol <b>Bagikan</b> (kotak dengan panah ke atas).</li><li>Pilih <b>Tambah ke Layar Utama</b>, lalu <b>Tambah</b>.</li><li>Buka SIAP dari ikonnya, baru daftar.</li></ol><button class="tombol kedua" data-a="tutup">Mengerti</button>' : '<h2>Pasang di Android</h2><ol><li>Buka alamat SIAP ini di <b>Chrome</b>.</li><li>Ketuk menu <b>titik tiga</b> di kanan atas.</li><li>Pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.</li><li>Buka SIAP dari ikonnya.</li></ol><button class="tombol kedua" data-a="tutup">Mengerti</button>');
  },
  keluar() { akun = null; D = {}; ingat.tulis('siap_aktif', null); ganti('masuk'); },
  hapusAkun() { lembar('<h2>Hapus akun dan semua data?</h2><p>Jadwal, murid, absen, dan foto di HP ini hilang selamanya. Buat cadangan dulu kalau masih dibutuhkan.</p><form data-f="hapusAkun" style="display:contents">' + isian('sandi', 'Kata sandi', 'type="password" autocomplete="current-password" required') + '<p class="galat" role="alert" hidden></p><button class="tombol">Hapus selamanya</button></form><button class="teks tenang tengah" data-a="tutup">Batal</button>'); },
  sekolahBaru() { jalankanJadwal('baru'); }, sekolahGanti() { jalankanJadwal('ganti'); }, bentrokYa() { const t = tertunda; tertunda = null; simpanJadwal(t.v, t.j, t.cara, true); },
};
// Tanggal cadangan baru dicatat setelah berkasnya dibagikan atau disimpan.
function catatCadangan(f) { if (f.type !== 'application/json') return; ingat.tulis('siap_cadang_' + akun.id, hariIni()); gambar(); }
async function pulihkan(f) {
  if (!f) return; const x = JSON.parse(await f.text()), gagal = (p) => { throw Object.assign(new Error(p), { pesan: p }); };
  if (x.aplikasi !== 'SIAP' || x.versi !== 1 || !Array.isArray(x.akun) || x.akun.length !== 1) gagal('Ini bukan berkas cadangan SIAP');
  const a = x.akun[0], id = /^[0-9a-f]{24}(_\d{4}-\d\d-\d\d)?$/;
  for (const t of TABEL.slice(1)) if (!Array.isArray(x[t]) || x[t].some((b) => !id.test(b?.id) || b.akun !== a.id)) gagal('Berkas cadangan rusak');
  if (!id.test(a.id) || x.jadwal.some((j) => !x.sekolah.some((s) => s.id === j.sekolah)) || x.foto.some((p) => !/^data:image\/jpeg;base64,[\w+/=]+$/.test(p.data))) gagal('Berkas cadangan rusak');
  if ((await Simpanan.semua('akun')).some((b) => b.id !== a.id && b.email === a.email)) gagal('Email di cadangan sudah dipakai akun lain di HP ini');
  // Data yang sudah ada di HP tidak ditimpa, kecuali sesi (dan fotonya) yang lebih baru di cadangan.
  await antre; const isi = {}, t = hariIni();
  for (const n of TABEL) { const ada = new Map((n === 'akun' ? await Simpanan.semua(n) : await Simpanan.semua(n, a.id)).map((b) => [b.id, b])); isi[n] = x[n].filter((b) => !ada.has(b.id) || (n === 'sesi' && (b.diubah || '') > (ada.get(b.id).diubah || ''))); }
  const sesiMasuk = new Set(isi.sesi.map((s) => s.id)); isi.foto = x.foto.filter((p) => sesiMasuk.has(p.id));
  // Hari antara cadangan dan pemulihan tidak diketahui, jadi jangan dicatat terlewat.
  isi.jadwal = isi.jadwal.map((j) => ({ ...j, cek: j.cek > t ? j.cek : t }));
  await Simpanan.tulis(isi);
  if (akun?.id === a.id) { await muat(); gambar(); pesan('Cadangan dipulihkan. Data yang lebih baru di HP ini tetap dipakai.'); } else { if (akun) AKSI.keluar(); pesan('Cadangan dipulihkan. Masuk dengan kata sandi akun itu.'); }
}

/* ---------- formulir ---------- */
let tertunda = null;
const jalankanJadwal = (cara) => { const t = tertunda; tertunda = null; tutup(); simpanJadwal(t.v, t.j, cara); };
async function simpanJadwal(v, j, cara, paksa) {
  const sama = D.sekolah.find((s) => s.nama.toLowerCase() === v.sekolah.toLowerCase());
  if (j && !sama && !cara) { tertunda = { v, j }; return lembar(`<h2>Nama sekolah berubah</h2><p>“${esc(sekolahDari(j.sekolah).nama)}” menjadi “${esc(v.sekolah)}”.</p><button class="tombol" data-a="sekolahGanti">Hanya memperbaiki nama</button><button class="tombol kedua" data-a="sekolahBaru">Ini sekolah lain</button><button class="teks tenang tengah" data-a="tutup">Batal</button>`); }
  const tetap = j && j.hari === v.hari && j.mulai === v.mulai && j.selesai === v.selesai;
  const b = !tetap && jadwalAktif().find((x) => x.id !== j?.id && x.hari === v.hari && x.mulai < v.selesai && v.mulai < x.selesai);
  if (b && !paksa) { tertunda = { v, j, cara }; return lembar(`<h2>Jadwal bentrok</h2><p>${HARI[b.hari]}, ${jam(b.mulai)}–${jam(b.selesai)} sudah ada jadwal di ${esc(sekolahDari(b.sekolah).nama)}.</p><button class="tombol" data-a="bentrokYa">Tetap simpan</button><button class="teks tenang tengah" data-a="tutup">Ubah jam</button>`); }
  await catatTerlewat();
  const t = hariIni(), cek = j && j.hari === v.hari ? (j.cek > t ? j.cek : t) : v.hari === hariKe(t) && v.selesai <= jamIni() ? tambahHari(t, 1) : t;
  let sek = sama || (j && cara === 'ganti' ? { ...sekolahDari(j.sekolah), nama: v.sekolah } : { id: idBaru(), akun: akun.id, nama: v.sekolah });
  await simpan({ sekolah: [sek], jadwal: [{ ...(j || { id: idBaru(), akun: akun.id, aktif: true }), sekolah: sek.id, hari: v.hari, mulai: v.mulai, selesai: v.selesai, gol: v.gol, catatan: v.catatan, cek }] });
  tutup(); S.sekolah = sek.id; pesan('Jadwal tersimpan'); ganti(muridDi(sek.id).length ? 'jadwal' : 'murid-isi/' + sek.id);
}
async function mulaiAkun(a) { akun = a; ingat.tulis('siap_aktif', a.id); await muat(); await catatTerlewat(); navigator.storage?.persist?.().catch(() => {}); ganti('beranda'); }
const FORM = {
  async masuk(v) {
    const q = v.siapa.trim().toLowerCase(), hp = rapikanHp(q), a = (await Simpanan.semua('akun')).find((x) => x.email === q || (hp.length > 7 && x.hp === hp));
    if (!a || await acakSandi(v.sandi, a.garam) !== a.hash) return 'Email, nomor HP, atau kata sandi salah. Akun hanya bisa dipakai di HP tempat mendaftar.';
    await mulaiAkun(a);
  },
  async daftar(v) {
    const email = v.email.trim().toLowerCase(), hp = rapikanHp(v.hp), nama = v.nama.replace(/\s+/g, ' ').trim();
    if (!nama) return 'Nama belum diisi.'; if (hp.length < 9) return 'Nomor HP belum lengkap.';
    if ((await Simpanan.semua('akun')).some((a) => a.email === email || a.hp === hp)) return 'Email atau nomor HP ini sudah terdaftar di HP ini.';
    const garam = idBaru(), a = { id: idBaru(), nama, hp, email, garam, hash: await acakSandi(v.sandi, garam) }; await Simpanan.tulis({ akun: [a] }); await mulaiAkun(a);
  },
  async lupa(v) {
    const a = (await Simpanan.semua('akun')).find((x) => x.email === v.email.trim().toLowerCase() && x.hp === rapikanHp(v.hp)); if (!a) return 'Email dan nomor HP itu tidak cocok dengan akun di HP ini.';
    const garam = idBaru(); await Simpanan.tulis({ akun: [{ ...a, garam, hash: await acakSandi(v.sandi, garam) }] }); pesan('Sandi baru tersimpan. Silakan masuk.'); ganti('masuk');
  },
  async jadwal(v, el) { const w = { sekolah: v.sekolah.replace(/\s+/g, ' ').trim(), hari: Number(v.hari), mulai: v.mulai, selesai: v.selesai, gol: v.gol || '', catatan: (v.catatan || '').trim() }; if (!w.sekolah) return 'Nama sekolah belum diisi.'; if (w.selesai <= w.mulai) return 'Jam selesai harus sesudah jam mulai.'; await simpanJadwal(w, D.jadwal.find((x) => x.id === el.dataset.id)); },
  async murid(v, el) {
    const ada = new Set(muridDi(el.dataset.id, true).map((m) => m.nama.toLowerCase())), semua = bacaNama(v.nama), n = semua.filter((x) => !ada.has(x.toLowerCase()));
    if (!n.length) return semua.length ? 'Semua nama ini sudah ada di sekolah ini.' : 'Tulis minimal satu nama.';
    await simpan({ murid: n.map((nama) => ({ id: idBaru(), akun: akun.id, sekolah: el.dataset.id, nama, kelas: v.kelas.trim(), aktif: true, tgl: hariIni() })) }); S.sekolah = el.dataset.id; S.cari = null; pesan(`${n.length} murid ditambahkan${semua.length > n.length ? `, ${semua.length - n.length} sudah ada` : ''}`);
    const t = hariIni(), s = D.sesi.find((x) => x.tgl === t && x.sekolah === el.dataset.id && x.status === 'berjalan' && x.jamFoto); ganti(s ? 'absen/' + s.id : 'murid');
  },
  async muridUbah(v, el) { const m = D.murid.find((x) => x.id === el.dataset.id), nama = v.nama.replace(/\s+/g, ' ').trim(); if (!nama) return 'Nama belum diisi.'; await simpan({ murid: [{ ...m, nama, kelas: v.kelas.trim() }] }); pesan('Tersimpan'); ganti('murid'); },
  async libur(v, el) { const id = el.dataset.id, [jid, t] = id.split('_'), alasan = v.alasan.trim(); if (!alasan) return pesan('Alasan belum diisi'); await simpan({ sesi: [{ ...(sesiDari(id) || sesiBaru(D.jadwal.find((x) => x.id === jid), t)), status: 'libur', alasan, diubah: sekarang() }] }); tutup(); gambar(); },
  async hapusAkun(v) { if (await acakSandi(v.sandi, akun.garam) !== akun.hash) return 'Kata sandi salah.'; await Simpanan.hapusAkun(akun.id); tutup(); AKSI.keluar(); pesan('Akun dan data sudah dihapus'); },
};

/* ---------- mesin ---------- */
const NAV = $('#nav');
NAV.innerHTML = `<div class="latar" aria-hidden="true"><svg width="1400" height="68"><path d="M0 0H658C664 0 665.500 3 667 8A34 34 0 0 0 733 8C734.500 3 736 0 742 0H1400V68H0z" fill="#4A2C17"/></svg></div><div class="bulat" aria-hidden="true"></div><div class="menu">${MENU.map(([r, n, p]) => `<a href="#/${r}">${garis(p)}<span>${n}</span></a>`).join('')}</div>`;
let layarLama = '';
function gambar() {
  matikanKamera(); tutup();
  let [r, id = ''] = decodeURIComponent(location.hash.slice(2)).split('/'); id = id.replace(/[^\w-]/g, '');
  if (!Object.hasOwn(LAYAR, r)) r = akun ? 'beranda' : 'masuk';
  if (!akun && !LAYAR[r].bebas) r = 'masuk'; if (akun && LAYAR[r].bebas) r = 'beranda';
  if (r !== 'murid') S.cari = null;
  const p = daftarPeriode(); if (!p.some((x) => x.id === S.periode)) S.periode = p[0].id; S.bulan ||= hariIni().slice(0, 7);
  let l = LAYAR[r], h = l.html(id); if (h === null) { r = 'beranda'; l = LAYAR.beranda; h = l.html(); history.replaceState(null, '', '#/beranda'); }
  const isi = $('#isi'), gulir = layarLama === r + id ? isi.querySelector('.badan')?.scrollTop : 0;
  isi.innerHTML = h; layarLama = r + id; if (gulir) isi.querySelector('.badan').scrollTop = gulir;
  const n = l.nav; $('#bingkai').classList.toggle('ada-nav', n !== undefined); NAV.hidden = n === undefined;
  if (n !== undefined) { NAV.style.setProperty('--i', n); NAV.querySelectorAll('a').forEach((a, i) => i === n ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); }
  document.title = (isi.querySelector('h1')?.textContent || 'SIAP') + (r === 'masuk' ? '' : ' | SIAP');
  Promise.resolve(l.siap?.()).catch(salah);
}
function salah(e) { console.error(e); pesan(e?.name === 'QuotaExceededError' ? 'Ruang di HP penuh. Kosongkan sedikit lalu coba lagi.' : 'Ada yang gagal. Coba sekali lagi.'); }
document.addEventListener('click', (e) => { if (e.target.id === 'lembar') return tutup(); const el = e.target.closest('[data-a]'); if (!el) return; try { Promise.resolve(AKSI[el.dataset.a](el)).catch(salah); } catch (x) { salah(x); } });
document.addEventListener('submit', async (e) => {
  const f = e.target; if (!f.dataset.f) return; e.preventDefault(); const t = f.querySelector('button.tombol'), g = f.querySelector('.galat'); if (t.disabled) return; t.disabled = true; if (g) g.hidden = true;
  try { const p = await FORM[f.dataset.f](Object.fromEntries(new FormData(f)), f); if (p && g) { g.textContent = p; g.hidden = false; } } catch (x) { salah(x); } finally { t.disabled = false; }
});
document.addEventListener('change', (e) => {
  const u = e.target.dataset.u; if (u === 'sekolah' || u === 'periode') { S[u] = e.target.value; gambar(); }
  if (u === 'berkasFoto' && e.target.files[0]) { const url = URL.createObjectURL(e.target.files[0]), i = new Image(); i.onload = () => { olahFoto(i, i.naturalWidth, i.naturalHeight); URL.revokeObjectURL(url); }; i.onerror = () => pesan('Foto tidak bisa dibaca'); i.src = url; }
});
document.addEventListener('input', (e) => { const i = e.target.dataset.i; if (i === 'cari') { S.cari = e.target.value; saring(); } if (i === 'hitungNama') { const n = bacaNama(e.target.value).length; $('#simpanMurid').textContent = n ? `Simpan ${n} murid` : 'Simpan'; } });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') tutup(); });
let tglTampil = hariIni();
document.addEventListener('visibilitychange', () => { if (document.hidden) { matikanKamera(); return; } if ($('.kamera video')) bukaKamera('user'); else if (akun && hariIni() !== tglTampil) catatTerlewat().then(() => { if (layarLama === 'beranda') gambar(); }).catch(salah); tglTampil = hariIni(); });
setInterval(() => { const j = $('#jamKamera'); if (j && !fotoSementara) j.textContent = jam(jamIni()); }, 5000);
addEventListener('hashchange', gambar);
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); pasang = e; });
(async () => {
  if (!globalThis.crypto?.subtle || !globalThis.indexedDB) { $('#isi').innerHTML = kepala('SIAP') + '<div class="badan"><p>SIAP harus dibuka lewat alamat https. Ikuti langkah di berkas Baca dulu.</p></div>'; return; }
  try { const id = ingat.baca('siap_aktif'); if (id) { akun = await Simpanan.ambil('akun', id) || null; if (akun) { await muat(); await catatTerlewat(); } } gambar(); } catch (e) { console.error(e); $('#isi').innerHTML = kepala('SIAP') + '<div class="badan"><p>Penyimpanan HP tidak bisa dibuka. Jangan pakai mode samaran atau penjelajahan pribadi.</p></div>'; }
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(console.error);
})();
