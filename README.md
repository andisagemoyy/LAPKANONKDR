# LAPKANONKDR · Edit LAPKA dan LKDR

Created by **ANDYKING**

Aplikasi kecil (HTML, CSS, JS) untuk merapikan LAPKA dari Pranopka saat nama kondektur (KDR) belum muncul.

## Cara pakai
1. Buka `index.html` di Chrome.
2. Di Pranopka buka **Cetak Lapka**, blok semua isinya (Ctrl+A), salin (Ctrl+C), lalu tempel di kotak nomor 1.
3. Isi nama dan NIPP kondektur di kotak oranye, atau **ambil dari screenshot**: screenshot nama & NIPP di Pranopka, lalu tekan Ctrl+V di halaman aplikasi (bisa juga seret gambar ke kotak oranye atau klik **Ambil dari screenshot**). Nama dan NIPP terisi otomatis; kalau ada beberapa nama di gambar, klik nama kondektur yang benar. KDR otomatis masuk setelah ASMAS dan nomor urut disusun ulang.
4. Klik **Cetak LAPKA** atau **Cetak LKDR** (Laporan Kondektur, kode O.83, nomor sama dengan LAPKA, misal 01237/LKDR/JAKK/11/2026). Ctrl+P mencetak jenis yang sedang dipilih di tab pratinjau. Hasilnya di setengah atas kertas A4 (Kertas: A4, Skala: Default).

## Logo
Taruh file `logo-kai.png` di folder yang sama, atau klik kotak logo di aplikasi untuk memilih gambar.

## Data
Teks terakhir dan nama/NIPP PPKA disimpan di browser (localStorage). Tidak ada data yang dikirim ke server.

## Baca screenshot
Tulisan di screenshot dibaca langsung di browser dengan [Tesseract.js](https://github.com/naptha/tesseract.js) (dimuat dari CDN saat pertama dipakai, perlu internet sekali). Gambar tidak dikirim ke server. Format yang dikenali antara lain `NAMA 76121`, `NAMA (76121)`, `KDR NAMA (76121) 27 November 2026 ...`, `Nama : ... / NIPP : ...`, dan nama di satu baris dengan NIPP di baris berikutnya. Kalau NIPP sudah ada di daftar kondektur tersimpan, nama diambil dari daftar itu.

## Daftar kondektur
Setiap kondektur yang dicetak (atau sudah tercantum di teks Pranopka) disimpan di browser perangkat ini, maks. 300 nama. Ketik sebagian nama **atau** NIPP di kotak mana pun, lalu pilih dari daftar yang muncul (panah atas/bawah + Enter, atau klik). Yang paling sering dicetak tampil paling atas. Klik ✕ untuk menghapus nama dari daftar.
