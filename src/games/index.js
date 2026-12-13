// Registry daftar semua game yang tersedia.
// Untuk menambah game baru, cukup impor modul game dan masukkan ke array `games`.
import ticTacToe from "./tic-tac-toe/index.js";
import empatSejajar from "./empat-sejajar/index.js";
import suit from "./suit/index.js";
import tebakAngka from "./tebak-angka/index.js";
import kartuMemori from "./kartu-memori/index.js";
import urutanAngka from "./urutan-angka/index.js";
import hangmanDuel from "./hangman-duel/index.js";
import wouldYouRather from "./would-you-rather/index.js";
import kenalAku from "./kenal-aku/index.js";
import tebakKapal from "./tebak-kapal/index.js";
import siapaPalingMungkin from "./siapa-paling-mungkin/index.js";
import lelangBintang from "./lelang-bintang/index.js";
import tebakUrutan from "./tebak-urutan/index.js";
import skalaRasa from "./skala-rasa/index.js";
import jejakWarna from "./jejak-warna/index.js";

const games = [ticTacToe, empatSejajar, suit, tebakAngka, kartuMemori, urutanAngka, hangmanDuel, wouldYouRather, kenalAku, tebakKapal, siapaPalingMungkin, lelangBintang, tebakUrutan, skalaRasa, jejakWarna];

export default games;

export function getGameById(id) {
  return games.find((game) => game.id === id) || null;
}

export function getCapacityLabel(game) {
  // Game dengan mode Main sendiri (SPEC 3.10) juga bisa dimainkan satu orang.
  if (game.solo && game.minPlayers > 1) return `1–${game.maxPlayers} pemain`;
  if (game.minPlayers === game.maxPlayers) {
    return `${game.minPlayers} pemain`;
  }
  return `${game.minPlayers}–${game.maxPlayers} pemain`;
}

export function getDefaultSettings(game) {
  const result = {};
  for (const item of game.settings || []) {
    result[item.key] = item.default;
  }
  return result;
}
