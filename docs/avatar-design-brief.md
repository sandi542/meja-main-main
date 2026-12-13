# Brief Desain Karakter Avatar "Mochi" — Meja Main Main

Dokumen ini untuk agent desain yang ditugaskan menggambar karakter avatar dan aksesorisnya. Bacalah seluruhnya sebelum mulai. Gambar yang kamu buat akan langsung dipasang ke aplikasi oleh kode yang sudah ada, jadi **kontrak teknis di bagian 4 wajib diikuti persis**. Kalau ada bagian yang tidak bisa diikuti, tulis alasannya di laporan akhir, jangan diam-diam diubah.

Bahasa laporan dan label untuk pemilik proyek: **Bahasa Indonesia sederhana**. Pemilik proyek bukan programmer.

---

## 1. Tentang aplikasinya

Meja Main Main adalah aplikasi web game ringan (Tic-Tac-Toe, Suit, Tebak Angka, dan lain-lain) untuk dua teman yang bermain online sambil video call, di HP maupun laptop. Gaya tampilannya **"Ceria"**: kartun, warna cerah, sudut membulat, garis tepi tebal gelap, terasa seperti game kasual di HP.

Setiap pemain akan punya **satu avatar karakter** yang bisa diatur warna dan aksesorisnya. Avatar tampil di:
- **Beranda karakter**: laman utama, avatar besar (160–240px).
- **Ubah avatar**: layar penyunting dengan pratinjau besar.
- **Lobby room dan bilah pemain saat bermain**: kecil, 32–96px.
- **Animasi hasil ronde**: adegan singkat setelah ronde selesai, misalnya pemenang mengangkat piala sementara yang kalah bertepuk tangan, pemenang menyemangati yang kalah, atau tos saat seri.

Tujuan avatar: membuat permainan terasa lebih hangat, personal, dan sportif. **Yang kalah tidak pernah diejek**; suasananya saling menyemangati.

## 2. Konsep karakter

- **Nama:** Mochi.
- **Bentuk:** makhluk bulat lembut seperti kue mochi atau tetesan jeli, sedikit lebih lebar di bawah. Lengan pendek bulat (seperti "nub") di kiri-kanan, dua kaki kecil di bawah. Tidak ada leher; wajah berada di setengah atas badan.
- **Sifat:** ceria, ramah, sedikit kikuk, polos. Netral gender. Cocok untuk semua umur.
- **Gaya gambar:**
  - garis tepi tebal gelap (lihat warna `--avatar-outline`), sudut bulat, warna datar
  - boleh satu bidang bayangan datar (shade) dan satu kilau kecil
  - tanpa gradasi, tanpa tekstur, tanpa bayangan kabur
- **Hindari:** kesan menyeramkan, senjata, simbol agama atau politik, merek dagang, dan karakter berhak cipta (jangan mirip Pokémon, Kirby, Molang, Pusheen, dan sejenisnya). Karakter harus orisinal.

## 3. Daftar yang perlu digambar

Jumlah adalah target awal. Lebih sedikit boleh asal minimal terpenuhi; tulis di laporan.

| Bagian | Folder | Minimal | Contoh ide |
|---|---|---|---|
| Badan dasar | `base/` | 1 (`mochi.svg`) | badan + lengan + kaki |
| Ekspresi pilihan | `faces/` | 5 | `senang`, `senyum-lebar`, `kedip`, `kalem`, `jahil` |
| Ekspresi sistem | `faces/` | 3 (wajib persis) | `menang` (gembira, mata ^ ^), `semangat` (senyum menyemangati, alis terangkat lembut), `seri` (nyengir) |
| Topi | `hat/` | 5 | `mahkota`, `topi-pesta`, `baret`, `topi-bambu`, `bando-kelinci` |
| Kacamata | `eyes/` | 3 | `bulat`, `hitam-keren`, `bintang` |
| Leher | `neck/` | 3 | `syal`, `dasi-kupu`, `kalung-bunga` |
| Pipi | `cheek/` | 3 | `merona`, `bintik`, `plester-hati` |
| Punggung | `back/` | 3 | `jubah`, `sayap-kecil`, `ransel` |
| Properti animasi | `props/` | 3 (wajib persis) | `piala`, `hati`, `bintang` |
| Warna badan | (di `parts.json`) | 8 | pasangan warna dasar + bayangan |

Ide khas Indonesia (misalnya topi bambu/caping, peci, kalung bunga melati, batik pada syal) dipersilakan, asal tetap sopan dan tidak menyinggung.

## 4. Kontrak teknis (wajib)

