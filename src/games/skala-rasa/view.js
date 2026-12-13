import { bank, guideOf, guessersOf, clueProblem, teamTitle, CLUE_MAX, MIN_VALUE, MAX_VALUE, MAX_POINTS } from "./logic.js";
import { createPlayerAvatar } from "../../components/avatar.js";

const NEXT_MS = 5000; // jeda membaca hasil sebelum babak berikutnya
const NEXT_BACKUP_MS = 8500; // pemain lain melanjutkan jika pemain pertama tidak sempat
const C = "game-skala-rasa";
const VALUES = Array.from({ length: MAX_VALUE - MIN_VALUE + 1 }, (_, i) => MIN_VALUE + i);

let rootEl = null;
let latest = null;
let nextTimer = null;
let nextKey = null;
let lastKey = null;
let pendingTarget = null; // babak yang targetnya sedang disimpan, agar tidak dibuat dua kali
let draftClue = "";
let draftGuess = null;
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

const promptOf = (id) => bank.find((p) => p.id === id) || { left: "…", right: "…" };
const nameOf = (ctx, uid) => (uid === ctx.me ? "Kamu" : ctx.players[uid]?.name || "Pemain");
const avatarOf = (ctx, uid, size) => createPlayerAvatar({ player: ctx.players[uid] || {}, uid, size });
const randomTarget = () => MIN_VALUE + (crypto.getRandomValues(new Uint32Array(1))[0] % VALUES.length);

// Target milik babak ini: babak dan kutubnya harus cocok agar rahasia ronde sebelumnya tidak terpakai.
function myTarget(ctx) {
  const { state, mySecret } = ctx;
  if (mySecret?.round === state.round && mySecret.prompt === state.prompts[state.round]) return mySecret.target;
  return null;
}

// Penunjuk mengacak targetnya sendiri di perangkatnya (logic.js tidak boleh memakai keacakan bebas).
function ensureTarget(ctx) {
  const { state, me } = ctx;
  if (myTarget(ctx) !== null) pendingTarget = null; // sudah tersimpan; jika nanti dihapus (Main lagi), buat lagi
  if (state.phase !== "clue" || guideOf(state) !== me || myTarget(ctx) !== null) return;
  const key = `${state.round}:${state.prompts[state.round]}`;
  if (pendingTarget === key) return;
  pendingTarget = key;
  ctx.saveSecret({ target: randomTarget(), round: state.round, prompt: state.prompts[state.round] }).catch(() => {
    pendingTarget = null;
  });
}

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

function header(ctx) {
  const { state } = ctx;
  const row = node("div", `${C}__header`);
  row.append(
    node("span", `${C}__pill`, `Babak ${Math.min(state.round + 1, state.guides.length)} dari ${state.guides.length}`),
    node("span", `${C}__pill`, `Skor tim ${state.teamScore}/${state.guides.length * MAX_POINTS}`)
  );
  return row;
}

// Bilah skala 1–10 di antara dua kutub, dengan penanda opsional (target, tebakan).
function scale(promptId, marks = []) {
  const p = promptOf(promptId);
  const wrap = node("div", `${C}__scale`);
  const poles = node("div", `${C}__poles`);
  poles.append(node("span", `${C}__pole is-left`, `◀ ${p.left}`), node("span", `${C}__pole is-right`, `${p.right} ▶`));
  const bar = node("div", `${C}__bar`);
  for (const v of VALUES) bar.appendChild(node("span", `${C}__tick`, String(v)));
  for (const m of marks) {
    const pin = node("span", `${C}__pin ${m.className}`, m.label);
    pin.style.setProperty("--pos", `${((m.value - MIN_VALUE + 0.5) / VALUES.length) * 100}%`);
    bar.appendChild(pin);
  }
  wrap.append(poles, bar);
  return wrap;
}

function guideRow(ctx) {
  const guide = guideOf(ctx.state);
  const row = node("div", `${C}__guide`);
  row.append(avatarOf(ctx, guide, 32), node("span", "", guide === ctx.me ? "Kamu Penunjuk" : `Penunjuk: ${nameOf(ctx, guide)}`));
  return row;
}

function cluePanel(ctx) {
  const { state } = ctx;
  const target = myTarget(ctx);
  const parts = [];
  if (target === null) {
    parts.push(scale(state.prompts[state.round]), node("p", `${C}__hint`, "Menyiapkan target rahasia…"));
    return parts;
  }
  parts.push(scale(state.prompts[state.round], [{ value: target, className: "is-target", label: "🎯" }]));
  parts.push(node("p", `${C}__hint`, `Target rahasiamu: ${target}. Beri petunjuk tanpa angka.`));
  const form = node("form", `${C}__clue-form`);
  const input = node("input", `${C}__input`);
  input.type = "text";
  input.maxLength = CLUE_MAX;
  input.placeholder = "Contoh: es teh manis";
  input.value = draftClue;
  input.setAttribute("aria-label", "Petunjuk");
  const error = node("p", `${C}__error`);
  error.hidden = true;
  const send = node("button", `${C}__primary`, "Kirim petunjuk");
  send.type = "submit";
  input.addEventListener("input", () => {
    draftClue = input.value;
  });
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const problem = clueProblem(input.value);
    error.textContent = problem || "";
    error.hidden = !problem;
    if (problem) return;
    send.disabled = true;
    const res = await ctx.dispatch({ type: "clue", text: input.value });
    if (!res?.ok) send.disabled = false;
  });
  form.append(input, send);
  parts.push(form, error);
  return parts;
}

