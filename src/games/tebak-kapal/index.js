import * as logic from "./logic.js";
import * as view from "./view.js";
import "./style.css";

export default {
  id: "tebak-kapal",
  name: "Tebak Kapal",
  icon: "🚢",
  description: "Susun kapalmu di laut 6×6, lalu tenggelamkan kapal lawan lebih dulu!",
  howToPlay: [
    "Susun satu kapal 3 kotak dan dua kapal 2 kotak, lurus dan tidak bersentuhan. Boleh pakai tombol Acak.",
    "Bergantian menembak satu kotak di papan lawan. Hasilnya Meleset, Kena, atau Tenggelam.",
    "Papan lawan dijawab otomatis oleh perangkat lawan, jadi dia harus tetap online.",
    "Yang lebih dulu menenggelamkan semua kapal lawan menang."
  ],
  minPlayers: 2,
  maxPlayers: 2,
  kind: "versus",
  usesSecrets: true,
  settings: [
    { key: "turnSeconds", label: "Waktu per tembakan", type: "select", options: [0, 15, 30, 60], default: 0 }
  ],
  revealMs: 2200, // kapal terakhir tenggelam, lihat docs/SPEC.md 6.6
  ...logic,
  ...view
};
