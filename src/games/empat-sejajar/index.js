import * as logic from "./logic.js";
import * as view from "./view.js";
import { getBotAction } from "./bot.js";
import "./style.css";

export default {
  id: "empat-sejajar",
  name: "Empat Sejajar",
  icon: "🔴",
  description: "Jatuhkan koin ke rak biru dan susun empat sejajar lebih dulu.",
  howToPlay: [
    "Pilih satu dari 7 kolom untuk menjatuhkan koinmu ke posisi paling bawah.",
    "Susun 4 koin warnamu sejajar mendatar, menurun, atau miring.",
    "Jika seluruh 42 slot penuh tanpa pemenang, ronde berakhir seri."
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
  // Main sendiri (SPEC 3.10): lawan komputer dengan dua tingkat.
  solo: { mode: "bot", levels: [{ value: "mudah", label: "Mudah" }, { value: "sulit", label: "Sulit" }] },
  getBotAction,
  revealMs: 1800, // empat koin penentu berkedip, lihat docs/SPEC.md 6.6
  ...logic,
  ...view
};
