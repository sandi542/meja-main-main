import { MIN_NUMBER, MAX_NUMBER, possibleRange } from "./logic.js";

let rootEl = null;
let draft = "";
let lastRevealKey = null;

const HINT_TEXT = {
  higher: "Lebih tinggi ↑",
  lower: "Lebih rendah ↓",
  hit: "Tepat! 🎯",
  timeout: "Waktu habis"
};

function node(tag, className, text) {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text !== undefined) n.textContent = text;
  return n;
}

export function mount(container, ctx) {
  rootEl = node("div", "game-tebak-angka");
  container.replaceChildren(rootEl);
  draft = "";
  lastRevealKey = null;
  update(ctx);
}

function numberForm({ label, buttonText, onSubmit }) {
  const form = node("form", "game-tebak-angka__form");
  const input = node("input", "game-tebak-angka__input");
  input.type = "number";
  input.inputMode = "numeric";
  input.min = String(MIN_NUMBER);
  input.max = String(MAX_NUMBER);
  input.step = "1";
  input.value = draft;
  input.placeholder = `${MIN_NUMBER}–${MAX_NUMBER}`;
  input.setAttribute("aria-label", label);
  input.addEventListener("input", () => {
    draft = input.value;
  });
  const btn = node("button", "game-tebak-angka__btn", buttonText);
  btn.type = "submit";
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const n = Number(input.value);
    if (!input.value || !Number.isInteger(n) || n < MIN_NUMBER || n > MAX_NUMBER) {
      input.setCustomValidity(`Isi bilangan bulat ${MIN_NUMBER}–${MAX_NUMBER}.`);
      input.reportValidity();
      input.setCustomValidity("");
      return;
    }
    btn.disabled = true;
    await onSubmit(n);
    draft = "";
    btn.disabled = false;
  });
  form.append(input, btn);
  return form;
}

function buildBoard(state, me) {
  const { lo, hi } = possibleRange(state, me);
  const board = node("div", "game-tebak-angka__board");
  for (let n = MIN_NUMBER; n <= MAX_NUMBER; n += 1) {
    const cell = node("span", "game-tebak-angka__num", String(n));
    if (n < lo || n > hi) cell.classList.add("game-tebak-angka__num--out");
    board.appendChild(cell);
  }
  return board;
}

function buildHistory(state, me) {
  const list = node("ol", "game-tebak-angka__history");
  const mine = state.history.filter((h) => h.by === me);
  if (mine.length === 0) {
    list.appendChild(node("li", "game-tebak-angka__empty", "Belum ada tebakan."));
  }
  for (const h of mine) {
    const text = h.guess === null ? HINT_TEXT.timeout : `${h.guess} → ${HINT_TEXT[h.hint]}`;
    list.appendChild(node("li", "", text));
  }
  return list;
}

function buildSecretCard(state, ctx) {
  const answererUid = state.playerUids.find((uid) => state.revealed[uid] !== undefined);
  const card = node("div", "game-tebak-angka__secret");
  const name = ctx.players[answererUid]?.name || "Lawan";
  const num = node("div", "game-tebak-angka__secret-num", ctx.revealing ? "?" : String(state.revealed[answererUid]));
  card.append(node("div", "game-tebak-angka__secret-label", `Angka rahasia ${name}`), num);
  if (ctx.revealing) {
    card.classList.add("game-tebak-angka__secret--flip");
    num.dataset.final = String(state.revealed[answererUid]);
    setTimeout(() => {
      if (num.isConnected) num.textContent = num.dataset.final;
    }, 900);
  }
  return card;
}

export function update(ctx) {
  if (!rootEl || !ctx?.state) return;
  const { state, me } = ctx;
  const parts = [];

  if (state.phase === "done") {
    // Animasi membalik kartu jangan diulang oleh pembaruan lain selama jeda
    const key = JSON.stringify(state.revealed);
    if (ctx.revealing && lastRevealKey === key) return;
    lastRevealKey = ctx.revealing ? key : null;
    parts.push(buildSecretCard(state, ctx));
    parts.push(buildHistory(state, me));
  } else if (state.phase === "setup") {
    if (state.ready[me]) {
      parts.push(node("p", "game-tebak-angka__hint", "Angkamu terkunci! Menunggu lawan…"));
    } else {
      parts.push(node("p", "game-tebak-angka__hint", "Pilih angka rahasiamu (1–100), lalu kunci."));
      parts.push(
        numberForm({
          label: "Angka rahasia",
          buttonText: "Kunci angka",
          onSubmit: async (n) => {
            await ctx.saveSecret({ number: n });
            await ctx.dispatch({ type: "lock" });
          }
        })
      );
    }
  } else {
    const myTurn = ctx.isMyTurn && !state.pending;
    let hint = "Lawan sedang menebak…";
    if (state.pending?.by === me) hint = `Tebakanmu ${state.pending.guess} sedang dijawab lawan…`;
    else if (myTurn) hint = "Giliranmu menebak angka lawan.";
    parts.push(node("p", "game-tebak-angka__hint", hint));
    if (myTurn) {
      parts.push(
        numberForm({
          label: "Tebakanmu",
          buttonText: "Tebak",
          onSubmit: (n) => ctx.dispatch({ type: "guess", guess: n })
        })
      );
    }
    parts.push(buildBoard(state, me), buildHistory(state, me));
  }

  const hadFocus = rootEl.contains(document.activeElement) && document.activeElement.tagName === "INPUT";
  rootEl.replaceChildren(...parts);
  if (hadFocus) rootEl.querySelector("input")?.focus();
}

export function unmount() {
  if (rootEl) {
    rootEl.remove();
    rootEl = null;
  }
  lastRevealKey = null;
  draft = "";
}
