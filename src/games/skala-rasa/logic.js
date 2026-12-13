// Skala Rasa (docs/SPEC.md 8.14): permainan kerja sama. Penunjuk melihat angka target rahasia 1–10
// di antara dua kutub dan memberi petunjuk; penebak memilih angka. Pola penjawab seperti Tebak Angka:
// target hanya ada di dokumen rahasia Penunjuk dan dibuka otomatis setelah semua penebak mengunci.
import { createRng } from "../../app/rng.js";
import bank from "../../data/questions/skala-rasa.json";

export { bank };
export const ROUNDS = 5;
export const MIN_VALUE = 1;
export const MAX_VALUE = 10;
export const CLUE_MAX = 40;
export const MAX_POINTS = 3;

export function createInitialState({ playerUids, seed }) {
  return {
    playerUids: [...playerUids],
    guides: Array.from({ length: ROUNDS }, (_, i) => playerUids[i % playerUids.length]),
    prompts: createRng(seed).shuffle(bank.map((p) => p.id)).slice(0, ROUNDS),
    round: 0,
    phase: "clue", // clue -> guess -> reveal -> show -> clue … -> done
    clue: null,
    guesses: {}, // uid penebak -> angka
    teamScore: 0,
    history: [] // { prompt, guide, clue, target, guess (rata-rata bulat), points }
  };
}

export const guideOf = (state) => state.guides[state.round];
export const guessersOf = (state) => state.playerUids.filter((uid) => uid !== guideOf(state));
const isValue = (n) => Number.isInteger(n) && n >= MIN_VALUE && n <= MAX_VALUE;

export function getTurn() {
  return null; // Penunjuk dan penebak bergantian per tahap, bukan per giliran
}

export function createSecret(_settings, input) {
  return { target: input?.target ?? null, round: input?.round ?? 0 };
}

/** Teks petunjuk yang sah: 1–40 karakter dan tanpa angka. Kembalikan alasan, atau null jika sah. */
export function clueProblem(text) {
  const clue = typeof text === "string" ? text.trim() : "";
  if (!clue) return "Petunjuk tidak boleh kosong.";
  if (clue.length > CLUE_MAX) return `Petunjuk maksimal ${CLUE_MAX} karakter.`;
  if (/\d/.test(clue)) return "Petunjuk tidak boleh berisi angka.";
  return null;
}

/** Poin tim satu babak dari rata-rata (dibulatkan) tebakan: tepat 3, selisih 1 → 2, selisih 2 → 1. */
export function roundPoints(target, guesses) {
  const values = Object.values(guesses);
  const guess = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
  return { guess, points: Math.max(0, MAX_POINTS - Math.abs(guess - target)) };
}

export function validateAction(state, action, uid) {
  if (!state.playerUids.includes(uid)) return { ok: false, reason: "Kamu bukan pemain di ronde ini." };
  if (state.phase === "done") return { ok: false, reason: "Permainan sudah selesai." };
  const guide = guideOf(state);

  if (action?.type === "clue") {
    if (state.phase !== "clue") return { ok: false, reason: "Bukan tahap memberi petunjuk." };
    if (uid !== guide) return { ok: false, reason: "Hanya Penunjuk yang memberi petunjuk." };
    const problem = clueProblem(action.text);
    return problem ? { ok: false, reason: problem } : { ok: true };
  }
  if (action?.type === "guess") {
    if (state.phase !== "guess") return { ok: false, reason: "Bukan tahap menebak." };
    if (uid === guide) return { ok: false, reason: "Penunjuk tidak ikut menebak." };
    if (uid in state.guesses) return { ok: false, reason: "Tebakanmu sudah terkunci." };
    if (!isValue(action.value)) return { ok: false, reason: "Pilih angka 1 sampai 10." };
    return { ok: true };
  }
  if (action?.type === "reveal") {
    if (state.phase !== "reveal") return { ok: false, reason: "Belum waktunya membuka target." };
    if (uid !== guide) return { ok: false, reason: "Hanya Penunjuk yang membuka target." };
    if (!isValue(action.target)) return { ok: false, reason: "Target tidak valid." };
    return { ok: true };
  }
  if (action?.type === "next") {
    if (state.phase !== "show") return { ok: false, reason: "Belum waktunya lanjut." };
    return { ok: true };
  }
  return { ok: false, reason: "Aksi tidak dikenali." };
}

export function applyAction(state, action, uid) {
  if (action.type === "clue") {
    return { ...state, clue: action.text.trim(), phase: "guess" };
  }
  if (action.type === "guess") {
    const guesses = { ...state.guesses, [uid]: action.value };
    const all = guessersOf(state).every((id) => id in guesses);
    return { ...state, guesses, phase: all ? "reveal" : "guess" };
  }
  if (action.type === "reveal") {
    const { guess, points } = roundPoints(action.target, state.guesses);
    const entry = {
      prompt: state.prompts[state.round],
      guide: guideOf(state),
      clue: state.clue,
      target: action.target,
      guess,
      points
    };
    const last = state.round + 1 >= state.guides.length;
    return {
      ...state,
      teamScore: state.teamScore + points,
      history: [...state.history, entry],
      phase: last ? "done" : "show"
    };
  }
  if (action.type === "next") {
    return { ...state, round: state.round + 1, phase: "clue", clue: null, guesses: {} };
  }
  return state;
}

export function respond(state, mySecret, myUid) {
  if (state.phase === "reveal" && guideOf(state) === myUid && mySecret?.round === state.round && isValue(mySecret.target)) {
    return { type: "reveal", target: mySecret.target };
  }
  return null;
}

export function onTimeout(state) {
  return state;
}

/** Predikat tim di akhir permainan. */
export function teamTitle(score) {
  if (score >= 11) return "Telepati Mochi";
  if (score >= 6) return "Mulai Sehati";
  return "Masih Pemanasan";
}

export function getResult(state) {
  if (state.phase !== "done") return null;
  return {
    winnerUids: [],
    draw: false,
    coopScore: { matched: state.teamScore, total: state.guides.length * MAX_POINTS }
  };
}

export function turnLabel(state, me, players) {
  const guide = guideOf(state);
  const guideName = players?.[guide]?.name || "Penunjuk";
  if (state.phase === "clue") return guide === me ? "Kamu Penunjuk: beri petunjuk" : `${guideName} sedang memberi petunjuk`;
  if (state.phase === "guess") return guide === me ? "Penebak sedang memilih angka" : "Pilih angka bersama-sama";
  if (state.phase === "reveal") return "Membuka target…";
  return null;
}
