import { el } from "../app/dom.js";
import { loginWithGoogle } from "../firebase/auth.js";

export default function renderLoginScreen(container) {
  const errorBox = el("div", { className: "alert alert--error" });
  errorBox.hidden = true;

  const loginBtn = el("button", {
    className: "btn btn-primary btn-full",
    type: "button",
    text: "Masuk dengan Google"
  });

  loginBtn.addEventListener("click", async () => {
    errorBox.hidden = true;
    loginBtn.disabled = true;
    loginBtn.textContent = "Sedang masuk…";

    try {
      await loginWithGoogle();
    } catch (err) {
      errorBox.textContent = loginErrorMessage(err);
      errorBox.hidden = false;
      loginBtn.disabled = false;
      loginBtn.textContent = "Masuk dengan Google";
    }
  });

  const page = el(
    "main",
    { className: "shell-page shell-page--narrow" },
    el(
      "section",
      { className: "shell-card stack" },
      el("h1", { text: "🎲 Meja Main Main" }),
      el("p", {
        className: "muted",
        text: "Main game ringan bareng teman dari mana saja. Masuk dengan akun Google untuk mulai bermain."
      }),
      errorBox,
      loginBtn
    )
  );

  container.appendChild(page);
}

// Pesan per kode galat Firebase Auth; kode ikut ditampilkan agar mudah dilaporkan.
const LOGIN_ERROR_MESSAGES = {
  "auth/popup-closed-by-user": "Jendela login ditutup sebelum selesai. Silakan coba lagi.",
  "auth/cancelled-popup-request": "Jendela login ditutup sebelum selesai. Silakan coba lagi.",
  "auth/popup-blocked":
    "Jendela login diblokir browser. Izinkan pop-up untuk situs ini, lalu coba lagi.",
  "auth/operation-not-supported-in-this-environment":
    "Browser ini tidak mendukung login Google. Buka tautan di Chrome atau Safari, bukan dari dalam aplikasi chat.",
  "auth/web-storage-unsupported":
    "Browser ini memblokir penyimpanan data. Buka di Chrome atau Safari, atau matikan mode yang memblokir cookie.",
  "auth/network-request-failed": "Koneksi internet bermasalah. Periksa koneksi lalu coba lagi.",
  "auth/unauthorized-domain": "Alamat situs ini belum diizinkan untuk login. Hubungi pemilik aplikasi.",
  "auth/operation-not-allowed": "Login Google belum diaktifkan di Firebase. Hubungi pemilik aplikasi."
};

function loginErrorMessage(err) {
  const code = err?.code || "tidak diketahui";
  const message =
    LOGIN_ERROR_MESSAGES[code] ||
    "Gagal masuk dengan Google. Coba buka di Chrome atau Safari, lalu coba lagi.";
  return `${message} (kode: ${code})`;
}
