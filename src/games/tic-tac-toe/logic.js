export const WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6]
];

export function createInitialState({ playerUids }) {
  return {
    playerUids: [...playerUids],
    board: Array(9).fill(null),
    turnIndex: 0,
    winnerIndex: null,
    winLine: [],
    draw: false
  };
}

export function getTurn(state) {
  if (state.winnerIndex !== null || state.draw) return null;
  return state.playerUids[state.turnIndex] || null;
}

export function validateAction(state, action, uid) {
  if (state.winnerIndex !== null || state.draw) {
    return { ok: false, reason: "Permainan sudah selesai." };
  }
  if (getTurn(state) !== uid) {
    return { ok: false, reason: "Bukan giliranmu." };
  }
  if (!action || action.type !== "place") {
    return { ok: false, reason: "Aksi tidak dikenali." };
  }
  const idx = action.index;
  if (!Number.isInteger(idx) || idx < 0 || idx > 8) {
    return { ok: false, reason: "Kotak tidak valid." };
  }
  if (state.board[idx] !== null) {
    return { ok: false, reason: "Kotak sudah terisi." };
  }
  return { ok: true };
}

export function applyAction(state, action) {
  const nextBoard = [...state.board];
  nextBoard[action.index] = state.turnIndex;

  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    if (
      nextBoard[a] !== null &&
      nextBoard[a] === nextBoard[b] &&
      nextBoard[a] === nextBoard[c]
    ) {
      return {
        ...state,
        board: nextBoard,
        winnerIndex: state.turnIndex,
        winLine: [...line],
        draw: false
      };
    }
  }

  const isDraw = nextBoard.every((cell) => cell !== null);
  return {
    ...state,
    board: nextBoard,
    turnIndex: isDraw ? state.turnIndex : (state.turnIndex + 1) % state.playerUids.length,
    draw: isDraw
  };
}

export function getResult(state) {
  if (state.winnerIndex !== null) {
    return { winnerUids: [state.playerUids[state.winnerIndex]], draw: false };
  }
  if (state.draw) {
    return { winnerUids: [], draw: true };
  }
  return null;
}

export function onTimeout(state) {
  if (state.winnerIndex !== null || state.draw) return state;
  return {
    ...state,
    turnIndex: (state.turnIndex + 1) % state.playerUids.length
  };
}
