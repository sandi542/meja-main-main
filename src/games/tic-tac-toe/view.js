let rootEl = null;

const SYMBOLS = ["✕", "◯"];

export function mount(container, ctx) {
  rootEl = document.createElement("div");
  rootEl.className = "game-tic-tac-toe";
  container.replaceChildren(rootEl);
  update(ctx);
}

export function update(ctx) {
  if (!rootEl || !ctx?.state) return;
  const { state, isMyTurn, players, me } = ctx;

  const legend = document.createElement("div");
  legend.className = "game-tic-tac-toe__legend";
  state.playerUids.forEach((uid, idx) => {
    const chip = document.createElement("span");
    chip.className = `game-tic-tac-toe__chip game-tic-tac-toe__chip--p${idx}`;
    const label = players[uid]?.name || (uid === me ? "Kamu" : "Lawan");
    chip.textContent = `${SYMBOLS[idx]} ${label}`;
    legend.appendChild(chip);
  });

  const grid = document.createElement("div");
  grid.className = "game-tic-tac-toe__grid";
  if (ctx.revealing && state.draw) grid.classList.add("game-tic-tac-toe__grid--shake");

  const winSet = new Set(state.winLine || []);

  state.board.forEach((cell, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "game-tic-tac-toe__cell";
    if (cell === 0) btn.classList.add("game-tic-tac-toe__cell--x");
    if (cell === 1) btn.classList.add("game-tic-tac-toe__cell--o");
    if (winSet.has(idx)) {
      // Selama animasi pengungkapan garis berkedip; setelah itu menyala tetap
      btn.classList.add(ctx.revealing ? "game-tic-tac-toe__cell--blink" : "game-tic-tac-toe__cell--win");
    }
    btn.textContent = cell === null ? "" : SYMBOLS[cell];
    btn.disabled = !isMyTurn || cell !== null;
    btn.setAttribute("aria-label", `Kotak ${idx + 1}`);
    btn.addEventListener("click", () => {
      ctx.dispatch({ type: "place", index: idx });
    });
    grid.appendChild(btn);
  });

  rootEl.replaceChildren(legend, grid);
}

export function unmount() {
  if (rootEl) {
    rootEl.remove();
    rootEl = null;
  }
}
