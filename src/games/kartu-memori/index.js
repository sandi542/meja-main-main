import * as logic from "./logic.js";
import * as view from "./view.js";
import "./style.css";

export default {
  id: "kartu-memori",
  name: "Kartu Memori",
  icon: "🃏",
  description: "Buka dua kartu, cari pasangan gambar yang sama!",
  howToPlay: [
    "Setiap giliran, buka dua kartu.",
    "Jika gambarnya sama, pasangan itu jadi milikmu dan kamu jalan lagi.",
    "Jika beda, kartu ditutup lagi dan giliran pindah ke lawan. Ingat posisinya!",
    "Pemain dengan pasangan terbanyak menang."
  ],
  minPlayers: 2,
  maxPlayers: 2,
  kind: "versus",
  usesSecrets: false,
  settings: [
    {
      key: "size",
      label: "Ukuran papan",
      type: "select",
      options: [
        { value: "4x4", label: "4×4 (8 pasang)" },
        { value: "4x5", label: "4×5 (10 pasang)" },
        { value: "6x6", label: "6×6 (18 pasang)" }
      ],
      default: "4x4"
    }
  ],
  // Main sendiri (SPEC 3.10): kejar rekor percobaan tersedikit per ukuran papan.
  solo: { settings: ["size"], unit: "langkah" },
  revealMs: 1800, // kartu pemenang berdenyut, lihat docs/SPEC.md 6.6
  ...logic,
  ...view
};
