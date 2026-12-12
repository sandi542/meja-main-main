import { createRng } from "../../app/rng.js";
import bank from "../../data/questions/kenal-aku.json";

export const CHOICES = [0, 1, 2, 3];
export { bank };

export function createInitialState({ playerUids, settings, seed }) {
  const raw = Number(settings?.rounds);
  const k = Number.isInteger(raw) ? Math.min(10, Math.max(3, raw)) : 5;
  const total = Math.min(k * 2, bank.length);
  const ids = createRng(seed).shuffle(bank.map((q) => q.id)).slice(0, total);
  return {
    playerUids: [...playerUids],
    questions: ids, // soal ke-i: subjeknya playerUids[i % 2]
    index: 0,
    phase: "choose", // choose -> reveal -> show -> choose … -> done
    ready: {},
    revealed: {},
    history: [], // { q, c0, c1 } pilihan pemain 0 dan 1
    points: Object.fromEntries(playerUids.map((uid) => [uid, 0]))
  };
}

export const subjectUid = (state) => state.playerUids[state.index % 2];

export function getTurn() {
  return null;
}

export function createSecret(_settings, input) {
  return { choice: Number.isInteger(input?.choice) ? input.choice : null, index: input?.index ?? 0 };
}

export function validateAction(state, action, uid) {
  if (!state.playerUids.includes(uid)) return { ok: false, reason: "Kamu bukan pemain di ronde ini." };
  if (state.phase === "done") return { ok: false, reason: "Pertandingan sudah selesai." };

  if (action?.type === "commit") {
    if (state.phase !== "choose") return { ok: false, reason: "Tahap memilih sudah selesai." };
    if (state.ready[uid]) return { ok: false, reason: "Kamu sudah mengunci pilihan." };
    return { ok: true };
  }
  if (action?.type === "reveal") {
    if (state.phase !== "reveal") return { ok: false, reason: "Belum waktunya membuka pilihan." };
    if (uid in state.revealed) return { ok: false, reason: "Pilihanmu sudah terbuka." };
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
    if (!state.playerUids.every((id) => id in revealed)) return { ...state, revealed };
    const [p0, p1] = state.playerUids;
    const history = [...state.history, { q: state.questions[state.index], c0: revealed[p0], c1: revealed[p1] }];
    const subject = subjectUid(state);
    const guesser = state.playerUids.find((id) => id !== subject);
    const hit = revealed[subject] === revealed[guesser];
    const points = hit ? { ...state.points, [guesser]: state.points[guesser] + 1 } : state.points;
    const last = state.index + 1 >= state.questions.length;
    return { ...state, revealed, history, points, phase: last ? "done" : "show" };
  }

  if (action.type === "next") {
    return { ...state, index: state.index + 1, phase: "choose", ready: {}, revealed: {} };
  }
  return state;
}

export function respond(state, mySecret, myUid) {
  if (
    state.phase === "reveal" &&
    !(myUid in state.revealed) &&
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

export function getResult(state) {
  if (state.phase !== "done") return null;
  const best = Math.max(...state.playerUids.map((uid) => state.points[uid]));
  const winners = state.playerUids.filter((uid) => state.points[uid] === best);
  return winners.length > 1 ? { winnerUids: [], draw: true } : { winnerUids: winners, draw: false };
}
