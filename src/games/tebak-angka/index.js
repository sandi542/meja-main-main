import * as logic from "./logic.js";
import * as view from "./view.js";
import { getBotAction } from "./bot.js";
import "./style.css";

export default {
  id: "tebak-angka",
  name: "Tebak Angka",
  icon: "🔢",
  description: "Tebak angka rahasia lawan dari 1 sampai 100.",
  howToPlay: [
    "Setiap pemain memilih satu angka rahasia 1–100 lalu menguncinya.",
    "Bergantian, tebak angka lawan. Lawan menjawab “Lebih tinggi” atau “Lebih rendah”.",
    "Papan 1–100 mencoret angka yang sudah tidak mungkin.",
    "Pemain pertama yang menebak tepat menang."
  ],
  minPlayers: 2,
  maxPlayers: 2,
  kind: "versus",
  usesSecrets: true,
  settings: [
    {
      key: "turnSeconds",
      label: "Waktu per giliran",
      type: "select",
      options: [0, 15, 30, 60],
      default: 30
    }
  ],
  // Main sendiri (SPEC 3.10): lawan komputer dengan dua tingkat.
  solo: { mode: "bot", levels: [{ value: "mudah", label: "Mudah" }, { value: "sulit", label: "Sulit" }] },
  getBotAction,
  revealMs: 2000, // angka rahasia terbuka, lihat docs/SPEC.md 6.6
  ...logic,
  ...view
};
