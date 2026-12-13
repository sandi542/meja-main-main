# Spesifikasi 7 Ide Game Baru — Meja Main Main

Dokumen ini berisi detail perancangan **7 ide game baru (2–5 pemain)** untuk aplikasi web **Meja Main Main**, disusun dari yang paling ringan hingga yang memerlukan pertimbangan tambahan. Seluruh ide telah disesuaikan dengan batasan tanpa server (Firebase paket gratis), layar HP 360 px, durasi 3–10 menit, serta mekanik bergiliran atau pilih serentak.

---

## 1. Lelang Bintang (`lelang-bintang`)

1. **Nama & ID:** Lelang Bintang (`lelang-bintang`)
2. **Deskripsi kartu menu:** Atur strategi 15 koinmu untuk menawar bintang secara tertutup—hati-hati, tawaran seri hangus!
3. **Cara bermain:**
   - Setiap pemain memulai ronde dengan modal **15 koin** untuk 5 babak lelang.
   - Setiap babak, muncul 1 kartu hadiah bernilai 1 sampai 5 bintang.
   - Semua pemain menawar sejumlah koin secara diam-diam (boleh menawar 0 koin untuk menabung).
   - Penawar tertinggi tunggal memenangkan bintang dan membayar koinnya; jika ada dua atau lebih penawar tertinggi yang sama, tidak ada yang mendapat bintang dan koin mereka tetap hangus.
4. **Pemain:** 2–5 pemain; jenis **versus**.
5. **Alur satu ronde:** Tampilkan kartu hadiah → semua pemain pilih jumlah koin (commit) → buka semua tawaran (reveal) → potong koin & berikan bintang → lanjut babak berikutnya hingga babak 5 → hitung pemenang.
6. **Rahasia:** **Commit-reveal.** Jumlah koin yang ditawar tiap pemain dirahasiakan hingga semua pemain mengunci tawaran.
7. **Keadaan game (sketsa data):**
   `{ seed, round, prizes: [5 angka], coins: { uid: angka }, stars: { uid: angka }, commits: { uid: hash }, reveals: { uid: angka }, phase: "bid" | "reveal" | "done" }`
8. **Aksi pemain:**
   - `commitBid(hash)`: sah jika `phase === "bid"` dan pemain belum commit.
   - `revealBid(amount, salt)`: sah jika semua pemain sudah commit, `0 <= amount <= coins[uid]`, dan cocok dengan `hash`.
9. **Menang, seri, dan skor:** Pemain dengan jumlah `stars` terbanyak setelah 5 babak menang. Jika `stars` sama, pemenang adalah yang memiliki sisa `coins` lebih banyak; jika masih sama, hasilnya **seri**.
10. **Timer:** Opsional (20 detik per babak). Jika waktu habis, sistem otomatis menawar 0 koin.
11. **Bank konten:** Tidak perlu.
12. **Mode Main sendiri:** Mungkin. Pemain melawan 1–3 Bot Mochi yang menawar proporsional terhadap nilai bintang ditambah sedikit variasi acak.
13. **Nuansa visual & animasi pengungkapan hasil:** Nuansa **panggung lelang malam bertabur bintang** dengan palu lelang kartun dan kartu hadiah berkilau. Animasi pengungkapan hasil (CSS): kartu tawaran tiap pemain membalik serentak (flip 3D), lalu palu lelang mengetuk 1 kali dan bintang terbang ke avatar pemenang selama 2 detik.
14. **Perkiraan kerumitan:** **Rendah.** Tidak ada papan 2D dan tidak butuh bank konten; kontrol cukup berupa tombol `-`, `+`, dan angka cepat (0, 1, 3, 5) yang nyaman disentuh di layar 360 px.
15. **Risiko & mitigasi:**
    - *Pemain kehabisan koin di babak awal sehingga pasif:* Batasi tawaran maksimal per babak menjadi 8 koin atau berikan bonus +1 koin jika menawar 0 di babak sebelumnya agar semua pemain tetap punya pilihan sampai akhir.
    - *Tawaran tidak sah (melebihi sisa koin):* Validasi di tahap reveal; jika terdeteksi manipulasi, tawaran otomatis dianggap 0.

