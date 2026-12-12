# Papan Progres

Dipakai bersama oleh semua agent dan pemilik proyek.

Tanda: `[ ]` belum, `[~] (NamaAgent)` sedang dikerjakan, `[x]` selesai.
Ambil tugas dari atas ke bawah kecuali pemilik proyek meminta lain.

## Fase 0 — Persiapan
- [x] Inisialisasi proyek Vite (JavaScript), struktur folder sesuai `AGENTS.md`, `.gitignore`, `git init`
- [x] Pasang Firebase SDK, Firebase CLI, Vitest; buat skrip `npm` sesuai `AGENTS.md`
- [x] Panduan langkah demi langkah untuk pemilik: membuat proyek Firebase, mengaktifkan Google Sign-In dan Firestore, menyalin konfigurasi web
- [x] Konfigurasi emulator (Auth + Firestore) dan koneksi otomatis saat mode pengembangan
- [x] `README.md` berisi cara menjalankan untuk pemilik proyek

## Fase 1 — Fondasi
- [x] Token gaya: `base.css`, `shell-light.css`, `shell-dark.css`, `templates/ceria.css`
- [x] Router layar sederhana dan kerangka semua layar shell
- [x] Login Google, pembuatan profil `users/{uid}`, keluar akun
- [x] Beranda: kartu game dari registry, label kapasitas
- [x] Layar Detail game dengan pengaturan game
- [x] Pengaturan: nama tampilan, gelap/terang, suara, template
- [x] Registry game, folder `_template`, dan `src/app/rng.js`
- [x] Room: buat (kode unik), gabung via kode dan link `?room=`, lobby, host, kapasitas
- [x] Mesin ronde: dispatch lewat transaksi, giliran, ganti game (dengan konfirmasi), main lagi, skor room
- [x] Timer giliran berbasis `turnDeadline`, giliran hangus saat waktu habis
- [x] Presence: detak `lastSeen`, jeda saat terputus, batal setelah 2 menit, masuk kembali via `activeRoom`
- [x] Keluar room: ronde batal, pindah host
- [x] Pop-up "Giliranmu!" + judul tab + suara + getar
- [x] Reaksi mengambang: panel pesan cepat dan stiker, batas satu per detik
- [x] Paket 12 stiker ekspresi awal (SVG gaya Ceria) + `stickers.json`
- [x] Pindahkan Tic-Tac-Toe dari prototipe ke modul game + tes
- [x] Pindahkan Empat Sejajar dari prototipe ke modul game + tes
- [x] Pindahkan Suit ke modul game dengan pola commit-reveal + tes
- [x] `firestore.rules` versi pertama + uji di emulator

## Fase 2 — Riwayat
- [ ] Pencatatan hasil ronde ke `matches`
- [ ] Laman Riwayat: ringkasan, per game, head-to-head, daftar terbaru, filter game

## Fase 3 — Game baru
- [ ] Tebak Angka (pola penjawab, timer, papan 1–100)
- [ ] Kartu Memori
- [ ] Urutan Angka
- [ ] Hangman Duel (pola penjawab, balon)
- [ ] Would You Rather + bank soal awal (minimal 30)
- [ ] Seberapa Kenal Aku + bank soal awal (minimal 30)
- [ ] Tebak Kapal (pola penjawab, penyusunan kapal)

## Fase 4 — Rilis
- [ ] Tinjauan Security Rules final
- [ ] Preview channel untuk uji coba bersama teman
- [ ] Deploy ke Firebase Hosting (atas perintah pemilik)

## Fase 5 — Nanti
- [ ] Template Minimalis Modern
- [ ] Notifikasi push
- [ ] Game 2–5 pemain
- [ ] Pembersihan room lama otomatis

## Masalah terbuka
Hasil tinjauan Fase 0 (Claude, peninjau, 2026-12-12). `npm test` lulus (belum ada file tes, keluar kode 0 berkat `passWithNoTests`), `npm run build` berhasil. Tidak ada file rahasia di Git (`firestore-debug.log` dan `dist/` ada di disk tetapi diabaikan `.gitignore`; `apiKey` di `src/firebase/config.js` memang publik dan diizinkan). Temuan:

