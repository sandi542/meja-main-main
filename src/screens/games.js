import { el, createTopbar } from "../app/dom.js";
import games, { getCapacityLabel } from "../games/index.js";

// Layar Pilih game (SPEC 3.3): daftar kartu game, dibuka dari tombol Mulai Main.
export default function renderGamesScreen(container, { navigate }) {
  const content =
    games.length === 0
      ? el(
          "section",
          { className: "shell-card stack" },
          el("h2", { text: "Belum ada game terdaftar" }),
          el("p", {
            className: "muted",
            text: "Game akan muncul otomatis di sini begitu modul game ditambahkan ke registry."
          })
        )
      : el(
          "section",
          { className: "game-grid", attrs: { "aria-label": "Daftar game" } },
          ...games.map((game) =>
            el(
              "button",
              {
                className: "game-card",
                type: "button",
                on: { click: () => navigate(`/game/${encodeURIComponent(game.id)}`) }
              },
              el("span", { className: "game-card__icon", text: game.icon || "🎮", attrs: { "aria-hidden": "true" } }),
              el("span", { className: "game-card__title", text: game.name }),
              el("span", { className: "game-card__desc", text: game.description }),
              el("span", { className: "badge badge--accent", text: getCapacityLabel(game) })
            )
          )
        );

  const page = el(
    "main",
    { className: "shell-page" },
    createTopbar({ navigate, showBack: true, backTo: "/home" }),
    el(
      "section",
      { className: "stack" },
      el("h1", { text: "Pilih Game" }),
      el("p", { className: "muted", text: "Pilih game untuk membuat room, lalu bagikan kodenya ke temanmu." })
    ),
    content
  );

  container.appendChild(page);
}
