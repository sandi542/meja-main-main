# Meja Main Main — Spesifikasi Produk

Dokumen ini adalah sumber kebenaran untuk **apa** yang dibangun. Aturan **bagaimana** membangunnya ada di `AGENTS.md`. Progres pekerjaan dicatat di `docs/PROGRESS.md`.

Versi spesifikasi: 1.2 (13 Desember 2026)

---

## 1. Ringkasan

Meja Main Main adalah aplikasi web untuk bermain game ringan secara online bersama teman yang berada di tempat berbeda. Pemain masuk dengan akun Google atau email dan kata sandi, memilih game, membuat room dengan kode, lalu temannya bergabung. Hasil setiap permainan tercatat di riwayat akun masing-masing.

Pengguna utama: dua orang teman yang biasanya bermain sambil video call. Karena itu komunikasi di dalam aplikasi sengaja dibuat singkat (pesan cepat dan stiker), bukan chat panjang.

Prinsip produk:
- **Ringan tapi seru.** Setiap game bisa dipahami dalam satu menit.
- **Nyaman di HP maupun laptop.** Semua layar responsif, tidak ada yang hanya untuk satu perangkat.
- **Gratis untuk dijalankan.** Hanya memakai layanan Firebase paket Spark (gratis, tanpa kartu kredit). Tidak memakai Cloud Functions.
- **Mudah ditambah.** Game baru, stiker baru, dan pertanyaan kuis baru bisa ditambahkan tanpa mengubah bagian lain.

---

## 2. Teknologi

| Bagian | Pilihan |
|---|---|
| Bahasa | JavaScript (ES modules), tanpa framework UI |
| Build & server lokal | Vite |
| Login | Firebase Authentication, metode **Google** dan **Email/kata sandi** (keduanya gratis di paket Spark) |
| Database realtime | Cloud Firestore |
| Hosting | Firebase Hosting |
| Pengembangan lokal | Firebase Local Emulator Suite (Auth + Firestore) |
| Tes logika game | Vitest |
| Versi kode | Git (+ GitHub opsional) |

Tidak ada server sendiri. Semua logika berjalan di browser, dan Firestore Security Rules menjaga data.

---

## 3. Alur layar

```
Login ──► Beranda karakter ──► Pilih game ──► Detail game ──► Buat room
              │  │ │                                             │
              │  │ └──► Buat Room (tanpa game) ──────────────────┤
              │  └──► Gabung dengan kode ────────────────────────┤
              └──► Ubah avatar                                   ▼
        Riwayat ◄── Beranda karakter ◄── Keluar ── Room (lobby ⇄ bermain)
```

### 3.1 Login
- Ilustrasi ringkas dua karakter Mochi (pria dan wanita) yang saling melambai dengan animasi sinyal hati di tengah (nuansa pasangan LDR), memakai komponen avatar yang sudah ada dan menghormati `prefers-reduced-motion`.
- Tombol utama: **Masuk dengan Google**.
- Di bawahnya, pemisah "atau" lalu formulir email dengan tiga mode yang bisa ditukar lewat tautan:
  - **Masuk:** email dan kata sandi. Tautan "Lupa kata sandi?" dan "Belum punya akun? Daftar".
  - **Daftar:** nama tampilan (1–30 karakter), email, dan kata sandi (minimal 6 karakter). Tautan "Sudah punya akun? Masuk".
  - **Lupa kata sandi:** email, lalu Firebase mengirim link atur ulang kata sandi (email berbahasa Indonesia). Pesan sukses tidak memberi tahu apakah email itu terdaftar.
- Login email berguna di browser bawaan aplikasi chat yang sering menolak login Google.
- Pesan galat ramah dalam Bahasa Indonesia; kode galat ikut ditampilkan agar mudah dilaporkan. Salah email atau kata sandi ditampilkan sebagai satu pesan yang sama ("Email atau kata sandi salah").
- Satu email = satu akun. Email yang sudah dipakai login Google tidak bisa didaftarkan ulang dengan kata sandi; pemain diarahkan memakai Google. Verifikasi email tidak diwajibkan.
- Login pertama kali membuat profil pemain (`users/{uid}`) berisi nama tampilan dari akun Google, atau nama yang diisi saat Daftar. Nama bisa diubah di Pengaturan.
- Setelah login, kalau pemain masih tercatat di room yang aktif (misalnya karena koneksi putus), aplikasi langsung membawanya kembali ke room itu (lihat 5.6).

