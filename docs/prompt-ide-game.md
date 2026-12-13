# Prompt: cari ide game baru 2–5 pemain untuk Meja Main Main

Salin seluruh isi di bawah garis ke agent AI yang diminta mencari ide. Hasilnya bawa kembali ke Claude atau Antigravity untuk dibangun.

---

Kamu adalah perancang game. Tugasmu: usulkan **6 ide game baru** untuk aplikasi web **Meja Main Main**, lalu urutkan dari yang paling layak dibuat. Jangan menulis kode. Ikuti semua batasan di bawah. Ide yang melanggar batasan tidak bisa dipakai.

## Tentang aplikasinya

- Aplikasi web kumpulan permainan kecil untuk **teman dan pasangan, termasuk pasangan LDR (jarak jauh)**. Pemain membuat **room** dengan kode 4 huruf, teman bergabung dari HP atau laptop masing-masing, lalu bermain bersama secara online. Tidak ada obrolan suara di aplikasi; biasanya pemain sambil video call di aplikasi lain.
- Semua teks dalam **Bahasa Indonesia**. Suasana: ceria, kartun, ramah semua umur. Tidak ada judi, taruhan uang, kekerasan, atau konten dewasa.
- Setiap pemain punya avatar kartun bernama **Mochi**. Di akhir setiap ronde, avatar pemenang tampil dengan animasi (memegang piala, menari, dll.).
- Riwayat mencatat menang/kalah/seri per game dan rekor melawan setiap teman.

## Game yang sudah ada (jangan diusulkan lagi, termasuk variasinya)

Untuk 2 pemain: Tic-Tac-Toe, Empat Sejajar (connect four), Suit (batu-gunting-kertas), Tebak Angka (1–100, lebih tinggi/rendah), Tebak Kapal (mirip battleship mini 6×6), Hangman Duel (tebak kata, nyawa berupa balon), Kartu Memori (cari pasangan), Urutan Angka (buka kartu 1..N berurutan), Seberapa Kenal Aku (tebak jawaban pasangan), Would You Rather (pilih dilema, lihat kecocokan).
Untuk 2–5 pemain: Siapa Paling Mungkin (semua memilih satu pemain untuk sebuah pernyataan; poin jika memilih suara terbanyak).

Ide yang sudah pernah ditawarkan tapi belum dipilih (boleh diusulkan ulang jika menurutmu kuat): Angka Unik Terkecil (semua memilih 1–10 diam-diam, angka terkecil yang unik menang), Dadu Untung (lempar dadu kumpulkan poin, angka 1 menghanguskan poin giliran), Ular Tangga.

## Batasan teknis (wajib)

1. **Tanpa server.** Aplikasi hanya memakai Firebase paket gratis: login, database Firestore, dan hosting. Tidak ada kode yang berjalan di server. Semua aturan game dijalankan di perangkat pemain.
2. **Bergiliran atau memilih serentak, bukan adu cepat.** Setiap gerakan disimpan ke database lalu dikirim ke pemain lain (jeda sekitar 0,3–1 detik). Jangan usulkan game yang butuh refleks, gerak real-time, atau "siapa paling cepat menekan".
3. **Rahasia hanya dengan dua pola ini:**
   - *Pilihan serentak (commit-reveal):* semua pemain memilih diam-diam, lalu pilihan dibuka bersamaan setelah semua mengunci.
   - *Penjawab:* satu pemain menyimpan rahasia (misalnya angka atau kata), pemain lain bertanya atau menebak, dan perangkat pemilik rahasia menjawab otomatis.
   Tidak ada "kartu tangan" tersembunyi yang dibagikan dari tumpukan bersama tanpa penjawab, karena tanpa server data bersama bisa diintip.
4. **Keacakan dari seed yang sama untuk semua pemain** (misalnya mengocok soal atau dadu). Boleh, asalkan tidak masalah jika pemain usil secara teknis bisa menebak hasil acakannya.
5. **Data permainan sederhana:** keadaan game harus bisa ditulis sebagai data JSON kecil (angka, teks, daftar, objek). Papan 2D disimpan sebagai daftar datar. Satu ronde jangan menyimpan ratusan langkah besar.
6. **Konten tambahan** (soal, kata, pernyataan) disimpan sebagai daftar di file JSON dan harus bisa ditambah tanpa mengubah kode. Sebutkan jika ide butuh bank konten dan berapa banyak (minimal 30 entri).
7. **Pemain bisa terputus.** Jika satu pemain terputus, permainan dijeda; jika lebih dari 2 menit, ronde dibatalkan. Ide tidak boleh bergantung pada satu pemain yang harus online terus tanpa jeda di luar alur normal.

## Batasan tampilan dan pengalaman

- Harus nyaman di **layar HP lebar 360 px**. Papan dan tombol aksi muat dalam satu layar tanpa menggulir. Target sentuh minimal 44×44 px.
- Satu ronde selesai dalam **3–10 menit**. Aturan bisa dijelaskan dalam **3–5 poin pendek**.
- Jumlah pemain **2–5**, dan game harus tetap masuk akal untuk 2 pemain maupun 5 pemain. Jika paling seru untuk 3+ orang, sebutkan.
- Setiap game punya **nuansa visual sendiri** (misalnya "panggung kuis malam", "meja piknik", "papan radar").
- Setiap game punya **animasi pengungkapan hasil** singkat (1–3 detik, hanya CSS) sebelum pemenang diumumkan. Jelaskan animasinya dalam satu kalimat.
- Hasil berupa salah satu: pemenang (boleh lebih dari satu), seri, atau skor kerja sama (game kooperatif tanpa pemenang).
- **Harus orisinal.** Jangan menyalin game bermerek atau aplikasi tertentu (nama, karakter, gambar, atau aturan khasnya). Mekanik umum seperti tebak kata, voting, atau kumpul poin boleh.

## Format jawaban untuk setiap ide

1. **Nama** (Bahasa Indonesia) dan **ID** huruf kecil dengan tanda hubung, misalnya ``angka-unik``.
2. **Satu kalimat** deskripsi untuk kartu menu.
3. **Cara bermain:** 3–5 poin.
4. **Pemain:** jumlah minimal–maksimal; jenis **versus** atau **kerja sama (coop)**.
5. **Alur satu ronde:** tahap demi tahap (misalnya pilih → buka → hitung poin → lanjut).
6. **Rahasia:** tidak ada / commit-reveal / penjawab, dan apa yang dirahasiakan.
7. **Keadaan game (sketsa data):** field utama, misalnya ``{ round, scores: { uid: angka }, phase: "choose" | "reveal" | "done" }``.
8. **Aksi pemain:** daftar aksi beserta syarat sahnya.
9. **Menang, seri, dan skor:** aturan pasti, termasuk kasus seimbang.
10. **Timer:** perlu, opsional, atau tidak; jika ada, apa yang terjadi saat waktu habis.
11. **Bank konten:** perlu atau tidak; jika perlu, contoh 3 entri.
12. **Mode Main sendiri** (lawan komputer atau kejar rekor): mungkin atau tidak, dan bagaimana caranya.
13. **Nuansa visual** dan **animasi pengungkapan hasil**.
14. **Perkiraan kerumitan:** rendah, sedang, atau tinggi, beserta alasannya.
15. **Risiko:** apa yang bisa membuatnya membosankan atau rawan dicurangi, dan cara mengatasinya.

Akhiri dengan **tabel ringkas** semua ide (nama, pemain, jenis, rahasia, kerumitan) dan rekomendasi **2 ide terbaik** untuk dibuat lebih dulu beserta alasannya.
