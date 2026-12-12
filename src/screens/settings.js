import { el, createTopbar } from "../app/dom.js";

export default function renderSettingsScreen(container, { navigate }) {
  const page = el(
    "main",
    { className: "shell-page" },
    createTopbar({ navigate, active: "settings", showBack: true, backTo: "/home" }),
    el(
      "section",
      { className: "shell-card stack" },
      el("h1", { text: "Pengaturan" }),
      el("p", { className: "muted", text: "Nama tampilan, mode gelap/terang, suara, dan template akan diatur di sini." })
    )
  );
  container.appendChild(page);
}
