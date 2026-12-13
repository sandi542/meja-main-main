import { bank, tally, getResult } from "./logic.js";
import { createPlayerAvatar } from "../../components/avatar.js";

const NEXT_MS = 4000; // jeda membaca hasil suara sebelum pernyataan berikutnya
const NEXT_BACKUP_MS = 7500; // pemain lain melanjutkan jika pemain pertama tidak sempat

let rootEl = null;
let latest = null;
let nextTimer = null;
let nextKey = null;
let lastKey = null;

const textOf = (id) => bank.find((q) => q.id === id)?.text || "…";

function node(tag, className, text) {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text !== undefined) n.textContent = text;
  return n;
}

function clearNext() {
  clearTimeout(nextTimer);
  nextTimer = null;
  nextKey = null;
}

const nameOf = (ctx, uid) => (uid === ctx.me ? "Kamu" : ctx.players[uid]?.name || "Pemain");

function avatarOf(ctx, uid, size) {
  return createPlayerAvatar({ player: ctx.players[uid] || {}, uid, size });
}

export function mount(container, ctx) {
  rootEl = node("div", "game-siapa-paling-mungkin");
  container.replaceChildren(rootEl);
  lastKey = null;
  update(ctx);
}

function statementCard(ctx) {
  const { state } = ctx;
  const card = node("div", "game-siapa-paling-mungkin__card");
  card.append(
    node("p", "game-siapa-paling-mungkin__progress", `Pernyataan ${state.index + 1} dari ${state.statements.length}`),
    node("p", "game-siapa-paling-mungkin__lead", "Siapa yang paling mungkin…"),
    node("p", "game-siapa-paling-mungkin__text", textOf(state.statements[state.index]))
  );
  return card;
}

function pickGrid(ctx) {
  const { state } = ctx;
  const grid = node("div", "game-siapa-paling-mungkin__grid");
  for (const uid of state.playerUids) {
    const btn = node("button", "game-siapa-paling-mungkin__pick");
    btn.type = "button";
    btn.append(avatarOf(ctx, uid, 48), node("span", "game-siapa-paling-mungkin__name", nameOf(ctx, uid)));
    btn.addEventListener("click", async () => {
      grid.querySelectorAll("button").forEach((b) => (b.disabled = true));
      await ctx.saveSecret({ target: uid, index: state.index });
      const res = await ctx.dispatch({ type: "commit" });
      if (!res?.ok) grid.querySelectorAll("button").forEach((b) => (b.disabled = false));
    });
    grid.appendChild(btn);
  }
  return grid;
}

function waitingList(ctx) {
  const { state } = ctx;
  const done = state.playerUids.filter((uid) => state.ready[uid]).length;
  const text =
    state.phase === "reveal"
      ? "Membuka suara…"
      : `Pilihanmu terkunci! Menunggu ${state.playerUids.length - done} pemain lagi…`;
  const wrap = node("div", "game-siapa-paling-mungkin__waiting");
  wrap.appendChild(node("p", "game-siapa-paling-mungkin__hint", text));
  const row = node("div", "game-siapa-paling-mungkin__ready-row");
  for (const uid of state.playerUids) {
    const chip = node("span", "game-siapa-paling-mungkin__ready");
    if (state.ready[uid]) chip.classList.add("is-ready");
    chip.append(avatarOf(ctx, uid, 28), node("span", "", state.ready[uid] ? "✓" : "…"));
    row.appendChild(chip);
  }
  wrap.appendChild(row);
  return wrap;
}

// Hasil satu pernyataan: suara per pemain (urut terbanyak) dan siapa memilih siapa.
function voteResult(ctx, entry) {
  const { state } = ctx;
  const { counts, chosen } = tally(state.playerUids, entry.votes);
  const total = state.playerUids.length;
  const list = node("div", "game-siapa-paling-mungkin__votes");
  [...state.playerUids]
    .sort((x, y) => counts[y] - counts[x])
    .forEach((uid, i) => {
      const row = node("div", "game-siapa-paling-mungkin__vote");
      if (chosen.includes(uid)) row.classList.add("is-top");
      const bar = node("span", "game-siapa-paling-mungkin__bar");
      bar.style.setProperty("--fill", `${Math.round((counts[uid] / total) * 100)}%`);
      bar.style.setProperty("--delay", `${i * 120}ms`);
      const voters = state.playerUids.filter((v) => entry.votes[v] === uid).map((v) => nameOf(ctx, v));
      const info = node("span", "game-siapa-paling-mungkin__info");
      info.append(
        node("strong", "", `${nameOf(ctx, uid)} • ${counts[uid]} suara`),
        node("span", "game-siapa-paling-mungkin__voters", voters.length ? `dipilih ${voters.join(", ")}` : "tidak dipilih")
      );
      row.append(avatarOf(ctx, uid, 36), info, bar);
      list.appendChild(row);
    });
  return list;
}

