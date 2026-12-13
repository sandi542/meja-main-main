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
