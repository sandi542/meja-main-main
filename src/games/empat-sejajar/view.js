import { COLS, ROWS } from "./logic.js";

let rootEl = null;

export function mount(container, ctx) {
  rootEl = document.createElement("div");
  rootEl.className = "game-empat-sejajar";
  container.replaceChildren(rootEl);
  update(ctx);
}

export function update(ctx) {
  if (!rootEl || !ctx?.state) return;
  const { state, isMyTurn, players, me } = ctx;

  const legend = document.createElement("div");
  legend.className = "game-empat-sejajar__legend";
  state.playerUids.forEach((uid, idx) => {
    const chip = document.createElement("span");
    chip.className = "game-empat-sejajar__chip";

    const coin = document.createElement("span");
    coin.className = `game-empat-sejajar__mini-coin game-empat-sejajar__mini-coin--p${idx}`;

    const name = document.createTextNode(players[uid]?.name || (uid === me ? "Kamu" : "Lawan"));
    chip.append(coin, name);
    legend.appendChild(chip);
  });

  const colButtons = document.createElement("div");
  colButtons.className = "game-empat-sejajar__col-btns";

  for (let col = 0; col < COLS; col += 1) {
    const colFull = state.board[col] !== null;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "game-empat-sejajar__drop-btn";
    btn.textContent = "▼";
    btn.disabled = !isMyTurn || colFull;
    btn.setAttribute("aria-label", `Jatuhkan di kolom ${col + 1}`);
    btn.addEventListener("click", () => ctx.dispatch({ type: "drop", col }));
    colButtons.appendChild(btn);
  }

  const rack = document.createElement("div");
  rack.className = "game-empat-sejajar__rack";
  const winSet = new Set(state.winCells || []);
  const finished = winSet.size > 0 || state.draw === true;
  if (ctx.revealing && state.draw) rack.classList.add("game-empat-sejajar__rack--shake");

  for (let r = 0; r < ROWS; r += 1) {
    for (let c = 0; c < COLS; c += 1) {
      const idx = r * COLS + c;
      const val = state.board[idx];
      const slot = document.createElement("button");
      slot.type = "button";
      slot.className = "game-empat-sejajar__slot";
      slot.disabled = !isMyTurn || state.board[c] !== null;
      slot.setAttribute("aria-label", `Kolom ${c + 1} baris ${r + 1}`);
      slot.addEventListener("click", () => ctx.dispatch({ type: "drop", col: c }));

      if (val !== null) {
        const coin = document.createElement("span");
        coin.className = `game-empat-sejajar__coin game-empat-sejajar__coin--p${val}`;
        // Koin terakhir jatuh saat ditaruh (atau saat animasi pengungkapan), bukan saat hasil diumumkan
        if (idx === state.lastMove && (ctx.revealing || !finished)) {
          coin.classList.add("game-empat-sejajar__coin--drop");
        }
        if (winSet.has(idx)) {
          coin.classList.add(
            ctx.revealing ? "game-empat-sejajar__coin--blink" : "game-empat-sejajar__coin--win"
          );
        }
        slot.appendChild(coin);
      }

      rack.appendChild(slot);
    }
  }

  rootEl.replaceChildren(legend, colButtons, rack);
}

export function unmount() {
  if (rootEl) {
    rootEl.remove();
    rootEl = null;
  }
}
