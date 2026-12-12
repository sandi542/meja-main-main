import { commitHash } from "./logic.js";

let rootEl = null;
let beatTimers = [];
let revealKey = null;

const BEATS = ["Batu…", "Gunting…", "Kertas!"];
const BEAT_MS = 600;
const OPEN_AT_MS = 1750;

function clearBeats() {
  beatTimers.forEach(clearTimeout);
  beatTimers = [];
}

function prefersReducedMotion() {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
}

function outcomeClass(state, uid) {
  if (state.draw) return "game-suit__corner--draw";
  return state.winnerUid === uid ? "game-suit__corner--winner" : "game-suit__corner--loser";
}

const HAND_META = {
  rock: { emoji: "✊", label: "Batu" },
  scissors: { emoji: "✌️", label: "Gunting" },
  paper: { emoji: "✋", label: "Kertas" }
};

export function mount(container, ctx) {
  rootEl = document.createElement("div");
  rootEl.className = "game-suit";
  container.replaceChildren(rootEl);
  update(ctx);
}

export function update(ctx) {
  if (!rootEl || !ctx?.state) return;
  const { state, me, players, mySecret } = ctx;

  const opponentUid = state.playerUids.find((uid) => uid !== me) || state.playerUids[1];
  const myName = players[me]?.name || "Kamu";
  const oppName = players[opponentUid]?.name || "Lawan";

  const myReady = Boolean(state.ready?.[me]);
  const oppReady = Boolean(state.ready?.[opponentUid]);

  // Selama animasi pengungkapan, tangan belum diperlihatkan (hitungan 3 ketukan dulu)
  const animate = ctx.revealing && state.phase === "done" && !prefersReducedMotion();
  const showHands = state.phase === "done" && !animate;

  if (ctx.revealing && state.phase === "done" && revealKey === JSON.stringify(state.revealed)) {
    return; // animasi sedang berjalan, jangan diulang dari awal
  }
  clearBeats();
  revealKey = animate ? JSON.stringify(state.revealed) : null;

  const myHand =
    showHands
      ? HAND_META[state.revealed?.[me]]?.emoji || "❓"
      : state.phase === "done"
        ? "✊"
        : myReady
          ? HAND_META[mySecret?.choice]?.emoji || "🔒"
          : "❔";

  const oppHand =
    showHands
      ? HAND_META[state.revealed?.[opponentUid]]?.emoji || "❓"
      : state.phase === "done"
        ? "✊"
        : oppReady
          ? "🔒"
          : "❔";

  const ring = document.createElement("div");
  ring.className = "game-suit__ring";

  const leftCorner = document.createElement("div");
  leftCorner.className = "game-suit__corner";
  if (showHands) leftCorner.classList.add(outcomeClass(state, me));
  const leftHandEl = document.createElement("div");
  leftHandEl.className = "game-suit__hand";
  leftHandEl.textContent = myHand;
  const leftNameEl = document.createElement("div");
  leftNameEl.className = "game-suit__name";
  leftNameEl.textContent = myName;
  const leftStatusEl = document.createElement("div");
  leftStatusEl.className = "game-suit__status";
  leftStatusEl.textContent =
    showHands
      ? HAND_META[state.revealed?.[me]]?.label || ""
      : state.phase === "done"
        ? ""
        : myReady
          ? "Sudah siap!"
          : "Memilih…";
  leftCorner.append(leftHandEl, leftNameEl, leftStatusEl);

  const vsEl = document.createElement("div");
  vsEl.className = "game-suit__vs";
  vsEl.textContent = "VS";

  const rightCorner = document.createElement("div");
  rightCorner.className = "game-suit__corner";
  if (showHands) rightCorner.classList.add(outcomeClass(state, opponentUid));
  const rightHandEl = document.createElement("div");
  rightHandEl.className = "game-suit__hand";
  rightHandEl.textContent = oppHand;
  const rightNameEl = document.createElement("div");
  rightNameEl.className = "game-suit__name";
  rightNameEl.textContent = oppName;
  const rightStatusEl = document.createElement("div");
  rightStatusEl.className = "game-suit__status";
  rightStatusEl.textContent =
    showHands
      ? HAND_META[state.revealed?.[opponentUid]]?.label || ""
      : state.phase === "done"
        ? ""
        : oppReady
          ? "Sudah siap!"
          : "Memilih…";
  rightCorner.append(rightHandEl, rightNameEl, rightStatusEl);

  ring.append(leftCorner, vsEl, rightCorner);

  const controls = document.createElement("div");
  controls.className = "game-suit__choices";

  if (state.phase === "choose" && !myReady) {
    for (const key of ["rock", "scissors", "paper"]) {
      const meta = HAND_META[key];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "game-suit__choice-btn";
      btn.textContent = `${meta.emoji} ${meta.label}`;
      btn.addEventListener("click", async () => {
        btn.disabled = true;
        // Nonce acak membuat hash tidak bisa ditebak dari tiga kemungkinan pilihan
        const nonce = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");
        await ctx.saveSecret({ choice: key, nonce });
        await ctx.dispatch({ type: "commit", hash: commitHash(key, nonce) });
      });
      controls.appendChild(btn);
    }
  } else if (state.phase === "choose" && myReady) {
    const waitMsg = document.createElement("p");
    waitMsg.className = "game-suit__hint";
    waitMsg.textContent = "Pilihanmu terkunci secara rahasia! Menunggu lawan…";
    controls.appendChild(waitMsg);
  } else if (state.phase === "reveal") {
    const revealMsg = document.createElement("p");
    revealMsg.className = "game-suit__hint";
    revealMsg.textContent = "Membuka pilihan bersama…";
    controls.appendChild(revealMsg);
  }

  rootEl.replaceChildren(ring, controls);

  if (animate) {
    const beat = document.createElement("p");
    beat.className = "game-suit__beat";
    beat.setAttribute("aria-live", "polite");
    controls.replaceChildren(beat);
    ring.classList.add("game-suit__ring--shaking");
    BEATS.forEach((text, i) => {
      beatTimers.push(setTimeout(() => (beat.textContent = text), i * BEAT_MS));
    });
    beatTimers.push(
      setTimeout(() => {
        ring.classList.remove("game-suit__ring--shaking");
        ring.classList.add("game-suit__ring--open");
        beat.textContent = "";
        const sides = [
          [leftCorner, leftHandEl, leftStatusEl, me],
          [rightCorner, rightHandEl, rightStatusEl, opponentUid]
        ];
        for (const [corner, handEl, statusEl, uid] of sides) {
          handEl.textContent = HAND_META[state.revealed?.[uid]]?.emoji || "❓";
          statusEl.textContent = HAND_META[state.revealed?.[uid]]?.label || "";
          corner.classList.add(outcomeClass(state, uid));
        }
      }, OPEN_AT_MS)
    );
  }
}

export function unmount() {
  clearBeats();
  revealKey = null;
  if (rootEl) {
    rootEl.remove();
    rootEl = null;
  }
}