### 4.1 Format berkas
- SVG murni, satu bagian per berkas, nama berkas = `id` (huruf kecil, angka, strip; maksimal 30 karakter).
- Semua berkas memakai **`viewBox="0 0 200 200"`** yang sama (kecuali properti, lihat 4.6) dan **tanpa** atribut `width`/`height`. Semua lapisan ditumpuk di kanvas yang sama tanpa digeser oleh kode. Gambarlah setiap aksesoris **langsung di posisinya** pada badan Mochi.
- **Dilarang:**
  - `<script>`, `<foreignObject>`, `<image>` (gambar raster), dan tautan luar (`href` ke file/URL)
  - `<text>` dan font
  - `<filter>`, `<mask>`, gradasi, `<style>` dengan selector global
  - atribut `id` (beberapa avatar tampil bersamaan di satu halaman, jadi `id` akan bentrok). Pakai `class` jika perlu menamai bagian.
- Ukuran berkas maksimal: `base/mochi.svg` 6 KB, berkas lain 3 KB. Rapikan path (dibulatkan 1 desimal) dan hapus metadata editor.
- Tebal garis tepi sekitar `5` (pada skala 200), `stroke-linejoin="round"`, `stroke-linecap="round"`.

### 4.2 Warna
Warna badan diatur pemain, jadi badan **tidak boleh** memakai warna tetap:
- Isi badan: `fill="var(--avatar-body)"`
- Bayangan badan: `fill="var(--avatar-body-shade)"`
- Garis tepi semua bagian: `stroke="var(--avatar-outline)"` (bernilai `#2c2740`). Pupil dan mulut juga memakai warna ini.

Aksesoris memakai warna tetap yang cerah. Tetap pakai `var(--avatar-outline)` untuk garis tepinya. Pastikan aksesoris tetap enak dilihat di atas kedelapan warna badan.

### 4.3 Peta kanvas (koordinat pada viewBox 200×200)

```
  y=5    ┌──────── ruang topi (boleh sampai y=5) ────────┐
  y=70   │            puncak kepala Mochi (±70)          │
  y=115  │   mata kiri (80,115)       mata kanan (120,115)│
  y=135  │   pipi kiri (70,135)  mulut (100,138)  pipi kanan (130,135)
  y=140  │ bahu kiri (52,140)                bahu kanan (148,140)
  y=158  │          area leher/dada (100,158)            │
  y=188  │                  garis tanah (kaki)           │
         └───────────────────────────────────────────────┘
         x=40 ............ badan ............ x=160
```

- **Badan:** kira-kira x 40–160, y 70–185, titik tengah (100,130). Kaki menyentuh **y=188**.
- **Wajah** (`faces/`): mata sekitar (80,115) dan (120,115), mulut sekitar (100,138). Rona pipi bawaan boleh ada di wajah.
- **Topi** (`hat/`): duduk di puncak kepala (y ±70), boleh menjulang sampai y=5, lebar maksimal x 35–165.
- **Kacamata** (`eyes/`): berpusat di (100,115), lebar maksimal 100.
- **Leher** (`neck/`): di sekitar (100,158), di atas badan, tidak menutupi mulut.
- **Pipi** (`cheek/`): di sekitar (70,135) dan (130,135).
- **Punggung** (`back/`): **di belakang** badan. Boleh melebar x 10–190; bagian yang tertutup badan tidak terlihat.

### 4.4 Lengan dan kaki (untuk animasi)
Kode akan memutar lengan untuk pose mengangkat piala, bertepuk tangan, tos, dan melambai. Di `base/mochi.svg`:
- Kelompokkan lengan kiri dalam `<g class="avatar-arm-left">` dan lengan kanan dalam `<g class="avatar-arm-right">`.
- Pangkal lengan (titik putar) **tepat** di bahu: kiri (52,140), kanan (148,140). Pangkalnya tersembunyi di balik badan, ujungnya bulat.
- Lengan selalu **di belakang** badan, jadi semua pose bergerak ke atas-samping, bukan ke depan badan. Kode memutar lengan dari pose diam (sekitar 30° di bawah garis datar) sampai sekitar 45° **di atas** garis datar (mengangkat piala, bersorak, tos, melambai). Pastikan lengan cukup panjang agar tetap terlihat di luar badan pada pose itu: ujung lengan sekitar 38–42 satuan dari bahu.
- Pose diam: lengan menggantung sedikit ke luar dan ke bawah.
- Kaki dalam `<g class="avatar-feet">`.
- Urutan dalam berkas: lengan **di belakang** badan → badan → bayangan/kilau → kaki.

### 4.5 Urutan lapisan (dari belakang ke depan)
`back` → `base` (badan, lengan, kaki) → `cheek` → `faces` → `neck` → `eyes` → `hat` → properti (dipegang di tangan, paling depan).

### 4.6 Properti animasi (`props/`)
- `viewBox="0 0 80 80"`. **Titik genggam** di (40,70): kode menempelkan titik ini ke ujung tangan kanan yang terangkat.
- `piala`: piala emas sederhana dengan pegangan. `hati`: hati merah muda. `bintang`: bintang kuning berkilau.

### 4.7 Uji keterbacaan
Periksa semua kombinasi di **32px**: siluet Mochi dan ekspresi wajah harus tetap jelas. Aksesoris kecil boleh menyatu, tapi tidak boleh membuat wajah tak terbaca.

