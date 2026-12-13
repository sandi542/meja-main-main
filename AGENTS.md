# Panduan Agent — Meja Main Main

File ini dibaca oleh semua AI agent yang bekerja di proyek ini (Claude Code melalui `CLAUDE.md`, Antigravity langsung dari file ini). Ikuti aturan di sini setiap kali bekerja.

## Sebelum mulai bekerja

1. Baca `docs/SPEC.md` untuk mengetahui **apa** yang harus dibangun. Spesifikasi adalah sumber kebenaran. Jangan menambah fitur yang tidak ada di sana.
2. Baca `docs/PROGRESS.md` untuk mengetahui tugas yang sudah selesai, sedang dikerjakan, dan berikutnya.
3. Jalankan `git status`. Jika ada perubahan yang belum di-commit dan bukan milik tugasmu, berhenti dan tanyakan kepada pemilik proyek.

## Tentang pemilik proyek

Pemilik proyek masih awam dengan pemrograman dan bekerja dengan gaya vibe coding. Karena itu:
- Jelaskan dalam **Bahasa Indonesia** yang sederhana. Hindari istilah teknis tanpa penjelasan singkat.
- Jika ada langkah yang harus ia lakukan sendiri (misalnya klik di console Firebase atau login), tulis langkahnya bernomor dan jelas.
- Jangan meminta ia mengedit kode secara manual. Agent yang mengedit.
- Di akhir setiap tugas, beri tahu cara melihat hasilnya (perintah yang dijalankan dan apa yang harus dicoba di browser).

## Teknologi

- JavaScript ES modules, **tanpa** framework UI (tidak memakai React, Vue, dan sejenisnya).
- Vite untuk server lokal dan build.
- Firebase: Authentication (Google), Cloud Firestore, Hosting, Local Emulator Suite.
- Vitest untuk tes logika game.
- Firebase memakai SDK modular (`import { ... } from "firebase/firestore"`).
- **Dilarang** memakai Cloud Functions atau layanan apa pun yang membutuhkan paket berbayar (Blaze). Proyek harus berjalan di paket Spark gratis.
- Jangan menambah dependensi baru tanpa alasan kuat. Jika perlu, sebutkan namanya dan alasannya kepada pemilik proyek.

## Perintah

```bash
npm install              # pasang dependensi
npm run dev              # server lokal Vite
npm run emulators        # emulator Firebase (Auth + Firestore)
npm run dev:all          # Vite + emulator bersamaan
npm test                 # tes logika game (Vitest)
npm run build            # build produksi
npm run deploy           # build lalu firebase deploy (hanya atas perintah pemilik)
```

Saat pengembangan, aplikasi **selalu** terhubung ke emulator, bukan ke Firebase sungguhan. Koneksi ke emulator aktif otomatis saat `import.meta.env.DEV` bernilai true.

## Struktur folder

