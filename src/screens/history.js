import { el, createTopbar } from "../app/dom.js";

export default function renderHistoryScreen(container, { navigate }) {
  const page = el(
    "main",
    { className: "shell-page" },
    createTopbar({ navigate, active: "history", showBack: true, backTo: "/home" }),
    el(
      "section",
      { className: "shell-card stack" },
      el("h1", { text: "Riwayat Pertandingan" }),
      el("p", { className: "muted", text: "Ringkasan menang/kalah/seri dan head-to-head akan dibangun di Fase 2." })
    )
  );
  container.appendChild(page);
}