1. ~~**[Sedang] Panduan Firebase untuk pemilik belum ada.**~~ (Teratasi 2026-12-12: bagian "Setup Proyek Firebase dari Awal" ditambahkan ke `README.md`.)
2. **[Sedang] Pesan commit `8293c4c` "base awal" melanggar aturan Git.** Pesannya tidak jelas dan commit itu mencampur beberapa hal: `firebase.json`, `firestore.rules`, `firestore.indexes.json`, `src/firebase/init.js`, dan perubahan `src/main.js`. Seharusnya satu tugas satu commit dengan pesan Indonesia yang jelas. Jangan ditulis ulang (riwayat sudah ada); cukup diperhatikan untuk commit berikutnya.
3. ~~**[Rendah] `scripts/dev-all.mjs` mungkin tidak mematikan proses anak di Windows.**~~ (Teratasi 2026-12-12: `scripts/dev-all.mjs` diperbaiki memakai `taskkill /pid <pid> /T /F` di Windows agar seluruh pohon proses mati bersih saat `Ctrl + C`.)
4. **[Rendah] Papan progres tidak pernah memakai penanda `[~] (Agent)`.** Aturan dua agent di `AGENTS.md` meminta penanda sebelum mulai mengerjakan tugas. Tidak berbahaya saat ini, tetapi mulai Fase 1 wajib dipakai.
5. **[Rendah] Tidak ada pembuktian "dicoba di browser" untuk Fase 0.** Syarat "Selesai berarti" butir 3 dan 4 (dicoba terhubung ke emulator, dicek di lebar 390px dan laptop) tidak tercatat di Log. Log hanya menyebut emulator berhasil dijalankan. Peninjau tidak menjalankan browser, jadi belum terverifikasi bahwa `src/main.js` benar-benar tersambung ke emulator.
6. **[Info] Peringatan build: bundel JS 532 kB (di atas 500 kB).** Sebagian besar dari Firebase SDK yang sudah diimpor di `src/main.js`. Belum perlu ditangani; pertimbangkan impor dinamis nanti agar halaman login ringan.
7. ~~**[Info] `firestore.rules` masih menolak semua akses (`if false`).**~~ (Teratasi 2026-12-12: `firestore.rules` versi pertama selesai untuk `users`, `rooms`, `secrets`, dan `matches`, serta lolos uji `node scripts/test-rules.mjs` di emulator.)

Hasil tinjauan Fase 1 bagian pertama (Claude, peninjau, 2026-12-12; tugas yang sudah `[x]` sampai Detail game). `npm test` lulus (2 file, 5 tes), `npm run build` berhasil. Tidak ada `innerHTML`, `alert`, `confirm`, `prompt`, `Date.now`, atau `Math.random` di `src/`; tidak ada file rahasia baru. Temuan:

