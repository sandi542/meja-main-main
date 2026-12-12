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
- [ ] Token gaya: `base.css`, `shell-light.css`, `shell-dark.css`, `templates/ceria.css`
- [ ] Router layar sederhana dan kerangka semua layar shell
- [ ] Login Google, pembuatan profil `users/{uid}`, keluar akun
- [ ] Beranda: kartu game dari registry, label kapasitas
- [ ] Layar Detail game dengan pengaturan game
- [ ] Pengaturan: nama tampilan, gelap/terang, suara, template
- [ ] Registry game, folder `_template`, dan `src/app/rng.js`
- [ ] Room: buat (kode unik), gabung via kode dan link `?room=`, lobby, host, kapasitas
- [ ] Mesin ronde: dispatch lewat transaksi, giliran, ganti game (dengan konfirmasi), main lagi, skor room
- [ ] Timer giliran berbasis `turnDeadline`, giliran hangus saat waktu habis
- [ ] Presence: detak `lastSeen`, jeda saat terputus, batal setelah 2 menit, masuk kembali via `activeRoom`
- [ ] Keluar room: ronde batal, pindah host
- [ ] Pop-up "Giliranmu!" + judul tab + suara + getar
- [ ] Reaksi mengambang: panel pesan cepat dan stiker, batas satu per detik
- [ ] Paket 12 stiker ekspresi awal (SVG gaya Ceria) + `stickers.json`
- [ ] Pindahkan Tic-Tac-Toe dari prototipe ke modul game + tes
- [ ] Pindahkan Empat Sejajar dari prototipe ke modul game + tes
- [ ] Pindahkan Suit ke modul game dengan pola commit-reveal + tes
- [ ] `firestore.rules` versi pertama + uji di emulator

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
(belum ada)

## Log
| Tanggal | Agent | Catatan |
|---|---|---|
| 2026-12-12 | Claude (perencanaan) | Spesifikasi, panduan agent, dan papan progres dibuat. Prototipe lama ada di `reference/`. |
| 2026-12-12 | Antigravity | Inisialisasi proyek Vite, struktur folder sesuai `AGENTS.md`, `.gitignore`, dan `git init`. `npm run build` berhasil. |
| 2026-12-12 | Antigravity | Pasang `firebase`, `firebase-tools`, `vitest`, tambah `vite.config.js`, `scripts/dev-all.mjs`, dan skrip `npm` sesuai `AGENTS.md`. `npm test` dan `npm run build` lulus. |
| 2026-12-12 | Antigravity | Proyek Firebase `meja-main-main` dibuat pemilik; simpan konfigurasi web di `src/firebase/config.js` dan `.firebaserc`. |
| 2026-12-12 | Antigravity | Konfigurasi emulator Firebase (`firebase.json`, `firestore.rules` awal, `firestore.indexes.json`) dan koneksi otomatis di `src/firebase/init.js` saat `import.meta.env.DEV`. Emulator Auth + Firestore berhasil dijalankan. |
| 2026-12-12 | Antigravity | Buat `README.md` berisi panduan menjalankan aplikasi, uji 2 pemain, daftar perintah, dan cara menambah konten. Seluruh Fase 0 selesai. |