function clueCard(ctx) {
  const card = node("div", `${C}__clue`);
  card.append(node("span", `${C}__clue-label`, "Petunjuk"), node("p", `${C}__clue-text`, `“${ctx.state.clue}”`));
  return card;
}

function guessPanel(ctx) {
  const { state } = ctx;
  const panel = node("div", `${C}__panel`);
  const grid = node("div", `${C}__numbers`);
  const lock = button(`${C}__primary`, "Kunci tebakan", async () => {
    panel.querySelectorAll("button").forEach((b) => (b.disabled = true));
    const res = await ctx.dispatch({ type: "guess", value: draftGuess });
    if (!res?.ok) refresh();
  });
  const btns = VALUES.map((v) => {
    const b = button(`${C}__number`, String(v), () => {
      draftGuess = v;
      refresh();
    });
    grid.appendChild(b);
    return b;
  });
  function refresh() {
    btns.forEach((b, i) => {
      const on = VALUES[i] === draftGuess;
      b.classList.toggle("is-picked", on);
      b.setAttribute("aria-pressed", String(on));
      b.disabled = false;
    });
    lock.disabled = draftGuess === null;
  }
  panel.append(node("p", `${C}__hint`, "Diskusikan, lalu pilih angkamu:"), grid, lock);
  refresh();
  return panel;
}

function guessChips(ctx) {
  const { state } = ctx;
  const row = node("div", `${C}__chips`);
  for (const uid of guessersOf(state)) {
    const chip = node("span", `${C}__chip`);
    const value = state.guesses[uid];
    if (value !== undefined) chip.classList.add("is-ready");
    chip.append(avatarOf(ctx, uid, 26), node("span", "", value !== undefined ? `${nameOf(ctx, uid)}: ${value}` : `${nameOf(ctx, uid)}…`));
    row.appendChild(chip);
  }
  return row;
}

// Hasil babak: jarum target meluncur ke angka rahasia, lalu tebakan tim dan poinnya.
function roundResult(ctx, entry) {
  const wrap = node("div", `${C}__result`);
  wrap.append(
    scale(entry.prompt, [
      { value: entry.guess, className: "is-guess", label: "👥" },
      { value: entry.target, className: "is-target is-slide", label: "🎯" }
    ]),
    node("p", `${C}__verdict`, `Target ${entry.target}, tebakan tim ${entry.guess} → +${entry.points} poin`),
    node("p", `${C}__hint`, `Petunjuk ${nameOf(ctx, entry.guide)}: “${entry.clue}”`)
  );
  return wrap;
}

function finalBoard(ctx) {
  const { state } = ctx;
  const board = node("div", `${C}__final`);
  const total = state.guides.length * MAX_POINTS;
  const score = node("p", `${C}__score`, ctx.revealing ? "…" : `${state.teamScore} / ${total}`);
  board.append(node("p", `${C}__lead`, ctx.revealing ? "Menghitung skor tim…" : teamTitle(state.teamScore)), score);
  state.history.forEach((h, i) => {
    const row = node("div", `${C}__row`);
    if (ctx.revealing) {
      row.classList.add("is-rise");
      row.style.setProperty("--delay", `${i * 300}ms`);
    }
    const p = promptOf(h.prompt);
    row.append(
      node("span", `${C}__row-poles`, `${p.left} ↔ ${p.right}`),
      node("span", `${C}__row-clue`, `“${h.clue}” • 🎯${h.target} • 👥${h.guess}`),
      node("strong", "", `+${h.points}`)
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
  ensureTarget(ctx);
  if (draftRound !== state.round) {
    draftRound = state.round;
    draftClue = "";
    draftGuess = null;
  }
  // Room diperbarui terus (detak koneksi); gambar ulang hanya jika isinya berubah agar animasi
  // dan isian petunjuk tidak ter-reset.
  const key = JSON.stringify([
    state.phase, state.round, state.clue, state.guesses, state.history.length, ctx.revealing, me, myTarget(ctx),
    state.playerUids.map((uid) => [ctx.players[uid]?.name, ctx.players[uid]?.color, ctx.players[uid]?.avatar])
  ]);
  if (key === lastKey) return;
  lastKey = key;
  const parts = [];
  const guide = guideOf(state);

  if (state.phase === "done") {
    parts.push(finalBoard(ctx));
  } else if (state.phase === "show") {
    parts.push(header(ctx), roundResult(ctx, state.history[state.history.length - 1]));
  } else {
    parts.push(header(ctx), guideRow(ctx));
    if (state.phase === "clue") {
      if (guide === me) parts.push(...cluePanel(ctx));
      else parts.push(scale(state.prompts[state.round]), node("p", `${C}__hint`, `Menunggu petunjuk dari ${nameOf(ctx, guide)}…`));
    } else {
      const marks = guide === me && myTarget(ctx) !== null ? [{ value: myTarget(ctx), className: "is-target", label: "🎯" }] : [];
      parts.push(scale(state.prompts[state.round], marks), clueCard(ctx));
      if (state.phase === "guess" && guide !== me && !(me in state.guesses)) parts.push(guessPanel(ctx));
      else parts.push(node("p", `${C}__hint`, state.phase === "reveal" ? "Membuka target…" : "Menunggu tebakan…"), guessChips(ctx));
    }
  }
  rootEl.replaceChildren(...parts);
}

export function unmount() {
  clearNext();
  latest = null;
  lastKey = null;
  pendingTarget = null;
  if (rootEl) {
    rootEl.remove();
    rootEl = null;
  }
}
