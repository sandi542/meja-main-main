import { createRng } from "../../app/rng.js";
import bank from "../../data/questions/would-you-rather.json";

export const CHOICES = ["a", "b"];
export { bank };

export function createInitialState({ playerUids, settings, seed }) {
  const raw = Number(settings?.count);
  const wanted = Number.isInteger(raw) ? Math.min(20, Math.max(5, raw)) : 10;
  const ids = createRng(seed).shuffle(bank.map((q) => q.id)).slice(0, wanted);
  return {
    playerUids: [...playerUids],
    questions: ids, // id dilema yang akan dimainkan, urut
    index: 0,
    phase: "choose", // choose -> reveal -> show -> choose … -> done
    ready: {},
    revealed: {},
    history: [] // { q, c0, c1 } per dilema yang sudah terbuka
  };
}

export function getTurn() {
  return null; // semua memilih bersamaan
}

export function createSecret(_settings, input) {
  return { choice: input?.choice || null, index: input?.index ?? 0 };
}

export function validateAction(state, action, uid) {
  if (!state.playerUids.includes(uid)) return { ok: false, reason: "Kamu bukan pemain di ronde ini." };
  if (state.phase === "done") return { ok: false, reason: "Sesi sudah selesai." };

  if (action?.type === "commit") {
    if (state.phase !== "choose") return { ok: false, reason: "Tahap memilih sudah selesai." };
    if (state.ready[uid]) return { ok: false, reason: "Kamu sudah mengunci pilihan." };
    return { ok: true };
  }
  if (action?.type === "reveal") {
    if (state.phase !== "reveal") return { ok: false, reason: "Belum waktunya membuka pilihan." };
    if (state.revealed[uid]) return { ok: false, reason: "Pilihanmu sudah terbuka." };
    if (!CHOICES.includes(action.choice)) return { ok: false, reason: "Pilihan tidak valid." };
    return { ok: true };
  }
  if (action?.type === "next") {
    if (state.phase !== "show") return { ok: false, reason: "Belum waktunya lanjut." };
    return { ok: true };
  }
  return { ok: false, reason: "Aksi tidak dikenali." };
}

export function applyAction(state, action, uid) {
  if (action.type === "commit") {
    const ready = { ...state.ready, [uid]: true };
    const all = state.playerUids.every((id) => ready[id]);
    return { ...state, ready, phase: all ? "reveal" : "choose" };
  }

  if (action.type === "reveal") {
    const revealed = { ...state.revealed, [uid]: action.choice };
    if (!state.playerUids.every((id) => revealed[id])) return { ...state, revealed };
    const [p0, p1] = state.playerUids;
    const history = [...state.history, { q: state.questions[state.index], c0: revealed[p0], c1: revealed[p1] }];
    const last = state.index + 1 >= state.questions.length;
    return { ...state, revealed, history, phase: last ? "done" : "show" };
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
    CHOICES.includes(mySecret.choice)
  ) {
    return { type: "reveal", choice: mySecret.choice };
  }
  return null;
}

export function onTimeout(state) {
  return state;
}

export function countMatched(history) {
  return history.filter((h) => h.c0 === h.c1).length;
}

export function getResult(state) {
  if (state.phase !== "done") return null;
  return {
    winnerUids: [],
    draw: false,
    coopScore: { matched: countMatched(state.history), total: state.history.length }
  };
}
