import { bank, guestOf, scoreGuess, getResult, ITEM_COUNT } from "./logic.js";
import { createPlayerAvatar } from "../../components/avatar.js";

const NEXT_MS = 5000; // jeda membaca hasil sebelum babak berikutnya
const NEXT_BACKUP_MS = 8500; // pemain lain melanjutkan jika pemain pertama tidak sempat
const C = "game-tebak-urutan";

let rootEl = null;
let latest = null;
let nextTimer = null;
let nextKey = null;
let lastKey = null;
let draft = [];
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

const topicOf = (id) => bank.find((t) => t.id === id) || { title: "…", items: ["…", "…", "…", "…"] };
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

function topicCard(ctx, topicId, guest) {
  const { state } = ctx;
  const card = node("div", `${C}__card`);
  const who = node("div", `${C}__guest`);
  who.append(avatarOf(ctx, guest, 36), node("span", "", guest === ctx.me ? "Kamu Bintang Tamu" : `Bintang Tamu: ${nameOf(ctx, guest)}`));
  card.append(
    node("p", `${C}__progress`, `Babak ${Math.min(state.round + 1, state.guests.length)} dari ${state.guests.length}`),
    node("p", `${C}__title`, topicOf(topicId).title),
    who
  );
  return card;
}

function pointsRow(ctx) {
  const { state } = ctx;
  const row = node("div", `${C}__points`);
  for (const uid of state.playerUids) {
    const chip = node("span", `${C}__point`, `${nameOf(ctx, uid)}: ${state.points[uid]}`);
    if (state.phase === "rank" && state.ready[uid]) chip.classList.add("is-ready");
    row.appendChild(chip);
  }
  return row;
}

// Ketuk hal satu per satu dari #1 sampai #4; ketuk lagi untuk melepas nomornya.
function rankPanel(ctx) {
  const { state, me } = ctx;
  if (draftRound !== state.round) {
    draftRound = state.round;
    draft = [];
  }
  const items = topicOf(state.topics[state.round]).items;
  const guest = guestOf(state);
  const panel = node("div", `${C}__panel`);
  const hint = guest === me ? "Ketuk dari yang paling kamu suka (#1) sampai #4." : `Ketuk sesuai tebakanmu: favorit #1 ${nameOf(ctx, guest)} sampai #4.`;
  const list = node("div", `${C}__items`);
  const reset = button(`${C}__ghost`, "Ulangi", () => {
    draft = [];
    refresh();
  });
  const lock = button(`${C}__lock`, "Kunci urutan", async () => {
    panel.querySelectorAll("button").forEach((b) => (b.disabled = true));
    await ctx.saveSecret({ order: [...draft], round: state.round });
    const res = await ctx.dispatch({ type: "commit" });
    if (!res?.ok) refresh();
  });
  const itemBtns = items.map((text, idx) => {
    const b = button(`${C}__item`, "", () => {
      draft = draft.includes(idx) ? draft.filter((n) => n !== idx) : [...draft, idx];
      refresh();
    });
    b.append(node("span", `${C}__badge`), node("span", `${C}__label`, text));
    list.appendChild(b);
    return b;
  });

  function refresh() {
    itemBtns.forEach((b, idx) => {
      const pos = draft.indexOf(idx);
      b.classList.toggle("is-picked", pos >= 0);
      b.firstChild.textContent = pos >= 0 ? `#${pos + 1}` : "";
      b.setAttribute("aria-pressed", String(pos >= 0));
      b.disabled = false;
    });
    reset.disabled = draft.length === 0;
    lock.disabled = draft.length !== ITEM_COUNT;
  }

  const actions = node("div", `${C}__actions`);
  actions.append(reset, lock);
  panel.append(node("p", `${C}__hint`, hint), list, actions);
  refresh();
  return panel;
}

function waiting(ctx) {
  const { state } = ctx;
  const left = state.playerUids.filter((uid) => !state.ready[uid]).length;
  return node("p", `${C}__hint`, state.phase === "reveal" ? "Membuka urutan…" : `Urutanmu terkunci! Menunggu ${left} pemain lagi…`);
}

// Hasil babak: urutan asli dibuka dari #4 ke #1, lalu baris tebakan tiap penebak.
function roundResult(ctx) {
  const { state } = ctx;
  const entry = state.history[state.history.length - 1];
  const items = topicOf(entry.topic).items;
  const truth = entry.orders[entry.guest];
  const wrap = node("div", `${C}__result`);
  const ranks = node("ol", `${C}__truth`);
  truth.forEach((idx, pos) => {
    const li = node("li", `${C}__slot`);
    li.style.setProperty("--delay", `${(ITEM_COUNT - 1 - pos) * 250}ms`);
    li.append(node("span", `${C}__badge`, `#${pos + 1}`), node("span", `${C}__label`, items[idx]));
    ranks.appendChild(li);
  });
  wrap.append(node("p", `${C}__hint`, `Urutan asli ${nameOf(ctx, entry.guest)}`), ranks);

  for (const uid of state.playerUids) {
    if (uid === entry.guest) continue;
    const guess = entry.orders[uid];
    const row = node("div", `${C}__guess`);
    const marks = node("span", `${C}__marks`, guess.map((n, i) => (n === truth[i] ? "✅" : "❌")).join(""));
    row.append(avatarOf(ctx, uid, 28), node("span", `${C}__name`, nameOf(ctx, uid)), marks, node("strong", "", `+${scoreGuess(truth, guess)}`));
    wrap.appendChild(row);
  }
  return wrap;
}

function finalBoard(ctx) {
  const { state } = ctx;
  const result = getResult(state);
  const ranked = [...state.playerUids].sort((x, y) => state.points[y] - state.points[x]);
  const board = node("div", `${C}__final`);
  ranked.forEach((uid, rank) => {
    const row = node("div", `${C}__rank`);
    if (!ctx.revealing && result?.winnerUids.includes(uid)) row.classList.add("is-winner");
    if (ctx.revealing) {
      row.classList.add("is-rise");
      row.style.setProperty("--delay", `${(ranked.length - 1 - rank) * 400}ms`);
    }
    row.append(avatarOf(ctx, uid, 40), node("span", `${C}__name`, nameOf(ctx, uid)), node("strong", "", `${state.points[uid]} poin`));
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
  // dan urutan yang sedang disusun tidak ter-reset.
  const key = JSON.stringify([
    state.phase, state.round, state.ready, state.points, state.history.length, ctx.revealing, me,
    state.playerUids.map((uid) => [ctx.players[uid]?.name, ctx.players[uid]?.color, ctx.players[uid]?.avatar])
  ]);
  if (key === lastKey) return;
  lastKey = key;
  const parts = [];

  if (state.phase === "done") {
    parts.push(node("p", `${C}__lead`, ctx.revealing ? "Menghitung poin…" : "Hasil akhir"), finalBoard(ctx));
    if (!ctx.revealing) {
      // babak terakhir langsung selesai tanpa tahap hasil, jadi hasilnya ditampilkan di sini
      const last = state.history[state.history.length - 1];
      parts.push(node("p", `${C}__lead`, `Babak terakhir: ${topicOf(last.topic).title}`), roundResult(ctx));
    }
  } else if (state.phase === "show") {
    const entry = state.history[state.history.length - 1];
    parts.push(pointsRow(ctx), topicCard(ctx, entry.topic, entry.guest), roundResult(ctx));
  } else {
    parts.push(pointsRow(ctx), topicCard(ctx, state.topics[state.round], guestOf(state)));
    parts.push(state.phase === "rank" && !state.ready[me] ? rankPanel(ctx) : waiting(ctx));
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
