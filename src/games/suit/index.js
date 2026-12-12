import * as logic from "./logic.js";
import * as view from "./view.js";
import "./style.css";

export default {
  id: "suit",
  name: "Suit",
  icon: "✊",
  description: "Pilih batu, gunting, atau kertas secara rahasia lalu buka bersamaan!",
  howToPlay: [
    "Kedua pemain memilih Batu, Gunting, atau Kertas secara rahasia.",
    "Setelah keduanya mengunci pilihan, tangan dibuka bersamaan di arena.",
    "Batu mengalahkan Gunting, Gunting mengalahkan Kertas, Kertas mengalahkan Batu."
  ],
  minPlayers: 2,
  maxPlayers: 2,
  kind: "versus",
  usesSecrets: true,
  settings: [],
  revealMs: 2400, // 3 ketukan + tangan terbuka, lihat docs/SPEC.md 6.6
  ...logic,
  ...view
};