8. **[Sedang] Aturan `users/{uid}` terlalu longgar.** `firestore.rules` mengizinkan pemilik menulis field apa saja: `activeRoom`, `createdAt`, nama sepanjang apa pun, `theme` bernilai bebas. Pemain bisa menulis `activeRoom` ke room orang lain atau menyisipkan data besar. Saat tugas `firestore.rules` versi pertama dikerjakan, batasi field yang boleh ada, tipe, dan panjang `displayName` (maks. 30 karakter, sama dengan input di Pengaturan), serta nilai `theme` (`light`/`dark`) dan `template`.
9. **[Sedang] `src/styles/base.css` 343 baris, melebihi batas 300 baris** di `AGENTS.md`. Pecah, misalnya menjadi `base.css` (reset, tipografi), `components.css` (tombol, kartu, form), dan `shell-layout.css`.
10. **[Sedang] Bundel JS naik ke 724 kB** (sebelumnya 532 kB) setelah Auth + Firestore dipakai penuh. Belum memengaruhi fungsi, tetapi login di HP lambat bisa terasa. Pertimbangkan `manualChunks` untuk Firebase atau impor dinamis layar yang berat.
11. **[Rendah] Router bisa merender dua kali saat pengalihan.** Di `src/main.js`, `onBeforeRender` mengisi `window.location.hash` lalu mengembalikan rute, sehingga `hashchange` memicu `render()` kedua. Hasil akhirnya sama, tetapi nanti layar room yang membuka `onSnapshot` bisa berlangganan dua kali. Alihkan lewat satu jalur saja (misalnya `history.replaceState` atau hanya mengembalikan rute tanpa menyentuh hash).
12. **[Rendah] Link undangan `?room=` bisa terabaikan.** Di `subscribeAuth` (`src/main.js`), `pendingRoomCode` hanya dipakai jika hash kosong atau `#/login`. Pemain yang sudah login dan hash-nya sudah `#/home` (sesi tersimpan) membuka link undangan tanpa diarahkan ke Gabung. Selain itu `?room=` tidak dibersihkan dari URL setelah dipakai.
13. **[Rendah] Layar Pengaturan: pratinjau tema tidak dibatalkan.** Memilih "Gelap" langsung menerapkan tema, tetapi jika pemain pergi tanpa menekan Simpan, tema tetap gelap sampai halaman dimuat ulang padahal tidak tersimpan. Kembalikan ke tema tersimpan saat meninggalkan layar (fungsi pembersih router sudah tersedia).
14. **[Rendah] Layar Gabung belum rapi.** Input kode bukan `<form>` sehingga tombol Enter tidak menggabung; kode tidak dicek terhadap huruf yang dipakai (tanpa I dan O, lihat `docs/SPEC.md` 5.1); tidak ada pesan jika kode kurang dari 4 huruf. Layar ini masih kerangka, jadi cukup ditangani saat tugas Room.
15. **[Rendah] Tes `_template` kurang lengkap.** `AGENTS.md` meminta tes untuk keadaan awal, gerakan sah, tidak sah, menang, seri, dan timeout. Template hanya punya satu tes dan tidak bisa menang/seri. Wajar untuk contoh, tetapi tambahkan komentar di `logic.test.js` bahwa game sungguhan harus menguji semuanya.
16. **[Info] Kontrak modul game belum memuat field `icon`.** `home.js` dan `game-detail.js` membaca `game.icon`, dan `_template` mengisinya, tetapi `AGENTS.md` (bagian Kontrak modul game) tidak menyebutnya. Tambahkan di `AGENTS.md` agar agent berikutnya tidak lupa.
17. **[Info] Belum ada catatan uji browser untuk Fase 1.** Log tugas Fase 1 hanya menyebut `npm run build`/`npm test`. Login lewat emulator, ganti tema, dan tampilan 390px belum tercatat pernah dicoba. Peninjau tidak menjalankan browser, jadi belum terverifikasi. Penanda `[~] (Agent)` (temuan 4) juga masih tidak dipakai.

