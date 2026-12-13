import * as logic from "./logic.js";
import * as view from "./view.js";
import "./style.css";

export default {
  id: "urutan-angka",
  name: "Urutan Angka",
  icon: "🔟",
  description: "Buka kartu dari angka 1 sampai habis tanpa salah!",
  howToPlay: [
    "Kartu bernomor 1 sampai N tersusun acak dan tertutup.",
    "Pada gilimu, buka kartu berurutan: 1, lalu 2, lalu 3, dan seterusnya.",
    "Salah membuka kartu? Semua kartu ditutup dan giliran pindah. Ingat posisi yang sudah terlihat!",
    "Pemain pertama yang membuka semua kartu secara berurutan menang."
  ],
  minPlayers: 2,
  maxPlayers: 2,
  kind: "versus",
  usesSecrets: false,
  settings: [
    {
      key: "count",
      label: "Jumlah kartu",
      type: "select",
      options: [5, 8, 10, 12, 15, 20].map((n) => ({ value: n, label: `${n} kartu` })),
      default: 10
    },
    {
      key: "turnSeconds",
      label: "Waktu per kartu",
      type: "select",
      options: [0, 10, 15, 30],
      default: 0
    }
  ],
  // Main sendiri (SPEC 3.10): kejar rekor kesalahan tersedikit per jumlah kartu; tanpa timer.
  solo: { settings: ["count"], unit: "kesalahan" },
  revealMs: 2000, // kartu terakhir terbuka berurutan, lihat docs/SPEC.md 6.6
  ...logic,
  ...view
};
