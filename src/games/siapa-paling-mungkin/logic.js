// Siapa Paling Mungkin (docs/SPEC.md 8.11): semua pemain memilih satu pemain secara rahasia
// untuk setiap pernyataan. Yang memilih pemain bersuara terbanyak mendapat 1 poin.
import { createRng } from "../../app/rng.js";
import bank from "../../data/questions/siapa-paling-mungkin.json";

export { bank };
export const MIN_COUNT = 5;
export const MAX_COUNT = 15;

export function createInitialState({ playerUids, settings, seed }) {
  const raw = Number(settings?.count);
  const wanted = Number.isInteger(raw) ? Math.min(MAX_COUNT, Math.max(MIN_COUNT, raw)) : 10;
  const ids = createRng(seed).shuffle(bank.map((q) => q.id)).slice(0, wanted);
  return {
    playerUids: [...playerUids],
    statements: ids, // id pernyataan yang dimainkan, urut
    index: 0,
    phase: "choose", // choose -> reveal -> show -> choose … -> done
    ready: {},
    revealed: {}, // uid pemilih -> uid yang dipilih (pernyataan saat ini)
    points: Object.fromEntries(playerUids.map((uid) => [uid, 0])),
    history: [] // { s, votes: { pemilih: dipilih } } per pernyataan yang sudah dibuka
  };
}

export function getTurn() {
  return null; // semua memilih bersamaan
}

export function createSecret(_settings, input) {
  return { target: input?.target || null, index: input?.index ?? 0 };
}

export function validateAction(state, action, uid) {
  if (!state.playerUids.includes(uid)) return { ok: false, reason: "Kamu bukan pemain di ronde ini." };
  if (state.phase === "done") return { ok: false, reason: "Permainan sudah selesai." };

  if (action?.type === "commit") {
    if (state.phase !== "choose") return { ok: false, reason: "Tahap memilih sudah selesai." };
    if (state.ready[uid]) return { ok: false, reason: "Kamu sudah mengunci pilihan." };
    return { ok: true };
  }
  if (action?.type === "reveal") {
    if (state.phase !== "reveal") return { ok: false, reason: "Belum waktunya membuka pilihan." };
    if (state.revealed[uid]) return { ok: false, reason: "Pilihanmu sudah terbuka." };
    if (!state.playerUids.includes(action.target)) return { ok: false, reason: "Pilihan pemain tidak valid." };
    return { ok: true };
  }
  if (action?.type === "next") {
    if (state.phase !== "show") return { ok: false, reason: "Belum waktunya lanjut." };
    return { ok: true };
  }
  return { ok: false, reason: "Aksi tidak dikenali." };
}

/** Jumlah suara tiap pemain dan daftar pemain bersuara terbanyak untuk satu pernyataan. */
export function tally(playerUids, votes) {
  const counts = Object.fromEntries(playerUids.map((uid) => [uid, 0]));
  for (const target of Object.values(votes || {})) {
    if (target in counts) counts[target] += 1;
  }
  const top = Math.max(...Object.values(counts));
  const chosen = top > 0 ? playerUids.filter((uid) => counts[uid] === top) : [];
  return { counts, chosen };
}

export function applyAction(state, action, uid) {
  if (action.type === "commit") {
    const ready = { ...state.ready, [uid]: true };
    const all = state.playerUids.every((id) => ready[id]);
    return { ...state, ready, phase: all ? "reveal" : "choose" };
  }

  if (action.type === "reveal") {
    const revealed = { ...state.revealed, [uid]: action.target };
    if (!state.playerUids.every((id) => revealed[id])) return { ...state, revealed };
    const { chosen } = tally(state.playerUids, revealed);
    const points = { ...state.points };
    for (const voter of state.playerUids) {
      if (chosen.includes(revealed[voter])) points[voter] += 1;
    }
    const history = [...state.history, { s: state.statements[state.index], votes: revealed }];
    const last = state.index + 1 >= state.statements.length;
    return { ...state, revealed, points, history, phase: last ? "done" : "show" };
  }

  if (action.type === "next") {
    return { ...state, index: state.index + 1, phase: "choose", ready: {}, revealed: {} };
  }
  return state;
}

export function respond(state, mySecret, myUid) {
  if (
    state.phase === "reveal" &&
    !state.revealed[myUid] &&
    mySecret &&
    mySecret.index === state.index &&
    state.playerUids.includes(mySecret.target)
  ) {
    return { type: "reveal", target: mySecret.target };
  }
  return null;
}

export function onTimeout(state) {
  return state;
}

// Pemenang berbagi jika poinnya sama; seri hanya jika semua pemain sama kuat.
export function getResult(state) {
  if (state.phase !== "done") return null;
  const best = Math.max(...state.playerUids.map((uid) => state.points[uid]));
  const winners = state.playerUids.filter((uid) => state.points[uid] === best);
  if (winners.length === state.playerUids.length) return { winnerUids: [], draw: true };
  return { winnerUids: winners, draw: false };
}

export function turnLabel(state) {
  if (state.phase === "choose") return "Semua memilih diam-diam";
  if (state.phase === "reveal") return "Membuka suara…";
  return null;
}
