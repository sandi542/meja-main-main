export const MIN_LEN = 3;
export const MAX_LEN = 12;
export const MAX_HINT = 24;
const LETTER = /^[A-Z]$/;
const WORD = /^[A-Z]+$/;

export function cleanWord(text) {
  return String(text || "").toUpperCase().replace(/[^A-Z]/g, "");
}

export function createInitialState({ playerUids, settings }) {
  const raw = Number(settings?.lives);
  return {
    playerUids: [...playerUids],
    lives: Number.isInteger(raw) ? Math.min(8, Math.max(4, raw)) : 6,
    phase: "setup", // setup -> guess -> (needword) -> setup babak 2 -> ... -> done
    babak: 0, // 0 atau 1; pembuat kata = playerUids[babak]
    length: 0,
    hint: "",
    masked: [], // huruf yang sudah terbuka, "" jika belum
    guessed: [],
    wrong: 0,
    pending: null, // huruf yang menunggu jawaban pembuat kata
    babaks: [], // { ok, wrong, word } per babak selesai
    winnerUid: null,
    draw: false
  };
}

export const setterUid = (state) => state.playerUids[state.babak];
export const guesserUid = (state) => state.playerUids[(state.babak + 1) % 2];

export function getTurn(state) {
  return state.phase === "guess" ? guesserUid(state) : null;
}

function isComplete(masked) {
  return masked.length > 0 && masked.every((c) => c !== "");
}

function maskedAfter(state, letter, positions) {
  const next = [...state.masked];
  positions.forEach((p) => {
    next[p] = letter;
  });
  return next;
}

function wordMatchesMask(word, masked) {
  return (
    typeof word === "string" &&
    WORD.test(word) &&
    word.length === masked.length &&
    masked.every((c, i) => c === "" || c === word[i])
  );
}

export function validateAction(state, action, uid) {
  if (!state.playerUids.includes(uid)) return { ok: false, reason: "Kamu bukan pemain di ronde ini." };
  if (state.phase === "done") return { ok: false, reason: "Permainan sudah selesai." };

  if (action?.type === "lock") {
    if (state.phase !== "setup") return { ok: false, reason: "Kata sudah dibuat." };
    if (uid !== setterUid(state)) return { ok: false, reason: "Bukan kamu pembuat kata babak ini." };
    if (!Number.isInteger(action.length) || action.length < MIN_LEN || action.length > MAX_LEN) {
      return { ok: false, reason: `Kata harus ${MIN_LEN}–${MAX_LEN} huruf.` };
    }
    if (action.hint !== undefined && (typeof action.hint !== "string" || action.hint.length > MAX_HINT)) {
      return { ok: false, reason: `Petunjuk maksimal ${MAX_HINT} karakter.` };
    }
    return { ok: true };
  }

  if (action?.type === "guess") {
    if (state.phase !== "guess") return { ok: false, reason: "Belum waktunya menebak." };
    if (uid !== guesserUid(state)) return { ok: false, reason: "Bukan giliranmu menebak." };
    if (state.pending) return { ok: false, reason: "Menunggu jawaban pembuat kata." };
    if (!LETTER.test(String(action.letter))) return { ok: false, reason: "Pilih satu huruf A–Z." };
    if (state.guessed.includes(action.letter)) return { ok: false, reason: "Huruf itu sudah ditebak." };
    return { ok: true };
  }

  if (action?.type === "answer") {
    if (state.phase !== "guess" || !state.pending) {
      return { ok: false, reason: "Tidak ada tebakan yang perlu dijawab." };
    }
    if (uid !== setterUid(state)) return { ok: false, reason: "Hanya pembuat kata yang menjawab." };
    const pos = action.positions;
    if (!Array.isArray(pos) || pos.some((p) => !Number.isInteger(p) || p < 0 || p >= state.length)) {
      return { ok: false, reason: "Posisi huruf tidak valid." };
    }
    if (new Set(pos).size !== pos.length || pos.some((p) => state.masked[p] !== "")) {
      return { ok: false, reason: "Posisi huruf tidak valid." };
    }
    const masked = maskedAfter(state, state.pending, pos);
    const wrong = pos.length === 0 ? state.wrong + 1 : state.wrong;
    if (isComplete(masked) || wrong >= state.lives) {
      if (!wordMatchesMask(action.word, masked)) {
        return { ok: false, reason: "Kata harus disertakan di akhir babak." };
      }
      if (pos.length === 0 && action.word.includes(state.pending)) {
        return { ok: false, reason: "Jawaban tidak sesuai kata." };
      }
    }
    return { ok: true };
  }

  if (action?.type === "reveal") {
    if (state.phase !== "needword") return { ok: false, reason: "Belum waktunya membuka kata." };
    if (uid !== setterUid(state)) return { ok: false, reason: "Hanya pembuat kata yang membuka kata." };
    if (!wordMatchesMask(action.word, state.masked)) return { ok: false, reason: "Kata tidak sesuai." };
    return { ok: true };
  }

  return { ok: false, reason: "Aksi tidak dikenali." };
}

