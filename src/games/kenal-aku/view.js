import { bank, subjectUid } from "./logic.js";

const NEXT_MS = 3200;
const NEXT_BACKUP_MS = 6500;

let rootEl = null;
let latest = null;
let nextTimer = null;
let nextKey = null;
let lastRevealKey = null;

const questionOf = (id) => bank.find((q) => q.id === id) || { text: "?", options: [] };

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
  rootEl = node("div", "game-kenal-aku");
  container.replaceChildren(rootEl);
  lastRevealKey = null;
  update(ctx);
}

function nameOf(ctx, uid) {
  return uid === ctx.me ? "Kamu" : ctx.players[uid]?.name || "Lawan";
}

function optionButton(text, { onPick, mark, state } = {}) {
  const card = node(onPick ? "button" : "div", "game-kenal-aku__option", text);
  if (onPick) {
    card.type = "button";
    card.addEventListener("click", onPick);
  }
  if (mark) card.appendChild(node("span", "game-kenal-aku__mark", mark));
  if (state) card.classList.add(state);
  return card;
}

function scoreLine(ctx) {
  const { state } = ctx;
  return node(
    "p",
    "game-kenal-aku__score",
    state.playerUids.map((uid) => `${nameOf(ctx, uid)}: ${state.points[uid]}`).join("  •  ")
  );
}

function summary(ctx) {
  const list = node("div", "game-kenal-aku__summary");
  const total = ctx.state.history.length;
  const step = Math.min(160, Math.floor(2400 / Math.max(1, total)));
  ctx.state.history.forEach((entry, i) => {
    const hit = entry.c0 === entry.c1;
    const q = questionOf(entry.q);
    const row = node("div", "game-kenal-aku__row");
    row.append(
      node("span", "", `${i + 1}. ${q.text}`),
      node("strong", "", hit ? "Kena" : "Meleset")
    );
    if (hit) row.classList.add("is-hit");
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
    parts.push(node("p", "game-kenal-aku__progress", "Semua soal selesai!"));
    parts.push(scoreLine(ctx), summary(ctx));
  } else {
    const q = questionOf(state.questions[state.index]);
    const subject = subjectUid(state);
    const iAmSubject = subject === me;
    parts.push(node("p", "game-kenal-aku__progress", `Soal ${state.index + 1} dari ${state.questions.length}`));
    parts.push(
      node(
        "p",
        "game-kenal-aku__role",
        iAmSubject ? "Kamu subjeknya: jawab dengan jujur tentang dirimu!" : `Tebak jawaban ${nameOf(ctx, subject)}!`
      )
    );
    parts.push(node("h3", "game-kenal-aku__question", q.text));

    if (state.phase === "choose" && !state.ready[me]) {
      q.options.forEach((text, choice) => {
        parts.push(
          optionButton(text, {
            onPick: async () => {
              await ctx.saveSecret({ choice, index: state.index });
              await ctx.dispatch({ type: "commit" });
            }
          })
        );
      });
    } else if (state.phase === "show") {
      const last = state.history[state.history.length - 1];
      const subjIsFirst = subject === state.playerUids[0];
      const subjChoice = subjIsFirst ? last.c0 : last.c1;
      const guessChoice = subjIsFirst ? last.c1 : last.c0;
      q.options.forEach((text, choice) => {
        const marks = [];
        if (choice === subjChoice) marks.push(`Jawaban ${nameOf(ctx, subject)}`);
        if (choice === guessChoice) marks.push("Tebakan");
        parts.push(
          optionButton(text, { mark: marks.join(" • "), state: choice === subjChoice ? "is-answer" : undefined })
        );
      });
      parts.push(node("p", subjChoice === guessChoice ? "game-kenal-aku__verdict is-hit" : "game-kenal-aku__verdict", subjChoice === guessChoice ? "Kena! +1 poin 🎉" : "Meleset 😅"));
    } else {
      q.options.forEach((text) => parts.push(optionButton(text)));
      parts.push(node("p", "game-kenal-aku__hint", state.phase === "reveal" ? "Membuka jawaban bersama…" : "Pilihanmu terkunci! Menunggu lawan…"));
    }
    parts.push(scoreLine(ctx));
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
