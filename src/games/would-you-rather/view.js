import { bank } from "./logic.js";

const NEXT_MS = 3200; // jeda melihat hasil sebelum dilema berikutnya
const NEXT_BACKUP_MS = 6500;

let rootEl = null;
let latest = null;
let nextTimer = null;
let nextKey = null;
let lastRevealKey = null;

const questionOf = (id) => bank.find((q) => q.id === id) || { a: "?", b: "?" };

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

export function mount(container, ctx) {
  rootEl = node("div", "game-would-you-rather");
  container.replaceChildren(rootEl);
  lastRevealKey = null;
  update(ctx);
}

function nameOf(ctx, uid) {
  return uid === ctx.me ? "Kamu" : ctx.players[uid]?.name || "Lawan";
}

function optionCard(letter, text, { onPick, marks = [] } = {}) {
  const card = node(onPick ? "button" : "div", "game-would-you-rather__option");
  if (onPick) {
    card.type = "button";
    card.addEventListener("click", onPick);
  }
  card.appendChild(node("span", "game-would-you-rather__letter", letter.toUpperCase()));
  card.appendChild(node("span", "game-would-you-rather__text", text));
  for (const mark of marks) card.appendChild(node("span", "game-would-you-rather__mark", mark));
  if (marks.length) card.classList.add("is-picked");
  return card;
}

function verdict(same) {
  return node("div", same ? "game-would-you-rather__verdict is-match" : "game-would-you-rather__verdict", same ? "Cocok! 🎉" : "Beda 😄");
}

function pickLabels(ctx, entry) {
  const [p0, p1] = ctx.state.playerUids;
  const out = { a: [], b: [] };
  out[entry.c0].push(nameOf(ctx, p0));
  out[entry.c1].push(nameOf(ctx, p1));
  return out;
}

function summary(ctx) {
  const list = node("div", "game-would-you-rather__summary");
  const total = ctx.state.history.length;
  const step = Math.min(160, Math.floor(2400 / Math.max(1, total)));
  ctx.state.history.forEach((entry, i) => {
    const q = questionOf(entry.q);
    const row = node("div", "game-would-you-rather__row");
    row.append(
      node("span", "", `${i + 1}. ${entry.c0 === "a" ? q.a : q.b} / ${entry.c1 === "a" ? q.a : q.b}`),
      node("strong", "", entry.c0 === entry.c1 ? "Cocok" : "Beda")
    );
    if (entry.c0 === entry.c1) row.classList.add("is-match");
    if (ctx.revealing) {
      row.classList.add("is-flip");
      row.style.setProperty("--delay", `${i * step}ms`);
    }
    list.appendChild(row);
  });
  return list;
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
  const parts = [];

  if (state.phase === "done") {
    const key = String(state.history.length);
    if (ctx.revealing && lastRevealKey === key) return;
    lastRevealKey = ctx.revealing ? key : null;
    parts.push(node("p", "game-would-you-rather__progress", "Semua dilema selesai!"));
    parts.push(summary(ctx));
  } else {
    const q = questionOf(state.questions[state.index]);
    parts.push(node("p", "game-would-you-rather__progress", `Dilema ${state.index + 1} dari ${state.questions.length}`));
    parts.push(node("p", "game-would-you-rather__title", "Kamu lebih pilih…"));

    if (state.phase === "choose" && !state.ready[me]) {
      const pick = (choice) => async () => {
        await ctx.saveSecret({ choice, index: state.index });
        await ctx.dispatch({ type: "commit" });
      };
      parts.push(optionCard("a", q.a, { onPick: pick("a") }), optionCard("b", q.b, { onPick: pick("b") }));
    } else if (state.phase === "show") {
      const last = state.history[state.history.length - 1];
      const marks = pickLabels(ctx, last);
      parts.push(optionCard("a", q.a, { marks: marks.a }), optionCard("b", q.b, { marks: marks.b }));
      parts.push(verdict(last.c0 === last.c1));
    } else {
      parts.push(optionCard("a", q.a), optionCard("b", q.b));
      parts.push(
        node("p", "game-would-you-rather__hint", state.phase === "reveal" ? "Membuka pilihan bersama…" : "Pilihanmu terkunci! Menunggu lawan…")
      );
    }
  }

  rootEl.replaceChildren(...parts);
  scheduleNext(ctx);
}

export function unmount() {
  clearNext();
  latest = null;
  lastRevealKey = null;
  if (rootEl) {
    rootEl.remove();
    rootEl = null;
  }
}
