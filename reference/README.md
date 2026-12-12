# Prototipe lama

`prototype-meja-main.html` adalah prototipe pertama yang dibuat sebagai halaman artifact di Claude. Isinya tiga game (Tic-Tac-Toe, Empat Sejajar, Suit) dalam satu file.

Gunakan hanya sebagai **rujukan logika** saat memindahkan ketiga game itu ke modul baru. Jangan menyalin strukturnya:
- Prototipe memakai `window.claude.use("db")`, yang hanya ada di dalam Claude. Proyek ini memakai Firebase.
- Prototipe memakai slot pemain tetap `p1`/`p2`, sedangkan proyek ini memakai daftar pemain dinamis.
- Pilihan Suit di prototipe tidak rahasia. Proyek ini memakai pola commit-reveal (`docs/SPEC.md` bagian 9.3).
