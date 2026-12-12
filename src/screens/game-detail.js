import { el, createTopbar } from "../app/dom.js";

export default function renderGameDetailScreen(container, { params, navigate }) {
  const page = el(
    "main",
    { className: "shell-page" },
    createTopbar({ navigate, showBack: true, backTo: "/home" }),
    el(
      "section",
      { className: "shell-card stack" },
      el("h1", { text: `Detail Game: ${params.gameId || "-"}` }),
      el("p", { className: "muted", text: "Cara bermain dan pengaturan game akan tampil di sini." })
    )
  );
  container.appendChild(page);
}