```
AGENTS.md                  aturan agent (file ini)
CLAUDE.md                  penghubung untuk Claude Code
README.md                  cara menjalankan untuk pemilik proyek
docs/SPEC.md               spesifikasi produk
docs/avatar-design-brief.md kontrak gambar avatar untuk agent desain
docs/PROGRESS.md           papan progres bersama
docs/prompt-ide-game.md    prompt untuk agent lain yang mencari ide game baru (batasan proyek)
reference/                 prototipe lama, hanya untuk dibaca
index.html
src/
  main.js                  titik masuk
  app/                     router layar, state aplikasi, utilitas umum
  firebase/                init, auth, rooms, rounds, secrets, matches, presence, clock, friends
  screens/                 login, home, game-detail, join, room, history, settings, solo (Main sendiri), friends
  components/              turn-popup, reactions, sticker-panel, turn-timer, confirm-dialog,
                           presence-toast, reveal-gate, confetti, avatar, result-scene
    result-scenes/         adegan avatar hasil: satu adegan = <id>.js + <id>.css, didaftarkan di index.js
  assets/avatar/           gambar SVG avatar per bagian (kontrak: docs/avatar-design-brief.md)
  games/
    index.js               registry: daftar semua game
    _template/             contoh kosong untuk game baru
    <game-id>/
      index.js             metadata + ekspor modul
      logic.js             aturan game (fungsi murni, tanpa DOM, tanpa Firebase)
      logic.test.js        tes untuk logic.js
      bot.js, bot.test.js  (opsional) lawan komputer untuk Main sendiri
      view.js              tampilan game
      style.css            gaya game, semua selector diawali .game-<game-id>
      assets/              gambar khusus game ini
  styles/
    base.css               reset dan aturan umum
    home.css, room.css, overlays.css, responsive.css, history.css,
    presence-toast.css, confetti.css   gaya per bagian (diimpor di src/main.js)
    shell-light.css        token warna shell mode terang
    shell-dark.css         token warna shell mode gelap
    templates/ceria.css    token template Ceria
    templates/minimalis.css token template Minimalis Modern (termasuk warna terang/gelapnya)
  data/
    stickers.json          daftar stiker
    quick-messages.json    daftar pesan cepat
    questions/kenal-aku.json
    questions/would-you-rather.json
    questions/siapa-paling-mungkin.json
    questions/tebak-urutan.json
    questions/skala-rasa.json
    avatar/parts.json      daftar warna, ekspresi, aksesoris, dan properti avatar (+ parts.test.js pemeriksa kontrak gambar)
public/
  stickers/                file gambar stiker
firestore.rules
firestore.indexes.json
firebase.json
```

## Kontrak modul game (wajib)

Setiap game adalah satu folder di `src/games/<game-id>/` yang mengekspor objek dengan bentuk berikut dari `index.js`:

```js
export default {
  id: "tebak-angka",               // sama dengan nama folder
  name: "Tebak Angka",
  icon: "🔢",                       // emoji untuk kartu menu
  description: "Tebak angka rahasia lawan dari 1 sampai 100.",
  howToPlay: ["...", "..."],       // 3–5 poin untuk layar Detail game
  minPlayers: 2,
  maxPlayers: 2,
  kind: "versus",                  // "versus" atau "coop"
  usesSecrets: true,               // punya data di rooms/{code}/secrets/{uid}
  settings: [                      // pengaturan yang tampil di layar Detail game
    { key: "turnSeconds", label: "Waktu per giliran", type: "select",
      options: [0, 10, 15, 30, 60], default: 30 }
  ],

  // ---- logika (dari logic.js, fungsi murni) ----
  createInitialState({ playerUids, settings, seed }) { /* return state */ },
  validateAction(state, action, uid) { /* return { ok: true } atau { ok: false, reason } */ },
  applyAction(state, action, uid) { /* return state baru, jangan ubah state lama */ },
  getTurn(state) { /* return uid yang sedang jalan, atau null jika serentak */ },
  getResult(state) { /* return null jika belum selesai, atau { winnerUids, draw, coopScore? } */ },
  onTimeout(state) { /* return state baru saat waktu giliran habis */ },
  revealMs: 2000,                  // lama animasi pengungkapan hasil (1000–3000), lihat SPEC 6.6

  turnLabel?(state, me, players) { /* teks banner saat getTurn null, atau null untuk teks bawaan */ },
  isWaiting?(state) { /* true jika sedang menunggu jawaban lawan: batas waktu giliran tidak berjalan */ },

  // ---- hanya untuk game dengan mode Main sendiri (docs/SPEC.md 3.10) ----
  // Mode rekor: kejar skor tersedikit.
  solo?: { settings: ["size"], unit: "langkah" },   // pengaturan yang berlaku saat sendiri + satuan skor
  getSoloScore?(state) { /* skor akhir main sendiri (angka bulat, makin kecil makin baik), dari logic.js */ },
  // Lawan komputer: solo = { mode: "bot", levels?: [{ value: "mudah", label: "Mudah" }, ...] }
  getBotAction?(state, botUid, { level, seed, secret }) { /* { action, secret? } atau null; dari bot.js */ },

  // ---- hanya untuk game dengan rahasia ----
  createSecret?(settings, input) { /* data rahasia awal milik pemain */ },
  respond?(state, mySecret, myUid) { /* return action jawaban, atau null jika tidak perlu menjawab */ },

  // ---- tampilan (dari view.js) ----
  mount(container, ctx) { /* gambar pertama kali */ },
  update(ctx) { /* gambar ulang saat state berubah */ },
  unmount() { /* bersihkan event listener dan timer */ }
};
```

