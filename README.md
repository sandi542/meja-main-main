# Meja Main Main

Aplikasi web untuk bermain game ringan secara online bersama teman yang berada di tempat berbeda. Dibangun menggunakan JavaScript, Vite, dan Firebase paket Spark (gratis).

---

## Yang Perlu Terpasang di Komputer

Sebelum menjalankan proyek ini di komputer baru, pastikan sudah terpasang:
- **Node.js** (sudah membawa `npm`)
- **Java (JDK)** — dibutuhkan oleh Firebase Emulator untuk menjalankan database lokal (Firestore)

Jika pertama kali menyalin proyek ini, pasang dulu paket-paketnya:

```bash
npm install
```

---

## Cara Menjalankan di Komputer (Mode Pengembangan)

Saat pengembangan, aplikasi **selalu terhubung ke Firebase Emulator lokal** (bukan ke Firebase sungguhan), jadi aman untuk dicoba sepuasnya tanpa memengaruhi data asli.

Jalankan satu perintah ini di terminal VS Code:

```bash
npm run dev:all
```

Perintah tersebut akan menyalakan dua hal sekaligus:
1. **Aplikasi web (Vite):** buka di browser pada alamat `http://localhost:5173`
2. **Firebase Emulator UI:** buka di browser pada alamat `http://127.0.0.1:4000` untuk melihat akun tiruan (Auth) dan isi database lokal (Firestore)

Untuk menghentikan server, tekan `Ctrl + C` di terminal.

---

## Cara Mencoba dengan 2 Pemain

Untuk mencoba permainan dua orang di satu komputer:
1. Jalankan `npm run dev:all`.
2. Buka `http://localhost:5173` di **jendela browser biasa** (Pemain 1).
3. Buka `http://localhost:5173` di **jendela penyamaran / Incognito** (Pemain 2).
4. Saat login di emulator, Anda bisa membuat akun Google tiruan yang berbeda di masing-masing jendela.

---

## Daftar Perintah

| Perintah | Kegunaan |
|---|---|
| `npm install` | Memasang paket proyek (cukup sekali di awal atau saat ada paket baru). |
| `npm run dev:all` | Menjalankan aplikasi web dan Firebase Emulator bersamaan (paling sering dipakai). |
| `npm run dev` | Menjalankan aplikasi web saja (tanpa emulator). |
| `npm run emulators` | Menjalankan Firebase Emulator (Auth + Firestore) saja. |
| `npm test` | Menjalankan tes otomatis untuk logika game. |
| `npm run test:rules` | Menguji aturan keamanan Firestore (menyalakan emulator sendiri; jika emulator sudah berjalan, pakai `node scripts/test-rules.mjs`). |
| `npm run build` | Membangun versi siap rilis ke folder `dist/`. |
| `npm run deploy` | Membangun lalu mengunggah ke Firebase Hosting (hanya dijalankan saat siap merilis). |

---

## Menambah Konten Tanpa Mengubah Kode

- **Pesan cepat:** tambahkan teks di `src/data/quick-messages.json`.
- **Stiker baru:** taruh gambar (SVG/PNG/WebP persegi, latar transparan) di `public/stickers/`, lalu daftarkan di `src/data/stickers.json`.
- **Soal Seberapa Kenal Aku:** tambahkan entri di `src/data/questions/kenal-aku.json`.
- **Soal Would You Rather:** tambahkan entri di `src/data/questions/would-you-rather.json`.

---

## Dokumen Proyek

- `docs/SPEC.md` — spesifikasi lengkap fitur dan aturan game.
- `docs/PROGRESS.md` — daftar tugas dan papan progres.
- `AGENTS.md` — panduan kerja untuk AI agent di proyek ini.

---

## Batasan yang Perlu Diketahui

- **Aplikasi harus tetap terbuka saat bermain.** Jika pemain berpindah aplikasi di HP, peramban bisa membekukan tab sehingga detak koneksi berhenti. Lebih dari 45 detik permainan dijeda, lebih dari 2 menit pemain dikeluarkan dari room. Kembali ke tab mengirim detak lagi seketika.
- **Game dengan jawaban rahasia (Tebak Angka, Hangman Duel, Tebak Kapal)** membutuhkan perangkat pemilik rahasia tetap online untuk menjawab.
- **Aturan keamanan tanpa server** tidak bisa membuktikan kejujuran hasil yang dilaporkan klien (lihat `docs/SPEC.md` bagian 9). Cocok untuk bermain dengan teman, bukan untuk turnamen.

## Setup Proyek Firebase dari Awal (Referensi)

Proyek ini sudah terhubung ke proyek Firebase `meja-main-main`. Jika suatu saat ingin membuat ulang proyek Firebase di akun lain (tetap di paket **Spark / gratis**):

1. Buka https://console.firebase.google.com/ lalu masuk dengan akun Google.
2. Klik **Create a Firebase project**, beri nama proyek (misalnya `meja-main-main`), dan matikan Google Analytics jika tidak diperlukan.
3. Di menu **Build → Authentication**, klik **Get started**, aktifkan metode **Google**, pilih **Support email**, lalu **Save**.
4. Di menu **Build → Firestore Database**, klik **Create database**, pilih lokasi terdekat (misalnya `asia-southeast2` Jakarta atau `asia-southeast1` Singapura), lalu pilih **Start in production mode**.
5. Kembali ke **Project Overview**, klik ikon Web (`</>`), daftarkan aplikasi web, lalu salin `firebaseConfig` ke `src/firebase/config.js` dan perbarui ID proyek di `.firebaserc`.
