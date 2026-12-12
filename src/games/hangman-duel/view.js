import { MIN_LEN, MAX_LEN, MAX_HINT, cleanWord, setterUid, guesserUid } from "./logic.js";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

let rootEl = null;
let wordDraft = "";
let hintDraft = "";
let lastRevealKey = null;

function node(tag, className, text) {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text !== undefined) n.textContent = text;
  return n;
}

export function mount(container, ctx) {
  rootEl = node("div", "game-hangman-duel");
  container.replaceChildren(rootEl);
  wordDraft = "";
  hintDraft = "";
  lastRevealKey = null;
  update(ctx);
}

function nameOf(ctx, uid) {
  return uid === ctx.me ? "Kamu" : ctx.players[uid]?.name || "Lawan";
}

function balloons(state) {
  const row = node("div", "game-hangman-duel__balloons");
  row.setAttribute("aria-label", `Balon tersisa ${state.lives - state.wrong} dari ${state.lives}`);
  for (let i = 0; i < state.lives; i += 1) {
    const popped = i >= state.lives - state.wrong;
    row.appendChild(node("span", popped ? "game-hangman-duel__balloon is-popped" : "game-hangman-duel__balloon", popped ? "💥" : "🎈"));
  }
  return row;
}

function wordBoxes(letters, { stagger = false } = {}) {
  const row = node("div", "game-hangman-duel__word");
  letters.forEach((ch, i) => {
    const box = node("span", "game-hangman-duel__letter", ch || "");
    if (stagger) {
      box.classList.add("is-pop");
      box.style.setProperty("--delay", `${i * 160}ms`);
    }
    row.appendChild(box);
  });
  return row;
}

function babakSummary(state, ctx) {
  const list = node("ul", "game-hangman-duel__summary");
  state.babaks.forEach((b, i) => {
    const guesser = state.playerUids[(i + 1) % 2];
    list.appendChild(
      node("li", "", `Babak ${i + 1}: kata “${b.word}” — ${nameOf(ctx, guesser)} ${b.ok ? "berhasil" : "gagal"} (${b.wrong} salah)`)
    );
  });
  return list;
}

function setupForm(ctx) {
  const form = node("form", "game-hangman-duel__form");
  const word = node("input", "game-hangman-duel__input");
  word.type = "text";
  word.maxLength = MAX_LEN;
  word.autocomplete = "off";
  word.placeholder = `Kata rahasia (${MIN_LEN}–${MAX_LEN} huruf)`;
  word.value = wordDraft;
  word.setAttribute("aria-label", "Kata rahasia");
  word.addEventListener("input", () => {
    word.value = cleanWord(word.value);
    wordDraft = word.value;
  });
  const hint = node("input", "game-hangman-duel__input");
  hint.type = "text";
  hint.maxLength = MAX_HINT;
  hint.placeholder = "Petunjuk kategori (boleh kosong)";
  hint.value = hintDraft;
  hint.setAttribute("aria-label", "Petunjuk kategori");
  hint.addEventListener("input", () => {
    hintDraft = hint.value;
  });
  const btn = node("button", "game-hangman-duel__btn", "Kunci kata");
  btn.type = "submit";
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const w = cleanWord(word.value);
    if (w.length < MIN_LEN || w.length > MAX_LEN) {
      word.setCustomValidity(`Kata harus ${MIN_LEN}–${MAX_LEN} huruf A–Z.`);
      word.reportValidity();
      word.setCustomValidity("");
      return;
    }
    btn.disabled = true;
    await ctx.saveSecret({ word: w, babak: ctx.state.babak });
    const res = await ctx.dispatch({ type: "lock", length: w.length, hint: hint.value.trim() });
    if (res?.ok) {
      wordDraft = "";
      hintDraft = "";
    } else {
      btn.disabled = false;
    }
  });
  form.append(word, hint, btn);
  return form;
}

function keyboard(ctx, enabled) {
  const { state } = ctx;
  const pad = node("div", "game-hangman-duel__keys");
  for (const letter of LETTERS) {
    const used = state.guessed.includes(letter);
    const hit = used && state.masked.includes(letter);
    let cls = "game-hangman-duel__key";
    if (hit) cls += " is-hit";
    else if (used) cls += " is-miss";
    const key = node("button", cls, letter);
    key.type = "button";
    key.disabled = !enabled || used;
    key.addEventListener("click", () => ctx.dispatch({ type: "guess", letter }));
    pad.appendChild(key);
  }
  return pad;
}

export function update(ctx) {
  if (!rootEl || !ctx?.state) return;
  const { state, me } = ctx;
  const parts = [];
  const iAmSetter = me === setterUid(state);

  if (state.phase === "done") {
    // Jangan ulang animasi huruf saat ada pembaruan lain selama jeda
    const key = JSON.stringify(state.babaks);
    if (ctx.revealing && lastRevealKey === key) return;
    lastRevealKey = ctx.revealing ? key : null;
    const last = state.babaks[state.babaks.length - 1];
    parts.push(node("p", "game-hangman-duel__hint", "Kata babak terakhir:"));
    parts.push(wordBoxes(last.word.split(""), { stagger: Boolean(ctx.revealing) }));
    parts.push(babakSummary(state, ctx));
  } else if (state.phase === "setup") {
    parts.push(node("p", "game-hangman-duel__hint", `Babak ${state.babak + 1} dari 2`));
    if (state.babaks.length) parts.push(babakSummary(state, ctx));
    if (iAmSetter) {
      parts.push(node("p", "game-hangman-duel__hint", "Giliranmu membuat kata rahasia untuk lawan."));
      parts.push(setupForm(ctx));
    } else {
      parts.push(node("p", "game-hangman-duel__hint", `${nameOf(ctx, setterUid(state))} sedang membuat kata…`));
    }
  } else {
    const guesser = guesserUid(state);
    const iAmGuesser = me === guesser;
    let status = `${nameOf(ctx, guesser)} menebak kata buatanmu.`;
    if (iAmGuesser) status = "Tebak satu huruf!";
    if (state.pending) status = `Huruf ${state.pending} sedang diperiksa…`;
    if (state.phase === "needword") status = "Nyawa habis! Kata sedang dibuka…";
    parts.push(node("p", "game-hangman-duel__hint", `Babak ${state.babak + 1} dari 2 • ${status}`));
    if (state.hint) parts.push(node("p", "game-hangman-duel__category", `Petunjuk: ${state.hint}`));
    parts.push(balloons(state), wordBoxes(state.masked));
    parts.push(keyboard(ctx, iAmGuesser && ctx.isMyTurn && !state.pending && state.phase === "guess"));
  }

  const hadFocus = rootEl.contains(document.activeElement) && document.activeElement.tagName === "INPUT";
  const focusIdx = hadFocus ? [...rootEl.querySelectorAll("input")].indexOf(document.activeElement) : -1;
  rootEl.replaceChildren(...parts);
  if (focusIdx >= 0) rootEl.querySelectorAll("input")[focusIdx]?.focus();
}

export function unmount() {
  if (rootEl) {
    rootEl.remove();
    rootEl = null;
  }
  lastRevealKey = null;
  wordDraft = "";
  hintDraft = "";
}
