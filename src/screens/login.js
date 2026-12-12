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
      errorBox.textContent =
        err?.code === "auth/popup-closed-by-user"
          ? "Jendela login ditutup sebelum selesai. Silakan coba lagi."
          : "Gagal masuk dengan Google. Pastikan emulator atau koneksi internet aktif.";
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
