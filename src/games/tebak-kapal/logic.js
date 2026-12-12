import { createRng } from "../../app/rng.js";

export const SIZE = 6;
export const FLEET = [3, 2, 2]; // panjang kapal
const CELLS = SIZE * SIZE;

const rowOf = (i) => Math.floor(i / SIZE);
const colOf = (i) => i % SIZE;

// Sel-sel kapal dari titik awal; null jika keluar papan.
export function shipCells(start, length, horizontal) {
  const cells = [];
  for (let k = 0; k < length; k += 1) {
    const r = rowOf(start) + (horizontal ? 0 : k);
    const c = colOf(start) + (horizontal ? k : 0);
    if (r >= SIZE || c >= SIZE) return null;
    cells.push(r * SIZE + c);
  }
  return cells;
}

function touches(a, b) {
  return a.some((i) => b.some((j) => Math.abs(rowOf(i) - rowOf(j)) <= 1 && Math.abs(colOf(i) - colOf(j)) <= 1));
}

// Satu kapal baru boleh ditaruh jika tidak bersentuhan (termasuk diagonal) dengan kapal lain.
export function canPlace(cells, others) {
  return Boolean(cells) && others.every((o) => !touches(cells, o));
}

function isStraight(cells) {
  if (cells.some((c) => !Number.isInteger(c) || c < 0 || c >= CELLS)) return false;
  const sorted = [...cells].sort((a, b) => a - b);
  const horizontal = sorted.every((c, k) => c === sorted[0] + k) && sorted.every((c) => rowOf(c) === rowOf(sorted[0]));
  const vertical = sorted.every((c, k) => c === sorted[0] + k * SIZE);
  return horizontal || vertical;
}

export function validateFleet(ships) {
  if (!Array.isArray(ships) || ships.length !== FLEET.length) return false;
  const lengths = ships.map((s) => s?.length).sort((a, b) => b - a);
  if (lengths.some((len, k) => len !== FLEET[k])) return false;
  if (!ships.every((s) => Array.isArray(s) && isStraight(s))) return false;
  return ships.every((s, i) => canPlace(s, ships.filter((_, j) => j !== i)));
}

export function randomFleet(seed) {
  const rng = createRng(seed);
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const placed = [];
    for (const len of FLEET) {
      let cells = null;
      for (let tries = 0; tries < 60 && !cells; tries += 1) {
        const candidate = shipCells(rng.int(0, CELLS - 1), len, rng.next() < 0.5);
        if (canPlace(candidate, placed)) cells = candidate;
      }
      if (!cells) break;
      placed.push(cells);
    }
    if (placed.length === FLEET.length) return placed;
  }
  return null;
}

export function createInitialState({ playerUids }) {
  return {
    playerUids: [...playerUids],
    phase: "setup", // setup -> play -> done
    ready: {},
    turnIndex: 0,
    pending: null, // indeks kotak yang baru ditembak, menunggu jawaban pemilik papan
    shots: Object.fromEntries(playerUids.map((uid) => [uid, []])), // tembakan oleh uid: { i, r, ship? }
    sunk: Object.fromEntries(playerUids.map((uid) => [uid, 0])), // jumlah kapal lawan yang ditenggelamkan uid
    winnerUid: null
  };
}

export function createSecret(_settings, input) {
  return { ships: (input?.ships || []).map((cells) => ({ cells })) };
}

export function getTurn(state) {
  return state.phase === "play" ? state.playerUids[state.turnIndex] : null;
}

const shooterOf = (state) => state.playerUids[state.turnIndex];