---

## 2. Peta Harta Mochi (`peta-harta`)

1. **Nama & ID:** Peta Harta Mochi (`peta-harta`)
2. **Deskripsi kartu menu:** Pilih petak harta karun secara diam-diam—jangan sampai tabrakan dengan temanmu!
3. **Cara bermain:**
   - Di atas peta pulau 4×4 (atau 3×3 untuk 2 pemain) terdapat petak koin bernilai 1–5 dan 2 petak lumpur (-2 poin).
   - Setiap babak, semua pemain memilih 1 petak yang belum dibuka secara bersamaan dan rahasia.
   - Setelah semua mengunci, pilihan dibuka: jika hanya 1 pemain memilih petak itu, ia mendapat seluruh poinnya.
   - Jika 2 pemain atau lebih memilih petak yang sama, mereka bertabrakan dan poin dibagi rata (dibulatkan ke bawah); jika petak lumpur, semua yang memilih terkena -2 poin.
   - Permainan berlangsung 6 babak (5 babak untuk 2 pemain).
4. **Pemain:** 2–5 pemain; jenis **versus**.
5. **Alur satu ronde:** Tampilkan peta → semua pemain pilih petak (commit) → buka semua pilihan bersamaan (reveal) → hitung poin & tandai petak sudah terbuka → lanjut babak berikutnya hingga babak terakhir → selesai.
6. **Rahasia:** **Commit-reveal.** Pilihan petak tiap pemain dirahasiakan sampai semua pemain mengunci pilihannya.
7. **Keadaan game (sketsa data):**
   `{ seed, round, boardSize, board: [array datar { type, value, opened }], commits: { uid: hash }, reveals: { uid: indexPetak }, scores: { uid: angka }, phase: "choose" | "reveal" | "done" }`
8. **Aksi pemain:**
   - `commitTile(hash)`: sah jika `phase === "choose"` dan pemain belum mengirim commit di babak ini.
   - `revealTile(indexPetak, salt)`: sah jika semua pemain sudah commit, `indexPetak` belum terbuka, dan cocok dengan `hash`.
9. **Menang, seri, dan skor:** Total poin terbesar setelah semua babak selesai menang. Jika skor tertinggi sama, pemenang ditentukan dari jumlah petak yang berhasil dimenangkan sendirian (tanpa tabrakan); jika masih sama, dinyatakan **seri**.
10. **Timer:** Opsional (25 detik per babak). Jika waktu habis, perangkat pemain otomatis memilih 1 petak acak yang belum terbuka.
11. **Bank konten:** Tidak perlu.
12. **Mode Main sendiri:** Mungkin. Pemain bertanding melawan 1–3 Bot Mochi yang memilih petak berdasarkan bobot nilai (bot serakah mengejar peti besar, bot aman memilih peti kecil).
13. **Nuansa visual & animasi pengungkapan hasil:** Nuansa **peta bajak laut kartun pastel** di atas kertas perkamen biru laut. Animasi pengungkapan hasil (CSS): avatar Mochi para pemain meluncur ke petak pilihan masing-masing, lalu peti bergetar dan terbuka memunculkan angka poin selama 2 detik.
14. **Perkiraan kerumitan:** **Rendah.** Papan 4×4 disimpan sebagai array datar 16 elemen, tombol petak berukuran ~72×72 px di layar 360 px, dan pola commit-reveal sangat ringkas.
15. **Risiko & mitigasi:**
    - *Kurang tegang saat 2 pemain:* Perkecil papan aktif menjadi 3×3 (9 petak) dan main 5 babak agar peluang tabrakan dan adu psikologi tetap tinggi.
    - *Curang melihat pilihan lawan:* Terapkan hash sederhana (`petak + salt`) pada tahap commit sebelum membuka nilai asli di tahap reveal.

---

## 3. Skala Rasa (`skala-rasa`)

