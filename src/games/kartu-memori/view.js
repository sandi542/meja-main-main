import { getResult } from "./logic.js";

const SYMBOLS = ["🐶", "🐱", "🐭", "🐹", "🐰", "🦊", "🐻", "🐼", "🐨", "🐯", "🦁", "🐮", "🐷", "🐸", "🐵", "🐔", "🐧", "🦄"];
const HIDE_DELAY_MS = 1500; // kartu salah ditampilkan 1,5 detik (SPEC 8.7)
const BACKUP_HIDE_MS = 4000; // pemain lain menutup jika pemilik giliran tidak sempat

let rootEl = null;
let scoreEl = null;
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
  rootEl.className = "game-kartu-memori";
  scoreEl = document.createElement("div");
  scoreEl.className = "game-kartu-memori__score";
  gridEl = document.createElement("div");
  gridEl.className = "game-kartu-memori__grid";
  rootEl.append(scoreEl, gridEl);
  container.replaceChildren(rootEl);
  cardEls = [];
  update(ctx);
}

function buildCards(ctx) {
  const { state } = ctx;
  gridEl.style.setProperty("--cols", String(state.cols));
  cardEls = state.cards.map((_, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "game-kartu-memori__card";
    btn.setAttribute("aria-label", `Kartu ${i + 1}`);
    btn.addEventListener("click", () => latest?.dispatch({ type: "flip", index: i }));
    return btn;
  });
  gridEl.replaceChildren(...cardEls);
}

function scheduleHide(ctx) {
  const { state, me } = ctx;
  if (!state.mismatch) return clearHide();
  const key = state.open.join(",");
  if (hideKey === key) return;
  clearHide();
  hideKey = key;
  const mine = state.playerUids[state.turnIndex] === me;
  hideTimer = setTimeout(() => {
    // Cek state terbaru agar tidak mengirim aksi yang sudah tidak berlaku
    if (latest?.state.mismatch && latest.state.open.join(",") === key) {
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
  if (cardEls.length !== state.cards.length) buildCards(ctx);

  const result = getResult(state);
  const blocked = state.mismatch || state.open.length >= 2;
  const winnerIdx = result && !result.draw ? state.playerUids.indexOf(result.winnerUids[0]) : -1;

  state.cards.forEach((symbol, i) => {
    const btn = cardEls[i];
    const owner = state.owner[i];
    const up = owner !== -1 || state.open.includes(i);
    let cls = "game-kartu-memori__card";
    if (up) cls += " game-kartu-memori__card--up";
    if (owner !== -1) cls += ` game-kartu-memori__card--p${owner}`;
    if (state.mismatch && state.open.includes(i)) cls += " game-kartu-memori__card--miss";
    if (ctx.revealing && owner !== -1 && owner === winnerIdx) cls += " game-kartu-memori__card--pulse";
    btn.className = cls;
    btn.textContent = up ? SYMBOLS[symbol] : "";
    btn.disabled = !ctx.isMyTurn || up || blocked || Boolean(result);
  });
  gridEl.classList.toggle("game-kartu-memori__grid--shake", Boolean(ctx.revealing && result?.draw));

  scoreEl.replaceChildren(
    ...state.playerUids.map((uid, idx) => {
      const chip = document.createElement("span");
      chip.className = `game-kartu-memori__chip game-kartu-memori__chip--p${idx}`;
      if (!result && state.playerUids[state.turnIndex] === uid) chip.classList.add("is-turn");
      chip.textContent = `${players[uid]?.name || (uid === me ? "Kamu" : "Lawan")}: ${state.pairs[uid]} pasang`;
      return chip;
    })
  );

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
