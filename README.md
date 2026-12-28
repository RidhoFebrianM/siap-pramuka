# SIAP: Sistem Informasi Absensi Pramuka

Aplikasi web (PWA) untuk guru pramuka: jadwal mengajar di banyak sekolah, absen murid, dan bukti kehadiran dengan foto.

**Buka aplikasi:** https://siap-pramuka.vercel.app

| Beranda | Absen murid | Rekap murid |
|---|---|---|
| ![Beranda](desain/06%20Beranda.png) | ![Absen murid](desain/08%20Absen%20murid.png) | ![Rekap murid](desain/09%20Rekap%20murid.png) |

## Fitur

- Jadwal mingguan di banyak sekolah, dengan peringatan jika bentrok
- Absen Hadir, Izin, atau Alfa
- Foto kehadiran guru dengan tanggal, jam, dan nama sekolah
- Rekap murid dan guru, bisa diunduh sebagai PDF atau Excel
- Sesi yang terlewat tercatat di rekap guru
- Berjalan tanpa internet setelah dipasang
- Data disimpan di HP guru, dengan cadangan dan pemulihan lewat berkas

## Menjalankan di laptop

HTML, CSS, dan JavaScript biasa, tanpa proses build.

```bash
cd aplikasi
python -m http.server
```

Buka http://localhost:8000. Cara memasang di HP, menguji, dan deploy ada di [Baca dulu.txt](Baca%20dulu.txt).