`ctx` berisi: `state`, `me` (uid), `players`, `mySecret`, `settings`, `dispatch(action)`, `saveSecret(data)`, `isMyTurn`, `revealing`, `skipReveal()`.

Mode Main sendiri menjalankan logika yang sama di perangkat (tanpa room) dengan `playerUids` berisi satu pemain, jadi `logic.js` harus tetap benar untuk satu pemain. Pengaturan selain `solo.settings` memakai bawaan dan `turnSeconds` selalu 0. Lawan komputer memakai `playerUids` berisi pemain dan `komputer` (urutannya bergantian tiap ronde). `getBotAction` ditulis di `<game-id>/bot.js` (murni, keacakan dari `seed`, wajib punya `bot.test.js`), tidak boleh membaca rahasia pemain; untuk game berahasia ia mengembalikan `secret` miliknya sendiri yang nanti dibuka lewat `respond`.

`ctx.revealing` bernilai `true` selama animasi pengungkapan hasil (`docs/SPEC.md` bagian 6.6). Selama itu `view.js` memutar animasinya dan **belum** boleh menampilkan siapa yang menang. Saat animasi selesai atau dilewati, `update(ctx)` dipanggil lagi dengan `revealing: false`. Animasi memakai CSS (tanpa pustaka) dan menghormati `prefers-reduced-motion`.

### Aturan modul game

- `logic.js` harus **murni**: tidak boleh mengakses DOM, Firebase, `Date.now()`, atau `Math.random()`. Keacakan memakai `seed` yang diberikan dan generator acak dari `src/app/rng.js`. Ini membuat logika bisa dites dan hasilnya sama di semua perangkat.
- State game harus berupa JSON biasa (tanpa class, Map, Set, atau fungsi) karena disimpan ke Firestore. Hindari array bersarang (array di dalam array); Firestore tidak mendukungnya. Papan 2D disimpan sebagai array datar.
- Modul game **tidak boleh** memanggil Firebase langsung. Semua perubahan lewat `ctx.dispatch(action)` dan `ctx.saveSecret(data)`. Sistem room yang menyimpan ke Firestore dengan transaksi.
- Modul game tidak boleh mengimpor dari folder game lain.
- `style.css` hanya boleh memakai selector yang diawali `.game-<game-id>` agar tidak mengganggu game lain.
- Setiap `logic.js` wajib punya `logic.test.js` yang menguji minimal: keadaan awal, gerakan sah, gerakan tidak sah, kondisi menang, kondisi seri (jika ada), dan timeout (jika ada).

### Cara menambah game baru

1. Salin `src/games/_template/` menjadi `src/games/<game-id>/`.
2. Isi `index.js`, `logic.js`, `logic.test.js`, `view.js`, `style.css` sesuai spesifikasi game di `docs/SPEC.md` bagian 8.
3. Tambahkan satu baris impor di `src/games/index.js`.
4. Jalankan `npm test`.
5. Coba di browser dengan dua jendela (satu jendela biasa dan satu jendela penyamaran) yang terhubung ke emulator.

Sistem room, menu, dan riwayat **tidak boleh** diubah untuk menambah game. Jika sebuah game membutuhkan perubahan di sistem inti, jelaskan dulu kepada pemilik proyek sebelum mengerjakannya.

