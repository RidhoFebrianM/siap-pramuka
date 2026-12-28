'use strict';
// Penyimpanan: semua data ada di HP ini (IndexedDB).
const TABEL = ['akun', 'sekolah', 'jadwal', 'murid', 'sesi', 'foto'];
const janji = (r) => new Promise((ok, gagal) => { r.onsuccess = () => ok(r.result); r.onerror = () => gagal(r.error); });
let dbJanji;
function db() {
  return dbJanji ||= new Promise((ok, gagal) => {
    const r = indexedDB.open('siap', 1);
    r.onupgradeneeded = () => TABEL.forEach((t) => {
      const s = r.result.createObjectStore(t, { keyPath: 'id' });
      if (t !== 'akun') s.createIndex('akun', 'akun');
    });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => gagal(r.error);
  });
}
const Simpanan = {
  async semua(t, akun) { const s = (await db()).transaction(t).objectStore(t); return janji(akun ? s.index('akun').getAll(akun) : s.getAll()); },
  async ambil(t, id) { return janji((await db()).transaction(t).objectStore(t).get(id)); },
  // Menulis beberapa tabel sekaligus: berhasil semua atau batal semua.
  async tulis(isi) {
    const nama = Object.keys(isi).filter((t) => isi[t].length);
    if (!nama.length) return;
    const tx = (await db()).transaction(nama, 'readwrite');
    nama.forEach((t) => isi[t].forEach((x) => tx.objectStore(t).put(x)));
    return new Promise((ok, gagal) => { tx.oncomplete = () => ok(); tx.onabort = tx.onerror = () => gagal(tx.error); });
  },
  async hapusAkun(id) {
    const tx = (await db()).transaction(TABEL, 'readwrite');
    tx.objectStore('akun').delete(id);
    TABEL.slice(1).forEach((t) => { tx.objectStore(t).index('akun').openKeyCursor(IDBKeyRange.only(id)).onsuccess = (e) => { const c = e.target.result; if (c) { tx.objectStore(t).delete(c.primaryKey); c.continue(); } }; });
    return new Promise((ok, gagal) => { tx.oncomplete = () => ok(); tx.onabort = tx.onerror = () => gagal(tx.error); });
  },
};
const idBaru = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
const hex = (b) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');
async function acakSandi(sandi, garam) {
  const e = new TextEncoder();
  const k = await crypto.subtle.importKey('raw', e.encode(sandi), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: e.encode(garam), iterations: 210000 }, k, 256));
}
const rapikanHp = (h) => String(h).replace(/\D/g, '').replace(/^62/, '0');

// Waktu selalu WIB, apa pun zona waktu HP.
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const hariIni = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const jamIni = () => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date());
const hariKe = (tgl) => new Date(tgl + 'T00:00:00Z').getUTCDay();
const tambahHari = (tgl, n) => new Date(Date.parse(tgl + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const jam = (j) => String(j || '').replace(':', '.');
function tglPanjang(tgl, tahun = true) { const [y, m, d] = tgl.split('-').map(Number); return `${HARI[hariKe(tgl)]}, ${d} ${BULAN[m - 1]}${tahun ? ' ' + y : ''}`; }
const tglPendek = (tgl) => { const [, m, d] = tgl.split('-').map(Number); return `${HARI[hariKe(tgl)]}, ${d} ${BULAN[m - 1].slice(0, 3)}`; };
