// Jejak Warna (docs/SPEC.md 8.15): pemain bergiliran menempel stiker di papan 5×5 bernilai 1–3,
// harus bersebelahan dengan stikernya sendiri (kecuali terkepung: lompat dengan penalti -1),
// dan mendapat bonus +3 untuk setiap garis 3 stiker sejajar yang terbentuk.
import { createRng } from "../../app/rng.js";

export const SIZE = 5;
export const CELLS = SIZE * SIZE;
export const LINE_BONUS = 3;
export const JUMP_PENALTY = 1;

export const stickersPerPlayer = (count) => (count === 2 ? 8 : 5);

export function createInitialState({ playerUids, seed }) {
  const rng = createRng(seed);
  return {
    playerUids: [...playerUids],
    values: Array.from({ length: CELLS }, () => rng.int(1, 3)),
    owners: Array(CELLS).fill(null), // uid pemilik stiker, atau null
    moves: 0,
    perPlayer: stickersPerPlayer(playerUids.length),
    scores: Object.fromEntries(playerUids.map((uid) => [uid, 0])),
    lastMove: null, // { uid, index, value, lines, jump, gained }
    done: false
  };
}

export function getTurn(state) {
  if (state.done) return null;
  return state.playerUids[state.moves % state.playerUids.length];
}

function neighbors(index) {
  const r = Math.floor(index / SIZE);
  const c = index % SIZE;
  const out = [];
  if (r > 0) out.push(index - SIZE);
  if (r < SIZE - 1) out.push(index + SIZE);
  if (c > 0) out.push(index - 1);
  if (c < SIZE - 1) out.push(index + 1);
  return out;
}

/** Petak yang boleh diisi pemain dan apakah itu lompatan berpenalti. */
export function legalCells(state, uid) {
  const empty = state.owners.map((o, i) => (o === null ? i : -1)).filter((i) => i >= 0);
  const hasOwn = state.owners.includes(uid);
  if (!hasOwn) return { cells: empty, jump: false };
  const near = empty.filter((i) => neighbors(i).some((n) => state.owners[n] === uid));
  return near.length ? { cells: near, jump: false } : { cells: empty, jump: true };
}

/** Jumlah garis 3 stiker sejajar (mendatar/tegak) milik uid yang memuat petak index. */
export function linesThrough(owners, index, uid) {
  const r = Math.floor(index / SIZE);
  const c = index % SIZE;
  let count = 0;
  for (const [dr, dc] of [[0, 1], [1, 0]]) {
    for (let k = -2; k <= 0; k += 1) {
      const cells = [0, 1, 2].map((j) => [r + (k + j) * dr, c + (k + j) * dc]);
      if (cells.every(([rr, cc]) => rr >= 0 && rr < SIZE && cc >= 0 && cc < SIZE && owners[rr * SIZE + cc] === uid)) {
        count += 1;
      }
    }
  }
  return count;
}

export function validateAction(state, action, uid) {
  if (state.done) return { ok: false, reason: "Permainan sudah selesai." };
  if (getTurn(state) !== uid) return { ok: false, reason: "Bukan giliranmu." };
  if (action?.type !== "place") return { ok: false, reason: "Aksi tidak dikenali." };
  const i = action.index;
  if (!Number.isInteger(i) || i < 0 || i >= CELLS) return { ok: false, reason: "Petak tidak valid." };
  if (state.owners[i] !== null) return { ok: false, reason: "Petak sudah terisi." };
  if (!legalCells(state, uid).cells.includes(i)) return { ok: false, reason: "Stiker harus bersebelahan dengan stikermu." };
  return { ok: true };
}

export function applyAction(state, action, uid) {
  const { jump } = legalCells(state, uid);
  const owners = [...state.owners];
  owners[action.index] = uid;
  const lines = linesThrough(owners, action.index, uid);
  const gained = state.values[action.index] + lines * LINE_BONUS - (jump ? JUMP_PENALTY : 0);
  const moves = state.moves + 1;
  return {
    ...state,
    owners,
    moves,
    scores: { ...state.scores, [uid]: state.scores[uid] + gained },
    lastMove: { uid, index: action.index, value: state.values[action.index], lines, jump, gained },
    done: moves >= state.perPlayer * state.playerUids.length || !owners.includes(null)
  };
}

// Waktu habis: stiker otomatis ditempel di petak sah bernilai tertinggi (indeks terkecil jika sama).
export function onTimeout(state) {
  const uid = getTurn(state);
  if (!uid) return state;
  const { cells } = legalCells(state, uid);
  if (!cells.length) return state;
  const best = cells.reduce((a, b) => (state.values[b] > state.values[a] ? b : a));
  return applyAction(state, { type: "place", index: best }, uid);
}

// Skor tertinggi menang; yang sama tertinggi menang bersama; seri hanya jika semua sama.
export function getResult(state) {
  if (!state.done) return null;
  const best = Math.max(...state.playerUids.map((uid) => state.scores[uid]));
  const winners = state.playerUids.filter((uid) => state.scores[uid] === best);
  if (winners.length === state.playerUids.length) return { winnerUids: [], draw: true };
  return { winnerUids: winners, draw: false };
}