## 5. Daftar `src/data/avatar/parts.json`

Setiap berkas yang dibuat wajib didaftarkan di sini. Label dalam Bahasa Indonesia, maksimal 20 karakter.

```json
{
  "colors": [
    { "id": "stroberi", "label": "Stroberi", "base": "#ffb3c7", "shade": "#f48fb1" }
  ],
  "faces": [
    { "id": "senang", "label": "Senang", "file": "faces/senang.svg", "selectable": true },
    { "id": "menang", "label": "Menang", "file": "faces/menang.svg", "selectable": false }
  ],
  "hat":   [ { "id": "mahkota", "label": "Mahkota", "file": "hat/mahkota.svg" } ],
  "eyes":  [ { "id": "bulat", "label": "Kacamata bulat", "file": "eyes/bulat.svg" } ],
  "neck":  [ { "id": "syal", "label": "Syal", "file": "neck/syal.svg" } ],
  "cheek": [ { "id": "merona", "label": "Merona", "file": "cheek/merona.svg" } ],
  "back":  [ { "id": "jubah", "label": "Jubah", "file": "back/jubah.svg" } ],
  "props": [ { "id": "piala", "label": "Piala", "file": "props/piala.svg" } ],
  "base":  { "file": "base/mochi.svg" }
}
```

- `colors`: 8 pasangan, `shade` sekitar 15% lebih gelap dari `base`. Warna harus kontras dengan garis tepi `#2c2740`, dan tidak ada dua warna yang terlalu mirip.
- `faces`: ekspresi sistem (`menang`, `semangat`, `seri`) memakai `"selectable": false`.
- Jalur `file` relatif terhadap `src/assets/avatar/`.

## 6. Cara bekerja

### Jika kamu bekerja langsung di repositori proyek ini
1. Baca `AGENTS.md`. Aturannya berlaku untukmu, terutama soal dua agent: tandai tugas di `docs/PROGRESS.md` sebagai `[~] (nama agent) Desain karakter avatar` sebelum mulai.
2. **Hanya** ubah atau tambah berkas di `src/assets/avatar/` dan `src/data/avatar/parts.json`. Jangan mengubah kode JavaScript, CSS, atau dokumen lain. Kalau menurutmu kode perlu berubah, tulis usulannya di laporan.
3. Mungkin sudah ada gambar sementara (placeholder) dengan nama yang sama. Boleh ditimpa, asal kontraknya tetap sama.
4. Kalau layar **Ubah avatar** sudah ada, jalankan `npm run dev` dan periksa hasilmu di sana, termasuk di lebar 390px.
5. Setelah selesai: ubah tanda menjadi `[x]`, tulis catatan di bagian Log `docs/PROGRESS.md`, lalu commit dengan pesan Bahasa Indonesia, misalnya `Tambah gambar karakter Mochi dan aksesoris avatar`. Jangan deploy.

### Jika kamu bekerja di luar repositori
Serahkan satu folder dengan struktur persis berikut, supaya pemilik proyek tinggal menyalinnya:

```
avatar/
  assets/   base/ faces/ hat/ eyes/ neck/ cheek/ back/ props/   ← berkas .svg
  parts.json
  preview.png   ← satu lembar contoh: Mochi di 8 warna + beberapa kombinasi aksesoris
```

## 7. Daftar periksa sebelum menyerahkan

- [ ] Semua berkas memakai `viewBox` yang benar dan tanpa `width`/`height`.
- [ ] Tidak ada `id`, `<script>`, `<text>`, `<image>`, gradasi, filter, mask, atau tautan luar.
- [ ] Badan memakai `var(--avatar-body)` dan `var(--avatar-body-shade)`; garis tepi memakai `var(--avatar-outline)`.
- [ ] Lengan memakai class `avatar-arm-left`/`avatar-arm-right` dengan pangkal di (52,140)/(148,140), dan tetap rapi saat diputar sampai 150°.
- [ ] Aksesoris pas di badan tanpa perlu digeser, dan tetap bagus di 8 warna badan.
- [ ] Ekspresi sistem `menang`, `semangat`, `seri` dan properti `piala`, `hati`, `bintang` tersedia.
- [ ] Ukuran berkas sesuai batas (6 KB untuk badan, 3 KB untuk lainnya).
- [ ] Terbaca di 32px.
- [ ] Semua berkas terdaftar di `parts.json` dengan label Bahasa Indonesia.
- [ ] Orisinal, tidak mirip karakter atau merek yang sudah ada.

## 8. Laporan akhir

Tulis laporan singkat dalam Bahasa Indonesia untuk pemilik proyek:
- apa saja yang dibuat (daftar per bagian),
- bagian kontrak yang tidak bisa diikuti beserta alasannya,
- ide tambahan untuk nanti (aksesoris atau ekspresi baru).
