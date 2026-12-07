# Blue Doors Shift — rilis & update otomatis

Repo ini adalah **sumber update** aplikasi jadwal shift Blue Doors Imam Bonjol, Surabaya.
Aplikasi (Android, iPhone/web) mengecek `version.json` di repo ini secara otomatis.

## Isi repo

| File | Fungsi |
|---|---|
| `version.json` | Versi terbaru, versi minimal, catatan rilis, link APK |
| `apk/BlueDoorsShift-vX.apk` | Aplikasi Android (`BlueDoorsShift-latest.apk` = selalu yang terbaru) |
| `web/Index.html` | Tampilan web untuk iPhone/browser, dipakai otomatis oleh server |
| `server/Code.gs` | Kode server Google Apps Script (salin manual ke Apps Script bila versinya naik) |

## Cara kerja update

- **Android** — saat dibuka (dan tiap 3 jam), aplikasi membaca `version.json`.
  Jika ada versi baru, muncul jendela **Update aplikasi** dengan tombol *Download*.
  Jika versi terpasang di bawah `min`, aplikasi terkunci sampai diupdate.
- **iPhone / web** — server Apps Script mengambil `web/Index.html` terbaru dari repo ini
  (dicache ±30 menit). Tidak perlu deploy ulang. Jika `server` di `version.json` lebih tinggi
  dari versi Code.gs yang terpasang, server tetap memakai Index.html lama sampai Code.gs diupdate.
- **Server (Code.gs)** — tidak bisa update sendiri. Super Admin mendapat pemberitahuan di
  **Akun → Update aplikasi** dan di menu spreadsheet **Blue Doors → Cek update dari GitHub**.

## Cara merilis versi baru

1. Taruh APK baru di `apk/`, perbarui `apk/BlueDoorsShift-latest.apk`.
2. Ganti `web/Index.html` dan (bila berubah) `server/Code.gs`.
3. Ubah `version.json` (`version`, `min`, `server`, `notes`, `apk`).
4. Commit & push ke `main`. Aplikasi akan menemukannya dalam ±3 jam, atau langsung lewat **Cek update**.

> Repo ini harus **publik** agar aplikasi bisa membaca update tanpa login GitHub.
> Jangan menaruh kata sandi, link web app Apps Script, atau file keystore di repo ini.