1. **Nama & ID:** Skala Rasa (`skala-rasa`)
2. **Deskripsi kartu menu:** Tebak seberapa ekstrem petunjuk temanmu di antara dua kutub berlawanan!
3. **Cara bermain:**
   - Setiap babak, 1 pemain menjadi **Penunjuk** dan sisanya menjadi **Penebak**.
   - Layar menampilkan dua kutub berlawanan (misalnya *Dingin ↔ Panas*), dan hanya Penunjuk yang melihat angka target rahasia antara 1 sampai 10.
   - Penunjuk mengetik 1 kata atau frasa singkat sebagai petunjuk posisi angka tersebut (misalnya `"Es teh manis"` untuk angka 3).
   - Para Penebak berdiskusi (lewat video call) lalu memilih angka 1–10 di bilah skala; semakin dekat ke target, semakin besar poin tim.
   - Main 5 babak dengan peran Penunjuk bergiliran untuk mengumpulkan skor kerja sama tertinggi.
4. **Pemain:** 2–5 pemain; jenis **kerja sama (coop)**. Sangat cocok untuk pasangan LDR (2 pemain) maupun grup teman.
5. **Alur satu ronde:** Tentukan Penunjuk & pasang kutub → Penunjuk lihat target & kirim petunjuk → Penebak pilih angka → Penunjuk ungkap target & hitung poin tim → lanjut babak berikutnya hingga babak 5 → tampilkan peringkat skor tim.
6. **Rahasia:** **Penjawab.** Angka target (1–10) disimpan secara lokal di perangkat Penunjuk; perangkat Penunjuk otomatis memvalidasi tebakan dan mengirim hasil skor ke Firestore setelah Penebak mengunci pilihan.
7. **Keadaan game (sketsa data):**
   `{ round, guideUid, promptId, clueText, guesses: { uid: angka }, revealedTarget, teamScore, phase: "clue" | "guess" | "reveal" | "done" }`
8. **Aksi pemain:**
   - `submitClue(text)`: sah jika `uid === guideUid`, `phase === "clue"`, teks tidak kosong (maks. 40 karakter), dan tidak mengandung angka.
   - `submitGuess(angka)`: sah jika `uid !== guideUid`, `phase === "guess"`, dan angka 1–10.
   - `publishResult(target, earnedPoints)`: dikirim otomatis oleh perangkat `guideUid` saat semua Penebak sudah mengunci.
9. **Menang, seri, dan skor:** Skor kerja sama (maksimal 15 poin dari 5 babak). Untuk setiap babak, diambil rata-rata bulat dari tebakan para Penebak: tepat sasaran = +3 poin, selisih 1 = +2 poin, selisih 2 = +1 poin, selisih $\ge 3$ = 0 poin. Akhir ronde memberi predikat tim (0–5: *Masih Pemanasan*, 6–10: *Mulai Sehati*, 11–15: *Telepati Mochi*).
10. **Timer:** Tidak perlu, karena diskusi santai lewat video call justru menjadi daya tarik utama.
11. **Bank konten:** **Perlu** (minimal 30 entri pasangan kutub di file JSON). Contoh 3 entri:
    - `{ "id": "sr-01", "left": "Makanan Ringan", "right": "Makanan Berat" }`
    - `{ "id": "sr-02", "left": "Bikin Ngantuk", "right": "Bikin Deg-degan" }`
    - `{ "id": "sr-03", "left": "Murah Meriah", "right": "Sultan Banget" }`
12. **Mode Main sendiri:** Tidak ideal untuk solo murni, karena inti permainan adalah membaca cara berpikir manusia lain. Bisa dibuat mode latihan menebak jawaban preset dari bank contoh.
13. **Nuansa visual & animasi pengungkapan hasil:** Nuansa **studio radio retro ceria** dengan bilah frekuensi warna-warni dari kiri ke kanan. Animasi pengungkapan hasil (CSS): jarum indikator target meluncur cepat di sepanjang bilah skala dan memancarkan efek gelombang saat berhenti di angka rahasia selama 2 detik.
14. **Perkiraan kerumitan:** **Sedang.** Membutuhkan bank konten JSON dan alur peran bergiliran (Penunjuk vs Penebak), namun tata letak 1 bilah skala + 1 kotak teks sangat rapi di layar 360 px.
15. **Risiko & mitigasi:**
    - *Penunjuk memberi angka langsung di petunjuk:* Tambahkan validasi sederhana agar teks petunjuk tidak boleh mengandung angka (0–9).
    - *Penunjuk terputus saat fase guess:* Mengikuti aturan jeda 2 menit aplikasi; jika lewat 2 menit ronde dibatalkan dengan aman.