export function validateAction(state, action, uid) {
  if (!state.playerUids.includes(uid)) return { ok: false, reason: "Kamu bukan pemain di ronde ini." };
  if (state.phase === "done") return { ok: false, reason: "Permainan sudah selesai." };

  if (action?.type === "lock") {
    if (state.phase !== "setup") return { ok: false, reason: "Kapal sudah dikunci semua." };
    if (state.ready[uid]) return { ok: false, reason: "Kapalmu sudah terkunci." };
    return { ok: true };
  }
  if (state.phase !== "play") return { ok: false, reason: "Permainan belum dimulai." };

  if (action?.type === "shoot") {
    if (shooterOf(state) !== uid) return { ok: false, reason: "Bukan giliranmu." };
    if (state.pending !== null) return { ok: false, reason: "Menunggu jawaban lawan." };
    if (!Number.isInteger(action.index) || action.index < 0 || action.index >= CELLS) {
      return { ok: false, reason: "Kotak tidak valid." };
    }
    if (state.shots[uid].some((s) => s.i === action.index)) {
      return { ok: false, reason: "Kotak itu sudah ditembak." };
    }
    return { ok: true };
  }

  if (action?.type === "answer") {
    if (state.pending === null) return { ok: false, reason: "Tidak ada tembakan yang perlu dijawab." };
    if (uid === shooterOf(state)) return { ok: false, reason: "Lawan yang menjawab tembakanmu." };
    if (!["miss", "hit", "sunk"].includes(action.result)) return { ok: false, reason: "Jawaban tidak valid." };
    if (action.result === "sunk") {
      const ship = action.ship;
      if (!Array.isArray(ship) || !FLEET.includes(ship.length) || !isStraight(ship) || !ship.includes(state.pending)) {
        return { ok: false, reason: "Data kapal tenggelam tidak valid." };
      }
    }
    return { ok: true };
  }
  return { ok: false, reason: "Aksi tidak dikenali." };
}

export function applyAction(state, action, uid) {
  if (action.type === "lock") {
    const ready = { ...state.ready, [uid]: true };
    const all = state.playerUids.every((id) => ready[id]);
    return { ...state, ready, phase: all ? "play" : "setup" };
  }

  if (action.type === "shoot") return { ...state, pending: action.index };

  if (action.type === "answer") {
    const shooter = shooterOf(state);
    const record = { i: state.pending, r: action.result };
    if (action.result === "sunk") record.ship = [...action.ship];
    const shots = { ...state.shots, [shooter]: [...state.shots[shooter], record] };
    const sunk = action.result === "sunk" ? { ...state.sunk, [shooter]: state.sunk[shooter] + 1 } : state.sunk;
    const next = { ...state, shots, sunk, pending: null };
    if (sunk[shooter] >= FLEET.length) return { ...next, phase: "done", winnerUid: shooter };
    return { ...next, turnIndex: (state.turnIndex + 1) % state.playerUids.length };
  }
  return state;
}

// Pola penjawab (SPEC 9.2): pemilik papan menjawab tembakan dari susunan kapalnya sendiri.
export function respond(state, mySecret, myUid) {
  if (state.phase !== "play" || state.pending === null || myUid === shooterOf(state)) return null;
  const ships = (mySecret?.ships || []).map((s) => s.cells);
  if (!validateFleet(ships)) return null;
  const ship = ships.find((cells) => cells.includes(state.pending));
  if (!ship) return { type: "answer", result: "miss" };
  const hitCells = new Set([...state.shots[shooterOf(state)].map((s) => s.i), state.pending]);
  return ship.every((c) => hitCells.has(c))
    ? { type: "answer", result: "sunk", ship }
    : { type: "answer", result: "hit" };
}

// Waktu habis: tembakan hangus. Tembakan yang menunggu jawaban tidak diubah.
export function onTimeout(state) {
  if (state.phase !== "play" || state.pending !== null) return state;
  return { ...state, turnIndex: (state.turnIndex + 1) % state.playerUids.length };
}

export function getResult(state) {
  if (state.phase !== "done") return null;
  return { winnerUids: [state.winnerUid], draw: false };
}

// Menunggu jawaban pemilik rahasia: batas waktu giliran tidak berjalan (lihat rooms.js).
export function isWaiting(state) {
  return state.pending !== null;
}

export function turnLabel(state) {
  return state.phase === "setup" ? "Semua pemain menyusun kapal" : null;
}
