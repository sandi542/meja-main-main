// Firestore menahan penulisan tanpa batas saat tidak tersambung ke server (menunggu koneksi).
// Pembungkus ini menolak setelah `ms` agar layar bisa memberi tahu pemain, bukan diam selamanya.
export function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const err = new Error("Waktu tunggu habis");
      err.code = "timeout";
      reject(err);
    }, ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

// Batas dan pesan bersama untuk aksi yang menunggu server (gabung/buat room).
export const CONNECT_TIMEOUT_MS = 15000;
export const CONNECT_TIMEOUT_MESSAGE =
  "Tidak tersambung ke server. Periksa koneksi, lalu muat ulang halaman atau keluar akun dan masuk lagi.";
