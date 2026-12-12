import { sha256Hex } from "../../app/sha256.js";

export const CHOICES = ["rock", "scissors", "paper"];

// Kunci pilihan: hash(pilihan:nonce) disimpan di room saat commit; saat reveal pilihan dan
// nonce harus cocok dengan hash itu, sehingga pilihan tidak bisa diganti setelah melihat lawan.
export function commitHash(choice, nonce) {
  return sha256Hex(`${choice}:${nonce}`);
}


const BEATS = {
  rock: "scissors",
  scissors: "paper",
  paper: "rock"
};

export function createInitialState({ playerUids }) {
  return {
    playerUids: [...playerUids],
    phase: "choose", // "choose" -> "reveal" -> "done"
    ready: {},
    hashes: {},
    revealed: {},
    winnerUid: null,
    draw: false
  };
}

export function getTurn() {
  // Suit dimainkan serentak oleh kedua pemain
  return null;
}

export function createSecret(_settings, input) {
  return { choice: input?.choice || null, nonce: input?.nonce || null };
}

export function validateAction(state, action, uid) {
  if (!state.playerUids.includes(uid)) {
    return { ok: false, reason: "Kamu bukan pemain di ronde ini." };
  }
  if (state.phase === "done") {
    return { ok: false, reason: "Ronde sudah selesai." };
  }

  if (action?.type === "commit") {
    if (state.phase !== "choose") {
      return { ok: false, reason: "Tahap memilih sudah selesai." };
    }
    if (state.ready[uid]) {
      return { ok: false, reason: "Kamu sudah mengunci pilihan." };
    }
    if (typeof action.hash !== "string" || !/^[0-9a-f]{64}$/.test(action.hash)) {
      return { ok: false, reason: "Kunci pilihan tidak valid." };
    }
    return { ok: true };
  }

  if (action?.type === "reveal") {
    if (state.phase !== "reveal") {
      return { ok: false, reason: "Belum waktunya membuka pilihan." };
    }
    if (state.revealed[uid]) {
      return { ok: false, reason: "Pilihanmu sudah terbuka." };
    }
    if (!CHOICES.includes(action.choice)) {
      return { ok: false, reason: "Pilihan tangan tidak valid." };
    }
    if (typeof action.nonce !== "string" || commitHash(action.choice, action.nonce) !== state.hashes[uid]) {
      return { ok: false, reason: "Pilihan tidak sama dengan yang kamu kunci." };
    }
    return { ok: true };
  }

  return { ok: false, reason: "Aksi tidak dikenali." };
}

export function applyAction(state, action, uid) {
  if (action.type === "commit") {
    const nextReady = { ...state.ready, [uid]: true };
    const nextHashes = { ...state.hashes, [uid]: action.hash };
    const allReady = state.playerUids.every((id) => Boolean(nextReady[id]));
    return {
      ...state,
      ready: nextReady,
      hashes: nextHashes,
      phase: allReady ? "reveal" : "choose"
    };
  }

  if (action.type === "reveal") {
    const nextRevealed = { ...state.revealed, [uid]: action.choice };
    const allRevealed = state.playerUids.every((id) => Boolean(nextRevealed[id]));

    if (!allRevealed) {
      return {
        ...state,
        revealed: nextRevealed
      };
    }

    const [p0, p1] = state.playerUids;
    const c0 = nextRevealed[p0];
    const c1 = nextRevealed[p1];

    if (c0 === c1) {
      return {
        ...state,
        revealed: nextRevealed,
        phase: "done",
        winnerUid: null,
        draw: true
      };
    }

    const winnerUid = BEATS[c0] === c1 ? p0 : p1;
    return {
      ...state,
      revealed: nextRevealed,
      phase: "done",
      winnerUid,
      draw: false
    };
  }

  return state;
}

export function respond(state, mySecret, myUid) {
  if (
    state.phase === "reveal" &&
    !state.revealed[myUid] &&
    mySecret &&
    CHOICES.includes(mySecret.choice) &&
    typeof mySecret.nonce === "string"
  ) {
    return { type: "reveal", choice: mySecret.choice, nonce: mySecret.nonce };
  }
  return null;
}

export function getResult(state) {
  if (state.phase !== "done") return null;
  if (state.draw) return { winnerUids: [], draw: true };
  return { winnerUids: [state.winnerUid], draw: false };
}

export function onTimeout(state) {
  return state;
}