## Sistem room dan Firestore

- Semua gerakan pemain disimpan dengan `runTransaction`: baca state terbaru, jalankan `validateAction`, lalu tulis hasil `applyAction`. Ini mencegah dua gerakan bertabrakan.
- Waktu memakai `serverTimestamp()`, bukan jam perangkat.
- Pencatatan hasil ke `matches` memakai ID tetap `{roomCode}_{roundNumber}_{gameId}` dengan `setDoc`, sehingga aman jika ditulis dua kali.
- Dengarkan perubahan dengan `onSnapshot` sekali per dokumen, dan hentikan langganan (`unsubscribe`) saat meninggalkan layar.
- Informasi rahasia hanya disimpan di `rooms/{code}/secrets/{uid}`. Jangan pernah menulis data rahasia ke dokumen room. Ikuti pola di `docs/SPEC.md` bagian 9.
- Setiap perubahan struktur data harus diikuti pembaruan `firestore.rules` dan `docs/SPEC.md` bagian 10.

## Stiker, pesan cepat, dan bank soal

Konten ini harus bisa ditambah **tanpa mengubah kode**:
- Stiker: taruh file di `public/stickers/`, lalu tambahkan entri di `src/data/stickers.json`:
  `{ "id": "ketawa", "file": "ketawa.svg", "label": "Ketawa" }`
- Pesan cepat: tambahkan teks di `src/data/quick-messages.json`.
- Soal Seberapa Kenal Aku: tambahkan entri di `src/data/questions/kenal-aku.json`:
  `{ "id": "k031", "text": "Makanan favoritku?", "options": ["Nasi goreng", "Bakso", "Sate", "Mie ayam"] }`
- Soal Would You Rather: tambahkan entri di `src/data/questions/would-you-rather.json`:
  `{ "id": "w031", "a": "Bisa terbang", "b": "Bisa menghilang" }`
- Pernyataan Siapa Paling Mungkin: tambahkan entri di `src/data/questions/siapa-paling-mungkin.json` (teks melanjutkan kalimat "Siapa yang paling mungkin…"):
  `{ "id": "p036", "text": "lupa mematikan kompor?" }`
- Tema Tebak Urutan: tambahkan entri di `src/data/questions/tebak-urutan.json` (tepat 4 hal yang berbeda):
  `{ "id": "tu33", "title": "Warna favorit", "items": ["Merah", "Biru", "Hijau", "Kuning"] }`
- Kutub Skala Rasa: tambahkan entri di `src/data/questions/skala-rasa.json`:
  `{ "id": "sr33", "left": "Pendiam", "right": "Cerewet" }`

- Aksesoris, ekspresi, dan warna avatar: taruh SVG di `src/assets/avatar/<bagian>/<id>.svg` sesuai kontrak di `docs/avatar-design-brief.md`, lalu tambahkan entri di `src/data/avatar/parts.json`:
  `{ "id": "topi-koki", "label": "Topi koki", "file": "hat/topi-koki.svg" }`

ID harus unik. Jika pemilik proyek meminta menambah stiker, soal, atau aksesoris avatar, cukup lakukan langkah di atas. Menambah **bagian** avatar baru (misalnya sepatu) atau **adegan animasi hasil** baru memang perlu kode: satu adegan = satu berkas `src/components/result-scenes/<id>.js` (beserta `<id>.css`-nya) yang didaftarkan dengan satu baris di `src/components/result-scenes/index.js` (SPEC 6.7).

## Gaya dan template

