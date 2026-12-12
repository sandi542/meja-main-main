import { el, createTopbar } from "../app/dom.js";

export default function renderHomeScreen(container, { navigate }) {
  const page = el(
    "main",
    { className: "shell-page" },
    createTopbar({ navigate, active: "home" }),
    el(
      "section",
      { className: "shell-card stack" },
      el("h1", { text: "Pilih Game" }),
      el("p", { className: "muted", text: "Daftar game akan tampil di sini dari registry game." })
    )
  );
  container.appendChild(page);
}