---

## 4. Tebak Urutan (`tebak-urutan`)

1. **Nama & ID:** Tebak Urutan (`tebak-urutan`)
2. **Deskripsi kartu menu:** Urutkan 4 hal dari yang paling kamu suka, lalu lihat siapa temanmu yang paling paham seleramu!
3. **Cara bermain:**
   - Setiap babak, 1 pemain menjadi **Bintang Tamu** dan sisanya menjadi **Penebak**.
   - Layar menampilkan 1 tema dengan 4 pilihan (misalnya *Makanan Malam: Bakso, Sate, Martabak, Seblak*).
   - Bintang Tamu diam-diam mengurutkan 4 pilihan tersebut dari favorit #1 sampai #4.
   - Para Penebak menyusun urutan yang mereka kira adalah versi Bintang Tamu, lalu semua hasil dibuka bersamaan.
   - Setiap posisi yang cocok persis bernilai +1 poin (bonus +1 poin jika keempatnya tepat semua). Main 1 giliran per pemain (untuk 2 pemain: 2 giliran per pemain).
4. **Pemain:** 2–5 pemain; jenis **versus**. Sangat kuat untuk pasangan LDR maupun sahabat.
5. **Alur satu ronde:** Tentukan Bintang Tamu & tema → Bintang Tamu kunci urutan asli (lokal/commit) → Penebak kirim tebakan urutan → buka urutan asli & hitung poin kecocokan → pindah peran Bintang Tamu → selesai & umumkan pemenang.
6. **Rahasia:** **Penjawab.** Urutan asli disimpan di perangkat Bintang Tamu (atau commit-reveal), lalu dibuka otomatis begitu semua Penebak selesai mengunci tebakannya.
7. **Keadaan game (sketsa data):**
   `{ round, guestUid, topicId, guestReady, guesses: { uid: [4 index] }, revealedOrder: [4 index], scores: { uid: angka }, phase: "rank" | "guess" | "reveal" | "done" }`
8. **Aksi pemain:**
   - `lockOrder(hash)`: sah jika `uid === guestUid` dan `phase === "rank"`.
   - `submitGuess(orderArray)`: sah jika `uid !== guestUid`, `phase === "guess"`, dan `orderArray` berisi permutasi valid `[0, 1, 2, 3]`.
   - `revealOrder(orderArray, salt)`: dikirim otomatis oleh perangkat `guestUid` saat semua Penebak sudah mengirim tebakan.
9. **Menang, seri, dan skor:** Pemain dengan total poin kecocokan tertinggi menang. Jika skor tertinggi sama, hasilnya **seri**.
10. **Timer:** Opsional (35 detik untuk menyusun urutan). Jika waktu habis, urutan saat ini di layar otomatis terkunci.
11. **Bank konten:** **Perlu** (minimal 30 entri tema berisi 4 item di file JSON). Contoh 3 entri:
    - `{ "id": "tu-01", "title": "Jajanan Malam Favorit", "items": ["Martabak Manis", "Sate Ayam", "Bakso", "Nasi Goreng"] }`
    - `{ "id": "tu-02", "title": "Liburan Impian", "items": ["Pantai Tropis", "Gunung Sejuk", "Keliling Kota", "Staycation di Rumah"] }`
    - `{ "id": "tu-03", "title": "Minuman Penyelamat Siang", "items": ["Es Teh Manis", "Es Kopi Susu", "Jus Alpukat", "Boba Brown Sugar"] }`
