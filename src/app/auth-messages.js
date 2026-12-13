// Pesan dan validasi layar Login (murni, tanpa DOM/Firebase) agar mudah dites.

export const NAME_MAX = 30;
export const PASSWORD_MIN = 6;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Cek isian formulir email sebelum dikirim ke Firebase.
 * @param {"login"|"register"|"reset"} mode
 * @returns {string|null} pesan galat, atau null jika sah
 */
export function validateEmailForm({ mode, name = "", email = "", password = "" }) {
  if (mode === "register") {
    const trimmed = name.trim();
    if (!trimmed) return "Isi nama tampilan dulu.";
    if (trimmed.length > NAME_MAX) return `Nama tampilan maksimal ${NAME_MAX} karakter.`;
  }
  if (!EMAIL_PATTERN.test(email.trim())) return "Tulis alamat email yang benar, misalnya nama@gmail.com.";
  if (mode === "reset") return null;
  if (!password) return "Isi kata sandi dulu.";
  if (mode === "register" && password.length < PASSWORD_MIN) {
    return `Kata sandi minimal ${PASSWORD_MIN} karakter.`;
  }
  return null;
}

const WRONG_LOGIN = "Email atau kata sandi salah. Periksa lagi, atau pakai \"Lupa kata sandi?\".";

// Pesan per kode galat Firebase Auth; kode ikut ditampilkan agar mudah dilaporkan.
const AUTH_ERROR_MESSAGES = {
  "auth/popup-closed-by-user": "Jendela login ditutup sebelum selesai. Silakan coba lagi.",
  "auth/cancelled-popup-request": "Jendela login ditutup sebelum selesai. Silakan coba lagi.",
  "auth/popup-blocked": "Jendela login diblokir browser. Izinkan pop-up untuk situs ini, lalu coba lagi.",
  "auth/operation-not-supported-in-this-environment":
    "Browser ini tidak mendukung login Google. Buka tautan di Chrome atau Safari, atau masuk dengan email.",
  "auth/web-storage-unsupported":
    "Browser ini memblokir penyimpanan data. Buka di Chrome atau Safari, atau matikan mode yang memblokir cookie.",
  "auth/network-request-failed": "Koneksi internet bermasalah. Periksa koneksi lalu coba lagi.",
  "auth/unauthorized-domain": "Alamat situs ini belum diizinkan untuk login. Hubungi pemilik aplikasi.",
  "auth/invalid-credential": WRONG_LOGIN,
  "auth/invalid-login-credentials": WRONG_LOGIN,
  "auth/wrong-password": WRONG_LOGIN,
  "auth/user-not-found": WRONG_LOGIN,
  "auth/invalid-email": "Alamat email tidak valid.",
  "auth/missing-password": "Isi kata sandi dulu.",
  "auth/email-already-in-use":
    "Email ini sudah terdaftar. Pilih \"Masuk\", atau pakai tombol Google jika dulu mendaftar lewat Google.",
  "auth/account-exists-with-different-credential":
    "Email ini sudah terdaftar dengan cara masuk lain. Coba masuk dengan email dan kata sandi.",
  "auth/weak-password": `Kata sandi terlalu lemah. Pakai minimal ${PASSWORD_MIN} karakter.`,
  "auth/too-many-requests": "Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.",
  "auth/user-disabled": "Akun ini dinonaktifkan. Hubungi pemilik aplikasi."
};

const FALLBACK = {
  google: "Gagal masuk dengan Google. Coba buka di Chrome atau Safari, atau masuk dengan email.",
  login: "Gagal masuk. Coba lagi sebentar lagi.",
  register: "Gagal mendaftar. Coba lagi sebentar lagi.",
  reset: "Gagal mengirim email atur ulang kata sandi. Coba lagi sebentar lagi."
};

/** Pesan galat login yang ramah. `method`: "google" | "login" | "register" | "reset". */
export function authErrorMessage(err, method = "google") {
  const code = err?.code || "tidak diketahui";
  let message = AUTH_ERROR_MESSAGES[code];
  if (code === "auth/operation-not-allowed") {
    message =
      method === "google"
        ? "Login Google belum diaktifkan di Firebase. Hubungi pemilik aplikasi."
        : "Login dengan email belum diaktifkan di Firebase. Hubungi pemilik aplikasi.";
  }
  return `${message || FALLBACK[method] || FALLBACK.login} (kode: ${code})`;
}
