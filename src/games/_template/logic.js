// Logika game murni: tanpa DOM, tanpa Firebase, tanpa Date.now() atau Math.random().
// Gunakan createRng(seed) dari src/app/rng.js jika butuh keacakan.

export function createInitialState({ playerUids }) {
  return {
    playerUids: [...playerUids],
    turnIndex: 0,
    winnerUid: null,
    draw: false
  };
}

export function getTurn(state) {
  if (state.winnerUid || state.draw) return null;
  return state.playerUids[state.turnIndex] || null;
}

export function validateAction(state, action, uid) {
  if (getTurn(state) !== uid) {
    return { ok: false, reason: "Bukan giliranmu." };
  }
  if (!action || action.type !== "pass") {
    return { ok: false, reason: "Aksi tidak dikenali." };
  }
  return { ok: true };
}

export function applyAction(state) {
  const nextIndex = (state.turnIndex + 1) % state.playerUids.length;
  return {
    ...state,
    turnIndex: nextIndex
  };
}

export function getResult(state) {
  if (state.winnerUid) {
    return { winnerUids: [state.winnerUid], draw: false };
  }
  if (state.draw) {
    return { winnerUids: [], draw: true };
  }
  return null;
}

export function onTimeout(state) {
  return applyAction(state);
}
