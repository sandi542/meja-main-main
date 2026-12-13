import { getTurn, getResult, legalCells, SIZE, CELLS } from "./logic.js";
import { createPlayerAvatar } from "../../components/avatar.js";
import { safeColor } from "../../app/colors.js";

const C = "game-jejak-warna";

let rootEl = null;
let lastKey = null;

function node(tag, className, text) {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text !== undefined) n.textContent = text;
  return n;
}

const nameOf = (ctx, uid) => (uid === ctx.me ? "Kamu" : ctx.players[uid]?.name || "Pemain");
const colorOf = (ctx, uid) => safeColor(ctx.players[uid]?.color);
const DOTS = { 1: "•", 2: "••", 3: "•••" };

export function mount(container, ctx) {
  rootEl = node("div", C);
  container.replaceChildren(rootEl);
  lastKey = null;
  update(ctx);
}

function scoreboard(ctx) {
  const { state } = ctx;
  const turn = getTurn(state);
  const row = node("div", `${C}__players`);
  state.playerUids.forEach((uid) => {
    const placed = state.owners.filter((o) => o === uid).length;
    const chip = node("div", `${C}__player`);
    chip.style.setProperty("--color", colorOf(ctx, uid));
    if (uid === turn) chip.classList.add("is-turn");
    const info = node("span", `${C}__info`);
    info.append(node("span", `${C}__name`, nameOf(ctx, uid)), node("span", "", `${state.scores[uid]} poin • sisa ${state.perPlayer - placed}`));
    chip.append(createPlayerAvatar({ player: ctx.players[uid] || {}, uid, size: 30 }), info);
    row.appendChild(chip);
  });
  return row;
}

function lastMoveText(ctx) {
  const m = ctx.state.lastMove;
  if (!m) return "Stiker pertama boleh di mana saja. Setelah itu harus bersebelahan dengan stikermu.";
  const extra = [];
  if (m.lines) extra.push(`${m.lines} garis +${m.lines * 3}`);
  if (m.jump) extra.push("lompat −1");
  return `${nameOf(ctx, m.uid)} +${m.gained}${extra.length ? ` (${extra.join(", ")})` : ""}`;
}

function board(ctx) {
  const { state, me, isMyTurn } = ctx;
  const legal = isMyTurn && !state.done ? legalCells(state, me) : { cells: [], jump: false };
  const result = state.done ? getResult(state) : null;
  const winners = result?.winnerUids || [];
  const grid = node("div", `${C}__board`);
  grid.setAttribute("role", "grid");
  let order = 0;
  for (let i = 0; i < CELLS; i += 1) {
    const owner = state.owners[i];
    const cell = node("button", `${C}__cell`);
    cell.type = "button";
    cell.dataset.value = String(state.values[i]);
    const label = `Baris ${Math.floor(i / SIZE) + 1} kolom ${(i % SIZE) + 1}, nilai ${state.values[i]}`;
    if (owner) {
      cell.classList.add("is-owned");
      cell.style.setProperty("--color", colorOf(ctx, owner));
      cell.setAttribute("aria-label", `${label}, milik ${nameOf(ctx, owner)}`);
      cell.append(node("span", `${C}__sticker`, String(state.values[i])));
      if (state.lastMove?.index === i && !state.done) cell.classList.add("is-new");
      if (state.done && ctx.revealing && winners.includes(owner)) {
        cell.classList.add("is-glow");
        cell.style.setProperty("--delay", `${order++ * 90}ms`);
      }
      cell.disabled = true;
    } else {
      cell.setAttribute("aria-label", label);
      cell.append(node("span", `${C}__dots`, DOTS[state.values[i]]));
      const ok = legal.cells.includes(i);
      cell.disabled = !ok;
      if (ok) {
        cell.classList.add(legal.jump ? "is-jump" : "is-legal");
        cell.addEventListener("click", () => {
          grid.querySelectorAll("button").forEach((b) => (b.disabled = true));
          ctx.dispatch({ type: "place", index: i }).then((res) => {
            if (!res?.ok) {
              lastKey = null; // ditolak: gambar ulang agar petak bisa diketuk lagi
              update(ctx);
            }
          });
        });
      }
    }
    grid.appendChild(cell);
  }
  return grid;
}

function hint(ctx) {
  const { state, me, isMyTurn } = ctx;
  if (state.done) {
    if (ctx.revealing) return "Menghitung jejak…";
    const r = getResult(state);
    if (r.draw) return "Seri! Semua sama kuat.";
    return `${r.winnerUids.map((uid) => nameOf(ctx, uid)).join(" & ")} paling luas jejaknya!`;
  }
  if (!isMyTurn) return lastMoveText(ctx);
  const { jump } = legalCells(state, me);
  return jump ? "Kamu terkepung! Lompat ke petak kosong mana saja (−1 poin)." : `Giliranmu. ${lastMoveText(ctx)}`;
}

export function update(ctx) {
  if (!rootEl || !ctx?.state) return;
  const { state, me } = ctx;
  const key = JSON.stringify([
    state.owners, state.moves, state.done, ctx.revealing, ctx.isMyTurn, me,
    state.playerUids.map((uid) => [ctx.players[uid]?.name, ctx.players[uid]?.color, ctx.players[uid]?.avatar])
  ]);
  if (key === lastKey) return;
  lastKey = key;
  rootEl.replaceChildren(scoreboard(ctx), board(ctx), node("p", `${C}__hint`, hint(ctx)));
}

export function unmount() {
  lastKey = null;
  if (rootEl) {
    rootEl.remove();
    rootEl = null;
  }
}
