import { el, createTopbar } from "../app/dom.js";

export default function renderRoomScreen(container, { params, navigate }) {
  const page = el(
    "main",
    { className: "shell-page" },
    createTopbar({ navigate, showBack: true, backTo: "/home" }),
    el(
      "section",
      { className: "shell-card stack" },
      el("h1", { text: `Room ${params.code || "----"}` }),
      el("p", { className: "muted", text: "Lobby dan arena bermain akan dibangun di tugas sistem room." })
    )
  );
  container.appendChild(page);
}
