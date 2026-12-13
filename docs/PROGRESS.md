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
- [x] Pencatatan hasil ronde ke `matches`
- [x] Laman Riwayat: ringkasan, per game, head-to-head, daftar terbaru, filter game

## Fase 3 — Game baru
Dua tugas pertama dikerjakan lebih dulu karena berlaku untuk semua game (permintaan pemilik, lihat `docs/SPEC.md` 6.5 dan 6.6). Setiap game baru wajib menyertakan animasi pengungkapan hasilnya sendiri.
- [x] Pemberitahuan kehadiran pemain: toast saat pemain bergabung, keluar, terputus, tersambung kembali, dan dikeluarkan (`src/components/presence-toast.js`, membandingkan keadaan room sebelum/sesudah)
- [x] Kerangka animasi pengungkapan hasil: penahan hasil di `room-play.js` (`ctx.revealing`, `skipReveal`, `revealMs`), papan skor dan tombol hasil ditahan, versi `prefers-reduced-motion`, lewati dengan sentuhan
- [x] Animasi hasil untuk game yang sudah ada: Suit (hitungan 3 ketukan + adu tangan), Tic-Tac-Toe dan Empat Sejajar (garis/koin menyala), seri, konfeti pemenang
- [x] Tebak Angka (pola penjawab, timer, papan 1–100)
- [x] Kartu Memori
- [x] Urutan Angka
- [x] Hangman Duel (pola penjawab, balon)
- [x] Would You Rather + bank soal awal (minimal 30)
- [x] Seberapa Kenal Aku + bank soal awal (minimal 30)
- [x] Tebak Kapal (pola penjawab, penyusunan kapal)

## Fase 4 — Rilis
- [x] (Claude) Tinjauan Security Rules final
- [x] (Claude) Preview channel untuk uji coba bersama teman
- [x] (Claude) Deploy ke Firebase Hosting (atas perintah pemilik)

## Fase 5 — Nanti
- [x] (Claude) Template Minimalis Modern
- Sistem avatar dan Beranda karakter (prioritas utama Fase 5; SPEC 3.2–3.4, 4.4, 6.7, 10; kontrak gambar di `docs/avatar-design-brief.md`)
  - [x] (Claude) A1. Perbarui SPEC dan tulis brief desain karakter
  - [x] (Claude) A2. Kerangka avatar: `parts.json`, komponen penggambar avatar berlapis, avatar bawaan dari uid, gambar sementara (placeholder) sesuai kontrak, tes logika
  - [x] (Claude) A3. Data dan aturan: `users.avatar`, salinan avatar di `rooms.players` (buat, gabung, ubah), `firestore.rules` dan uji aturan
  - [x] (Claude) A4. Layar Ubah avatar (pratinjau, pilihan per bagian, Acak, Simpan, Batal)
  - [x] (Claude) A5. Beranda karakter sebagai laman utama dan layar Pilih game terpisah
  - [x] (Claude) A6. Avatar di lobby room dan bilah pemain saat bermain
  - [ ] A7. Animasi avatar hasil (piala, semangat, bintang, tos, menari)
  - [ ] D1. Desain karakter Mochi dan aksesoris (agent desain terpisah, mengikuti `docs/avatar-design-brief.md`; boleh dikerjakan bersamaan dengan A2–A7 karena hanya menyentuh `src/assets/avatar/` dan `src/data/avatar/parts.json`)
  - [ ] A8. Pasang dan tinjau gambar dari agent desain, uji di browser, deploy (aturan dulu, baru Hosting; atas perintah pemilik)
- [ ] Game 2–5 pemain (prioritas sedang-rendah, atas keputusan pemilik 2026-12-13)
- [ ] Pembersihan room lama otomatis (cek dulu apakah TTL Firestore tersedia gratis)
- [ ] Notifikasi push (tidak bisa di paket Spark tanpa server; kemungkinan dicoret)

## Masalah terbuka
Hasil tinjauan Fase 0 (Claude, peninjau, 2026-12-12). `npm test` lulus (belum ada file tes, keluar kode 0 berkat `passWithNoTests`), `npm run build` berhasil. Tidak ada file rahasia di Git (`firestore-debug.log` dan `dist/` ada di disk tetapi diabaikan `.gitignore`; `apiKey` di `src/firebase/config.js` memang publik dan diizinkan). Temuan:

