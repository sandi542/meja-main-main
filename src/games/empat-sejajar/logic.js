export const COLS = 7;
export const ROWS = 6;
const DIRECTIONS = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1]
];

function idxOf(row, col) {
  return row * COLS + col;
}

export function findLowestEmptyRow(board, col) {
  for (let row = ROWS - 1; row >= 0; row -= 1) {
    if (board[idxOf(row, col)] === null) return row;
  }
  return -1;
}

export function findWinCells(board, playerIndex) {
  for (let r = 0; r < ROWS; r += 1) {
    for (let c = 0; c < COLS; c += 1) {
      if (board[idxOf(r, c)] !== playerIndex) continue;
      for (const [dr, dc] of DIRECTIONS) {
        const cells = [idxOf(r, c)];
        for (let step = 1; step < 4; step += 1) {
          const nr = r + dr * step;
          const nc = c + dc * step;
          if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) break;
          if (board[idxOf(nr, nc)] !== playerIndex) break;
          cells.push(idxOf(nr, nc));
        }
        if (cells.length === 4) return cells;
      }
    }
  }
  return [];
}

export function createInitialState({ playerUids }) {
  return {
    playerUids: [...playerUids],
    board: Array(ROWS * COLS).fill(null),
    turnIndex: 0,
    lastMove: null,
    winnerIndex: null,
    winCells: [],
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
  if (!action || action.type !== "drop") {
    return { ok: false, reason: "Aksi tidak dikenali." };
  }
  const col = action.col;
  if (!Number.isInteger(col) || col < 0 || col >= COLS) {
    return { ok: false, reason: "Kolom tidak valid." };
  }
  if (findLowestEmptyRow(state.board, col) === -1) {
    return { ok: false, reason: "Kolom sudah penuh." };
  }
  return { ok: true };
}

export function applyAction(state, action) {
  const row = findLowestEmptyRow(state.board, action.col);
  const moveIdx = idxOf(row, action.col);
  const nextBoard = [...state.board];
  nextBoard[moveIdx] = state.turnIndex;

  const winCells = findWinCells(nextBoard, state.turnIndex);
  if (winCells.length === 4) {
    return {
      ...state,
      board: nextBoard,
      lastMove: moveIdx,
      winnerIndex: state.turnIndex,
      winCells,
      draw: false
    };
  }

  const isDraw = nextBoard.every((cell) => cell !== null);
  return {
    ...state,
    board: nextBoard,
    lastMove: moveIdx,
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
