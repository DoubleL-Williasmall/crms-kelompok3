# Panduan Scheduler & Sinkronisasi DB - Business Logic

## Aturan Scheduler (Laravel)
1. Kedaluwarsa booking PENDING: cek tiap 5 menit, ubah booking melewati batas bayar menjadi EXPIRED & lepas kunci slot.
2. Pengingat H-1: kirim notifikasi pengingat pickup/return sesuai jadwal (simpan penanda agar tidak duplikat).
3. Deteksi terlambat: tandai sewa yang melewati waktu kembali & hitung denda sesuai aturan SRS.

## Checklist Sinkronisasi DB - Business Logic (Sebelum Merge Schema)
- [ ] Nama tabel, kolom, dan status enum sama antara .sql dan kode/aturan Business Logic.
- [ ] Tipe data uang pakai integer rupiah; waktu konsisten UTC (tampilan WIB di UI).
- [ ] Constraint unik (email, NIK, SIM, plat), foreign key, dan larangan hard-delete transaksi aktif aman.
- [ ] Kolom audit (petugas, waktu, catatan/alasan) tersedia.
