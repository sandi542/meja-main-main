// Tampilan modul game — semua perubahan state lewat ctx.dispatch(action).
let rootEl = null;

export function mount(container, ctx) {
  rootEl = document.createElement("div");
  rootEl.className = "game-template";
  container.replaceChildren(rootEl);
  update(ctx);
}

export function update(ctx) {
  if (!rootEl) return;
  const info = document.createElement("p");
  info.textContent = ctx.isMyTurn ? "Giliranmu!" : "Menunggu lawan…";
  rootEl.replaceChildren(info);
}

export function unmount() {
  if (rootEl) {
    rootEl.remove();
    rootEl = null;
  }
}
