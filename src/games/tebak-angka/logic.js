export const MIN_NUMBER = 1;
export const MAX_NUMBER = 100;

const isValidNumber = (n) => Number.isInteger(n) && n >= MIN_NUMBER && n <= MAX_NUMBER;

export function createInitialState({ playerUids }) {
  return {
    playerUids: [...playerUids],
    phase: "setup", // "setup" -> "play" -> "done"
    ready: {},
    turnIndex: 0,
    pending: null, // { by, guess } menunggu jawaban pemilik angka
    history: [], // { by, guess, hint } ; hint: "higher" | "lower" | "hit" | "timeout"
    revealed: {}, // angka rahasia yang terbuka di akhir ronde
    winnerUid: null
  };
}

export function createSecret(_settings, input) {
  return { number: isValidNumber(input?.number) ? input.number : null };
}

export function getTurn(state) {
  if (state.phase !== "play") return null;
  return state.playerUids[state.turnIndex] || null;
}

export function validateAction(state, action, uid) {
  if (!state.playerUids.includes(uid)) {
    return { ok: false, reason: "Kamu bukan pemain di ronde ini." };
  }
  if (state.phase === "done") return { ok: false, reason: "Ronde sudah selesai." };

  if (action?.type === "lock") {
    if (state.phase !== "setup") return { ok: false, reason: "Angka sudah dikunci semua." };
    if (state.ready[uid]) return { ok: false, reason: "Angkamu sudah terkunci." };
    return { ok: true };
  }

  if (state.phase !== "play") return { ok: false, reason: "Permainan belum dimulai." };

  if (action?.type === "guess") {
    if (getTurn(state) !== uid) return { ok: false, reason: "Bukan giliranmu." };
    if (state.pending) return { ok: false, reason: "Menunggu jawaban lawan." };
    if (!isValidNumber(action.guess)) {
      return { ok: false, reason: `Tebakan harus bilangan bulat ${MIN_NUMBER}–${MAX_NUMBER}.` };
    }
    return { ok: true };
  }

  if (action?.type === "answer") {
    if (!state.pending) return { ok: false, reason: "Tidak ada tebakan yang perlu dijawab." };
    if (state.pending.by === uid) return { ok: false, reason: "Lawan yang menjawab tebakanmu." };
    if (!["higher", "lower", "hit"].includes(action.hint)) {
      return { ok: false, reason: "Jawaban tidak valid." };
    }
    if (action.hint === "hit" && !isValidNumber(action.secret)) {
      return { ok: false, reason: "Angka rahasia tidak valid." };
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

  if (action.type === "guess") {
    return { ...state, pending: { by: uid, guess: action.guess } };
  }

  if (action.type === "answer") {
    const { by, guess } = state.pending;
    const history = [...state.history, { by, guess, hint: action.hint }];
    if (action.hint === "hit") {
      return {
        ...state,
        history,
        pending: null,
        phase: "done",
        winnerUid: by,
        revealed: { ...state.revealed, [uid]: action.secret }
      };
    }
    return { ...state, history, pending: null, turnIndex: (state.turnIndex + 1) % state.playerUids.length };
  }

  return state;
}

// Pemilik angka menjawab tebakan lawan dari rahasianya sendiri (pola penjawab, SPEC 9.2).
export function respond(state, mySecret, myUid) {
  if (state.phase !== "play" || !state.pending || state.pending.by === myUid) return null;
  if (!isValidNumber(mySecret?.number)) return null;
  const { guess } = state.pending;
  if (guess === mySecret.number) return { type: "answer", hint: "hit", secret: mySecret.number };
  return { type: "answer", hint: guess < mySecret.number ? "higher" : "lower" };
}

// Waktu habis: giliran hangus. Tebakan yang sudah terkirim tetap menunggu jawaban.
export function onTimeout(state) {
  if (state.phase !== "play" || state.pending) return state;
  return {
    ...state,
    history: [...state.history, { by: state.playerUids[state.turnIndex], guess: null, hint: "timeout" }],
    turnIndex: (state.turnIndex + 1) % state.playerUids.length
  };
}

export function getResult(state) {
  if (state.phase !== "done") return null;
  return { winnerUids: [state.winnerUid], draw: false };
}

// Rentang angka lawan yang masih mungkin, dari tebakan milik uid.
export function possibleRange(state, uid) {
  let lo = MIN_NUMBER;
  let hi = MAX_NUMBER;
  for (const h of state.history) {
    if (h.by !== uid) continue;
    if (h.hint === "higher") lo = Math.max(lo, h.guess + 1);
    if (h.hint === "lower") hi = Math.min(hi, h.guess - 1);
  }
  return { lo, hi };
}

// Menunggu jawaban pemilik rahasia: batas waktu giliran tidak berjalan (lihat rooms.js).
export function isWaiting(state) {
  return state.pending !== null && state.pending !== undefined;
}

export function turnLabel(state) {
  return state.phase === "setup" ? "Semua pemain memilih angka rahasia" : null;
}
