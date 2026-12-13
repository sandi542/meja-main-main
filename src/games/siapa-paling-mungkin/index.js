import * as logic from "./logic.js";
import * as view from "./view.js";
import "./style.css";

export default {
  id: "siapa-paling-mungkin",
  name: "Siapa Paling Mungkin",
  icon: "👉",
  description: "Tunjuk siapa yang paling mungkin melakukannya, lalu lihat pilihan semua orang!",
  howToPlay: [
    "Setiap putaran muncul satu pernyataan, misalnya \"Siapa yang paling mungkin ketiduran saat video call?\"",
    "Semua pemain memilih satu orang secara rahasia. Boleh memilih diri sendiri.",
    "Setelah semua mengunci, pilihan dibuka bersamaan beserta jumlah suaranya.",
    "Yang memilih orang dengan suara terbanyak mendapat 1 poin. Poin tertinggi di akhir menang."
  ],
  minPlayers: 2,
  maxPlayers: 5,
  kind: "versus",
  usesSecrets: true,
  settings: [
    {
      key: "count",
      label: "Jumlah pernyataan",
      type: "select",
      options: [5, 10, 15].map((n) => ({ value: n, label: `${n} pernyataan` })),
      default: 10
    }
  ],
  revealMs: 2600, // papan poin akhir naik satu per satu, lihat docs/SPEC.md 6.6
  ...logic,
  ...view
};
