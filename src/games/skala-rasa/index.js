import * as logic from "./logic.js";
import * as view from "./view.js";
import "./style.css";

export default {
  id: "skala-rasa",
  name: "Skala Rasa",
  icon: "🎚️",
  description: "Tebak bersama seberapa ekstrem petunjuk temanmu di antara dua kutub berlawanan!",
  howToPlay: [
    "Setiap babak satu pemain menjadi Penunjuk. Muncul dua kutub berlawanan, misalnya Dingin ↔ Panas.",
    "Hanya Penunjuk yang melihat angka target rahasia 1–10, lalu memberi petunjuk singkat tanpa angka.",
    "Penebak berdiskusi (misalnya lewat video call), lalu masing-masing memilih angka.",
    "Rata-rata tebakan dibandingkan dengan target: tepat +3, selisih 1 +2, selisih 2 +1. Kumpulkan skor tim sebanyak-banyaknya dari 5 babak."
  ],
  minPlayers: 2,
  maxPlayers: 5,
  kind: "coop",
  usesSecrets: true,
  settings: [],
  revealMs: 2400, // baris babak muncul satu per satu sebelum skor tim, lihat docs/SPEC.md 6.6
  ...logic,
  ...view
};
