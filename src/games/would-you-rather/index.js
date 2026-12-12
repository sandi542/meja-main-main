import * as logic from "./logic.js";
import * as view from "./view.js";
import "./style.css";

export default {
  id: "would-you-rather",
  name: "Would You Rather",
  icon: "🤔",
  description: "Pilih salah satu dilema seru, lalu lihat seberapa cocok pilihan kalian!",
  howToPlay: [
    "Setiap dilema menampilkan dua pilihan.",
    "Kedua pemain memilih secara rahasia, lalu pilihan dibuka bersamaan.",
    "Pilihan sama berarti Cocok, pilihan berbeda berarti Beda.",
    "Di akhir sesi kamu melihat tingkat kecocokan kalian. Tidak ada yang menang atau kalah."
  ],
  minPlayers: 2,
  maxPlayers: 2,
  kind: "coop",
  usesSecrets: true,
  settings: [
    {
      key: "count",
      label: "Jumlah dilema",
      type: "select",
      options: [5, 10, 15, 20].map((n) => ({ value: n, label: `${n} dilema` })),
      default: 10
    }
  ],
  revealMs: 3000, // kartu jawaban dibalik satu per satu, lihat docs/SPEC.md 6.6
  ...logic,
  ...view
};