function decideWinner(babaks, playerUids) {
  // babaks[0] ditebak pemain 1, babaks[1] ditebak pemain 0
  const guessers = [playerUids[1], playerUids[0]];
  const [a, b] = babaks;
  if (a.ok && !b.ok) return { winnerUid: guessers[0], draw: false };
  if (b.ok && !a.ok) return { winnerUid: guessers[1], draw: false };
  if (a.ok && b.ok && a.wrong !== b.wrong) {
    return { winnerUid: a.wrong < b.wrong ? guessers[0] : guessers[1], draw: false };
  }
  return { winnerUid: null, draw: true };
}

function finishBabak(state, ok, word) {
  const babaks = [...state.babaks, { ok, wrong: state.wrong, word }];
  const base = { ...state, babaks, pending: null };
  if (state.babak === 0) {
    return { ...base, phase: "setup", babak: 1, length: 0, hint: "", masked: [], guessed: [], wrong: 0 };
  }
  return { ...base, phase: "done", ...decideWinner(babaks, state.playerUids) };
}

export function applyAction(state, action) {
  if (action.type === "lock") {
    return {
      ...state,
      phase: "guess",
      length: action.length,
      hint: (action.hint || "").trim(),
      masked: Array(action.length).fill("")
    };
  }
  if (action.type === "guess") return { ...state, pending: action.letter };

  if (action.type === "answer") {
    const letter = state.pending;
    const masked = maskedAfter(state, letter, action.positions);
    const next = {
      ...state,
      masked,
      guessed: [...state.guessed, letter],
      wrong: action.positions.length === 0 ? state.wrong + 1 : state.wrong,
      pending: null
    };
    if (isComplete(masked)) return finishBabak(next, true, action.word);
    if (next.wrong >= next.lives) return finishBabak(next, false, action.word);
    return next;
  }

  if (action.type === "reveal") return finishBabak(state, false, action.word);
  return state;
}

// Waktu habis: satu nyawa hilang. Jika nyawa habis, kata harus dibuka oleh pembuatnya.
export function onTimeout(state) {
  if (state.phase !== "guess" || state.pending) return state;
  const wrong = state.wrong + 1;
  return { ...state, wrong, phase: wrong >= state.lives ? "needword" : "guess" };
}

// Pola penjawab (SPEC 9.2): pembuat kata menjawab dari kata rahasianya.
export function respond(state, mySecret, myUid) {
  if (myUid !== setterUid(state)) return null;
  const word = mySecret?.word;
  if (mySecret?.babak !== state.babak || !WORD.test(String(word)) || word.length !== state.length) {
    return null;
  }
  if (state.phase === "needword") return { type: "reveal", word };
  if (state.phase !== "guess" || !state.pending) return null;

  const positions = [];
  for (let i = 0; i < word.length; i += 1) {
    if (word[i] === state.pending) positions.push(i);
  }
  const masked = maskedAfter(state, state.pending, positions);
  const wrong = positions.length === 0 ? state.wrong + 1 : state.wrong;
  const action = { type: "answer", positions };
  if (isComplete(masked) || wrong >= state.lives) action.word = word;
  return action;
}

export function getResult(state) {
  if (state.phase !== "done") return null;
  return state.draw
    ? { winnerUids: [], draw: true }
    : { winnerUids: [state.winnerUid], draw: false };
}

// Menunggu jawaban pemilik rahasia: batas waktu giliran tidak berjalan (lihat rooms.js).
export function isWaiting(state) {
  return state.pending !== null;
}

// Teks banner saat tidak ada giliran tunggal (lihat room-play.js).
export function turnLabel(state, me, players) {
  if (state.phase === "setup") {
    const uid = setterUid(state);
    return uid === me ? "Buat kata rahasiamu" : `${players?.[uid]?.name || "Lawan"} sedang membuat kata`;
  }
  if (state.phase === "needword") return "Nyawa habis, kata dibuka";
  return null;
}
