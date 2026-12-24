# SiAdmin Guru — Aplikasi Absensi & Administrasi Guru

Aplikasi web lengkap untuk membantu administrasi harian guru di sekolah (SD, SMP, SMA/SMK) — **berjalan 100% lokal (offline-ready)**, otomatis tersimpan di browser, terhubung langsung ke **WhatsApp Orang Tua/Wali Murid**, mendukung **Export & Import Microsoft Excel (.xlsx)**, serta siap **Cetak / Simpan PDF A4**.

## Fitur Utama
0. **Portal Halaman Depan, Pesan Aplikasi & Menu Masuk**:
   - **Portal Depan:** Menampilkan ringkasan keunggulan, fitur utama, alur aktivasi, dan pilihan paket (Guru Individu, Sekolah Multi-Guru, Custom/Yayasan).
   - **Menu Pesan Aplikasi:** Formulir pemesanan aplikasi yang otomatis membuat **Kode Akses (`SIA-XXXX-XXXX`)** dan akun guru aktif (nama guru & sekolah otomatis masuk ke profil aplikasi), dilengkapi konfirmasi WhatsApp Admin.
   - **Menu Masuk:** Login bagi guru yang sudah memesan menggunakan Email, Nomor WA, atau Kode Akses + Kata Sandi. Tersedia **Akun Demo** (`guru@siadmin.id` / Kode `GURU-2026` / Sandi `123456`).
1. **Profil Guru & Identitas Sekolah**: Nama guru, NIP/NUPTK, jabatan, mata pelajaran, nama sekolah, NPSN, alamat, kepala sekolah, tahun ajaran, semester, KKM, dan bobot penilaian (Harian/UTS/UAS).
2. **Data Siswa & Koneksi Otomatis WA Orang Tua**: Input biodata siswa lengkap beserta nomor WA wali murid (otomatis diformat ke `628xxx`), tombol Chat WA langsung dengan template pesan siap edit, serta fitur Pengumuman Kelas ke semua wali murid.
3. **Absensi Kelas**: Input absensi harian cepat (`H`, `S`, `I`, `A`, `T`), tombol "Tandai Semua Hadir", notifikasi WhatsApp otomatis ke orang tua bagi siswa yang tidak hadir/terlambat, serta Rekap Absensi Bulanan/Semester dengan persentase kehadiran & cetak A4.
4. **Jadwal & Jurnal Mengajar**: Jadwal mengajar mingguan (Senin–Sabtu) dengan penanda hari ini + Jurnal Mengajar Harian untuk mencatat materi, metode, dan evaluasi kelas.
5. **Rekap Nilai Siswa**: Input Nilai Harian (`NH 1`–`NH 4`), `UTS`, `UAS`, dan `Praktik` secara langsung di tabel dengan perhitungan otomatis Rata-rata Harian, Nilai Akhir berbobot, Predikat (`A/B/C/D`), Status KKM (`Tuntas`/`Remedial`), Ranking kelas, serta tombol kirim nilai ke WA orang tua.
6. **Laporan Belajar Siswa**: Pratinjau rapor ringkas per siswa lengkap dengan Kop Sekolah, nilai semua mapel, absensi, ekstrakurikuler, catatan wali kelas, tanda tangan resmi, cetak PDF A4, dan kirim ringkasan laporan lengkap via WhatsApp.
7. **Ekstrakurikuler & Catatan Lain**: Catatan ekstrakurikuler siswa, Buku Anekdot (prestasi, bimbingan belajar, kedisiplinan, kesehatan) dengan tombol WA orang tua, dan Checklist Tugas Administrasi Guru.
8. **Terhubung ke Microsoft Excel (.xlsx)**:
   - **Export Workbook Lengkap (.xlsx)** berisi 7 sheet rapi dalam 1 file Excel.
   - Export per modul (Data Siswa lengkap link `wa.me`, Absensi, Nilai, Jadwal, Ekskul, Catatan & Jurnal).
   - **Download Template & Import Data Siswa dari Excel (.xlsx / .csv)**.
   - Backup & Restore database `.json`.

## Cara Menjalankan
- **Cara Termudah**: Buka langsung file `index.html` dengan browser (Chrome / Safari / Edge).
- **Atau via Server Lokal**:
  ```bash
  cd /Users/elsaayuningthiaswahyudi/.gemini/antigravity/scratch/aplikasi-administrasi-guru
  python3 -m http.server 8765
  ```
  Lalu buka `http://localhost:8765` di browser.
