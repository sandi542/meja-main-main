let rootEl = null;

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

  const myHand =
    state.phase === "done"
      ? HAND_META[state.revealed?.[me]]?.emoji || "❓"
      : myReady
        ? HAND_META[mySecret?.choice]?.emoji || "🔒"
        : "❔";

  const oppHand =
    state.phase === "done"
      ? HAND_META[state.revealed?.[opponentUid]]?.emoji || "❓"
      : oppReady
        ? "🔒"
        : "❔";

  const ring = document.createElement("div");
  ring.className = "game-suit__ring";

  const leftCorner = document.createElement("div");
  leftCorner.className = "game-suit__corner";
  const leftHandEl = document.createElement("div");
  leftHandEl.className = "game-suit__hand";
  leftHandEl.textContent = myHand;
  const leftNameEl = document.createElement("div");
  leftNameEl.className = "game-suit__name";
  leftNameEl.textContent = myName;
  const leftStatusEl = document.createElement("div");
  leftStatusEl.className = "game-suit__status";
  leftStatusEl.textContent =
    state.phase === "done"
      ? HAND_META[state.revealed?.[me]]?.label || ""
      : myReady
        ? "Sudah siap!"
        : "Memilih…";
  leftCorner.append(leftHandEl, leftNameEl, leftStatusEl);

  const vsEl = document.createElement("div");
  vsEl.className = "game-suit__vs";
  vsEl.textContent = "VS";

  const rightCorner = document.createElement("div");
  rightCorner.className = "game-suit__corner";
  const rightHandEl = document.createElement("div");
  rightHandEl.className = "game-suit__hand";
  rightHandEl.textContent = oppHand;
  const rightNameEl = document.createElement("div");
  rightNameEl.className = "game-suit__name";
  rightNameEl.textContent = oppName;
  const rightStatusEl = document.createElement("div");
  rightStatusEl.className = "game-suit__status";
  rightStatusEl.textContent =
    state.phase === "done"
      ? HAND_META[state.revealed?.[opponentUid]]?.label || ""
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
        await ctx.saveSecret({ choice: key });
        await ctx.dispatch({ type: "commit" });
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
}

export function unmount() {
  if (rootEl) {
    rootEl.remove();
    rootEl = null;
  }
}
