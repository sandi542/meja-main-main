// Lawan komputer untuk Main sendiri (docs/SPEC.md 3.10). Fungsi murni: keacakan dari seed.
import { createRng } from "../../app/rng.js";
import { COLS, ROWS, findLowestEmptyRow, findWinCells, getTurn } from "./logic.js";

const HARD_DEPTH = 5;
const WIN_SCORE = 100000;
// Urutan kolom dari tengah: langkah tengah biasanya lebih kuat, dan alpha-beta lebih cepat.
const CENTER_ORDER = [3, 2, 4, 1, 5, 0, 6];

function validCols(board) {
  return CENTER_ORDER.filter((c) => findLowestEmptyRow(board, c) !== -1);
}

function drop(board, col, player) {
  const next = [...board];
  next[findLowestEmptyRow(board, col) * COLS + col] = player;
  return next;
}

function winsWith(board, col, player) {
  return findWinCells(drop(board, col, player), player).length === 4;
}

// Nilai satu jendela empat kotak dari sudut pandang `me`.
function windowScore(cells, me) {
  const mine = cells.filter((v) => v === me).length;
  const theirs = cells.filter((v) => v === 1 - me).length;
  const empty = cells.filter((v) => v === null).length;
  if (mine > 0 && theirs > 0) return 0;
  if (mine === 3 && empty === 1) return 50;
  if (mine === 2 && empty === 2) return 10;
  if (theirs === 3 && empty === 1) return -80;
  if (theirs === 2 && empty === 2) return -10;
  return 0;
}

function evaluate(board, me) {
  let score = 0;
  for (let r = 0; r < ROWS; r += 1) {
    if (board[r * COLS + 3] === me) score += 6;
  }
  const at = (r, c) => board[r * COLS + c];
  for (let r = 0; r < ROWS; r += 1) {
    for (let c = 0; c < COLS; c += 1) {
      for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
        const er = r + dr * 3;
        const ec = c + dc * 3;
        if (er < 0 || er >= ROWS || ec < 0 || ec >= COLS) continue;
        score += windowScore([0, 1, 2, 3].map((k) => at(r + dr * k, c + dc * k)), me);
      }
    }
  }
  return score;
}

// Negamax dengan alpha-beta: nilai papan untuk `player` yang akan jalan.
function negamax(board, depth, alpha, beta, player) {
  const cols = validCols(board);
  if (cols.length === 0) return 0;
  for (const c of cols) {
    if (winsWith(board, c, player)) return WIN_SCORE + depth;
  }
  if (depth === 0) return evaluate(board, player);
  let best = -Infinity;
  for (const c of cols) {
    const score = -negamax(drop(board, c, player), depth - 1, -beta, -alpha, 1 - player);
    if (score > best) best = score;
    if (best > alpha) alpha = best;
    if (alpha >= beta) break;
  }
  return best;
}

function bestCols(board, bot) {
  const scored = validCols(board).map((c) => ({
    c,
    score: winsWith(board, c, bot)
      ? WIN_SCORE * 2
      : -negamax(drop(board, c, bot), HARD_DEPTH - 1, -Infinity, Infinity, 1 - bot)
  }));
  const top = Math.max(...scored.map((s) => s.score));
  return scored.filter((s) => s.score === top).map((s) => s.c);
}

/**
 * Langkah komputer, atau null jika bukan gilirannya.
 * Mudah: ambil kemenangan, hadang ancaman langsung, selebihnya acak. Sulit: berpikir 5 langkah ke depan.
 */
export function getBotAction(state, botUid, { level = "mudah", seed = "bot" } = {}) {
  if (getTurn(state) !== botUid) return null;
  const rng = createRng(seed);
  const bot = state.turnIndex;
  const board = state.board;
  const cols = validCols(board);

  let col;
  if (level === "sulit") {
    col = rng.pick(bestCols(board, bot));
  } else {
    col = cols.find((c) => winsWith(board, c, bot));
    if (col === undefined) col = cols.find((c) => winsWith(board, c, 1 - bot));
    if (col === undefined) col = rng.pick(cols);
  }
  return { action: { type: "drop", col } };
}
