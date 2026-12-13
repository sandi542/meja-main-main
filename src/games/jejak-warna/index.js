import * as logic from "./logic.js";
import * as view from "./view.js";
import "./style.css";

export default {
  id: "jejak-warna",
  name: "Jejak Warna",
  icon: "🟩",
  description: "Perluas jejak warnamu di papan 5×5 dan bentuk barisan 3 stiker untuk bonus poin!",
  howToPlay: [
    "Papan 5×5 berisi petak bernilai 1, 2, atau 3 poin (ditandai titik).",
    "Bergiliran menempel stiker di petak kosong untuk mengambil poinnya. Stiker pertama bebas, berikutnya harus bersebelahan (atas, bawah, kiri, kanan) dengan stikermu.",
    "Jika terkepung, boleh lompat ke petak kosong mana saja dengan penalti −1.",
    "Setiap garis 3 stikermu yang sejajar mendatar atau tegak memberi bonus +3 (4 sejajar = 2 garis).",
    "Masing-masing 5 stiker (berdua: 8 stiker). Poin tertinggi menang."
  ],
  minPlayers: 2,
  maxPlayers: 5,
  kind: "versus",
  usesSecrets: false,
  settings: [
    {
      key: "turnSeconds",
      label: "Waktu per giliran",
      type: "select",
      options: [0, 15, 25, 30, 60],
      default: 0
    }
  ],
  revealMs: 2400, // petak pemenang menyala bergelombang, lihat docs/SPEC.md 6.6
  ...logic,
  ...view
};
