import * as logic from "./logic.js";
import * as view from "./view.js";
import { getBotAction } from "./bot.js";
import "./style.css";

export default {
  id: "tic-tac-toe",
  name: "Tic-Tac-Toe",
  icon: "❌",
  description: "Susun tiga simbol sejajar di kertas krayon sebelum lawanmu.",
  howToPlay: [
    "Pemain bergantian menaruh simbol X dan O di papan 3×3.",
    "Buat tiga simbol sejajar mendatar, menurun, atau miring untuk menang.",
    "Jika seluruh kotak penuh tanpa pemenang, ronde berakhir seri."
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
  revealMs: 1800, // garis kemenangan berkedip, lihat docs/SPEC.md 6.6
  ...logic,
  ...view
};
