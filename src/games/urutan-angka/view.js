import { COLS, nextNumber } from "./logic.js";

const HIDE_DELAY_MS = 1500; // kartu salah ditampilkan 1,5 detik (SPEC 8.8)
const BACKUP_HIDE_MS = 4000; // pemain lain menutup jika pemilik giliran tidak sempat

let rootEl = null;
let infoEl = null;
let gridEl = null;
let cardEls = [];
let hideTimer = null;
let hideKey = null;
let latest = null;

function clearHide() {
  clearTimeout(hideTimer);
  hideTimer = null;
  hideKey = null;
}

export function mount(container, ctx) {
  rootEl = document.createElement("div");
  rootEl.className = "game-urutan-angka";
  infoEl = document.createElement("div");
  infoEl.className = "game-urutan-angka__info";
  gridEl = document.createElement("div");
  gridEl.className = "game-urutan-angka__grid";
  gridEl.style.setProperty("--cols", String(COLS));
  rootEl.append(infoEl, gridEl);
  container.replaceChildren(rootEl);
  cardEls = [];
  update(ctx);
}

function buildCards(state) {
  cardEls = state.cards.map((_, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.setAttribute("aria-label", `Kartu ${i + 1}`);
    btn.addEventListener("click", () => latest?.dispatch({ type: "flip", index: i }));
    return btn;
  });
  gridEl.replaceChildren(...cardEls);
}

function scheduleHide(ctx) {
  const { state, me } = ctx;
  if (state.wrong === null) return clearHide();
  const key = `${state.wrong}:${state.revealed.length}`;
  if (hideKey === key) return;
  clearHide();
  hideKey = key;
  const mine = state.playerUids[state.turnIndex] === me;
  hideTimer = setTimeout(() => {
    if (latest && latest.state.wrong !== null && `${latest.state.wrong}:${latest.state.revealed.length}` === key) {
      // Ditolak (mis. permainan dijeda): kosongkan kunci agar dijadwalkan lagi pada pembaruan berikutnya
      latest
        .dispatch({ type: "hide" }, { silent: true })
        .then((res) => {
          if (!res?.ok && hideKey === key) hideKey = null;
        })
        .catch(() => {
          if (hideKey === key) hideKey = null;
        });
    }
  }, mine ? HIDE_DELAY_MS : BACKUP_HIDE_MS);
}

export function update(ctx) {
  if (!rootEl || !ctx?.state) return;
  latest = ctx;
  const { state, me, players } = ctx;
  if (cardEls.length !== state.cards.length) buildCards(state);

  const done = Boolean(state.winnerUid);
  state.cards.forEach((value, i) => {
    const btn = cardEls[i];
    const order = state.revealed.indexOf(i);
    const ok = order !== -1;
    const bad = state.wrong === i;
    let cls = "game-urutan-angka__card";
    if (ok || bad) cls += " game-urutan-angka__card--up";
    if (ok) cls += " game-urutan-angka__card--ok";
    if (bad) cls += " game-urutan-angka__card--bad";
    // Saat pengungkapan, kartu menyala berurutan 1, 2, 3, …
    if (ctx.revealing && ok) {
      cls += " game-urutan-angka__card--wave";
      btn.style.setProperty("--wave-delay", `${order * 70}ms`);
    }
    btn.className = cls;
    btn.textContent = ok || bad ? String(value) : "";
    btn.disabled = !ctx.isMyTurn || ok || state.wrong !== null || done;
  });

  const turnUid = state.playerUids[state.turnIndex];
  const turnName = turnUid === me ? "Kamu" : players[turnUid]?.name || "Lawan";
  infoEl.textContent = done
    ? "Semua kartu terbuka berurutan!"
    : `${turnName} mencari angka ${nextNumber(state)}`;

  scheduleHide(ctx);
}

export function unmount() {
  clearHide();
  latest = null;
  if (rootEl) {
    rootEl.remove();
    rootEl = null;
  }
  cardEls = [];
}