function pointsRow(ctx) {
  const { state } = ctx;
  const row = node("div", "game-siapa-paling-mungkin__points");
  for (const uid of state.playerUids) {
    row.appendChild(node("span", "game-siapa-paling-mungkin__point", `${nameOf(ctx, uid)}: ${state.points[uid]}`));
  }
  return row;
}

// Papan poin akhir: saat pengungkapan, baris muncul dari poin terendah ke tertinggi.
function finalBoard(ctx) {
  const { state } = ctx;
  const result = getResult(state);
  const ranked = [...state.playerUids].sort((x, y) => state.points[y] - state.points[x]);
  const board = node("div", "game-siapa-paling-mungkin__final");
  ranked.forEach((uid, rank) => {
    const row = node("div", "game-siapa-paling-mungkin__rank");
    if (!ctx.revealing && result?.winnerUids.includes(uid)) row.classList.add("is-winner");
    if (ctx.revealing) {
      row.classList.add("is-rise");
      row.style.setProperty("--delay", `${(ranked.length - 1 - rank) * 400}ms`);
    }
    row.append(
      avatarOf(ctx, uid, 40),
      node("span", "game-siapa-paling-mungkin__name", nameOf(ctx, uid)),
      node("strong", "", `${state.points[uid]} poin`)
    );
    board.appendChild(row);
  });
  return board;
}

function scheduleNext(ctx) {
  const { state, me } = ctx;
  if (state.phase !== "show") return clearNext();
  const key = String(state.index);
  if (nextKey === key) return;
  clearNext();
  nextKey = key;
  const first = state.playerUids[0] === me;
  nextTimer = setTimeout(() => {
    if (latest?.state.phase === "show" && String(latest.state.index) === key) {
      // Ditolak (mis. permainan dijeda): kosongkan kunci agar dijadwalkan lagi pada pembaruan berikutnya
      latest
        .dispatch({ type: "next" }, { silent: true })
        .then((res) => {
          if (!res?.ok && nextKey === key) nextKey = null;
        })
        .catch(() => {
          if (nextKey === key) nextKey = null;
        });
    }
  }, first ? NEXT_MS : NEXT_BACKUP_MS);
}

export function update(ctx) {
  if (!rootEl || !ctx?.state) return;
  latest = ctx;
  const { state, me } = ctx;
  scheduleNext(ctx);
  // Room diperbarui terus (detak koneksi); gambar ulang hanya jika isinya berubah agar animasi
  // batang suara dan papan poin tidak mulai lagi dari awal.
  const key = JSON.stringify([
    state.phase, state.index, state.ready, state.points, state.history.length, ctx.revealing, me,
    state.playerUids.map((uid) => [ctx.players[uid]?.name, ctx.players[uid]?.color, ctx.players[uid]?.avatar])
  ]);
  if (key === lastKey) return;
  lastKey = key;
  const parts = [];

  if (state.phase === "done") {
    parts.push(node("p", "game-siapa-paling-mungkin__lead", ctx.revealing ? "Menghitung poin…" : "Hasil akhir"));
    parts.push(finalBoard(ctx));
  } else {
    parts.push(pointsRow(ctx), statementCard(ctx));
    if (state.phase === "choose" && !state.ready[me]) parts.push(pickGrid(ctx));
    else if (state.phase === "show") parts.push(voteResult(ctx, state.history[state.history.length - 1]));
    else parts.push(waitingList(ctx));
  }

  rootEl.replaceChildren(...parts);
}

export function unmount() {
  clearNext();
  latest = null;
  lastKey = null;
  if (rootEl) {
    rootEl.remove();
    rootEl = null;
  }
}
