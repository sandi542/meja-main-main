import { getResult } from "./logic.js";
import { createPlayerAvatar } from "../../components/avatar.js";

const NEXT_MS = 4000; // jeda membaca hasil lelang sebelum babak berikutnya
const NEXT_BACKUP_MS = 7500; // pemain lain melanjutkan jika pemain pertama tidak sempat
const QUICK_BIDS = [0, 1, 3, 5];
const C = "game-lelang-bintang";

let rootEl = null;
let latest = null;
let nextTimer = null;
let nextKey = null;
let lastKey = null;
let draftBid = 0;
let draftRound = -1;

function node(tag, className, text) {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text !== undefined) n.textContent = text;
  return n;
}

function button(className, text, onClick) {
  const b = node("button", className, text);
  b.type = "button";
  b.addEventListener("click", onClick);
  return b;
}

const nameOf = (ctx, uid) => (uid === ctx.me ? "Kamu" : ctx.players[uid]?.name || "Pemain");
const avatarOf = (ctx, uid, size) => createPlayerAvatar({ player: ctx.players[uid] || {}, uid, size });

function clearNext() {
  clearTimeout(nextTimer);
  nextTimer = null;
  nextKey = null;
}

export function mount(container, ctx) {
  rootEl = node("div", C);
  container.replaceChildren(rootEl);
  lastKey = null;
  draftRound = -1;
  update(ctx);
}

// Deretan 5 kartu hadiah: yang sudah terjual diberi nama pemenangnya, babak ini disorot.
function prizeStrip(ctx) {
  const { state } = ctx;
  const strip = node("div", `${C}__strip`);
  state.prizes.forEach((prize, i) => {
    const card = node("div", `${C}__mini`);
    card.appendChild(node("strong", "", `⭐${prize}`));
    const past = state.history[i];
    if (past) {
      card.classList.add("is-past");
      card.appendChild(node("span", "", past.winner ? nameOf(ctx, past.winner) : "hangus"));
    } else if (i === state.round && state.phase !== "done") {
      card.classList.add("is-now");
    }
    strip.appendChild(card);
  });
  return strip;
}

function standings(ctx) {
  const { state } = ctx;
  const row = node("div", `${C}__players`);
  for (const uid of state.playerUids) {
    const chip = node("div", `${C}__player`);
    if (state.phase === "bid" && state.ready[uid]) chip.classList.add("is-ready");
    const info = node("span", `${C}__purse`);
    info.append(node("span", `${C}__name`, nameOf(ctx, uid)), node("span", "", `⭐${state.stars[uid]} • 🪙${state.coins[uid]}`));
    chip.append(avatarOf(ctx, uid, 32), info);
    row.appendChild(chip);
  }
  return row;
}

function prizeCard(ctx) {
  const { state } = ctx;
  const card = node("div", `${C}__prize`);
  card.append(
    node("p", `${C}__round`, `Babak ${state.round + 1} dari ${state.prizes.length}`),
    node("p", `${C}__stars`, "⭐".repeat(state.prizes[state.round])),
    node("p", `${C}__worth`, `${state.prizes[state.round]} bintang`)
  );
  return card;
}

function bidPanel(ctx) {
  const { state, me } = ctx;
  const max = state.coins[me];
  if (draftRound !== state.round) {
    draftRound = state.round;
    draftBid = 0;
  }
  draftBid = Math.min(draftBid, max);
  const panel = node("div", `${C}__panel`);
  const amount = node("output", `${C}__amount`, String(draftBid));
  amount.setAttribute("aria-live", "polite");
  const minus = button(`${C}__step`, "−", () => setBid(draftBid - 1));
  const plus = button(`${C}__step`, "+", () => setBid(draftBid + 1));
  minus.setAttribute("aria-label", "Kurangi tawaran");
  plus.setAttribute("aria-label", "Tambah tawaran");
  const quick = node("div", `${C}__quick`);
  const quickBtns = QUICK_BIDS.map((n) => {
    const b = button(`${C}__chip`, String(n), () => setBid(n));
    b.disabled = n > max;
    quick.appendChild(b);
    return b;
  });
  const lock = button(`${C}__lock`, "Kunci tawaran 🔨", async () => {
    const all = panel.querySelectorAll("button");
    all.forEach((b) => (b.disabled = true));
    await ctx.saveSecret({ bid: draftBid, round: state.round });
    const res = await ctx.dispatch({ type: "commit" });
    if (!res?.ok) refresh();
  });

  function refresh() {
    amount.textContent = String(draftBid);
    minus.disabled = draftBid <= 0;
    plus.disabled = draftBid >= max;
    quickBtns.forEach((b, i) => (b.disabled = QUICK_BIDS[i] > max));
    lock.disabled = false;
  }
  function setBid(n) {
    draftBid = Math.max(0, Math.min(max, n));
    refresh();
  }

  const stepper = node("div", `${C}__stepper`);
  stepper.append(minus, amount, plus);
  panel.append(node("p", `${C}__hint`, `Tawaranmu (sisa ${max} koin)`), stepper, quick, lock);
  refresh();
  return panel;
}