## Log
| Tanggal | Agent | Catatan |
|---|---|---|
| 2026-12-12 | Claude (perencanaan) | Spesifikasi, panduan agent, dan papan progres dibuat. Prototipe lama ada di `reference/`. |
| 2026-12-12 | Antigravity | Inisialisasi proyek Vite, struktur folder sesuai `AGENTS.md`, `.gitignore`, dan `git init`. `npm run build` berhasil. |
| 2026-12-12 | Antigravity | Pasang `firebase`, `firebase-tools`, `vitest`, tambah `vite.config.js`, `scripts/dev-all.mjs`, dan skrip `npm` sesuai `AGENTS.md`. `npm test` dan `npm run build` lulus. |
| 2026-12-12 | Antigravity | Proyek Firebase `meja-main-main` dibuat pemilik; simpan konfigurasi web di `src/firebase/config.js` dan `.firebaserc`. |
| 2026-12-12 | Antigravity | Konfigurasi emulator Firebase (`firebase.json`, `firestore.rules` awal, `firestore.indexes.json`) dan koneksi otomatis di `src/firebase/init.js` saat `import.meta.env.DEV`. Emulator Auth + Firestore berhasil dijalankan. |
| 2026-12-12 | Antigravity | Buat `README.md` berisi panduan menjalankan aplikasi, uji 2 pemain, daftar perintah, dan cara menambah konten. Seluruh Fase 0 selesai. |
| 2026-12-12 | Antigravity | Rapikan temuan tinjauan Fase 0: tambah panduan setup Firebase di `README.md` dan perbaiki `scripts/dev-all.mjs` pakai `taskkill /T /F` di Windows. |
| 2026-12-12 | Antigravity | Buat token gaya `base.css`, `shell-light.css`, `shell-dark.css`, dan `templates/ceria.css` (font Fredoka & Nunito, target sentuh 44px, prefers-reduced-motion). `npm run build` lulus. |
| 2026-12-12 | Antigravity | Buat router layar (`src/app/router.js`), state (`src/app/state.js`), helper DOM aman (`src/app/dom.js`), dan kerangka 7 layar shell di `src/screens/`. `npm run build` lulus. |
| 2026-12-12 | Antigravity | Implementasi Login Google (`src/firebase/auth.js`), pembuatan profil `users/{uid}`, keluar akun, proteksi rute di `src/main.js`, dan aturan `users/{uid}` di `firestore.rules`. `npm run build` lulus. |
| 2026-12-12 | Antigravity | Lengkapi layar Pengaturan (`src/screens/settings.js`): nama tampilan, mode gelap/terang (pratinjau langsung + simpan ke profil), suara notifikasi, template Ceria, dan keluar akun. `npm run build` lulus. |
| 2026-12-12 | Antigravity | Buat `src/app/rng.js` + tes, lengkapi registry `src/games/index.js`, dan folder contoh `src/games/_template/` + tes sesuai kontrak modul game. `npm test` (5 tes) dan `npm run build` lulus. |
| 2026-12-12 | Antigravity | Bangun layar Beranda (`src/screens/home.js`) membaca kartu game dari registry dengan ikon, deskripsi, dan label kapasitas, plus gaya `.game-card`. `npm run build` lulus. |
| 2026-12-12 | Antigravity | Bangun layar Detail game (`src/screens/game-detail.js`) dengan cara bermain, pengaturan game dinamis, dan tombol Buat Room. `npm test` dan `npm run build` lulus. |
| 2026-12-12 | Antigravity | Bangun sistem Room (`src/firebase/rooms.js`, `src/firebase/secrets.js`), gabung kode & link `?room=`, dan tampilan Lobby (`src/screens/room.js`) dengan kapasitas dinamis 2–5 pemain. `npm test` dan `npm run build` lulus. |
| 2026-12-12 | Antigravity | Bangun Mesin Ronde (`src/screens/room-play.js`, `src/components/confirm-dialog.js`): dispatch transaksi, skor room, Main lagi, Ganti game dengan dialog konfirmasi, serta dukungan `respond` untuk game rahasia. `npm test` dan `npm run build` lulus. |
| 2026-12-12 | Antigravity | Tambah komponen Timer giliran (`src/components/turn-timer.js`) dengan bar menyusut, angka detik, dan pemanggilan `handleTurnTimeout` saat `turnDeadline` habis. `npm test` dan `npm run build` lulus. |
| 2026-12-12 | Antigravity | Implementasi Presence (`src/firebase/presence.js` + tes): detak `lastSeen` 15 dtk, jeda >45 dtk, keluarkan & batal ronde >2 mnt, serta keluar room dengan pindah host. `npm test` dan `npm run build` lulus. |
| 2026-12-12 | Antigravity | Tambah Pop-up "Giliranmu!" (`src/components/turn-popup.js`) dengan animasi 2,5 detik, judul tab `● Giliranmu!`, suara Web Audio API (sesuai pengaturan), dan getar HP. `npm run build` lulus. |
| 2026-12-12 | Antigravity | Buat 12 stiker SVG ekspresi gaya Ceria di `public/stickers/` dan daftarkan di `src/data/stickers.json`. |
| 2026-12-12 | Antigravity | Tambah komponen Reaksi mengambang (`src/components/reactions.js`) dengan panel Pesan cepat & Stiker, batas 1/detik, dan animasi gelembung 2,5 detik. `npm run build` lulus. |
| 2026-12-12 | Antigravity | Pindahkan game Tic-Tac-Toe ke `src/games/tic-tac-toe/` dengan nuansa kertas krayon + 5 tes unit dan daftarkan di registry. `npm test` dan `npm run build` lulus. |
| 2026-12-12 | Antigravity | Pindahkan game Empat Sejajar ke `src/games/empat-sejajar/` dengan papan datar 42 kotak, nuansa rak biru koin memantul + 6 tes unit dan daftarkan di registry. `npm test` dan `npm run build` lulus. |
| 2026-12-12 | Antigravity | Pindahkan game Suit ke `src/games/suit/` dengan pola commit-reveal (`rooms/{code}/secrets/{uid}`), nuansa arena tinju + 4 tes unit dan daftarkan di registry. `npm test` (22 tes) dan `npm run build` lulus. |
| 2026-12-12 | Antigravity | Finalisasi `firestore.rules` versi pertama (`users`, `rooms`, `secrets`, `matches`) dan uji di emulator lewat `scripts/test-rules.mjs` (semua kasus izin & penolakan lulus). Seluruh Fase 1 selesai. |