12. **Mode Main sendiri:** Tidak disarankan, karena inti permainan adalah mengenal preferensi teman atau pasangan.
13. **Nuansa visual & animasi pengungkapan hasil:** Nuansa **panggung acara bincang-bincang (talkshow) pastel** dengan kartu peringkat bernomor #1–#4. Animasi pengungkapan hasil (CSS): kartu peringkat #4 sampai #1 milik Bintang Tamu membalik satu per satu dari bawah ke atas, memunculkan centang hijau berdenting di tebakan yang cocok selama 2,5 detik.
14. **Perkiraan kerumitan:** **Rendah–Sedang.** UI cukup memakai 4 tombol kartu yang bisa diketuk berurutan (1, 2, 3, 4) atau tombol panah naik/turun (lebih ramah HP 360 px daripada drag-and-drop).
15. **Risiko & mitigasi:**
    - *Bintang Tamu tidak mendapat poin saat gilirannya:* Karena setiap pemain mendapat jumlah giliran menjadi Bintang Tamu yang sama persis, perolehan poin tetap adil untuk semua pemain.
    - *Drag-and-drop sulit di layar kecil:* Gunakan mekanik ketuk untuk menukar posisi atau tombol panah atas/bawah berukuran minimal 44×44 px.

---

## 5. Kategori Unik (`kategori-unik`)

1. **Nama & ID:** Kategori Unik (`kategori-unik`)
2. **Deskripsi kartu menu:** Cari kata yang sesuai huruf dan kategori—jawaban yang tidak kembar dengan temanmu dapat poin ganda!
3. **Cara bermain:**
   - Setiap babak, muncul 1 huruf acak (misalnya **M**) dan 1 kategori (misalnya *Makanan* atau *Benda di Kamar*).
   - Semua pemain diam-diam mengetik 1 kata Bahasa Indonesia yang diawali huruf tersebut lalu mengunci jawaban.
   - Setelah semua mengunci, seluruh jawaban dibuka bersamaan.
   - Jawaban yang **unik** (tidak sama dengan pemain lain) mendapat **+2 poin**, sedangkan jawaban yang **kembar** hanya mendapat **+1 poin**. Pemain juga bisa menekan tombol **Ragu?** jika ada jawaban yang dianggap tidak masuk kategori (gugur jika mayoritas setuju).
   - Permainan berlangsung 5 babak.
4. **Pemain:** 2–5 pemain (paling seru untuk **3–5 pemain**, tetap bisa dimainkan 2 pemain sebagai adu kreativitas); jenis **versus**.
5. **Alur satu ronde:** Tampilkan huruf & kategori → semua pemain ketik jawaban (commit) → buka semua jawaban (reveal) → fase verifikasi singkat (opsional) & hitung poin → lanjut babak berikutnya hingga babak 5 → selesai.
6. **Rahasia:** **Commit-reveal.** Jawaban kata tiap pemain dirahasiakan sampai semua pemain menekan tombol Kunci.
7. **Keadaan game (sketsa data):**
   `{ seed, round, letter, categoryId, commits: { uid: hash }, reveals: { uid: teks }, flags: { targetUid: [voterUid] }, scores: { uid: angka }, phase: "answer" | "review" | "done" }`
8. **Aksi pemain:**
   - `commitAnswer(hash)`: sah jika `phase === "answer"` dan pemain belum commit.
   - `revealAnswer(text, salt)`: sah jika semua pemain sudah commit dan cocok dengan `hash`.
   - `flagAnswer(targetUid)` / `confirmRound()`: sah saat `phase === "review"`.
9. **Menang, seri, dan skor:** Pemain dengan total `scores` tertinggi setelah 5 babak menang. Jika skor tertinggi sama, pemenang adalah yang paling banyak menghasilkan jawaban unik; jika masih sama, dinyatakan **seri**.
10. **Timer:** Opsional (30 detik per babak). Jika waktu habis, teks yang sudah diketik otomatis dikirim (jika kosong, dapat 0 poin).
11. **Bank konten:** **Perlu** (minimal 30 entri kategori di file JSON). Contoh 3 entri:
    - `{ "id": "ku-01", "category": "Makanan atau Jajanan" }`
    - `{ "id": "ku-02", "category": "Benda di Dalam Tas" }`
    - `{ "id": "ku-03", "category": "Nama Kota atau Negara" }`
