// Template modul game baru — salin folder ini menjadi src/games/<game-id>/
import * as logic from "./logic.js";
import * as view from "./view.js";
import "./style.css";

export default {
  id: "template",
  name: "Contoh Game",
  icon: "🎮",
  description: "Deskripsi singkat satu kalimat tentang game ini.",
  howToPlay: [
    "Langkah 1 cara bermain.",
    "Langkah 2 cara bermain.",
    "Langkah 3 kondisi menang."
  ],
  minPlayers: 2,
  maxPlayers: 2,
  kind: "versus",
  usesSecrets: false,
  settings: [
    {
      key: "turnSeconds",
      label: "Waktu per giliran",
      type: "select",
      options: [0, 10, 15, 30, 60],
      default: 0
    }
  ],
  revealMs: 2000, // lama animasi pengungkapan hasil (1000–3000), lihat docs/SPEC.md 6.6
  ...logic,
  ...view
};
