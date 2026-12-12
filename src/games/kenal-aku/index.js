import * as logic from "./logic.js";
import * as view from "./view.js";
import "./style.css";

export default {
  id: "kenal-aku",
  name: "Seberapa Kenal Aku",
  icon: "💞",
  description: "Tebak jawaban temanmu tentang dirinya sendiri. Siapa yang paling kenal?",
  howToPlay: [
    "Setiap soal punya satu pemain sebagai subjek, bergantian.",
    "Subjek memilih jawaban yang benar tentang dirinya. Lawannya menebak jawaban itu. Keduanya memilih rahasia.",
    "Jawaban dibuka bersamaan. Penebak yang tepat mendapat 1 poin.",
    "Poin terbanyak setelah semua soal menang."
  ],
  minPlayers: 2,
  maxPlayers: 2,
  kind: "versus",
  usesSecrets: true,
  settings: [
    {
      key: "rounds",
      label: "Soal per pemain",
      type: "select",
      options: [3, 5, 7, 10].map((n) => ({ value: n, label: `${n} soal` })),
      default: 5
    }
  ],
  revealMs: 3000, // kartu jawaban dibalik satu per satu, lihat docs/SPEC.md 6.6
  ...logic,
  ...view
};
