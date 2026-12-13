import * as logic from "./logic.js";
import * as view from "./view.js";
import "./style.css";

export default {
  id: "lelang-bintang",
  name: "Lelang Bintang",
  icon: "🔨",
  description: "Atur 15 koinmu untuk menawar kartu bintang secara tertutup. Hati-hati, tawaran seri hangus!",
  howToPlay: [
    "Setiap pemain punya 15 koin untuk 5 babak lelang. Tiap babak ada satu kartu bernilai 1–5 bintang.",
    "Semua pemain menawar diam-diam. Boleh menawar 0 untuk menabung koin.",
    "Penawar tertinggi tunggal mendapat bintangnya dan membayar tawarannya.",
    "Jika tawaran tertinggi seri, tidak ada yang dapat bintang dan koin mereka tetap hangus.",
    "Bintang terbanyak menang. Jika sama, sisa koin terbanyak yang menang."
  ],
  minPlayers: 2,
  maxPlayers: 5,
  kind: "versus",
  usesSecrets: true,
  settings: [],
  revealMs: 2600, // papan akhir naik satu per satu, lihat docs/SPEC.md 6.6
  ...logic,
  ...view
};