- Warna, radius, bayangan, dan font ditulis sebagai CSS custom property (token), bukan nilai langsung di komponen.
- Template dipilih lewat atribut `data-template` di elemen `<html>` (`ceria` atau `minimalis`; daftarnya di `SHELL_TEMPLATES`, `src/app/state.js`). Shell gelap/terang lewat atribut `data-theme` (`light` atau `dark`).
- Gelap/terang **hanya** memengaruhi layar shell. Layar bermain memakai palet milik game di `style.css` game tersebut.
- Gaya Ceria: kartun, warna cerah, sudut membulat besar, tombol tebal dengan efek tekan, font yang ramah dan bulat (misalnya dari Google Fonts).
- Gaya Minimalis Modern: warna solid, sudut kecil, garis tipis, tombol datar tanpa efek tekan, latar polos, font sistem. Komponen baru cukup memakai token; jangan menulis gaya khusus template di luar `src/styles/templates/`.
- Semua layar harus nyaman dari lebar 360px sampai laptop. Target sentuh minimal 44×44px. Papan permainan dan tombol aksi harus muat dalam satu layar HP tanpa menggulir.
- Semua teks yang terlihat pengguna dalam Bahasa Indonesia.
- Hormati `prefers-reduced-motion`: matikan animasi yang tidak perlu.

## Gaya kode

- Nama variabel, fungsi, dan file dalam bahasa Inggris. Teks antarmuka dalam Bahasa Indonesia.
- Fungsi kecil dan jelas. Satu file sebaiknya di bawah 300 baris; pecah jika lebih.
- Komentar hanya untuk menjelaskan alasan yang tidak terlihat dari kode.
- Data dari pengguna lain (nama, isi kata, dll.) selalu dimasukkan ke halaman dengan `textContent`, bukan `innerHTML`, untuk mencegah kode berbahaya.
- Jangan memakai `alert`, `confirm`, atau `prompt`. Pakai komponen `confirm-dialog` di dalam halaman.

## Git

- Satu tugas selesai = satu commit dengan pesan berbahasa Indonesia yang jelas, misalnya `Tambah game Tebak Angka beserta tes`.
- Jangan commit file rahasia (`.env`, kunci API pribadi, `firebase-debug.log`). Pastikan semuanya ada di `.gitignore`.
- Konfigurasi web Firebase (`apiKey` dan sejenisnya) boleh berada di kode karena memang bersifat publik; keamanan dijaga oleh Security Rules.
- Jangan menjalankan perintah yang membuang perubahan (`git reset --hard`, `git checkout -- .`, `git clean`) tanpa izin pemilik proyek.
- Jangan menjalankan `npm run deploy` atau `firebase deploy` kecuali pemilik proyek memintanya secara langsung.

## Bekerja dengan dua agent (Claude dan Antigravity)

Pemilik proyek memakai dua agent di VS Code. Agar tidak saling menimpa:
- **Satu tugas hanya dikerjakan satu agent.** Sebelum mulai, tandai tugas di `docs/PROGRESS.md` sebagai sedang dikerjakan beserta nama agent, misalnya `[~] (Claude) Tambah game Tebak Angka`.
- Jangan mengedit file yang sedang dikerjakan agent lain menurut `docs/PROGRESS.md`.
- Jangan menjalankan dua agent pada waktu yang sama di folder yang sama, kecuali satu hanya membaca (misalnya meninjau kode).
- Setelah selesai: ubah tanda menjadi `[x]`, tulis catatan singkat di bagian Log (apa yang dibuat, file utama yang berubah, hal yang perlu diketahui agent berikutnya), lalu commit.
- Jika menemukan bug di pekerjaan agent lain, catat di bagian **Masalah terbuka** di `docs/PROGRESS.md`, jangan langsung menulis ulang pekerjaannya kecuali diminta.

## Selesai berarti

Sebuah tugas baru dianggap selesai jika:
1. `npm test` lulus.
2. `npm run build` berhasil tanpa error.
3. Fitur sudah dicoba di browser terhubung ke emulator, termasuk dengan dua pemain (dua jendela) jika berkaitan dengan permainan.
4. Tampilan dicek di lebar HP (sekitar 390px) dan laptop.
5. `docs/PROGRESS.md` diperbarui dan perubahan di-commit.
6. Pemilik proyek diberi tahu cara mencobanya.
