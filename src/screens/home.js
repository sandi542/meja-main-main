import { el, createTopbar } from "../app/dom.js";
import { appState } from "../app/state.js";
import games, { getCapacityLabel } from "../games/index.js";
import { createAvatar } from "../components/avatar.js";

export default function renderHomeScreen(container, { navigate }) {
  const playerName = appState.profile?.displayName || "Pemain";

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
    createTopbar({ navigate, active: "home" }),
    el(
      "section",
      { className: "row home-greeting" },
      createAvatar({ avatar: appState.profile?.avatar, uid: appState.user?.uid, size: 72, label: "Avatarmu" }),
      el(
        "div",
        { className: "stack home-greeting__text" },
        el("h1", { text: `Halo, ${playerName}!` }),
        el("p", { className: "muted", text: "Pilih game untuk membuat room baru, atau gabung memakai kode dari temanmu." })
      ),
      el("button", {
        className: "btn btn-secondary",
        type: "button",
        text: "Ubah Avatar",
        on: { click: () => navigate("/avatar") }
      })
    ),
    content
  );

  container.appendChild(page);
}