12. **Mode Main sendiri:** Tidak ideal untuk mekanik kembar/unik, kecuali mode latihan mengetik 5 kata berbeda dalam 1 kategori sebelum waktu habis.
13. **Nuansa visual & animasi pengungkapan hasil:** Nuansa **buku catatan sekolah warna pastel** dengan kartu huruf bergaya stempel. Animasi pengungkapan hasil (CSS): semua kartu jawaban muncul serentak; kartu yang kembar saling bergeser mendekat dengan label "Kembar! +1", sementara kartu unik membesar dengan bintang berkilau "+2" selama 2 detik.
14. **Perkiraan kerumitan:** **Sedang.** Membutuhkan bank konten JSON, normalisasi teks sederhana (huruf kecil, hapus spasi berlebih), serta validasi awalan huruf otomatis di client.
15. **Risiko & mitigasi:**
    - *Pemain menulis kata ngawur (misalnya "Mmmmm"):* Sediakan fase `review` singkat (5–10 detik atau sampai semua klik Lanjut) dengan tombol **Tolak** di tiap jawaban agar teman bisa menggugurkan jawaban ngawur secara demokratis.
    - *Huruf sulit seperti Q, X, Z:* Batasi daftar huruf acak hanya ke huruf ramah Bahasa Indonesia (`A, B, C, D, G, H, I, J, K, L, M, N, P, R, S, T`).

---

## 6. Jejak Warna (`jejak-warna`)

1. **Nama & ID:** Jejak Warna (`jejak-warna`)
2. **Deskripsi kartu menu:** Perluas wilayah Mochi di papan 5×5 dan bentuk barisan 3 petak untuk bonus poin!
3. **Cara bermain:**
   - Papan 5×5 berisi 25 petak dengan nilai poin 1, 2, atau 3 yang diacak dari seed.
   - Pemain bergiliran menempatkan stiker warna Mochi miliknya di 1 petak kosong untuk langsung mengambil poin petak tersebut.
   - Setelah stiker pertama, stiker berikutnya harus diletakkan bersebelahan (atas, bawah, kiri, kanan) dengan stiker milik sendiri; jika terkepung, boleh melompat ke petak kosong mana saja dengan penalti -1 poin.
   - Setiap kali membentuk 3 stiker milik sendiri sejajar (mendatar atau tegak), pemain mendapat bonus +3 poin.
   - Ronde selesai setelah setiap pemain meletakkan 5 stiker (8 stiker untuk mode 2 pemain) atau papan penuh.
4. **Pemain:** 2–5 pemain; jenis **versus**.
5. **Alur satu ronde:** Giliran pemain aktif → pilih petak kosong sah → hitung poin petak & cek bonus garis 3 → pindah giliran → selesai saat semua pemain kehabisan langkah → umumkan pemenang.
6. **Rahasia:** Tidak ada. Semua langkah dan nilai petak terbuka di papan.
7. **Keadaan game (sketsa data):**
   `{ seed, turnIndex, movesLeft: { uid: angka }, boardValues: [25 angka], boardOwners: [25 uid/null], scores: { uid: angka }, phase: "play" | "reveal" | "done" }`
8. **Aksi pemain:**
   - `placeTile(index)`: sah jika `uid` adalah pemain pada `turnIndex`, `boardOwners[index] === null`, dan petak bersebelahan dengan milik sendiri (atau tidak ada petak kosong bersebelahan sehingga mode lompat aktif).