### 3.2 Beranda karakter (laman utama)
Laman pertama setelah login, seperti "ruang tunggu" milik pemain.
- Avatar pemain berukuran besar (lihat 4.4) dengan animasi diam yang halus (bernapas/berkedip), nama tampilan, dan ringkasan singkat: jumlah menang, kalah, dan seri dari Riwayat.
- Tombol utama besar: **Mulai Main** (ke Pilih game).
- Tombol lain: **Buat Room** (room tanpa game; game dipilih bersama di lobby, lihat 3.7), **Gabung dengan Kode**, **Ubah Avatar**.
- Menu atas tetap: **Teman**, **Gabung kode**, **Riwayat**, **Pengaturan**.
- Di atas avatar tampil undangan room dari teman ("📨 Ani mengundangmu ke room ABCD" dengan **Gabung**/**Abaikan**) dan tombol "👋 N permintaan teman baru" jika ada (lihat 3.11).
- Gelap/terang dan template berlaku di layar ini (lihat 4.2).

### 3.3 Pilih game
- Kartu besar untuk setiap game: ikon, nama, deskripsi satu kalimat, dan label kapasitas ("2 pemain" atau "2–5 pemain").
- Tombol kembali ke Beranda karakter.

### 3.4 Ubah avatar
- Pratinjau avatar besar yang langsung berubah saat pilihan diganti.
- Pilihan per bagian: warna badan, ekspresi, topi, kacamata, leher, pipi, dan punggung (lihat 4.4). Setiap bagian aksesoris punya pilihan "Tanpa".
- Tombol **Acak** untuk kombinasi acak, **Simpan**, dan **Batal**. Seperti Pengaturan, perubahan yang belum disimpan dibatalkan saat layar ditinggal.

### 3.5 Detail game
- Cara bermain singkat (3–5 poin).
- Pengaturan game jika ada (misalnya waktu per giliran, jumlah kartu).
- Tombol **Buat room**.
- Tombol **Main sendiri** untuk game yang punya mode itu (lihat 3.10).

### 3.6 Gabung dengan kode
- Input kode 4 huruf.
- Room juga bisa dibuka lewat link `.../?room=ABCD`. Link ini bisa dibagikan langsung ke teman.

### 3.7 Room
Room punya dua keadaan:
- **Lobby (ruang tunggu):** kode room besar dengan tombol salin kode dan salin link; panggung berisi kursi pemain (5 kursi) dengan avatar, nama, label Kamu/Host, dan tanda siap; game yang dipilih beserta pengaturannya; tombol **Mulai** (aktif jika sudah ada game dan jumlah pemain sesuai kapasitasnya).
  - Room boleh belum punya game ("Belum ada game"). **Semua pemain** boleh memilih atau mengganti game dan mengubah pengaturannya. Di lobby, game di luar jumlah pemain saat ini tetap bisa dipilih karena teman masih bisa bergabung; kapasitas dicek saat Mulai.
  - **Colek:** menekan avatar pemain lain membuat avatarnya bergoyang di layar semua pemain dan muncul gelembung "👉 mencolek Budi!". Pemain yang dicolek mendengar bunyi kecil (jika suara aktif) dan HP-nya bergetar. Colek dikirim lewat saluran reaksi (6.1), jadi ikut batas satu per detik.
  - **Siap:** tombol **Aku siap!**/**Batal siap**; kursi pemain yang siap diberi bingkai hijau dan "✅ Siap", dan tampil "X/Y pemain siap" atau "Semua siap! Ayo mulai." Siap hanya penanda, tidak wajib untuk Mulai.
  - **Usul game:** pemain memilih game untuk diusulkan; ikon game tampil sebagai gelembung di kursinya dan di kartu game muncul "💡 Budi mengusulkan …" dengan tombol **Pilih**.
  - Saat game diganti, semua tanda siap dan usulan dikosongkan.
- **Bermain:** tampilan game, bilah pemain dengan avatar kecil, papan skor ronde di room ini, tombol **Ganti game**, tombol **Keluar**, tombol reaksi (pesan cepat dan stiker).

### 3.8 Riwayat
Lihat bagian 7.

### 3.9 Pengaturan
- Nama tampilan.
- Mode gelap/terang (pilihan manual, tersimpan di profil).
- Suara notifikasi giliran: nyala/mati.
- Template tampilan: **Ceria** (bawaan) atau **Minimalis Modern**. Pilihan langsung dipratinjau dan dikembalikan jika layar ditinggal tanpa menyimpan.
- Tombol keluar akun.

### 3.10 Main sendiri
Ditambahkan di Fase 6 atas permintaan pemilik. Game boleh punya mode untuk satu pemain tanpa room dan tanpa teman.
- Dibuka dari tombol **Main sendiri** di Detail game, alamat `#/solo/<gameId>`. Hanya pengaturan yang relevan dipakai (misalnya ukuran papan); batas waktu giliran selalu mati.
- Permainan berjalan **di perangkat itu saja**: tidak membuat room dan tidak menulis ke Firestore selama bermain. Animasi pengungkapan hasil (6.6), adegan avatar (6.7), dan konfeti tetap dipakai.
- Ada dua jenis:
  - **Mode rekor:** kejar skor tersedikit. Saat selesai, skor disimpan sebagai **rekor** di profil (`users.soloRecords`, bagian 10), terpisah per game dan varian pengaturan. Kotak hasil menampilkan skor dan keterangan rekor (rekor pertama, rekor baru, menyamai, atau tetap).
  - **Lawan komputer:** komputer (nama "Komputer", avatar tetap berkacamata piksel) bermain sebagai pemain kedua di perangkat. Giliran pertama bergantian setiap ronde. Tingkat **Mudah** atau **Sulit** dipilih di Detail game jika game menyediakannya. Banner menampilkan skor sesi ("Kamu 2 – 1 Komputer"). Setiap ronde mencatat menang/kalah/seri ke `users.soloRecords` per game dan tingkat. Untuk game berahasia (Suit), komputer mengunci pilihannya dengan pola commit-reveal yang sama dan tidak melihat pilihan pemain.
- Kotak hasil punya tombol **Main lagi** dan **Ganti pengaturan**; konfeti hanya saat pemain menang.
- Hasil main sendiri **tidak** dicatat ke `matches` dan tidak dihitung ke menang/kalah/seri. Rekornya tampil di Riwayat (7.2).
- Label kapasitas game yang punya mode ini menjadi "1–2 pemain".
- Tahap 1 (mode rekor): **Kartu Memori** (skor = jumlah percobaan membuka dua kartu, per ukuran papan) dan **Urutan Angka** (skor = jumlah kartu salah, per jumlah kartu). Tahap 2 (lawan komputer): **Suit** (komputer memilih acak), **Tic-Tac-Toe** (Mudah: ambil kemenangan, kadang menghadang, selebihnya acak; Sulit: tidak pernah kalah), **Empat Sejajar** (Mudah: ambil kemenangan dan hadang ancaman langsung; Sulit: menghitung 5 langkah ke depan). Tahap 3 (lawan komputer berahasia): **Tebak Angka** (Mudah: acak dalam rentang sah; Sulit: pencarian biner), **Tebak Kapal** (Mudah: tembak acak lalu kejar sekitar kena; Sulit: peta probabilitas + hindari tetangga kapal tenggelam), **Hangman Duel** (bank 250 kata Bahasa Indonesia dalam 10 kategori di `src/data/words/hangman.json`; Mudah: campur huruf umum & acak; Sulit: saring kandidat bank kata & frekuensi huruf Bahasa Indonesia).

---

### 3.11 Teman
Ditambahkan atas permintaan pemilik (2026-12-13).
- Setiap akun punya **kode teman** 6 huruf/angka (tanpa huruf yang mirip seperti I dan O), dibuat otomatis saat login pertama setelah fitur ini ada. Kode tidak bisa didaftar atau dicari dengan nama; email tidak pernah ditampilkan.
- Laman **Teman** (`#/friends`): kode temanku; kolom **Tambah teman lewat kode** (Cari, lalu tampil avatar + nama dan tombol **Tambah**); **Permintaan teman** (masuk: Terima/Tolak; terkirim: Batalkan); **Teman (N)** berisi avatar, nama, status, tombol **Undang** (jika sedang di room) dan **Hapus** (dengan konfirmasi).
- **Tambah dari room:** di lobby, kursi pemain lain menampilkan **➕ Teman**, "⏳ Diminta", **➕ Terima**, atau "🤝 Teman".
- Jika dua orang saling meminta, permintaan kedua langsung menjadi pertemanan.
- **Status online:** selama aplikasi terbuka, profil publik diperbarui tiap menit (dan saat tab kembali terlihat). Teman tampil "🟢 Online", "🎲 Sedang di room", atau "⚪ Offline" (tidak terlihat lebih dari 150 detik).
- **Undang ke room:** dari lobby (**📨 Undang teman**, daftar teman yang belum di room beserta statusnya) atau dari laman Teman. Undangan muncul di Beranda teman selama 10 menit; **Gabung** membuka room itu (aturan gabung biasa berlaku), **Abaikan** menghapusnya. Satu undangan per pasangan teman (undangan baru menimpa yang lama).

## 4. Tampilan

### 4.1 Template
- **Ceria** (rilis awal): kartun, warna-warni cerah, bentuk membulat, tombol besar, terasa seperti game kasual di HP.
- **Minimalis Modern** (Fase 5, `minimalis`): warna solid, bentuk tegas, bersih; sudut kecil, garis tipis, tombol datar tanpa efek tekan 3D, latar polos, font sistem (tanpa unduhan font tambahan). Tersedia dalam mode terang dan gelap. Seperti mode gelap/terang, template hanya memengaruhi layar shell; papan game tetap memakai palet khasnya.
- Arsitektur harus mendukung banyak template sejak awal (lihat `AGENTS.md`, bagian Gaya & template), walaupun hanya Ceria yang dibangun dulu.

### 4.2 Gelap/terang
- Hanya berlaku untuk **layar shell**: Login, Beranda, Detail game, Gabung, Lobby, Riwayat, Pengaturan.
- Layar bermain (papan game) memakai palet tetap milik game masing-masing dan **tidak** punya versi gelap.
- Dipilih manual oleh pemain dan disimpan di profil. Bawaan: terang.

### 4.3 Nuansa per game
Setiap game punya suasana visual sendiri, tetap dalam gaya kartun Ceria:

| Game | Nuansa |
|---|---|
| Tic-Tac-Toe | Kertas bergaris dengan coretan krayon |
| Empat Sejajar | Rak koin plastik biru, koin jatuh memantul |
| Suit | Arena tinju kartun, tangan besar |
| Tebak Angka | Papan angka 1–100 seperti kalender sobek, rentang yang tidak mungkin tercoret |
| Tebak Kapal | Layar radar hijau dan laut biru |
| Hangman Duel | Buku catatan bergaris; nyawa digambar sebagai **balon** yang meletus (bukan orang digantung) |
| Kartu Memori | Meja kayu dengan kartu bergambar ekspresi/hewan lucu |
| Urutan Angka | Kartu remi besar bernomor, latar kain biru |
| Seberapa Kenal Aku | Kartu kuis warna pastel |
| Would You Rather | Dua kartu warna kontras berhadapan kiri dan kanan |
| Siapa Paling Mungkin | Panggung kuis malam ungu dengan kartu pernyataan kuning |
| Lelang Bintang | Panggung lelang malam bertabur bintang dengan kartu hadiah emas |
| Tebak Urutan | Panggung acara bincang-bincang pastel dengan kartu peringkat bernomor |
| Skala Rasa | Studio radio retro ceria dengan bilah frekuensi warna-warni |
| Jejak Warna | Taman ubin keramik warna-warni yang cerah |

### 4.4 Avatar
Setiap akun punya satu karakter lucu yang bisa diatur tampilannya. Avatar muncul di Beranda karakter, Ubah avatar, lobby, bilah pemain saat bermain, dan animasi hasil (6.7).
- **Karakter dasar "Mochi":** makhluk bulat seperti kue mochi dengan lengan dan kaki kecil, gaya kartun Ceria (garis tepi tebal, warna datar), netral gender, ramah untuk semua umur. Satu bentuk dasar untuk semua pemain; keragaman datang dari warna dan aksesoris.
- **Bagian yang bisa diatur:**
  - `color` warna badan (sekitar 8 pilihan),
  - `face` ekspresi diam (sekitar 5 pilihan),
  - `hat` topi, `eyes` kacamata, `neck` leher (syal, pita, kalung), `cheek` hiasan pipi, `back` punggung (jubah, sayap, ransel); masing-masing boleh kosong.
- **Ekspresi sistem** (tidak bisa dipilih, dipakai animasi): `menang` (gembira), `semangat` (senyum menyemangati), `seri` (nyengir).
- **Properti animasi** (digambar terpisah, dipegang avatar): `piala`, `hati`, `bintang`.
- Semua aksesoris langsung terbuka untuk semua pemain (tidak ada sistem membuka dengan kemenangan atau koin).
- Pemain yang belum mengatur avatar mendapat Mochi bawaan dengan warna yang ditentukan dari uid-nya (selalu sama di semua perangkat).
- **Aset tanpa mengubah kode:** gambar SVG di `src/assets/avatar/<bagian>/<id>.svg` dan daftarnya di `src/data/avatar/parts.json`. Kontrak gambar (ukuran kanvas, titik tumpu lengan, urutan lapisan, variabel warna) ada di `docs/avatar-design-brief.md`. ID yang tidak dikenal (misalnya aksesoris yang sudah dihapus) diabaikan dan diganti bawaan.
- Ukuran tampil: kecil 32–40px (bilah pemain), sedang 64–96px (lobby, animasi hasil), besar 160–240px (Beranda karakter, Ubah avatar). Harus tetap terbaca di ukuran kecil.
- Ringan: SVG datar tanpa gambar raster, tanpa pustaka; animasi memakai CSS dan menghormati `prefers-reduced-motion`.
- Avatar sama di template Ceria dan Minimalis, serta di mode terang dan gelap.

### 4.5 Responsif
- Harus nyaman dari lebar 360px (HP) sampai layar laptop.
- Di HP: urutan vertikal skor → papan → kontrol. Papan permainan dan tombol aksi harus muat dalam satu layar tanpa perlu menggulir saat bermain.
- Target sentuh minimal 44×44px.

---

## 5. Mekanisme room

### 5.1 Membuat room
- Pemain memilih game di Beranda, membuka detailnya, mengatur pengaturan, lalu menekan **Buat room**. Atau menekan **Buat Room** di Beranda untuk membuat room tanpa game, lalu memilih game di lobby.
- Sistem membuat kode 4 huruf acak (tanpa huruf yang mirip seperti I dan O), memastikan kode belum dipakai room aktif lain.
- Pembuat room menjadi **host**.

### 5.2 Kapasitas
- Room menampung **2 sampai 5** pemain.
- Setiap game menyatakan `minPlayers` dan `maxPlayers`.
- Jika jumlah pemain di room di luar rentang sebuah game, game itu tampil **tidak tersedia** (abu-abu, dengan keterangan, misalnya "Hanya untuk 2 pemain") di menu Ganti game dan tidak bisa dipilih.
- Tidak ada penonton dan tidak ada pemain menunggu giliran pasangan. Semua yang ada di room ikut bermain.
- Rilis awal: semua game adalah game 2 pemain. Game 2–5 pemain dibangun di fase berikutnya, tetapi struktur room sejak awal memakai daftar pemain dinamis, bukan dua slot tetap.

### 5.3 Ronde dan skor room
- Satu ronde = satu permainan sampai ada hasil.
- Setelah ronde selesai muncul tombol **Main lagi** (game sama) dan **Ganti game**.
- Pemain yang jalan duluan bergantian setiap ronde.
- Papan skor room menampilkan kemenangan per pemain untuk game yang sedang dimainkan selama room itu hidup. Riwayat permanen ada di akun (bagian 7).

### 5.4 Ganti game
- Pemain mana pun di room boleh mengganti game **kapan saja**.
- Jika ronde sedang berjalan, ronde itu **batal**: tidak dihitung menang, kalah, atau seri, dan tidak dicatat di riwayat.
- Sebelum membatalkan ronde yang sedang berjalan, tampilkan konfirmasi di dalam halaman: "Ronde ini akan dibatalkan. Lanjut?"

### 5.5 Keluar
- Tombol **Keluar** mengeluarkan pemain dari room.
- Jika ronde sedang berjalan, ronde itu **batal**.
- Jika host keluar, host pindah ke pemain lain yang masih ada.
- Room yang kosong dibiarkan dan dianggap kedaluwarsa (bagian 5.7).

### 5.6 Putus koneksi dan masuk kembali
- Setiap klien mengirim detak (`lastSeen`) setiap 15 detik selama berada di room.
- Pemain dianggap terputus jika `lastSeen` lebih tua dari 45 detik. Pemain lain melihat tulisan "Menunggu [nama] tersambung kembali…" dan permainan dijeda (timer giliran berhenti).
- Jika pemain kembali dalam **2 menit**, permainan lanjut dari posisi terakhir.
- Jika lewat 2 menit, ronde **batal** dan pemain itu dikeluarkan dari room.
- Saat pemain membuka aplikasi lagi dan login, jika `users/{uid}.activeRoom` menunjuk ke room yang masih aktif dan ia masih terdaftar di sana, ia langsung masuk kembali tanpa memasukkan kode.

### 5.7 Kedaluwarsa room
- Room yang tidak diperbarui selama 24 jam dianggap kedaluwarsa: tidak bisa digabungi dan diabaikan di aplikasi.
- Penghapusan otomatis room lama bersifat opsional dan dikerjakan belakangan.

### 5.8 Timer giliran
- Game yang mendukung timer menyediakan pengaturan waktu per giliran: **Mati, 10, 15, 30, 60 detik**.
- Waktu ditampilkan sebagai bar yang menyusut dan angka detik.
- Jika waktu habis, giliran **hangus** dan pindah ke lawan. Tidak ada gerakan otomatis.
- Batas waktu disimpan sebagai waktu server (`turnDeadline`) supaya sama di semua perangkat. Setiap klien memperkirakan selisih jamnya dengan server (menulis `users/{uid}.clockProbe` lalu membacanya kembali) dan memakai selisih itu untuk menghitung, mengecek timer giliran, dan menilai putus koneksi.

---

## 6. Komunikasi

### 6.1 Reaksi mengambang
- Tidak ada kotak chat dan tidak ada riwayat obrolan.
- Tombol reaksi membuka panel kecil berisi dua tab: **Pesan cepat** dan **Stiker**.
- Reaksi yang dikirim muncul sebagai gelembung/animasi yang melayang di layar semua pemain selama sekitar 2,5 detik, lalu hilang. Gelembung menampilkan nama atau warna pengirim.
- Batas kirim: satu reaksi per detik per pemain.

### 6.2 Pesan cepat
Daftar awal (tersimpan di `src/data/quick-messages.json`, bisa ditambah):
"Ayo!", "Hahaha", "Curang!", "Satu lagi!", "GG", "Hampir!", "Mikir dulu…", "Mantap!"

### 6.3 Stiker
- Paket awal 12 stiker ekspresi bergaya ilustrasi kartun yang sama dengan template Ceria: senang, ketawa, sedih, kaget, marah lucu, jempol, tepuk tangan, malu, berpikir, cinta, ngantuk, keren.
- Gambar disimpan di `public/stickers/`, daftar stiker di `src/data/stickers.json`.
- Menambah stiker baru hanya membutuhkan dua langkah: menaruh file gambar di folder tersebut dan menambah satu baris di daftar. Kode tidak perlu diubah. Format: SVG, PNG, atau WebP persegi, latar transparan, idealnya 256×256px dan di bawah 100KB.

### 6.4 Pemberitahuan giliran
- Saat giliran berpindah ke pemain, muncul **pop-up "Giliranmu!"** yang mencolok di tengah layar dengan animasi singkat.
- Pop-up hilang otomatis setelah 2,5 detik atau saat disentuh.
- Bersamaan dengan itu: judul tab berubah menjadi "● Giliranmu! — Meja Main Main", suara pendek diputar jika diizinkan di Pengaturan, dan HP bergetar sebentar jika perangkat mendukung.
- Notifikasi push (saat aplikasi tertutup) **tidak** dibuat (dibatalkan pemilik, 2026-12-13).

### 6.5 Pemberitahuan kehadiran pemain
Berlaku di semua game. Saat keadaan pemain lain di room berubah, semua pemain yang tersisa melihat **pemberitahuan singkat** (toast) di bagian atas layar selama sekitar 4 detik, bisa disentuh untuk ditutup, tidak menutupi papan permainan, dan dibacakan pembaca layar (`aria-live`):
- Bergabung: "Budi bergabung ke room."
- Keluar lewat tombol Keluar: "Budi keluar dari room."
- Terputus (lewat batas 45 detik di 5.6): "Budi terputus. Menunggu tersambung kembali…"
- Tersambung kembali: "Budi tersambung kembali."
- Dikeluarkan karena melewati 2 menit: "Budi dikeluarkan karena terlalu lama terputus."
- Jika ronde ikut batal karena hal di atas, ditambahkan "Ronde dibatalkan."
Spanduk "Menunggu … tersambung kembali" di 5.6 tetap tampil selama permainan dijeda; pemberitahuan ini hanya penanda peristiwanya. Pemain tidak diberi pemberitahuan tentang dirinya sendiri. Tidak ada perubahan struktur data: klien membandingkan keadaan room sebelum dan sesudah setiap pembaruan.

### 6.6 Animasi pengungkapan hasil
Hasil ronde tidak boleh muncul seketika. Setelah gerakan penentu (atau setelah semua pilihan serentak terkumpul), tampilan menahan pengumuman dan memutar **animasi pengungkapan** dulu, baru menampilkan "Kamu menang!/Seri/…", papan skor room, dan tombol **Main lagi**.
- Berlaku di semua game; setiap game menentukan animasinya sendiri sesuai nuansanya (lihat 4.3), dan game baru wajib menyertakan satu.
- Durasi bawaan 2 detik (game boleh mengatur 1–3 detik). Pemain boleh menyentuh layar untuk melewati animasi. Pemain yang menekan lewati hanya mempercepat tampilannya sendiri.
- Animasi murni urusan tampilan di setiap perangkat, dimulai begitu hasil diterima; tidak mengubah data room, riwayat, atau aturan timer. Selama animasi, papan skor dan label hasil belum diperbarui agar tidak membocorkan hasil.
- Pemain dengan `prefers-reduced-motion` mendapat versi singkat tanpa gerakan (sekitar 0,4 detik).
- Contoh bawaan:
  - **Suit:** kedua pemain menjadi dua kepalan yang mengayun naik-turun dengan hitungan "Batu… Gunting… Kertas!" (3 ketukan), lalu tangan pilihan terbuka bersamaan dengan efek kilat. Pemenang membesar, yang kalah bergoyang.
  - **Tic-Tac-Toe dan Empat Sejajar:** garis atau empat koin penentu menyala berkedip bergantian sebelum hasil diumumkan.
  - **Seri:** kedua sisi bergetar sebentar lalu tampil lencana "Seri".
  - **Menang:** konfeti sederhana (CSS) untuk pemenang, tanpa pustaka tambahan.
  - Game lain: Tebak Angka (angka rahasia terbuka), Tebak Kapal (kapal tersisa terbuka), Hangman (kata terungkap huruf demi huruf), Kartu Memori dan Urutan Angka (kartu terakhir terbuka), Seberapa Kenal Aku dan Would You Rather (kartu jawaban dibalik satu per satu).


### 6.7 Animasi avatar hasil
Setelah animasi pengungkapan hasil (6.6) selesai atau dilewati, kotak hasil menampilkan avatar para pemain dalam satu adegan singkat yang lucu dan sportif. Yang kalah tidak diejek; suasananya saling menyemangati.
- **Menang (versus), salah satu variasi:**
  - **Piala:** avatar pemenang melompat sambil mengangkat piala; avatar yang kalah bertepuk tangan.
  - **Semangat:** avatar pemenang menghampiri yang kalah, menepuk pundaknya atau memberi hati; yang kalah memakai ekspresi `semangat` lalu tersenyum.
  - **Bintang:** pemenang melambai dengan bintang berkilau; yang kalah mengacungkan jempol (lengan terangkat).
- **Seri:** kedua avatar tos (lengan bertemu di tengah) dengan ekspresi `seri`.
- **Kerja sama (coop):** semua avatar menari bersama; makin tinggi kecocokan makin meriah.
- Variasi dipilih dari nomor ronde, sehingga semua pemain melihat adegan yang sama.
- Setiap adegan adalah satu modul terpisah yang didaftarkan di satu daftar (seperti registry game). Menambah adegan baru cukup menambah satu berkas dan satu baris pendaftaran; adegan baru otomatis ikut dalam pilihan variasi sesuai jenis hasilnya (menang, seri, coop).
- Durasi sekitar 2–3 detik lalu berhenti di pose akhir. Tidak menahan tombol **Main lagi** dan tidak mengubah data room. Pemain dengan `prefers-reduced-motion` langsung melihat pose akhir tanpa gerakan.
- Untuk game 2–5 pemain nanti: pemenang di tengah, pemain lain bertepuk tangan di sekelilingnya.

---

## 7. Riwayat

### 7.1 Pencatatan
- Setiap ronde yang selesai dengan hasil menang, kalah, atau seri dicatat sebagai satu dokumen di koleksi `matches`.
- Ronde yang batal tidak dicatat.
- ID dokumen dibuat dari kode room dan nomor ronde, sehingga jika dua klien menulis hasil yang sama, tidak terjadi duplikasi.

### 7.2 Laman Riwayat
Satu halaman dengan filter game di bagian atas ("Semua game" atau satu game tertentu). Isinya:
1. **Ringkasan:** total menang, kalah, seri, dan persentase kemenangan.
2. **Per game:** tabel menang/kalah/seri untuk setiap game (saat filter "Semua game").
3. **Head-to-head:** rekor melawan setiap lawan, misalnya "vs Budi: 12 menang, 8 kalah, 3 seri".
4. **Daftar pertandingan terbaru:** tanggal, game, lawan, hasil. Dimuat bertahap (20 per halaman).

Di atas statistik tampil bagian **Main Sendiri** (3.10): rekor terbaik dan jumlah main (mode rekor) atau jumlah menang/kalah/seri melawan komputer, per game dan varian, ikut filter game. Bagian ini hanya tampil jika ada rekor dan dibaca dari profil, bukan dari `matches`.

Statistik dihitung dari dokumen `matches` milik pemain, bukan disimpan sebagai penghitung terpisah. Agar biaya baca tetap kecil di paket gratis, yang dihitung adalah **200 pertandingan terbaru** (per filter game); jika mencapai batas itu, halaman menampilkan keterangan "Statistik dihitung dari 200 pertandingan terakhir". Daftar pertandingan terbaru dipotong 20 per halaman dari data yang sama.

### 7.3 Game yang tidak kompetitif
Would You Rather tidak punya pemenang. Hasilnya dicatat dengan `kind: "coop"` dan skor kecocokan, tampil di riwayat sebagai "Cocok 7 dari 10", dan **tidak** dihitung ke menang/kalah/seri.

---

## 8. Daftar game (game 1–10 untuk 2 pemain; mulai 8.11 untuk 2–5 pemain)

Keterangan kolom **Rahasia**: game yang punya informasi tersembunyi dari lawan. Cara menyimpannya dijelaskan di bagian 9.

| # | Game | ID | Timer | Rahasia |
|---|---|---|---|---|
| 1 | Tic-Tac-Toe | `tic-tac-toe` | opsional | – |
| 2 | Empat Sejajar | `empat-sejajar` | opsional | – |
| 3 | Suit | `suit` | opsional | pilihan tangan |
| 4 | Tebak Angka | `tebak-angka` | ya, bisa diatur | angka rahasia |
| 5 | Tebak Kapal | `tebak-kapal` | opsional | posisi kapal |
| 6 | Hangman Duel | `hangman-duel` | opsional | kata rahasia |
| 7 | Kartu Memori | `kartu-memori` | – | susunan kartu* |
| 8 | Urutan Angka | `urutan-angka` | opsional | susunan kartu* |
| 9 | Seberapa Kenal Aku | `kenal-aku` | – | jawaban |
| 10 | Would You Rather | `would-you-rather` | – | pilihan |
| 11 | Siapa Paling Mungkin (2–5 pemain) | `siapa-paling-mungkin` | – | pilihan |
| 12 | Lelang Bintang (2–5 pemain) | `lelang-bintang` | – | tawaran |
| 13 | Tebak Urutan (2–5 pemain) | `tebak-urutan` | – | urutan |
| 14 | Skala Rasa (2–5 pemain, kerja sama) | `skala-rasa` | – | angka target |
| 15 | Jejak Warna (2–5 pemain) | `jejak-warna` | opsional | – |

\* Lihat bagian 9.3 tentang batasan kerahasiaan susunan kartu.

### 8.1 Tic-Tac-Toe
- Papan 3×3. Pemain bergantian mengisi satu kotak.
- Menang: tiga simbol sejajar (baris, kolom, diagonal). Seri: papan penuh.

### 8.2 Empat Sejajar
- Papan 7 kolom × 6 baris. Pemain memilih kolom, koin jatuh ke baris kosong terbawah.
- Menang: empat koin sejajar ke segala arah. Seri: papan penuh.

### 8.3 Suit
- Kedua pemain memilih batu, gunting, atau kertas secara rahasia.
- Setelah keduanya memilih, pilihan dibuka bersamaan.
- Batu mengalahkan gunting, gunting mengalahkan kertas, kertas mengalahkan batu. Pilihan sama = seri.

### 8.4 Tebak Angka
- **Persiapan:** setiap pemain memasukkan satu angka rahasia 1–100. Permainan dimulai setelah keduanya mengunci angka.
- **Giliran:** pemain yang sedang jalan menebak angka lawan dengan memasukkan satu angka. Satu giliran = satu tebakan.
- **Jawaban:** sistem membalas "Lebih tinggi" atau "Lebih rendah" (jika belum tepat). Giliran pindah ke lawan.
- **Menang:** pemain pertama yang menebak tepat.
- **Timer:** pengaturan waktu per giliran (bagian 5.8). Waktu habis = giliran hangus.
- **Tampilan bantu:** setiap pemain melihat riwayat tebakannya sendiri beserta jawabannya, dan papan 1–100 yang mencoret rentang yang sudah tidak mungkin.
- Validasi: tebakan harus bilangan bulat 1–100.

### 8.5 Tebak Kapal (mini)
- Papan 6×6 untuk setiap pemain. Kapal: satu kapal 3 kotak dan dua kapal 2 kotak, lurus horizontal atau vertikal, tidak boleh bersentuhan atau tumpang tindih.
- **Persiapan:** setiap pemain menyusun kapal (geser/klik atau tombol **Acak**), lalu mengunci.
- **Giliran:** menembak satu kotak di papan lawan. Hasil: Meleset, Kena, atau Tenggelam. Satu tembakan per giliran.
- **Menang:** menenggelamkan semua kapal lawan lebih dulu.

### 8.6 Hangman Duel
- Satu pertandingan terdiri dari dua babak; peran bertukar di babak kedua.
- **Pembuat kata:** memasukkan kata rahasia (huruf A–Z saja, 3–12 huruf) dan petunjuk kategori opsional.
- **Penebak:** menebak satu huruf per langkah. Huruf yang benar terbuka di semua posisinya. Salah = satu balon meletus. Nyawa bawaan 6, bisa diatur 4–8.
- Babak selesai saat kata terbuka seluruhnya (berhasil) atau nyawa habis (gagal).
- **Pemenang pertandingan:**
  1. Yang berhasil menebak, jika lawan gagal.
  2. Jika keduanya berhasil, yang salah lebih sedikit.
  3. Jika jumlah salah sama, atau keduanya gagal: seri.

### 8.7 Kartu Memori
- Kartu tertutup berpasangan. Ukuran: 4×4 (8 pasang, bawaan), 4×5 (10 pasang), atau 6×6 (18 pasang).
- **Giliran:** membuka dua kartu. Jika gambarnya sama, pasangan itu menjadi milik pemain, tetap terbuka, dan pemain jalan lagi. Jika berbeda, kedua kartu ditampilkan 1,5 detik lalu ditutup, dan giliran pindah.
- **Menang:** pasangan terbanyak setelah semua kartu terbuka. Jumlah sama = seri.

### 8.8 Urutan Angka (Kartu Memori v2)
- Kartu bernomor **1 sampai N** disusun acak dan tertutup. N bawaan 10, bisa diatur 5–20.
- Susunan kartu **sama untuk semua pemain** dan **tidak diacak ulang** selama satu pertandingan.
- **Giliran:** pemain membuka satu kartu.
  - Kartu harus angka 1. Jika benar, pemain boleh membuka kartu berikutnya, yang harus angka 2, lalu 3, dan seterusnya.
  - Setiap kartu yang benar tetap terbuka selama giliran itu berlangsung.
  - Jika kartu yang dibuka bukan angka yang dicari, kartu salah itu ditampilkan 1,5 detik, lalu **semua kartu ditutup kembali** dan giliran pindah.
- Semua pemain **melihat setiap kartu yang dibuka secara langsung**, termasuk saat giliran lawan. Itulah petunjuk yang bisa diingat.
- Pemain berikutnya selalu memulai lagi dari angka 1.
- **Menang:** pemain pertama yang berhasil membuka seluruh kartu 1 sampai N secara berurutan dalam satu giliran. Permainan bergantian terus sampai ada pemenang.
- Timer opsional berlaku per kartu yang dibuka.

### 8.9 Seberapa Kenal Aku
- Satu pertandingan: setiap pemain menjadi **subjek** sebanyak K kali (bawaan 5, bisa diatur 3–10), bergantian.
- **Satu soal:** sistem mengambil satu pertanyaan acak dari bank soal (misalnya "Makanan favoritku?") beserta 4 pilihan jawaban. Subjek memilih jawaban yang benar tentang dirinya secara rahasia. Penebak memilih jawaban yang menurutnya dipilih subjek. Jawaban dibuka bersamaan.
- Penebak mendapat 1 poin jika tebakannya sama.
- **Menang:** poin terbanyak setelah semua soal. Sama = seri.
- Bank soal di `src/data/questions/kenal-aku.json`, bisa ditambah tanpa mengubah kode. Pertanyaan tidak diulang dalam satu pertandingan.

### 8.10 Would You Rather
- Satu sesi berisi M dilema (bawaan 10, bisa diatur 5–20), diambil acak dari bank soal `src/data/questions/would-you-rather.json`.
- Setiap dilema menampilkan dua pilihan. Kedua pemain memilih secara rahasia, lalu pilihan dibuka bersamaan dengan keterangan **Cocok** atau **Beda**.
- Akhir sesi: "Tingkat kecocokan 7 dari 10".
- Tidak ada pemenang (lihat 7.3).

### 8.11 Siapa Paling Mungkin (2–5 pemain)
Game pertama untuk lebih dari dua pemain (Fase 6, atas permintaan pemilik). Paling seru untuk 3–5 orang.
- Satu sesi berisi N pernyataan (5, 10, atau 15; bawaan 10), diambil acak dari bank `src/data/questions/siapa-paling-mungkin.json`. Setiap pernyataan ditampilkan sebagai "Siapa yang paling mungkin… <teks>".
- Semua pemain memilih **satu pemain** (boleh diri sendiri) secara rahasia dengan pola commit-reveal (9.3). Selama menunggu, terlihat siapa saja yang sudah mengunci.
- Setelah semua pilihan terbuka: jumlah suara tiap pemain (urut terbanyak, batang suara tumbuh), siapa memilih siapa, dan pemain bersuara terbanyak disorot. Setiap pemain yang memilih salah satu pemain bersuara terbanyak mendapat **1 poin** (jika suara terbanyak seimbang, semuanya dihitung). Lanjut otomatis setelah 4 detik (pemain pertama; pemain lain sebagai cadangan 7,5 detik).
- Akhir sesi: papan poin. Poin tertinggi menang; jika beberapa pemain sama tertinggi, mereka **menang bersama** (`winnerUids` berisi lebih dari satu). Seri hanya jika semua pemain sama poinnya.
- Animasi pengungkapan (6.6): baris papan poin muncul dari poin terendah ke tertinggi, lalu baris pemenang berdenyut.
- Tanpa timer dan tanpa mode Main sendiri.

### 8.12 Lelang Bintang (2–5 pemain)
- Setiap pemain mulai dengan **15 koin**. Ada 5 babak; kartu hadiah bernilai 1, 2, 3, 4, dan 5 bintang diacak urutannya dari seed dan terlihat semua pemain sejak awal.
- Setiap babak semua pemain menawar 0 sampai sisa koinnya secara rahasia (commit-reveal, 9.3). Tombol −/+ dan angka cepat 0, 1, 3, 5; tawaran di atas sisa koin tidak bisa dipilih (jika klien diubah, tawaran dipotong ke sisa koin).
- Penawar tertinggi **tunggal** (tawaran > 0) mendapat bintang kartu itu dan membayar tawarannya. Jika tawaran tertinggi seri, tidak ada yang mendapat bintang dan semua penawar tertinggi itu tetap kehilangan koinnya. Pemain lain tidak membayar.
- Hasil babak: kartu tawaran membalik serentak, lalu kalimat hasil ("Terjual!", "seri, koin hangus", atau "tidak ada yang menawar") muncul seperti ketukan palu. Lanjut otomatis seperti 8.11.
- Akhir: bintang terbanyak menang; jika sama, sisa koin terbanyak. Yang masih sama kuat **menang bersama**; seri hanya jika semua pemain sama kuat. Papan akhir muncul dari peringkat terbawah (6.6).
- Tanpa timer dan tanpa mode Main sendiri (Fase 6: mesin Main sendiri baru mendukung satu lawan komputer).
- Babak terakhir langsung berakhir; hasil babak itu ditampilkan di bawah papan akhir.

### 8.13 Tebak Urutan (2–5 pemain)
- Setiap babak satu pemain menjadi **Bintang Tamu** (bergiliran sesuai urutan pemain; tiap pemain sekali, berdua masing-masing dua kali). Tema diambil acak dari bank `src/data/questions/tebak-urutan.json` (tiap tema: judul dan 4 hal).
- Bintang Tamu mengurutkan 4 hal dari favorit #1 sampai #4; penebak menyusun urutan yang mereka kira milik Bintang Tamu. Caranya: ketuk hal satu per satu (ketuk lagi untuk melepas nomor, tombol Ulangi). Semua mengunci **bersamaan** secara rahasia (commit-reveal, 9.3), jadi penebak juga tidak bisa saling mencontek.
- Poin penebak: +1 untuk setiap posisi yang tepat, +1 bonus jika keempatnya tepat (maks 5 per babak). Bintang Tamu tidak mendapat poin di babaknya; adil karena semua mendapat giliran yang sama.
- Hasil babak: urutan asli dibuka dari #4 ke #1, lalu baris tiap penebak dengan tanda ✅/❌ per posisi dan poinnya. Lanjut otomatis setelah 5 detik (pemain lain cadangan 8,5 detik). Babak terakhir ditampilkan di bawah papan akhir.
- Akhir: poin tertinggi menang; sama tertinggi **menang bersama**; seri hanya jika semua sama. Papan akhir muncul dari peringkat terbawah (6.6).
- Tanpa timer dan tanpa mode Main sendiri.

### 8.14 Skala Rasa (2–5 pemain, kerja sama)
- 5 babak. Setiap babak satu pemain menjadi **Penunjuk** (bergiliran sesuai urutan pemain), sisanya **penebak**. Muncul dua kutub berlawanan dari bank `src/data/questions/skala-rasa.json` (misalnya Dingin ↔ Panas) dan bilah skala 1–10.
- Perangkat Penunjuk mengacak angka target 1–10 dan menyimpannya di dokumen rahasianya (pola penjawab, 9.2). Hanya Penunjuk yang melihat target di bilahnya.
- Penunjuk mengirim satu petunjuk: 1–40 karakter, **tanpa angka** (ditolak dengan pesan). Petunjuk tampil untuk semua dengan `textContent`.
- Penebak berdiskusi di luar aplikasi, lalu masing-masing memilih angka 1–10 dan mengunci. Tebakan yang sudah terkunci terlihat semua pemain. Setelah semua penebak mengunci, perangkat Penunjuk otomatis membuka target.
- Poin tim per babak dari rata-rata tebakan (dibulatkan): tepat +3, selisih 1 +2, selisih 2 +1, lebih jauh 0. Maksimal 15.
- Hasil babak: jarum target meluncur di sepanjang bilah lalu berhenti dengan gelombang, tebakan tim ditandai di bawah bilah. Lanjut otomatis setelah 5 detik.
- Akhir: skor tim X/15 dengan predikat (0–5 *Masih Pemanasan*, 6–10 *Mulai Sehati*, 11–15 *Telepati Mochi*) dan daftar kelima babak. Hasil dicatat sebagai `coopScore { matched: skor, total: 15 }`, jadi Riwayat menulis "Cocok 9 dari 15".
- Batasan yang diterima: Penunjuk bisa saja berbohong soal targetnya (sama dengan Tebak Angka). Tanpa timer dan tanpa mode Main sendiri.

### 8.15 Jejak Warna (2–5 pemain)
- Papan 5×5 (array datar 25). Nilai petak 1, 2, atau 3 diacak dari seed dan terlihat semua (titik dan warna ubin berbeda per nilai). Tanpa rahasia.
- Pemain bergiliran sesuai urutan pemain menempel satu stiker berwarna miliknya (warna pemain di room) di petak kosong dan langsung mendapat nilai petak itu.
- Stiker pertama bebas. Berikutnya harus **bersebelahan** (atas, bawah, kiri, kanan) dengan stiker sendiri. Jika tidak ada petak kosong di sebelah stikernya (terkepung), boleh lompat ke petak kosong mana saja dengan penalti **−1**. Petak yang sah disorot berkedip saat giliranmu (garis putus-putus untuk lompatan).
- Bonus **+3 untuk setiap garis 3 stiker sendiri yang sejajar** mendatar atau tegak dan memuat stiker yang baru ditempel (keputusan pemilik: 4 sejajar = 2 garis; menempel di tengah 5 sejajar = 3 garis baru).
- Jatah: 5 stiker per pemain (berdua: 8). Permainan selesai setelah semua jatah terpakai atau papan penuh.
- Timer opsional (0, 15, 25, 30, 60 detik). Waktu habis: stiker otomatis ditempel di petak sah bernilai tertinggi (indeks terkecil jika sama).
- Akhir: poin tertinggi menang; sama tertinggi **menang bersama**; seri hanya jika semua sama. Animasi pengungkapan (6.6): petak milik pemenang menyala bergelombang.
- Tanpa mode Main sendiri.

---

## 9. Informasi rahasia (tanpa server)

Aplikasi tidak memakai server atau Cloud Functions, jadi kerahasiaan dijaga dengan pola berikut.

### 9.1 Dokumen rahasia per pemain
Setiap informasi tersembunyi disimpan di `rooms/{code}/secrets/{uid}`. Security Rules hanya mengizinkan pemiliknya membaca dan menulis dokumen itu.

### 9.2 Pola "penjawab"
Untuk game yang lawan harus diberi jawaban dari informasi rahasia (Tebak Angka, Tebak Kapal, Hangman Duel, Skala Rasa):
1. Penebak menulis gerakannya ke dokumen room (misalnya `pendingGuess: 42`).
2. Klien milik pemain yang menyimpan rahasia membaca gerakan itu, membandingkannya dengan rahasianya sendiri, lalu menulis jawabannya ke dokumen room ("Lebih tinggi", "Kena", posisi huruf).
3. Jawaban hanya berisi informasi yang memang boleh diketahui lawan.

Karena pemain yang menyimpan rahasia harus online untuk menjawab, aturan putus koneksi (5.6) juga menjeda game saat dia terputus.

### 9.3 Pilihan serentak (commit-reveal)
Untuk Suit, Seberapa Kenal Aku, Would You Rather, Siapa Paling Mungkin, Lelang Bintang, dan Tebak Urutan (Skala Rasa memakai pola penjawab 9.2):
1. Setiap pemain menulis pilihannya ke dokumen rahasianya sendiri dan menandai `ready: true` di dokumen room.
2. Setelah semua pemain `ready`, setiap klien menyalin pilihannya dari dokumen rahasia ke dokumen room. Hasil dihitung setelah semua pilihan terbuka.
3. **Khusus Suit:** `commit` membawa `hash = SHA-256(pilihan:nonce)` dan `reveal` membawa pilihan beserta nonce; aturan game menolak `reveal` yang tidak cocok dengan hash, sehingga pemain tidak bisa mengganti pilihan setelah melihat lawan. Game lain (Seberapa Kenal Aku, Would You Rather, Siapa Paling Mungkin, Lelang Bintang, Tebak Urutan) belum memakai hash dan masih mempercayai klien.

### 9.4 Batasan yang diterima
Susunan kartu di Kartu Memori dan Urutan Angka harus diketahui oleh kedua klien untuk ditampilkan, sehingga secara teknis bisa diintip lewat developer tools. Untuk permainan antar teman, ini **diterima** dan dicatat sebagai batasan. Susunan disimpan teracak (tidak dalam bentuk yang langsung terbaca) untuk mencegah intipan yang tidak disengaja.

---

## 10. Data (Firestore)

```
users/{uid}
  displayName: string
  photoURL: string
  settings: { theme: "light" | "dark", template: "ceria" | "minimalis", sound: boolean }
  avatar: { color, face, hat, eyes, neck, cheek, back }   // id dari parts.json; aksesoris boleh null (lihat 4.4)
  activeRoom: string | null          // kode room aktif, untuk masuk kembali
  clockProbe: timestamp              // cap waktu server untuk menyamakan jam perangkat (lihat 5.8)
  soloRecords: { ["<gameId>:<varian>"]: { gameId, variant, best, plays, updatedAt }            // rekor Main sendiri (3.10), maks. 50
                 | { gameId, variant, mode: "bot", wins, losses, draws, plays, updatedAt } }   // lawan komputer; varian = tingkat atau "bawaan"
  createdAt, updatedAt: timestamp

rooms/{code}                          // code = 4 huruf
  code, hostUid
  status: "lobby" | "playing" | "closed"
  gameId: string | null               // null: belum ada game (room dibuat dari Beranda)
  settings: { ...pengaturan game }
  players: { [uid]: { name, color, avatar, order, joinedAt, lastSeen, ready?, suggest? } }   // avatar disalin dari profil saat membuat/bergabung/mengubah; ready = tanda siap di lobby, suggest = gameId usulan atau null
  playerOrder: [uid, ...]
  roundCounter: number               // nomor ronde terakhir di room; tidak direset saat ganti game
  round: {
    number: number,
    state: { ...state milik game },   // dikelola modul game
    turnUid: string | null,
    turnDeadline: timestamp | null,
    paused: boolean,
    result: null | { ... }
  }
  scores: { [gameId]: { [uid]: number, draw: number } }
  reactions: { [uid]: { kind: "quick" | "sticker" | "poke", id: string, at: timestamp } }   // poke: id = uid yang dicolek
  createdAt, updatedAt: timestamp

friendCodes/{KODE}                    // kode teman 6 huruf/angka (3.11)
  uid, name, avatar

profiles/{uid}                        // profil publik, hanya untuk pemilik dan temannya
  name, avatar, friendCode
  inRoom: boolean
  lastSeen: timestamp                // waktu server, untuk status online

friendships/{uidKecil_uidBesar}       // satu dokumen per pasangan
  uids: [uidKecil, uidBesar]
  from: uid                          // yang meminta
  status: "pending" | "accepted"
  names: { [uid]: string }           // nama saat permintaan dibuat (cadangan tampilan)
  invite: null | { from, room, at }  // undangan room terakhir
  createdAt, updatedAt: timestamp

rooms/{code}/secrets/{uid}            // hanya pemiliknya yang bisa membaca
  { ...data rahasia milik game }

matches/{roomCode_roundNumber_gameId}
  gameId, roomCode
  playerUids: [uid, ...]
  players: { [uid]: { name } }
  kind: "versus" | "coop"
  winnerUids: [uid, ...]              // kosong jika seri
  draw: boolean
  coopScore: { matched, total } | null
  startedAt, endedAt: timestamp
```

**Pembatasan oleh Security Rules** (`firestore.rules`, diuji `npm run test:rules`):
- `users/{uid}`: hanya pemilik; field dibatasi (`displayName` 1–50 karakter, `settings.theme` `light`/`dark`, `settings.template` `ceria`/`minimalis`, `settings.sound` bool, `activeRoom` 4 karakter atau null, `clockProbe`, `createdAt` tidak berubah). `avatar` hanya berisi field `color`, `face`, `hat`, `eyes`, `neck`, `cheek`, `back`; setiap nilai berupa id pendek (huruf kecil, angka, strip, maksimal 30 karakter) atau null. Avatar di `rooms.players` mengikuti batas yang sama.
- `rooms/{code}`: kode 4 huruf besar; dibuat berstatus `lobby` oleh host sendiri. Anggota room boleh mengubah isi room, tetapi tidak boleh memasukkan orang lain, host baru harus anggota, `code`/`createdAt` tetap, dan `roundCounter` tidak boleh turun. Pemain baru hanya boleh menambah dirinya sendiri saat `lobby`. Isi `round` dan `scores` tetap dipercaya dari anggota (tanpa server).
- `rooms/{code}` (lanjutan): hanya field yang dipakai aplikasi (`code`, `hostUid`, `status`, `gameId`, `settings`, `players`, `playerOrder`, `round`, `roundCounter`, `scores`, `reactions`, `createdAt`, `updatedAt`); `status` hanya `lobby`/`playing`/`closed`; nama pemain 1–50 karakter; dibuat dengan `roundCounter` 0; `playerOrder` tidak boleh berisi uid ganda. Room hanya boleh dibaca per kode, daftar semua room tidak boleh diambil. Kode room `closed` boleh diambil ulang sebagai room bersih, tetapi `roundCounter` dilanjutkan agar ID catatan pertandingan tidak bentrok dengan room lama.
- `rooms/{code}/secrets/{uid}`: hanya pemilik yang membaca dan menghapus; menulis hanya selama ia anggota room.
- `friendCodes/{kode}`: dibaca per kode oleh pengguna yang masuk, tidak bisa didaftar; hanya pemiliknya yang membuat/memperbarui (uid tetap), isi `uid`/`name`/`avatar` saja.
- `profiles/{uid}`: dibaca pemilik dan teman (pertemanan `accepted`); ditulis pemilik saja, field dibatasi, `lastSeen` sama dengan waktu server, `friendCode` harus menunjuk ke kode milik sendiri.
- `friendships/{id}`: ID = dua uid terurut; dibaca dan didaftar hanya oleh kedua pihak; dibuat berstatus `pending` atas nama sendiri tanpa undangan; diterima hanya oleh pihak yang diminta; undangan hanya atas nama sendiri ke kode room 4 huruf dengan waktu server, atau dihapus; dihapus oleh salah satu pihak.
- `matches/{matchId}`: ID `{kode}_{ronde}_{game}` dengan kode 4 huruf besar dan `gameId` huruf kecil/angka/strip; pembuat dan peserta harus anggota room; pemenang termasuk peserta; nomor ronde tidak melebihi `roundCounter`; `endedAt` sama dengan waktu server; tidak bisa diubah atau dihapus. Hasil yang dilaporkan tetap dipercaya dari klien.


Reaksi disimpan dengan menimpa `reactions.{uid}`. Klien menampilkan animasi setiap kali nilai `at` berubah, sehingga data tidak menumpuk.

---

## 11. Rencana pengembangan

Urutan fase. Detail tugas dan statusnya ada di `docs/PROGRESS.md`.

1. **Fase 0 — Persiapan:** proyek Vite, Git, proyek Firebase, emulator.
2. **Fase 1 — Fondasi:** login Google, shell (Beranda, Detail, Pengaturan, gelap/terang), sistem room (buat, gabung, lobby, keluar, putus koneksi, masuk kembali), mesin giliran dan timer, registry game, pop-up giliran, reaksi dan stiker. Tiga game pertama (Tic-Tac-Toe, Empat Sejajar, Suit) dipindahkan dari prototipe sebagai bukti bahwa kontrak modul game berjalan.
3. **Fase 2 — Riwayat:** pencatatan `matches` dan Laman Riwayat.
4. **Fase 3 — Game baru**, dengan urutan: Tebak Angka → Kartu Memori → Urutan Angka → Hangman Duel → Would You Rather → Seberapa Kenal Aku → Tebak Kapal.
5. **Fase 4 — Rilis:** Security Rules final, uji dengan preview channel bersama teman, deploy ke Firebase Hosting.
6. **Fase 5 — Lanjutan (selesai):** template Minimalis Modern, sistem avatar dan Beranda karakter, login Email + kata sandi, ilustrasi Mochi di laman Login.
7. **Fase 6 — Pengembangan:** semua perbaikan dan fitur baru berikutnya, antara lain Main sendiri (3.10, tiga tahap) dan game untuk 2–5 pemain (prioritas sedang-rendah). Notifikasi push dan pembersihan room lama otomatis dibatalkan.

---

## 12. Keputusan bawaan yang diambil

Hal-hal berikut tidak dibahas secara eksplisit dan diputuskan dengan pilihan yang wajar. Pemilik proyek boleh mengubahnya; jika diubah, perbarui bagian terkait di dokumen ini.

- Semua pemain di room (bukan hanya host) boleh mengganti game dan menekan Mulai.
- Masa tunggu putus koneksi 2 menit sebelum ronde dibatalkan.
- Room kedaluwarsa setelah 24 jam tidak aktif.
- Hangman memakai balon sebagai nyawa agar sesuai suasana ceria.
- Mode tampilan bawaan: terang. Suara notifikasi bawaan: nyala.
- Would You Rather tidak dihitung ke menang/kalah/seri.
- Kapal di Tebak Kapal tidak boleh bersentuhan.
- Semua aksesoris avatar terbuka sejak awal; avatar bawaan ditentukan dari uid.

---

## 13. Log perubahan spesifikasi

| Tanggal | Perubahan |
|---|---|
| 2026-12-12 | Versi 1.0 disusun dari sesi perencanaan. |
| 2026-12-12 | Tambah 6.5 (pemberitahuan kehadiran pemain) dan 6.6 (animasi pengungkapan hasil) atas permintaan pemilik, dikerjakan di awal Fase 3. |
| 2026-12-12 | Bagian 7.2: statistik dibatasi 200 pertandingan terbaru. |
| 2026-12-12 | Tambah `roundCounter` (room) dan `clockProbe` (users) serta penjelasan penyamaan jam server di 5.8. |
| 2026-12-13 | Template Minimalis Modern dibuat (Fase 5): bagian 3 (Pengaturan), 4 (Tampilan), dan 10 (`settings.template`, aturan) diperbarui. |
| 2026-12-13 | Versi 1.1: sistem avatar (4.4), Beranda karakter, Pilih game, dan Ubah avatar (3.2–3.4, nomor 3.x lain bergeser), animasi avatar hasil (6.7), `avatar` di `users` dan `rooms.players` (10), prioritas Fase 5 (11). Responsif menjadi 4.5. |
| 2026-12-13 | Versi 1.2: login Email + kata sandi (Masuk, Daftar, Lupa kata sandi) di samping Google atas permintaan pemilik (bagian 1, 2, 3.1). Tidak ada perubahan struktur data. |
| 2026-12-13 | Versi 1.3: Main sendiri tahap 1 (3.10) untuk Kartu Memori dan Urutan Angka, tombol di Detail game (3.5), Rekor di Riwayat (7.2), `users.soloRecords` dan aturannya (10). Notifikasi push dibatalkan. |
| 2026-12-13 | Versi 1.4: Main sendiri tahap 2, lawan komputer untuk Suit, Tic-Tac-Toe, dan Empat Sejajar (3.10); bentuk catatan lawan komputer di `users.soloRecords` (10). Riwayat menamai bagiannya "Main Sendiri". |
| 2026-12-13 | Versi 1.5: game pertama untuk 2–5 pemain, Siapa Paling Mungkin (8.11), beserta bank pernyataan. Judul bagian 8 dan tabel nuansa (4.3) diperbarui. |
| 2026-12-13 | Versi 1.6: game 2–5 pemain Lelang Bintang (8.12), dari dokumen ide `docs/spesifikasi_7_ide_game_baru_meja_main_main.md`. |
| 2026-12-13 | Versi 1.7: game 2–5 pemain Tebak Urutan (8.13) beserta bank tema. Lelang Bintang menampilkan hasil babak terakhir di bawah papan akhir. |
| 2026-12-13 | Versi 1.8: game kerja sama 2–5 pemain Skala Rasa (8.14) beserta bank kutub. |
| 2026-12-13 | Versi 1.9: game 2–5 pemain Jejak Warna (8.15). |
| 2026-12-13 | Versi 2.0: lobby dulu: **Buat Room** tanpa game dari Beranda (3.2, 5.1), lobby dengan panggung avatar, colek, tanda siap, usul game, dan pilihan game + pengaturan oleh semua pemain (3.7); `rooms.gameId` boleh null, `players.ready`/`players.suggest`, reaksi `poke` (10). Aturan Firestore tidak berubah. |
| 2026-12-13 | Versi 2.1: Teman (3.11): kode teman, tambah dari room, daftar teman dengan avatar dan status online, undangan ke room; menu Teman dan kotak undangan di Beranda (3.2); koleksi `friendCodes`, `profiles`, `friendships` dan aturannya (10). |
