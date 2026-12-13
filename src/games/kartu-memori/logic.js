import { createRng } from "../../app/rng.js";

// Ukuran papan: baris × kolom dan jumlah pasang.
export const SIZES = {
  "4x4": { rows: 4, cols: 4 },
  "4x5": { rows: 4, cols: 5 },
  "6x6": { rows: 6, cols: 6 }
};
export const SYMBOL_COUNT = 18;

export function createInitialState({ playerUids, settings, seed }) {
  const size = SIZES[settings?.size] || SIZES["4x4"];
  const total = size.rows * size.cols;
  const rng = createRng(seed);
  const ids = rng.shuffle(Array.from({ length: SYMBOL_COUNT }, (_, i) => i)).slice(0, total / 2);
  return {
    playerUids: [...playerUids],
    cols: size.cols,
    cards: rng.shuffle([...ids, ...ids]), // simbol tiap kartu (flat)
    owner: Array(total).fill(-1), // indeks pemain pemilik pasangan, -1 = belum terambil
    open: [], // indeks kartu yang sedang terbuka (maks. 2)
    mismatch: false, // dua kartu terbuka berbeda, menunggu ditutup
    turnIndex: 0,
    pairs: Object.fromEntries(playerUids.map((uid) => [uid, 0])),
    lastMatch: [], // dua kartu pasangan terakhir yang cocok
    moves: 0 // jumlah percobaan (dua kartu dibuka), skor mode Main sendiri
  };
}

function isDone(state) {
  return state.owner.every((o) => o !== -1);
}

export function getTurn(state) {
  if (isDone(state)) return null;
  return state.playerUids[state.turnIndex] || null;
}

export function validateAction(state, action, uid) {
  if (isDone(state)) return { ok: false, reason: "Permainan sudah selesai." };

  if (action?.type === "hide") {
    if (!state.mismatch) return { ok: false, reason: "Tidak ada kartu yang perlu ditutup." };
    if (!state.playerUids.includes(uid)) return { ok: false, reason: "Kamu bukan pemain di ronde ini." };
    return { ok: true };
  }

  if (action?.type !== "flip") return { ok: false, reason: "Aksi tidak dikenali." };
  if (getTurn(state) !== uid) return { ok: false, reason: "Bukan giliranmu." };
  if (state.mismatch || state.open.length >= 2) {
    return { ok: false, reason: "Tunggu kartu ditutup dulu." };
  }
  const i = action.index;
  if (!Number.isInteger(i) || i < 0 || i >= state.cards.length) {
    return { ok: false, reason: "Kartu tidak valid." };
  }
  if (state.owner[i] !== -1 || state.open.includes(i)) {
    return { ok: false, reason: "Kartu itu sudah terbuka." };
  }
  return { ok: true };
}

export function applyAction(state, action, uid) {
  if (action.type === "hide") {
    return {
      ...state,
      open: [],
      mismatch: false,
      turnIndex: (state.turnIndex + 1) % state.playerUids.length
    };
  }

  const open = [...state.open, action.index];
  if (open.length < 2) return { ...state, open };

  const [a, b] = open;
  const moves = (state.moves || 0) + 1;
  if (state.cards[a] === state.cards[b]) {
    const owner = [...state.owner];
    owner[a] = state.turnIndex;
    owner[b] = state.turnIndex;
    return {
      ...state,
      owner,
      open: [],
      lastMatch: [a, b],
      moves,
      pairs: { ...state.pairs, [uid]: state.pairs[uid] + 1 }
    };
  }
  return { ...state, open, mismatch: true, moves };
}

export function onTimeout(state) {
  return state;
}

export function getResult(state) {
  if (!isDone(state)) return null;
  const best = Math.max(...state.playerUids.map((uid) => state.pairs[uid]));
  const winners = state.playerUids.filter((uid) => state.pairs[uid] === best);
  return winners.length > 1 ? { winnerUids: [], draw: true } : { winnerUids: winners, draw: false };
}

// Skor Main sendiri: jumlah percobaan, makin sedikit makin baik.
export function getSoloScore(state) {
  return state.moves || 0;
}
