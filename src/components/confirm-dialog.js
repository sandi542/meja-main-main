import { el } from "../app/dom.js";

// Dialog konfirmasi di dalam halaman (pengganti window.confirm).
export function showConfirmDialog({
  title = "Konfirmasi",
  message,
  confirmLabel = "Lanjut",
  cancelLabel = "Batal",
  danger = false
}) {
  return new Promise((resolve) => {
    function close(answer) {
      backdrop.remove();
      document.removeEventListener("keydown", onKeyDown);
      resolve(answer);
    }

    function onKeyDown(e) {
      if (e.key === "Escape") close(false);
    }

    const cancelBtn = el("button", {
      className: "btn btn-ghost",
      type: "button",
      text: cancelLabel,
      on: { click: () => close(false) }
    });

    const confirmBtn = el("button", {
      className: danger ? "btn btn-danger" : "btn btn-primary",
      type: "button",
      text: confirmLabel,
      on: { click: () => close(true) }
    });

    const dialog = el(
      "div",
      {
        className: "modal-dialog shell-card stack",
        attrs: { role: "dialog", "aria-modal": "true" }
      },
      el("h2", { text: title }),
      el("p", { className: "muted", text: message }),
      el("div", { className: "row modal-actions" }, cancelBtn, confirmBtn)
    );

    const backdrop = el(
      "div",
      {
        className: "modal-backdrop",
        on: {
          click: (e) => {
            if (e.target === backdrop) close(false);
          }
        }
      },
      dialog
    );

    document.addEventListener("keydown", onKeyDown);
    document.body.appendChild(backdrop);
    confirmBtn.focus();
  });
}

// Dialog pemilih game saat tombol "Ganti game" ditekan di dalam room.
// strict=false (lobby): game di luar jumlah pemain tetap bisa dipilih karena teman masih bisa bergabung.
export function showGamePickerDialog({ games, currentGameId, playerCount, getCapacityLabel, title = "Pilih Game", strict = true }) {
  return new Promise((resolve) => {
    function close(selectedGame) {
      backdrop.remove();
      document.removeEventListener("keydown", onKeyDown);
      resolve(selectedGame);
    }

    function onKeyDown(e) {
      if (e.key === "Escape") close(null);
    }

    const items = games.map((game) => {
      const fits = !strict || (playerCount >= game.minPlayers && playerCount <= game.maxPlayers);
      const isCurrent = game.id === currentGameId;
      const reason = !fits
        ? `Hanya untuk ${getCapacityLabel(game)}`
        : isCurrent
          ? "Sedang dipilih"
          : getCapacityLabel(game);

      const btn = el(
        "button",
        {
          className: `game-picker-item${!fits ? " game-picker-item--disabled" : ""}`,
          type: "button",
          on: {
            click: () => {
              if (fits) close(game);
            }
          }
        },
        el("span", { className: "game-picker-item__icon", text: game.icon || "🎮" }),
        el(
          "span",
          { className: "game-picker-item__meta" },
          el("strong", { text: game.name }),
          el("span", { className: "field-hint", text: reason })
        )
      );
      if (!fits) btn.disabled = true;
      return btn;
    });

    const dialog = el(
      "div",
      {
        className: "modal-dialog shell-card stack",
        attrs: { role: "dialog", "aria-modal": "true" }
      },
      el("h2", { text: title }),
      el("div", { className: "game-picker-list" }, ...items),
      el(
        "div",
        { className: "row modal-actions" },
        el("button", {
          className: "btn btn-ghost",
          type: "button",
          text: "Tutup",
          on: { click: () => close(null) }
        })
      )
    );

    const backdrop = el(
      "div",
      {
        className: "modal-backdrop",
        on: {
          click: (e) => {
            if (e.target === backdrop) close(null);
          }
        }
      },
      dialog
    );

    document.addEventListener("keydown", onKeyDown);
    document.body.appendChild(backdrop);
  });
}

// Dialog daftar pilihan sederhana: items = [{ value, icon, label, hint }]. Hasil: value atau null.
export function showChoiceDialog({ title, items, emptyText = "Tidak ada pilihan." }) {
  return new Promise((resolve) => {
    function close(value) {
      backdrop.remove();
      document.removeEventListener("keydown", onKeyDown);
      resolve(value);
    }

    function onKeyDown(e) {
      if (e.key === "Escape") close(null);
    }

    const list = items.length
      ? items.map((item) =>
          el(
            "button",
            { className: "game-picker-item", type: "button", on: { click: () => close(item.value) } },
            el("span", { className: "game-picker-item__icon", text: item.icon || "" }),
            el(
              "span",
              { className: "game-picker-item__meta" },
              el("strong", { text: item.label }),
              el("span", { className: "field-hint", text: item.hint || "" })
            )
          )
        )
      : [el("p", { className: "muted", text: emptyText })];

    const dialog = el(
      "div",
      { className: "modal-dialog shell-card stack", attrs: { role: "dialog", "aria-modal": "true" } },
      el("h2", { text: title }),
      el("div", { className: "game-picker-list" }, ...list),
      el(
        "div",
        { className: "row modal-actions" },
        el("button", { className: "btn btn-ghost", type: "button", text: "Tutup", on: { click: () => close(null) } })
      )
    );

    const backdrop = el(
      "div",
      { className: "modal-backdrop", on: { click: (e) => { if (e.target === backdrop) close(null); } } },
      dialog
    );

    document.addEventListener("keydown", onKeyDown);
    document.body.appendChild(backdrop);
  });
}
