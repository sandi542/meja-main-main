// Registry daftar semua game yang tersedia.
// Tambahkan satu baris impor dan masukkan ke array ini saat menambah game baru.

const games = [];

export default games;

export function getGameById(id) {
  return games.find((game) => game.id === id) || null;
}