function waiting(ctx) {
  const { state } = ctx;
  const left = state.playerUids.filter((uid) => !state.ready[uid]).length;
  const text = state.phase === "reveal" ? "Membuka tawaran…" : `Tawaranmu terkunci! Menunggu ${left} pemain lagi…`;
  return node("p", `${C}__hint`, text);
}

// Hasil satu babak: kartu tawaran membalik serentak, lalu palu mengetuk ke pemenang.
function roundResult(ctx) {
  const { state } = ctx;
  const entry = state.history[state.history.length - 1];
  const wrap = node("div", `${C}__result`);
  const top = Math.max(...Object.values(entry.bids));
  const bids = node("div", `${C}__bids`);
  state.playerUids.forEach((uid, i) => {
    const card = node("div", `${C}__bid`);
    if (uid === entry.winner) card.classList.add("is-winner");
    else if (top > 0 && entry.bids[uid] === top) card.classList.add("is-burnt");
    card.style.setProperty("--delay", `${i * 90}ms`);
    card.append(avatarOf(ctx, uid, 32), node("strong", "", `🪙${entry.bids[uid]}`), node("span", "", nameOf(ctx, uid)));
    bids.appendChild(card);
  });
  let verdict = "Tidak ada yang menawar. Kartu hangus.";
  if (entry.winner) verdict = `🔨 Terjual! ${nameOf(ctx, entry.winner)} mendapat ⭐${entry.prize}`;
  else if (top > 0) verdict = "Tawaran tertinggi seri! Koin mereka hangus.";
  wrap.append(bids, node("p", `${C}__verdict`, verdict));
  return wrap;
}

function finalBoard(ctx) {
  const { state } = ctx;
  const result = getResult(state);
  const score = (uid) => state.stars[uid] * 1000 + state.coins[uid];
  const ranked = [...state.playerUids].sort((x, y) => score(y) - score(x));
  const board = node("div", `${C}__final`);
  ranked.forEach((uid, rank) => {
    const row = node("div", `${C}__rank`);
    if (!ctx.revealing && result?.winnerUids.includes(uid)) row.classList.add("is-winner");
    if (ctx.revealing) {
      row.classList.add("is-rise");
      row.style.setProperty("--delay", `${(ranked.length - 1 - rank) * 400}ms`);
    }
    row.append(
      avatarOf(ctx, uid, 40),
      node("span", `${C}__name`, nameOf(ctx, uid)),
      node("strong", "", `⭐${state.stars[uid]} • 🪙${state.coins[uid]}`)
    );
    board.appendChild(row);
  });
  return board;
}

function scheduleNext(ctx) {
  const { state, me } = ctx;
  if (state.phase !== "show") return clearNext();
  const key = String(state.round);
  if (nextKey === key) return;
  clearNext();
  nextKey = key;
  const first = state.playerUids[0] === me;
  nextTimer = setTimeout(() => {
    if (latest?.state.phase === "show" && String(latest.state.round) === key) {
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
  // dan angka tawaran yang sedang dipilih tidak ter-reset.
  const key = JSON.stringify([
    state.phase, state.round, state.ready, state.coins, state.history.length, ctx.revealing, me,
    state.playerUids.map((uid) => [ctx.players[uid]?.name, ctx.players[uid]?.color, ctx.players[uid]?.avatar])
  ]);
  if (key === lastKey) return;
  lastKey = key;
  const parts = [];

  if (state.phase === "done") {
    parts.push(node("p", `${C}__lead`, ctx.revealing ? "Menghitung bintang…" : "Hasil lelang"), finalBoard(ctx));
    if (!ctx.revealing) parts.push(roundResult(ctx)); // babak terakhir langsung selesai tanpa tahap hasil
  } else {
    parts.push(prizeStrip(ctx), standings(ctx));
    if (state.phase === "show") parts.push(roundResult(ctx));
    else {
      parts.push(prizeCard(ctx));
      parts.push(state.phase === "bid" && !state.ready[me] ? bidPanel(ctx) : waiting(ctx));
    }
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
