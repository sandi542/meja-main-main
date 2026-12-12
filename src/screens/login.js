import { el } from "../app/dom.js";

export default function renderLoginScreen(container, { navigate }) {
  const page = el(
    "main",
    { className: "shell-page shell-page--narrow" },
    el(
      "section",
      { className: "shell-card stack" },
      el("h1", { text: "🎲 Meja Main Main" }),
      el("p", {
        className: "muted",
        text: "Main game ringan bareng teman dari mana saja. Masuk dengan akun Google untuk mulai."
      }),
      el("button", {
        className: "btn btn-primary btn-full",
        type: "button",
        text: "Masuk dengan Google",
        on: { click: () => navigate("/home") }
      })
    )
  );
  container.appendChild(page);
}