9. **Menang, seri, dan skor:** Pemain dengan total `scores` tertinggi menang. Jika skor tertinggi sama, hasilnya **seri**.
10. **Timer:** Opsional (25 detik per giliran). Jika waktu habis, sistem otomatis menempatkan stiker di petak sah dengan nilai tertinggi.
11. **Bank konten:** Tidak perlu.
12. **Mode Main sendiri:** Mungkin. Pemain melawan 1–3 Bot Mochi yang mencari petak sah dengan kombinasi poin + peluang membentuk garis 3 tertinggi.
13. **Nuansa visual & animasi pengungkapan hasil:** Nuansa **taman ubin keramik warna-warni** yang cerah dan bersih. Animasi pengungkapan hasil (CSS): semua petak milik pemenang menyala bergelombang berurutan seperti lampu taman selama 2 detik sebelum piala muncul.
14. **Perkiraan kerumitan:** **Sedang.** Membutuhkan logika pengecekan ketetanggaan (adjacency) dan deteksi garis 3 di array datar 25 elemen, namun tetap ringan dan ukuran tiap petak di layar 360 px mencapai ~60×60 px.
15. **Risiko & mitigasi:**
    - *Papan terasa terlalu longgar saat 2 pemain:* Untuk 2 pemain, tiap pemain mendapat 8 langkah (total 16 petak terisi) agar perebutan ruang tetap ketat.
    - *Pemain lupa petak mana yang sah:* Sorot petak yang sah dengan bingkai berkedip halus agar pemain tidak perlu menebak aturan.

---

## 7. Menara Beban (`menara-beban`) — *Kandidat dengan Pertimbangan*

> **Catatan Kelayakan Aplikasi:** Secara teknis, *Menara Beban* **100% bisa dipakai di aplikasi sekarang** (tanpa server, data JSON sangat kecil, murni commit-reveal, muat di layar 360 px). Hal yang perlu dipertimbangkan hanyalah *keseimbangan seru untuk 2 pemain*: jika hanya 2 orang, menara lebih cepat tertebak sehingga paling seru dimainkan 3–5 orang.

1. **Nama & ID:** Menara Beban (`menara-beban`)
2. **Deskripsi kartu menu:** Tumpuk balok ke menara bersama untuk panen poin, tapi mundurlah sebelum menaranya roboh!
3. **Cara bermain:**
   - Setiap ronde, muncul 1 menara dengan **batas beban acak** yang hanya diketahui kisarannya (misalnya antara 12–18 untuk 2 pemain, atau 18–26 untuk 3–5 pemain).
   - Setiap giliran, semua pemain yang masih bertahan diam-diam memilih menaruh balok **+1, +2, +3**, atau memilih **Mundur Aman**.
   - Pemain yang memilih Mundur Aman langsung menyimpan seluruh poin yang sudah dikumpulkannya di ronde itu.
   - Jika total semua balok belum melewati batas beban, pemain yang bertahan mendapat poin sesuai angka baloknya dan lanjut ke giliran berikutnya; jika melewati batas, menara roboh dan semua yang belum mundur hangus poinnya di ronde itu.
   - Permainan berlangsung 3 menara (3 babak).
4. **Pemain:** 2–5 pemain (paling seru untuk **3–5 pemain**); jenis **versus**.
5. **Alur satu ronde:** Mulai menara baru → semua pemain aktif pilih balok/mundur (commit) → buka pilihan & jumlahkan beban (reveal) → cek roboh atau lanjut → ulangi sampai semua mundur atau menara roboh → lanjut menara berikutnya hingga 3 menara → selesai.
6. **Rahasia:** **Commit-reveal.** Pilihan balok (+1/+2/+3) atau Mundur dirahasiakan sampai semua pemain aktif mengunci pilihan. Batas beban pasti dihitung deterministik dari seed (tersembunyi di UI, hanya kisarannya yang ditampilkan).
7. **Keadaan game (sketsa data):**
   `{ seed, towerIndex, currentLoad, minLimit, maxLimit, activeUids: [uid], roundPoints: { uid: angka }, totalScores: { uid: angka }, commits: { uid: hash }, reveals: { uid: "0"|"1"|"2"|"3" }, phase: "choose" | "reveal" | "done" }`
