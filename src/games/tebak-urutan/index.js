import * as logic from "./logic.js";
import * as view from "./view.js";
import "./style.css";

export default {
  id: "tebak-urutan",
  name: "Tebak Urutan",
  icon: "🥇",
  description: "Urutkan 4 hal dari yang paling kamu suka, lalu lihat siapa yang paling paham seleramu!",
  howToPlay: [
    "Setiap babak satu pemain menjadi Bintang Tamu, sisanya menjadi penebak.",
    "Muncul satu tema dengan 4 pilihan. Bintang Tamu mengurutkan dari favorit #1 sampai #4 secara rahasia.",
    "Para penebak menyusun urutan yang mereka kira milik Bintang Tamu, lalu semua dibuka bersamaan.",
    "Setiap posisi yang tepat +1 poin, dan +1 bonus jika keempatnya tepat. Semua mendapat giliran jadi Bintang Tamu."
  ],
  minPlayers: 2,
  maxPlayers: 5,
  kind: "versus",
  usesSecrets: true,
  settings: [],
  revealMs: 2600, // papan poin akhir naik satu per satu, lihat docs/SPEC.md 6.6
  ...logic,
  ...view
};
