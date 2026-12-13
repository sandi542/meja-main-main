import * as logic from "./logic.js";
import * as view from "./view.js";
import { getBotAction } from "./bot.js";
import "./style.css";

export default {
  id: "hangman-duel",
  name: "Hangman Duel",
  icon: "🎈",
  description: "Saling buat kata rahasia, lalu tebak huruf sebelum balon habis meletus!",
  howToPlay: [
    "Dua babak: di babak pertama pemain 1 membuat kata, pemain 2 menebak. Babak kedua bertukar.",
    "Pembuat kata mengetik kata rahasia (huruf A–Z, 3–12 huruf) dan petunjuk kategori boleh diisi.",
    "Penebak memilih satu huruf per langkah. Huruf benar terbuka, huruf salah meletuskan satu balon.",
    "Yang berhasil menebak menang. Jika keduanya berhasil, yang lebih sedikit salah menang."
  ],
  minPlayers: 2,
  maxPlayers: 2,
  kind: "versus",
  usesSecrets: true,
  settings: [
    { key: "lives", label: "Jumlah balon (nyawa)", type: "select", options: [4, 5, 6, 7, 8].map((n) => ({ value: n, label: `${n} balon` })), default: 6 },
    { key: "turnSeconds", label: "Waktu per tebakan", type: "select", options: [0, 15, 30, 60], default: 0 }
  ],
  // Main sendiri (SPEC 3.10): lawan komputer dengan pengaturan jumlah balon dan dua tingkat.
  solo: {
    mode: "bot",
    settings: ["lives"],
    levels: [{ value: "mudah", label: "Mudah" }, { value: "sulit", label: "Sulit" }]
  },
  getBotAction,
  revealMs: 2600, // kata terungkap huruf demi huruf, lihat docs/SPEC.md 6.6
  ...logic,
  ...view
};
