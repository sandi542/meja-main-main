import "../styles/login.css";
import { el } from "../app/dom.js";
import { authErrorMessage } from "../app/auth-messages.js";
import { loginWithGoogle } from "../firebase/auth.js";
import { createAvatar } from "../components/avatar.js";
import { createEmailForm } from "./login-email.js";

const LOGIN_MOCHI_PAIR = [
  {
    role: "left",
    label: "Karakter Mochi pria melambai",
    avatar: {
      color: "langit",
      face: "senyum-lebar",
      hat: "topi-bucket",
      eyes: "kotak",
      neck: "headphone-leher",
      cheek: "merona",
      back: null
    }
  },
  {
    role: "right",
    label: "Karakter Mochi wanita melambai",
    avatar: {
      color: "stroberi",
      face: "berbinar",
      hat: "bando-kelinci",
      eyes: null,
      neck: "kalung-bunga",
      cheek: "merona",
      back: "pita-besar"
    }
  }
];

function createLdrHero() {
  const [male, female] = LOGIN_MOCHI_PAIR;

  const leftMochi = createAvatar({
    avatar: male.avatar,
    size: 92,
    label: male.label,
    className: "avatar--idle login-hero__mochi login-hero__mochi--left"
  });

  const rightMochi = createAvatar({
    avatar: female.avatar,
    size: 92,
    label: female.label,
    className: "avatar--idle login-hero__mochi login-hero__mochi--right"
  });

  const bridge = el(
    "div",
    { className: "login-hero__bridge", attrs: { "aria-hidden": "true" } },
    el("span", { className: "login-hero__line" }),
    el("span", { className: "login-hero__heart login-hero__heart--main", text: "♥" }),
    el("span", { className: "login-hero__heart login-hero__heart--float", text: "♥" })
  );

  const stage = el(
    "button",
    {
      className: "login-hero",
      type: "button",
      attrs: { "aria-label": "Sapa karakter Mochi" }
    },
    leftMochi,
    bridge,
    rightMochi
  );

  let cheerTimer = null;
  stage.addEventListener("click", () => {
    stage.classList.remove("login-hero--cheer");
    // Paksa reflow agar animasi ulang jika diklik lagi
    void stage.offsetWidth;
    stage.classList.add("login-hero--cheer");
    clearTimeout(cheerTimer);
    cheerTimer = setTimeout(() => {
      stage.classList.remove("login-hero--cheer");
    }, 850);
  });

  return {
    stage,
    cleanup() {
      clearTimeout(cheerTimer);
    }
  };
}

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

  const hero = createLdrHero();

  const page = el(
    "main",
    { className: "shell-page shell-page--narrow" },
    el(
      "section",
      { className: "shell-card stack" },
      hero.stage,
      el("h1", { className: "login-title", text: "🎲 Meja Main Main" }),
      el("p", {
        className: "muted login-subtitle",
        text: "Main game ringan bareng pasangan atau teman dari mana saja. Masuk dengan akun Google atau email untuk mulai bermain."
      }),
      errorBox,
      loginBtn,
      el("div", { className: "login-divider", attrs: { role: "separator" } }, el("span", { text: "atau" })),
      createEmailForm()
    )
  );

  container.appendChild(page);
  return hero.cleanup;
}
