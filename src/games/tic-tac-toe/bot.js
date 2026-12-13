// Lawan komputer untuk Main sendiri (docs/SPEC.md 3.10). Fungsi murni: keacakan dari seed.
import { createRng } from "../../app/rng.js";
import { WIN_LINES, getTurn } from "./logic.js";

function winnerOf(board) {
  for (const [a, b, c] of WIN_LINES) {
    if (board[a] !== null && board[a] === board[b] && board[a] === board[c]) return board[a];
  }
  return null;
}

function freeCells(board) {
  return board.map((cell, i) => (cell === null ? i : -1)).filter((i) => i >= 0);
}

// Kotak yang langsung membuat `player` menang.
function winningCell(board, player) {
  return freeCells(board).find((i) => {
    const next = [...board];
    next[i] = player;
    return winnerOf(next) === player;
  });
}

// Minimax penuh (papan 3×3 kecil); kemenangan lebih cepat bernilai lebih tinggi.
function minimax(board, toMove, bot, memo) {
  const key = board.map((c) => (c === null ? "-" : c)).join("") + toMove;
  if (memo.has(key)) return memo.get(key);
  const winner = winnerOf(board);
  const free = freeCells(board);
  let score;
  if (winner !== null) score = winner === bot ? 10 + free.length : -10 - free.length;
  else if (free.length === 0) score = 0;
  else {
    const scores = free.map((i) => {
      const next = [...board];
      next[i] = toMove;
      return minimax(next, 1 - toMove, bot, memo);
    });
    score = toMove === bot ? Math.max(...scores) : Math.min(...scores);
  }
  memo.set(key, score);
  return score;
}

function bestCells(board, bot) {
  const memo = new Map();
  const scored = freeCells(board).map((i) => {
    const next = [...board];
    next[i] = bot;
    return { i, score: minimax(next, 1 - bot, bot, memo) };
  });
  const top = Math.max(...scored.map((s) => s.score));
  return scored.filter((s) => s.score === top).map((s) => s.i);
}

/**
 * Langkah komputer, atau null jika bukan gilirannya.
 * Mudah: ambil kemenangan, kadang menghadang, selebihnya acak. Sulit: tidak pernah kalah.
 */
export function getBotAction(state, botUid, { level = "mudah", seed = "bot" } = {}) {
  if (getTurn(state) !== botUid) return null;
  const rng = createRng(seed);
  const bot = state.turnIndex;
  const board = state.board;

  let index;
  if (level === "sulit") {
    index = rng.pick(bestCells(board, bot));
  } else {
    index = winningCell(board, bot);
    if (index === undefined && rng.next() < 0.5) index = winningCell(board, 1 - bot);
    if (index === undefined) index = rng.pick(freeCells(board));
  }
  return { action: { type: "place", index } };
}