1. ~~**[Sedang] Panduan Firebase untuk pemilik belum ada.**~~ (Teratasi 2026-12-12: bagian "Setup Proyek Firebase dari Awal" ditambahkan ke `README.md`.)
2. **[Sedang] Pesan commit `8293c4c` "base awal" melanggar aturan Git.** Pesannya tidak jelas dan commit itu mencampur beberapa hal: `firebase.json`, `firestore.rules`, `firestore.indexes.json`, `src/firebase/init.js`, dan perubahan `src/main.js`. Seharusnya satu tugas satu commit dengan pesan Indonesia yang jelas. Jangan ditulis ulang (riwayat sudah ada); cukup diperhatikan untuk commit berikutnya.
3. ~~**[Rendah] `scripts/dev-all.mjs` mungkin tidak mematikan proses anak di Windows.**~~ (Teratasi 2026-12-12: `scripts/dev-all.mjs` diperbaiki memakai `taskkill /pid <pid> /T /F` di Windows agar seluruh pohon proses mati bersih saat `Ctrl + C`.)
4. **[Rendah] Papan progres tidak pernah memakai penanda `[~] (Agent)`.** Aturan dua agent di `AGENTS.md` meminta penanda sebelum mulai mengerjakan tugas. Tidak berbahaya saat ini, tetapi mulai Fase 1 wajib dipakai.
5. **[Rendah] Tidak ada pembuktian "dicoba di browser" untuk Fase 0.** Syarat "Selesai berarti" butir 3 dan 4 (dicoba terhubung ke emulator, dicek di lebar 390px dan laptop) tidak tercatat di Log. Log hanya menyebut emulator berhasil dijalankan. Peninjau tidak menjalankan browser, jadi belum terverifikasi bahwa `src/main.js` benar-benar tersambung ke emulator.
6. ~~**[Info] Peringatan build: bundel JS 532 kB (di atas 500 kB).**~~ (Teratasi sebagian 2026-12-12: layar dimuat lazy (`import()`), Firebase dipisah ke potongan sendiri. Potongan `firebase` ±730 kB (Auth + Firestore) tidak bisa lebih kecil tanpa meninggalkan SDK; kode aplikasi per layar kini kecil.)
7. ~~**[Info] `firestore.rules` masih menolak semua akses (`if false`).**~~ (Teratasi 2026-12-12: `firestore.rules` versi pertama selesai untuk `users`, `rooms`, `secrets`, dan `matches`, serta lolos uji `node scripts/test-rules.mjs` di emulator.)

Hasil tinjauan Fase 1 bagian pertama (Claude, peninjau, 2026-12-12; tugas yang sudah `[x]` sampai Detail game). `npm test` lulus (2 file, 5 tes), `npm run build` berhasil. Tidak ada `innerHTML`, `alert`, `confirm`, `prompt`, `Date.now`, atau `Math.random` di `src/`; tidak ada file rahasia baru. Temuan:

8. ~~**[Sedang] Aturan `users/{uid}` terlalu longgar.**~~ (Teratasi 2026-12-12: `firestore.rules` memakai `isValidUser()` (field dibatasi, nama 1–50 karakter, tema/template/sound dicek, `createdAt` tidak berubah); nama Google dipotong 30 karakter saat profil dibuat.)
9. **[Sedang] `src/styles/base.css` 343 baris, melebihi batas 300 baris** di `AGENTS.md`. Pecah, misalnya menjadi `base.css` (reset, tipografi), `components.css` (tombol, kartu, form), dan `shell-layout.css`. (Teratasi 2026-12-12: `base.css` dipecah menjadi `base.css` 272, `home.css`, `room.css`, `overlays.css`, `responsive.css`, urutan impor di `src/main.js` dipertahankan.)
10. ~~**[Sedang] Bundel JS naik ke 724 kB**~~ (Teratasi sebagian 2026-12-12: lihat #6; halaman pertama memuat potongan utama (±68 kB) + Firebase.)
11. ~~**[Rendah] Router bisa merender dua kali saat pengalihan.**~~ (Teratasi 2026-12-12: pengalihan memakai `history.replaceState`, tidak lagi mengubah `location.hash` sehingga tidak ada render dua kali.)
12. ~~**[Rendah] Link undangan `?room=` bisa terabaikan.**~~ (Teratasi 2026-12-12: `?room=` kini diutamakan walau sesi tersimpan di `#/home`, dan dibersihkan dari URL setelah dipakai.)
13. ~~**[Rendah] Layar Pengaturan: pratinjau tema tidak dibatalkan.**~~ (Teratasi 2026-12-12: layar Pengaturan mengembalikan tema tersimpan saat ditinggalkan.)
14. ~~**[Rendah] Layar Gabung belum rapi.**~~ (Teratasi 2026-12-12: form dengan Enter, pesan kode kurang dari 4 huruf, dan penolakan kode berhuruf I/O.)
15. ~~**[Rendah] Tes `_template` kurang lengkap.**~~ (Teratasi 2026-12-12: komentar di `_template/logic.test.js` mengingatkan cakupan tes yang wajib.)
16. ~~**[Info] Kontrak modul game belum memuat field `icon`.**~~ (Teratasi 2026-12-12: field `icon` ditambahkan ke kontrak modul game di `AGENTS.md`.)
17. **[Info] Belum ada catatan uji browser untuk Fase 1.** Log tugas Fase 1 hanya menyebut `npm run build`/`npm test`. Login lewat emulator, ganti tema, dan tampilan 390px belum tercatat pernah dicoba. Peninjau tidak menjalankan browser, jadi belum terverifikasi. Penanda `[~] (Agent)` (temuan 4) juga masih tidak dipakai.

Hasil tinjauan Fase 1 bagian kedua (Claude, peninjau, 2026-12-12; Room, mesin ronde, timer, presence, pop-up giliran, reaksi, stiker, Tic-Tac-Toe, Empat Sejajar, Suit, `firestore.rules`). `npm test` lulus (6 file, 22 tes), `npm run build` berhasil. Stiker SVG bersih dari skrip, tidak ada `innerHTML`/`alert`/`confirm`. Peninjau tidak menjalankan browser atau emulator, jadi temuan di bawah berasal dari membaca kode. Status temuan lama: #8 (aturan `users` longgar), #10, #11, #13, #14-sebagian (Enter dan validasi sudah diperbaiki di `join.js`), dan #15 masih terbuka; #9 memburuk (lihat #22). Temuan baru:

18. ~~**[Penting] Batas waktu giliran memakai jam perangkat, bukan waktu server.**~~ (Teratasi 2026-12-12: `src/firebase/clock.js` menyamakan jam dengan server lewat `users/{uid}.clockProbe`; `rooms.js`, `presence.js`, dan `turn-timer.js` memakai `serverNow()`; pemain lain tidak dinilai terputus sebelum jam tersinkron.)
19. ~~**[Penting] Nomor ronde kembali ke 1 setelah ganti game.**~~ (Teratasi 2026-12-12: nomor ronde disimpan di `roundCounter` level room (tidak direset saat ganti game); `respondingKey` kini memuat id game dan direset di `unmount()`.)
20. ~~**[Penting] `startRound()` tidak menjaga status.**~~ (Teratasi 2026-12-12: `startRound()` mengabaikan permintaan jika ronde masih berjalan (mengembalikan `false`) dan menolak jika game di room sudah berganti.)
21. ~~**[Sedang] Aturan `rooms` terlalu longgar.**~~ (Teratasi 2026-12-12: aturan `rooms` membatasi pembuatan, penambahan anggota, host, `code`/`createdAt`, dan `roundCounter`; `scripts/test-rules.mjs` kini memuat uji penolakan dan jalur sah (detak, reaksi, ganti game, keluar, ambil ulang kode closed). Isi `round`/`scores` tetap dipercaya dari anggota (batasan tanpa server).)
22. **[Sedang] Batas 300 baris dilanggar lebih banyak.** `src/styles/base.css` 690 baris, `src/firebase/rooms.js` 357, `src/screens/room.js` 342. Pecah: CSS menjadi beberapa berkas per komponen; `rooms.js` menjadi `rooms.js` (buat/gabung/keluar) dan `rounds.js` (mulai ronde, dispatch, timeout); `room.js` memisahkan `renderLobby` ke `room-lobby.js`. (Sebagian teratasi 2026-12-12: `rooms.js` dan `room.js` sudah dipecah (lihat #41). Tersisa `base.css` ±695 baris.) (Teratasi 2026-12-12: `base.css` dipecah menjadi `base.css` 272, `home.css`, `room.css`, `overlays.css`, `responsive.css`, urutan impor di `src/main.js` dipertahankan.)
23. ~~**[Sedang] Suit: pilihan pembuka tidak terikat pada pilihan terkunci.**~~ (Teratasi 2026-12-12 untuk Suit: `commit` membawa hash SHA-256(pilihan:nonce), `reveal` diverifikasi (`src/app/sha256.js`), tes penolakan ditambah; SPEC 9.3 diperbarui. Game lain belum memakai hash.)
24. ~~**[Sedang] Pemain yang dikeluarkan karena putus masih dibawa `activeRoom`.**~~ (Teratasi 2026-12-12: `main.js` memeriksa `isActiveRoomValid()` saat masuk dan membersihkan `activeRoom` yang sudah tidak berlaku.)
25. ~~**[Rendah] `createRoom()` gagal jika kode bertabrakan dengan room kedaluwarsa yang belum `closed`.**~~ (Teratasi 2026-12-12: `createRoom()` mencoba kode lain jika aturan menolak karena bentrok dengan room lama.)
26. ~~**[Rendah] Warna pemain dari data room dipasang lewat atribut `style`.**~~ (Teratasi 2026-12-12: `src/app/colors.js` (`safeColor`) membatasi warna pada daftar tetap di lobi, papan skor, dan reaksi.)
27. **[Rendah] Detak hanya jalan saat tab aktif.** `setInterval` di tab latar HP dibekukan; pemain yang berpindah aplikasi >2 menit akan dikeluarkan (ronde batal). Sesuai SPEC 5.6, tetapi layak dicoba di HP asli dan dicatat sebagai batasan di README. Detak 15 detik juga menulis seluruh dokumen room dan memicu snapshot untuk semua pemain; aman untuk kuota Spark pada 2 pemain, perlu diperhatikan jika kelak 5 pemain. (Teratasi sebagian 2026-12-12: detak dikirim seketika saat tab kembali aktif; batasan dicatat di README. Uji di HP asli tetap dianjurkan.)
28. **[Info] Belum ada bukti uji dua jendela.** Log tidak mencatat uji dua pemain di emulator (syarat "Selesai berarti" butir 3), padahal inilah yang paling mungkin menampakkan #19 dan #20. Mintalah pemilik atau agent mencoba: Suit → ganti ke Tic-Tac-Toe → kembali ke Suit; dan dua pemain menekan "Main lagi" bersamaan.

Hasil tinjauan Fase 2 (Claude, peninjau, 2026-12-12; pencatatan `matches` dan Laman Riwayat). `npm test` lulus (7 file, 26 tes), `npm run build` berhasil. Fungsi statistik murni dan teruji, teks pengguna lewat `textContent`, indeks komposit sudah ditulis, `roundCounter` (#19) membuat ID `{room}_{ronde}_{game}` kini aman dari bentrok. Peninjau tidak menjalankan emulator/browser; temuan dari membaca kode. Temuan:

29. ~~**[Sedang] Aturan `matches` memungkinkan riwayat palsu.**~~ (Teratasi 2026-12-12: `firestore.rules` memakai `isValidMatch()` (ID `kode_ronde_game`, pembuat anggota room, peserta ⊆ `playerOrder`, pemenang ⊆ peserta, ronde ≤ `roundCounter`, field dibatasi); 9 kasus penolakan baru di `scripts/test-rules.mjs` lulus. Batasan: pemenang yang dilaporkan tetap dipercaya dari klien.)
30. ~~**[Sedang] Laman Riwayat membaca semua pertandingan setiap dibuka.**~~ (Teratasi 2026-12-12: statistik dibaca dari maksimal 200 pertandingan terbaru per filter (`HISTORY_MAX`), daftar 20 per halaman dipotong dari data yang sama, hasil disimpan per filter selama layar terbuka. `docs/SPEC.md` 7.2 diperbarui. Batas 7 hari tidak dipilih karena merusak rekor jangka panjang dan head-to-head.)
31. ~~**[Rendah] Balapan data saat filter diganti cepat.**~~ (Teratasi 2026-12-12: nomor permintaan mengabaikan hasil usang; pesan galat dibedakan (indeks belum siap, izin, koneksi) dengan tombol "Coba lagi".)
32. **[Rendah] (Teratasi 2026-12-12: percobaan ulang saat gagal dan `getDoc` sia-sia dihapus.) Pencatatan tidak diulang jika gagal.** Di `room-play.js`, `recordedMatchKey` diisi sebelum `recordMatch()` selesai, sehingga galat jaringan membuat ronde itu tidak dicatat oleh klien tersebut sampai ronde lain (dan jika kedua klien gagal, hilang selamanya). Kosongkan `recordedMatchKey` pada `.catch`. Pemeriksaan `getDoc` sebelum `setDoc` di `matches.js` juga selalu ditolak aturan untuk dokumen yang belum ada (aturan baca memakai `resource.data`), jadi hanya menambah satu permintaan sia-sia; cukup andalkan `setDoc` dan tangkap `permission-denied`.
33. ~~**[Rendah] Indeks belum terpasang di produksi.**~~ (Teratasi 2026-12-12: aturan dan indeks di-deploy atas izin pemilik.) `firestore.indexes.json` sudah benar untuk dua kueri, tetapi emulator tidak memerlukan indeks sehingga kegagalan baru terlihat setelah rilis. Tambahkan langkah `firebase deploy --only firestore:indexes` (atas perintah pemilik) ke tugas "Deploy" di Fase 4 dan tunggu indeks berstatus siap sebelum mencoba Riwayat.
34. ~~**[Rendah] Berkas melebihi 300 baris**~~ (Teratasi 2026-12-12: `history.js` kini 123 baris; bagian tampilan dipindah ke `src/screens/history-sections.js`.)
35. ~~**[Info] Skrip uji aturan belum jadi perintah `npm`.**~~ (Teratasi 2026-12-12: ditambah `npm run test:rules` dan dicatat di `README.md`; kode room uji dibuat acak.)
36. ~~**[Info] Belum ada tes untuk `matches.js`.**~~ (Teratasi 2026-12-12: logika dipisah ke `src/app/match-payload.js` dan dites (`buildMatchId`, `buildMatchPayload`).)

Hasil tinjauan Fase 3 (Claude, peninjau, 2026-12-12; pemberitahuan kehadiran, kerangka dan animasi pengungkapan hasil, 7 game baru). `npm test` lulus (16 file, 78 tes), `npm run build` berhasil (bundel 848 kB). Pekerjaan ini ditulis oleh Claude sendiri, jadi tinjauan memeriksa ulang dari sudut pandang baru: semua temuan berasal dari membaca kode, bukan dari browser (uji dua jendela dan lebar 390px belum pernah dijalankan).

37. ~~**[Sedang] Aksi otomatis tidak diulang jika permainan sedang dijeda, sehingga macet.**~~ (Teratasi 2026-12-12: aksi otomatis yang ditolak mengosongkan kunci jadwal, sehingga dijadwalkan ulang pada pembaruan berikutnya (mis. setelah permainan lanjut); belum dicoba di browser.)
38. ~~**[Rendah] Aksi otomatis yang ditolak memunculkan kotak galat merah.**~~ (Teratasi 2026-12-12: `ctx.dispatch(action, { silent: true })` dipakai aksi otomatis sehingga penolakan tidak menampilkan kotak galat.)
39. ~~**[Rendah] Timer giliran berputar tanpa efek saat tebakan menunggu jawaban.**~~ (Teratasi 2026-12-12: game boleh menyediakan `isWaiting(state)`; selama menunggu jawaban lawan batas waktu giliran dicabut dan timer disembunyikan. Dipakai Tebak Angka, Hangman Duel, Tebak Kapal; dicatat di `AGENTS.md`.)
40. ~~**[Rendah] Banner giliran di tahap persiapan menyesatkan.**~~ (Teratasi 2026-12-12: game boleh menyediakan `turnLabel(state, me, players)`; dipakai Hangman Duel, Tebak Angka, Tebak Kapal; dicatat di `AGENTS.md`.)
41. **[Rendah] Berkas melebihi 300 baris (lanjutan #22/#34).** (Sebagian teratasi 2026-12-12: `room-play.js` dipecah, kotak hasil dipindah ke `src/screens/room-result.js`, kini 270 baris. Masih di atas 300: `history.js` 363, `room.js` 350, `rooms.js` ±380, `base.css` ±700.) (Teratasi 2026-12-12 untuk berkas JS: `room.js` 212 baris (lobi di `room-lobby.js`), `history.js` 123 baris, `rooms.js` 220 baris (mesin ronde di `src/firebase/rounds.js`). Tersisa hanya `base.css` (#9/#22).)
42. ~~**[Rendah] Dokumen belum sepenuhnya mengikuti kode.**~~ (Teratasi 2026-12-12: `AGENTS.md` memuat komponen dan berkas gaya baru, tabel SPEC Kartu Memori kini timer "–".)
43. ~~**[Rendah] Tombol huruf Hangman sedikit di bawah 44 px lebar di layar 360 px.**~~ (Teratasi 2026-12-12: papan huruf memakai `auto-fill, minmax(44px, 1fr)` sehingga tombol minimal 44 px lebar.)
44. **[Info] Pola penjawab dan commit-reveal mempercayai klien.** Jawaban "Lebih tinggi/Kena/huruf ada di posisi X" dari pemilik rahasia tidak bisa diverifikasi server; pemain yang mengutak-atik klien bisa berbohong. Ini batasan yang sudah diterima di `docs/SPEC.md` 9.2/9.4, dicatat agar tidak terlupa. Selain itu, nama yang sama pada dua pemain membuat pemberitahuan "tersambung kembali" bisa tertukar (`presence-diff.js` membandingkan nama, bukan uid). (Bagian nama kembar teratasi 2026-12-12: pemberitahuan terputus/tersambung kembali dibandingkan lewat uid. Batasan kepercayaan klien tetap diterima (SPEC 9.2/9.4).)
45. **[Info] Belum ada tes tampilan dan belum ada uji browser untuk 7 game baru.** Tes hanya mencakup `logic.js`, `reveal-gate`, dan `presence-diff`. Bug macet Tebak Angka (kunci jawaban otomatis, sudah diperbaiki `885e851`) baru ketahuan setelah dicoba pemilik. Prioritas uji dua jendela: Hangman Duel dan Tebak Kapal (pola penjawab), Kartu Memori dan Urutan Angka (penutupan otomatis, lihat #37), serta Would You Rather/Seberapa Kenal Aku (lanjut otomatis). (Sebagian 2026-12-12: tes regresi `src/app/auto-respond.test.js` untuk kunci jawaban otomatis ditambahkan. Uji browser dua jendela dan tampilan 390px tetap harus dilakukan pemilik/agent dengan browser; tes tampilan otomatis belum ada karena butuh dependensi baru (jsdom).)

Hasil tinjauan Security Rules final (Claude, 2026-12-12). Aturan dicocokkan dengan semua penulisan di `src/firebase/`.

46. ~~**[Sedang] Kode room yang diambil ulang membuat riwayat tidak tercatat.**~~ (Teratasi 2026-12-12: room yang mengambil ulang kode `closed` dulu mulai dari `roundCounter` 0, sehingga ID `{kode}_1_{game}` bentrok dengan catatan lama yang tak bisa ditimpa, dan kegagalannya tertelan diam-diam. `createRoom` kini melanjutkan `roundCounter` lama dan aturan mewajibkannya.)
47. ~~**[Rendah] Siapa pun bisa menulis secret di room mana pun.**~~ (Teratasi 2026-12-12: menulis secret kini hanya untuk anggota room; menghapus tetap boleh oleh pemiliknya.)
48. ~~**[Rendah] Daftar semua room bisa diambil.**~~ (Teratasi 2026-12-12: `allow read` dipecah menjadi `get` (per kode) dan `list: false`.)
49. ~~**[Rendah] Isi room dan match kurang dibatasi.**~~ (Teratasi 2026-12-12: daftar field room dan nilai `status` dibatasi, nama pemain 1–50 karakter, `roundCounter` 0 saat dibuat, uid ganda di `playerOrder` ditolak; `roomCode`/`gameId` match dicek pola agar tak bisa menyisipkan regex, `endedAt` harus waktu server, `players` hanya peserta.)
50. **[Info] Batasan yang diterima (tanpa server).** Anggota room tetap bisa mengubah isi `round`, `scores`, dan data pemain lain, mengeluarkan pemain, serta mencatat hasil palsu untuk ronde yang sudah dimulai. Siapa pun yang login bisa membuat room baru tanpa batas jumlah. Ini konsekuensi paket Spark tanpa Cloud Functions dan sudah dicatat di SPEC bagian 10 dan README.
51. ~~**[Sedang] Aturan match menolak riwayat Would You Rather.**~~ (Ditemukan Gemini saat memeriksa rencana deploy; teratasi 2026-12-12: pengetatan #49 salah mengira `coopScore` berupa angka, padahal berbentuk `{ matched, total }`. Aturan kini menerima peta itu dan uji match coop ditambahkan. Kesalahan ini belum sempat ter-deploy.)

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
| 2026-12-12 | Antigravity | Tambah pencatatan hasil ronde ke `matches` (`src/firebase/matches.js`), `startedAt` di `rooms.js`, auto-record di `room-play.js`, composite index di `firestore.indexes.json`, dan fungsi statistik murni `src/app/history-stats.js` + 4 tes unit. `npm test` (26 tes) dan `npm run build` lulus. |
| 2026-12-12 | Antigravity | Bangun Laman Riwayat (`src/screens/history.js`, `src/styles/history.css`) dengan filter game, ringkasan, tabel per game, head-to-head, dan daftar terbaru 20 per halaman. Tambah uji rules `matches` di `scripts/test-rules.mjs` (lulus di emulator). Seluruh Fase 2 selesai. |
| 2026-12-12 | Claude | Perbaiki temuan penting #18–#20 (jam server, penghitung ronde level room, penjagaan `startRound`) dan panel reaksi yang tidak menutup (`[hidden]` kalah oleh `display: flex`; tambah tutup saat klik di luar dan Esc). `npm test` dan `npm run build` lulus; belum dicoba di browser dua jendela. `docs/SPEC.md` diperbarui (`roundCounter`, `clockProbe`). |
| 2026-12-12 | Claude | Perbaiki temuan #29 (aturan `matches` ketat + uji penolakan), #30 (statistik maks. 200 pertandingan terbaru), #31 (balapan filter dan pesan galat), sebagian #32, dan #35 (`npm run test:rules`). `npm test`, `npm run build`, dan uji aturan di emulator lulus; belum dicoba di browser. |
| 2026-12-12 | Claude | Pemberitahuan kehadiran pemain: `src/app/presence-diff.js` (fungsi murni + tes), `src/components/presence-toast.js`, `src/styles/presence-toast.css`, dipasang di `room.js`. Belum dicoba di browser dua jendela. |
| 2026-12-12 | Claude | Kerangka animasi pengungkapan: `src/components/reveal-gate.js` (+tes), dipasang di `room-play.js` (`ctx.revealing`, `ctx.skipReveal`, sentuh papan untuk melewati, skor/hasil ditahan; ronde yang sudah selesai saat dibuka tidak ditahan). Belum ada animasi per game; game lama tampil seperti biasa selama jeda ±2 dtk. `room-play.js` kini ±303 baris. |
| 2026-12-12 | Claude | Animasi hasil game lama: Suit (3 ketukan lalu tangan terbuka, `revealMs` 2400), Tic-Tac-Toe dan Empat Sejajar (garis/koin berkedip, seri bergetar, `revealMs` 1800), konfeti pemenang (`src/components/confetti.js`), versi `prefers-reduced-motion`. Belum dicoba di browser dua jendela; `room-play.js` ±311 baris (perlu dipecah). |
| 2026-12-12 | Claude | Game Tebak Angka (`src/games/tebak-angka/`): tahap kunci angka rahasia, pola penjawab (`respond`), papan 1–100 dengan coretan, riwayat tebakan, animasi kartu rahasia terbalik. 6 tes logika. Belum dicoba di browser dua jendela. Waktu habis saat tebakan menunggu jawaban tidak menghanguskan giliran (disengaja: lawan harus online menjawab). |
| 2026-12-12 | Claude | Perbaiki macet Tebak Angka: kunci jawaban otomatis di `room-play.js` kini memuat state, sehingga jawaban identik (mis. "Lebih tinggi" dua kali) tetap terkirim; percobaan ulang jika ditolak. |
| 2026-12-12 | Claude | Game Kartu Memori (`src/games/kartu-memori/`): ukuran 4×4/4×5/6×6, kartu salah ditutup otomatis setelah 1,5 dtk (klien pemilik giliran mengirim aksi `hide`, pemain lain sebagai cadangan 4 dtk), animasi kartu pemenang berdenyut / seri bergetar. 5 tes. Tanpa timer giliran. Belum dicoba di browser dua jendela. |
| 2026-12-12 | Claude | Game Urutan Angka (`src/games/urutan-angka/`): 5–20 kartu, kartu salah ditutup otomatis setelah 1,5 dtk (pola sama dengan Kartu Memori), timer per kartu opsional, animasi gelombang kartu saat menang. 6 tes. Belum dicoba di browser dua jendela. |
| 2026-12-12 | Claude | Game Hangman Duel (`src/games/hangman-duel/`): dua babak bertukar peran, kata rahasia di `secrets/{uid}` dengan pola penjawab, balon sebagai nyawa (4–8), papan huruf A–Z, kata terungkap huruf demi huruf di akhir. Waktu habis = satu nyawa hilang; jika nyawa habis kata dibuka lewat aksi `reveal`. 8 tes. Belum dicoba di browser. |
| 2026-12-12 | Claude | Game Would You Rather (`src/games/would-you-rather/`, kind coop) + bank soal 34 dilema di `src/data/questions/would-you-rather.json`; pola commit-reveal per dilema, lanjut otomatis setelah 3,2 dtk, ringkasan dibalik satu per satu. Bank soal Seberapa Kenal Aku (32 soal) juga sudah diisi. 4 tes. Belum dicoba di browser. |
| 2026-12-12 | Claude | Game Seberapa Kenal Aku (`src/games/kenal-aku/`, id sesuai SPEC) memakai bank 32 soal, subjek bergantian, commit-reveal per soal, poin untuk penebak yang tepat, ringkasan dibalik satu per satu. 5 tes. Belum dicoba di browser. |
| 2026-12-12 | Claude | Game Tebak Kapal (`src/games/tebak-kapal/`): papan 6×6, kapal 3+2+2 lurus dan tidak bersentuhan (termasuk diagonal), penyusunan dengan sentuh/putar/acak, pola penjawab untuk meleset/kena/tenggelam, kapal terakhir berkedip saat menang. 7 tes. Seluruh game Fase 3 selesai; belum satu pun dicoba di browser dua jendela. |
| 2026-12-12 | Claude | Perbaiki #37 dan #38: aksi otomatis (tutup kartu, lanjut soal) di Kartu Memori, Urutan Angka, Would You Rather, Seberapa Kenal Aku dijadwalkan ulang jika ditolak dan memakai `ctx.dispatch(action, { silent: true })` tanpa kotak galat. `room-play.js` 318 baris. |
| 2026-12-12 | Claude | Perbaiki #39 (`isWaiting` di `rooms.js` dan tiga game penjawab, tes ditambah) dan sebagian #41 (`room-result.js` dipisah dari `room-play.js`). Belum dicoba di browser. |
| 2026-12-12 | Claude | Pecah berkas besar tanpa mengubah perilaku: `rooms.js` → + `rounds.js` (startRound, dispatchGameAction, handleTurnTimeout), `room.js` → + `room-lobby.js`, `history.js` → + `history-sections.js`. Impor `startRound`/`dispatchGameAction`/`handleTurnTimeout` kini dari `src/firebase/rounds.js`. Belum dicoba di browser. |
| 2026-12-12 | Claude | Rapikan sisa temuan: pecah `base.css`, `turnLabel` (#40), lebar tombol Hangman (#43), pemberitahuan terputus lewat uid (#44), dokumen (#42), tes regresi kunci jawaban otomatis `src/app/auto-respond.js` (#45). 85 tes lulus. Belum dicoba di browser. |
| 2026-12-12 | Claude | Perketat `firestore.rules` untuk `users` (#8) dan `rooms` (#21), tambah uji penolakan dan jalur sah di `scripts/test-rules.mjs` (lulus di emulator), potong nama Google 30 karakter. Aturan baru belum dicoba lewat aplikasi di browser; periksa login baru, gabung, keluar, dan ganti game. |
| 2026-12-12 | Claude | Rapikan temuan lama: layar lazy + potongan Firebase (#6/#10), router tanpa render ganda (#11), `?room=` (#12), `activeRoom` basi (#24), tema pratinjau (#13), form Gabung (#14), Suit commit-hash SHA-256 (#23), `createRoom` coba ulang (#25), `safeColor` (#26), detak saat tab aktif + README (#27), tes `matches` (#36). 96 tes lulus. Belum dicoba di browser: periksa login, tautan undangan `?room=`, dan Suit dua jendela. Tidak dikerjakan: #2, #4 (riwayat/praktik lama), #5/#17/#28 (butuh uji browser), #33 (indeks dipasang saat deploy atas perintah pemilik). |
| 2026-12-12 | Claude | Rapikan navbar di HP (≤480px) di `src/styles/responsive.css`: merek di baris sendiri, tiga tombol menu dibagi rata, tinggi minimal 44px. Sudah dicoba pemilik di browser lebar 390px dan lulus. |
| 2026-12-12 | Claude | Tinjauan Security Rules final (Fase 4): perbaiki bentrok ID match saat kode room dipakai ulang (#46, `createRoom` melanjutkan `roundCounter`), secret hanya untuk anggota (#47), larang daftar room (#48), batasi field/nilai room dan match (#49). `scripts/test-rules.mjs` ditambah 11 uji penolakan dan 1 uji jalur sah; lulus di emulator, 96 tes lulus, build berhasil. Belum dicoba lewat aplikasi di browser: buat room, gabung, main satu ronde sampai hasil, lalu buka Riwayat. |
| 2026-12-12 | Claude | Perbaiki aturan `coopScore` match (#51) agar riwayat Would You Rather tidak ditolak; tambah uji match coop di `scripts/test-rules.mjs` (lulus). Proyek Firebase `meja-main-main` sudah dicek: database, aplikasi web, dan situs Hosting siap. |
| 2026-12-12 | Claude | Atas izin pemilik: deploy `firestore.rules` dan `firestore.indexes.json` ke proyek `meja-main-main`, lalu preview channel `preview` (berlaku sampai 2026-12-19): https://meja-main-main--preview-czzaqnnx.web.app. Versi utama `meja-main-main.web.app` belum di-deploy. Perlu dicek pemilik: status kedua indeks Enabled, login Google di tautan preview. |
| 2026-12-12 | Claude | Login gagal di HP pada tautan preview. Dicek: domain preview sudah diizinkan dan login Google aktif. Pesan galat login (`src/screens/login.js`) kini menjelaskan penyebab per kode (pop-up diblokir, browser dalam aplikasi chat, koneksi) dan menampilkan kodenya. Belum di-deploy ulang ke preview. |
| 2026-12-13 | Claude | Atas perintah pemilik: deploy Hosting ke alamat utama https://meja-main-main.web.app (aturan dan indeks tidak berubah sejak deploy sebelumnya). 96 tes lulus, build berhasil, halaman merespons 200. Pemilik sudah menguji preview bersama teman dan semuanya lancar. Fase 4 selesai. |
| 2026-12-13 | Claude | Template Minimalis Modern (Fase 5): `src/styles/templates/minimalis.css` (token bentuk + warna terang/gelap, tombol datar, latar polos, font sistem), pilihan di Pengaturan dengan pratinjau (`SHELL_TEMPLATES`/`safeTemplate` di `src/app/state.js` + tes), aturan `users` menerima `minimalis` (uji aturan lulus), SPEC dan AGENTS diperbarui. 98 tes lulus, build berhasil. Belum dicoba di browser. Saat deploy: pasang `firestore.rules` dulu, baru Hosting, agar menyimpan template Minimalis tidak ditolak. |
| 2026-12-13 | Claude | Laporan pemilik: Simpan Pengaturan macet di "Menyimpan…". Penyebab: emulator dimulai ulang (data dan akun terhapus) sementara browser masih menyimpan login lama, sehingga penulisan Firestore tertahan menunggu koneksi. Bukan karena template Minimalis. Ditambah `src/app/with-timeout.js` (+tes): simpan pengaturan berhenti setelah 10 detik dengan pesan jelas. 101 tes lulus. |
| 2026-12-13 | Claude | Rencana sistem avatar disetujui pemilik. SPEC versi 1.1 (Beranda karakter, Pilih game, Ubah avatar, avatar 4.4, animasi hasil 6.7, data `avatar`). Brief desain untuk agent lain: `docs/avatar-design-brief.md` (kanvas 200×200, titik putar lengan, variabel warna, daftar aset, `parts.json`). Tahapan A2–A8 dan D1 dicatat di Fase 5. |
| 2026-12-13 | Claude | A2 kerangka avatar: `src/data/avatar/parts.json` (8 warna, 5+3 ekspresi, 2 aksesoris per bagian, 3 properti), 22 gambar sementara di `src/assets/avatar/`, logika murni `src/app/avatar.js` (bawaan dari uid, normalisasi, acak), komponen `src/components/avatar.js` + `src/styles/avatar.css` (lapisan, variabel warna, pose `raise-right`/`cheer`). `parts.test.js` memeriksa kontrak gambar otomatis (dipakai juga untuk hasil agent desain). Brief diperjelas: lengan di belakang badan, pose ke atas-samping. 137 tes lulus, build berhasil; dicek lewat tangkapan layar Edge di server Vite. Avatar belum tampil di layar mana pun (mulai A4/A5). |
| 2026-12-13 | Claude | A3 data avatar: `users.avatar` dibaca di `ensureUserProfile` (null = bawaan), avatar dirapikan dan disalin ke `rooms.players[uid].avatar` saat membuat room, bergabung, dan masuk kembali (`rooms.js`, dipanggil dari `game-detail.js`/`join.js`), fungsi `saveAvatar` baru di `src/firebase/avatar.js` (profil + room aktif, dipakai A4). `firestore.rules`: `isValidAvatar` untuk profil dan pemain baru di room; `scripts/test-rules.mjs` +4 penolakan, +2 jalur sah (lulus). 137 tes lulus, build berhasil. Belum terlihat di layar (A4). Saat deploy: aturan dulu, baru Hosting. |
| 2026-12-13 | Claude | A4 layar Ubah avatar `#/avatar` (`src/screens/avatar-editor.js` + `avatar-editor.css`): pratinjau besar yang bernapas, tab per bagian (Warna, Ekspresi, Topi, Kacamata, Leher, Pipi, Punggung), setiap pilihan tampil sebagai avatar kecil, tombol Acak/Simpan/Batal, simpan lewat `saveAvatar` dengan batas waktu. Pintu masuk sementara di Beranda (avatar + tombol Ubah Avatar) sampai A5. Animasi diam `avatar--idle` di `avatar.css`, tes `router.test.js`. 139 tes lulus, build berhasil. Dicek lewat tangkapan layar Edge di 1100px, 390px, dan 360px (Ceria terang dan Minimalis gelap). Catatan: Edge tanpa layar punya lebar minimal ±500px, jadi uji lebar HP harus lewat iframe selebar 390px. Belum diuji simpan sungguhan dengan login emulator. |
| 2026-12-13 | Claude | A5 Beranda karakter: `src/screens/home.js` dirombak (avatar besar bernapas, nama, ringkasan Menang/Kalah/Seri, tombol Mulai Main, Gabung dengan Kode, Ubah Avatar); daftar game pindah ke layar baru `#/games` (`src/screens/games.js`); Detail game kembali ke Pilih game. Ringkasan dari `src/firebase/home-summary.js` (200 pertandingan terbaru seperti Riwayat, disimpan 5 menit, dikosongkan saat ronde selesai/tercatat di `room-play.js`) agar hemat kuota baca; jika gagal, barisnya disembunyikan. 139 tes lulus, build berhasil, dicek lewat tangkapan layar Edge (laptop, 390px, 360px, Ceria dan Minimalis gelap). |
| 2026-12-13 | Claude | Laporan pemilik: gabung room macet. Dicek di emulator: hanya satu akun Google terdaftar dan tidak ada penolakan aturan, jadi jendela kedua memakai login lama dari sebelum emulator dimulai ulang (permintaan tidak sampai ke server). Perbaikan akar: `verifySession` di `src/firebase/auth.js` (hanya mode emulator) memaksa token baru saat aplikasi dibuka dan keluar otomatis bila akun tidak dikenal (terbukti mendeteksi `auth/invalid-refresh-token`). Gabung dan buat room diberi batas waktu 15 detik; pesan batas waktu disatukan di `with-timeout.js`. 139 tes lulus, build berhasil. |
| 2026-12-13 | Claude | A6 avatar di room: `createPlayerAvatar` (avatar dalam cincin warna khas pemain) di `src/components/avatar.js`; dipakai daftar pemain lobby (48px, `room-lobby.js`) dan bilah skor saat bermain (28px, `room-play.js`) menggantikan bulatan warna. Bilah skor kini hanya digambar ulang bila isinya berubah (room diperbarui setiap detak). 139 tes lulus, build berhasil, dicek lewat tangkapan layar Edge 390px/360px (Ceria dan Minimalis gelap). |