8. **Aksi pemain:**
   - `commitAction(hash)`: sah jika `uid` ada di `activeUids` dan `phase === "choose"`.
   - `revealAction(val, salt)`: sah jika semua `activeUids` sudah commit, `val` adalah `0` (mundur) atau `1|2|3`, dan cocok dengan `hash`.
9. **Menang, seri, dan skor:** Total `totalScores` tertinggi setelah 3 menara selesai menang. Jika skor tertinggi sama, hasilnya **seri**.
10. **Timer:** Opsional (20 detik per giliran). Jika waktu habis, pemain otomatis memilih **Mundur Aman** (`0`).
11. **Bank konten:** Tidak perlu.
12. **Mode Main sendiri:** Mungkin. Pemain melawan 1–3 Bot Mochi yang memiliki ambang batas mundur berbeda-beda.
13. **Nuansa visual & animasi pengungkapan hasil:** Nuansa **bengkel balok kayu kartun** dengan menara yang makin tinggi dan mulai miring saat mendekati batas beban. Animasi pengungkapan hasil (CSS): balok-balok baru jatuh menumpuk ke atas menara; jika aman menara bergoyang ringan, jika roboh balok berhamburan jatuh ke bawah selama 2 detik.
14. **Perkiraan kerumitan:** **Rendah.** Tidak butuh bank konten dan tidak ada papan 2D; hanya 4 tombol besar (`Mundur`, `+1`, `+2`, `+3`) dan visual menara bertumpuk.
15. **Risiko & mitigasi:**
    - *Pemain usil mengintip batas beban dari seed:* Karena sifat aplikasi adalah main santai bersama teman/pasangan dan seed diacak tiap menara, risiko ini minimal; bisa diperkuat dengan memakai hash dari gabungan pilihan ronde sebelumnya sebagai pengubah batas beban.
    - *Kurang seru jika 2 pemain sama-sama terlalu main aman:* Berikan bonus +2 poin bagi pemain terakhir yang masih bertahan jika menara belum roboh.

---

## Tabel Ringkas Semua Ide

| No | Nama Game | Pemain | Jenis | Rahasia | Bank Konten | Kerumitan |
| :-: | :--- | :-: | :--- | :--- | :-: | :--- |
| 1 | **Lelang Bintang** (`lelang-bintang`) | 2–5 | Versus | Commit-reveal | Tidak | Rendah |
| 2 | **Peta Harta Mochi** (`peta-harta`) | 2–5 | Versus | Commit-reveal | Tidak | Rendah |
| 3 | **Skala Rasa** (`skala-rasa`) | 2–5 | Kerja sama | Penjawab | Ya (30+) | Sedang |
| 4 | **Tebak Urutan** (`tebak-urutan`) | 2–5 | Versus | Penjawab | Ya (30+) | Rendah–Sedang |
| 5 | **Kategori Unik** (`kategori-unik`) | 2–5 (terbaik 3–5) | Versus | Commit-reveal | Ya (30+) | Sedang |
| 6 | **Jejak Warna** (`jejak-warna`) | 2–5 | Versus | Tidak ada | Tidak | Sedang |
| 7 | **Menara Beban** (`menara-beban`) | 2–5 (terbaik 3–5) | Versus | Commit-reveal | Tidak | Rendah |

---

## Rekomendasi 2 Ide Terbaik untuk Dibuat Lebih Dulu

1. **Peta Harta Mochi (`peta-harta`)** — Kerumitannya rendah, tidak membutuhkan bank konten JSON, visual peta 4×4 (3×3 untuk 2 pemain) langsung terlihat menarik di layar HP, dan mekanik commit-reveal-nya bisa dijadikan fondasi pola yang langsung dipakai ulang untuk *Lelang Bintang* dan *Menara Beban*.
2. **Skala Rasa (`skala-rasa`)** — Membawa variasi **kerja sama (coop)** yang sangat kuat untuk target utama aplikasi (pasangan LDR dan teman yang sedang video call). Meski butuh 30+ entri JSON, isi kontennya sangat mudah dibuat dan dijamin menghasilkan obrolan paling seru.