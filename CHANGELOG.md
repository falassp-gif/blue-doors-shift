# Catatan rilis

## 0.9.4 (aplikasi) + server 0.8.8 — 2026-12-30
- **Pilih sel**: gambar kotak di area yang diinginkan; semua sel yang kena kotak terpilih saat jari dilepas. Ketuk tetap memilih/melepas satu sel.
- **Perbaikan gulir** di mode Pilih sel: usap kolom nama, pakai tombol **✋ Geser**, atau tarik kotak sampai tepi (tabel menggulir sendiri, dari tanggal 1–15 terus ke 16–31).
- **Urutan member**: Member → **↕ Atur urutan** (Admin / Super Admin). Dipakai di jadwal, ekspor, daftar akun, dan spreadsheet Tampilan. Disimpan di tab Aturan baris 26.
- Daftar akun: member yang tampil di jadwal selalu di atas; yang disembunyikan / nonaktif di bawah.

## 0.9.3 (aplikasi) + server 0.8.7 — 2026-12-23
- **Jam kerja khusus**: periode bernama (mis. Natal 24–26 Des) dengan jam mulai/selesai berbeda per shift (AM, MD1, MD2, MD, PM, EV, O). Jam kerja, lembur otomatis, rentang lembur, dan rekap mengikuti jam ini; shift lain tetap jam biasa.
- Tanggal berjam khusus diberi tanda ⏰ di tabel jadwal, dengan keterangan di bawah tabel, di ekspor Excel, dan di tab Tampilan.
- Disimpan di tab Aturan mulai baris 27. Diatur oleh Admin / Super Admin dari Akun → Jam kerja khusus.

## 0.9.2 (aplikasi) + server 0.8.6 — 2026-12-13
- **Kosongkan jadwal**: pilih member (atau semua) dan rentang sebulan / per minggu / per tanggal / per hari; atau mode **Pilih sel** (ketuk atau geser kotak) lalu Kosongkan atau Isi shift.
- **Undo** perubahan jadwal (ketuk, pilih, kosongkan, impor), hingga 300 langkah; jumlah diatur di Akun → Riwayat undo. Ctrl+Z di browser.
- **Kunci jadwal** per member (semua tanggal) atau per kode shift. Berlaku di aplikasi, impor Excel, dan edit di spreadsheet. Disimpan di tab Aturan baris 23–25.

## 0.9.1 (aplikasi) + server 0.8.5 — 2026-12-12
- Simpan jadwal lebih cepat: perubahan dikirim setelah 0,35 dtk (sebelumnya 0,9), tanpa sinkron penuh setelahnya.
- Server: cache data dipecah (tidak lagi gagal di atas 95 KB), sel yang disimpan langsung ditambal ke cache, revisi data murah (tanpa hash SHA-256 seluruh data).
- Offline: perubahan jadwal, lembur, jam event, tanggal merah dan request disimpan di HP, tampil "Offline · N tertunda", dan dikirim otomatis saat online.

## Server 0.8.4 — 2026-12-09
- Tab bulan baru di spreadsheet Tampilan tidak lagi gagal di langkah "freeze" (baris judul digabung).

## 0.9 (aplikasi) + server 0.8.3 — 2026-12-08
- Android: tampilan terbaru diunduh otomatis dari repo ini (`apk/ui.html`), tanpa install ulang APK. Install APK 0.9 sekali saja.
- `shell` di version.json = versi APK minimal. APK baru hanya diminta bila angka ini naik.
- Server 0.8.3: edit di spreadsheet Tampilan tetap masuk walau tab belum digambar ulang.

## Server 0.8.2 — 2026-12-08
- Edit dua arah: kode shift yang diketik di spreadsheet Tampilan (ke-2) atau tab "Tampilan YYYY-MM" langsung masuk ke database dan aplikasi.
- Kode salah dikembalikan otomatis. Lembur tetap diatur di aplikasi.

## 0.8.1 — 2026-12-08
- Update otomatis dari GitHub (Android, web, pemberitahuan Code.gs untuk Super Admin).
- Menu spreadsheet baru: **Blue Doors → Cek update dari GitHub**.

## 0.8 — 2026-12-08
- Jam event (EV) bisa diubah per orang per tanggal (tab **Jam Event**).
- Lembur bisa dicatat di awal, akhir, atau keduanya (kolom **Jam Awal / Jam Akhir** di tab Lembur).

## 0.7.2 — 2026-12-04
- Opsi Cuti dihapus. Blok hitam (X) bernama **Request off**.

## 0.7.3 (server) — 2026-12-02
- Spreadsheet Tampilan ke-2, diperbarui otomatis tiap ±1 menit.
