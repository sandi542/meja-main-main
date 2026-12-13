import { createRng } from "../../app/rng.js";

export const MIN_N = 5;
export const MAX_N = 20;
export const COLS = 5;

export function createInitialState({ playerUids, settings, seed }) {
  const raw = Number(settings?.count);
  const n = Number.isInteger(raw) ? Math.min(MAX_N, Math.max(MIN_N, raw)) : 10;
  const rng = createRng(seed);
  return {
    playerUids: [...playerUids],
    cards: rng.shuffle(Array.from({ length: n }, (_, i) => i + 1)), // susunan tetap selama ronde
    revealed: [], // indeks kartu benar yang terbuka di giliran ini (urut 1, 2, 3, …)
    wrong: null, // indeks kartu salah yang sedang ditampilkan
    turnIndex: 0,
    winnerUid: null,
    mistakes: 0 // jumlah kartu salah, skor mode Main sendiri
  };
}

export function getTurn(state) {
  if (state.winnerUid) return null;
  return state.playerUids[state.turnIndex] || null;
}

export function validateAction(state, action, uid) {
  if (state.winnerUid) return { ok: false, reason: "Permainan sudah selesai." };

  if (action?.type === "hide") {
    if (state.wrong === null) return { ok: false, reason: "Tidak ada kartu yang perlu ditutup." };
    if (!state.playerUids.includes(uid)) return { ok: false, reason: "Kamu bukan pemain di ronde ini." };
    return { ok: true };
  }

  if (action?.type !== "flip") return { ok: false, reason: "Aksi tidak dikenali." };
  if (getTurn(state) !== uid) return { ok: false, reason: "Bukan giliranmu." };
  if (state.wrong !== null) return { ok: false, reason: "Tunggu kartu ditutup dulu." };
  const i = action.index;
  if (!Number.isInteger(i) || i < 0 || i >= state.cards.length) {
    return { ok: false, reason: "Kartu tidak valid." };
  }
  if (state.revealed.includes(i)) return { ok: false, reason: "Kartu itu sudah terbuka." };
  return { ok: true };
}

function nextTurn(state) {
  return {
    ...state,
    revealed: [],
    wrong: null,
    turnIndex: (state.turnIndex + 1) % state.playerUids.length
  };
}

export function applyAction(state, action, uid) {
  if (action.type === "hide") return nextTurn(state);

  const needed = state.revealed.length + 1;
  if (state.cards[action.index] !== needed) return { ...state, wrong: action.index, mistakes: (state.mistakes || 0) + 1 };

  const revealed = [...state.revealed, action.index];
  return revealed.length === state.cards.length
    ? { ...state, revealed, winnerUid: uid }
    : { ...state, revealed };
}

// Waktu habis (per kartu): giliran hangus dan semua kartu ditutup.
export function onTimeout(state) {
  if (state.winnerUid) return state;
  return nextTurn(state);
}

export function getResult(state) {
  if (!state.winnerUid) return null;
  return { winnerUids: [state.winnerUid], draw: false };
}

export function nextNumber(state) {
  return state.revealed.length + 1;
}

// Skor Main sendiri: jumlah kesalahan, makin sedikit makin baik.
export function getSoloScore(state) {
  return state.mistakes || 0;
}
