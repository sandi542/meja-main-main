import "../styles/login.css";
import { el } from "../app/dom.js";
import { authErrorMessage } from "../app/auth-messages.js";
import { loginWithGoogle } from "../firebase/auth.js";
import { createEmailForm } from "./login-email.js";

export default function renderLoginScreen(container) {
  const errorBox = el("div", { className: "alert alert--error", attrs: { role: "alert" } });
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
      errorBox.textContent = authErrorMessage(err, "google");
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
        text: "Main game ringan bareng teman dari mana saja. Masuk dengan akun Google atau email untuk mulai bermain."
      }),
      errorBox,
      loginBtn,
      el("div", { className: "login-divider", attrs: { role: "separator" } }, el("span", { text: "atau" })),
      createEmailForm()
    )
  );

  container.appendChild(page);
}
