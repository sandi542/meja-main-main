// Lawan komputer untuk Hangman Duel (docs/SPEC.md 3.10).
// Murni tanpa DOM/Firebase, tidak pernah membaca kata rahasia pemain.
import { createRng } from "../../app/rng.js";
import hangmanWords from "../../data/words/hangman.json";
import { setterUid, guesserUid } from "./logic.js";

// Urutan frekuensi huruf umum dalam Bahasa Indonesia.
const ID_LETTER_FREQ = "ANEIRTSUKMGLDPBOHYCJWFVZXQ".split("");

function matchesState(word, masked, wrongLetters) {
  if (word.length !== masked.length) return false;
  for (const ch of wrongLetters) {
    if (word.includes(ch)) return false;
  }
  const revealed = new Set(masked.filter(Boolean));
  for (let i = 0; i < masked.length; i += 1) {
    if (masked[i]) {
      if (word[i] !== masked[i]) return false;
    } else if (revealed.has(word[i])) {
      // Huruf yang sudah terbuka seharusnya muncul di semua posisinya
      return false;
    }
  }
  return true;
}

function pickHardLetter(state, remaining) {
  const masked = state.masked || [];
  const revealed = new Set(masked.filter(Boolean));
  const wrongLetters = (state.guessed || []).filter((ch) => !revealed.has(ch));

  let candidates = hangmanWords.filter((item) => matchesState(item.word, masked, wrongLetters));
  const hintLower = (state.hint || "").trim().toLowerCase();
  if (hintLower && candidates.length > 0) {
    const sameCat = candidates.filter((item) => item.category.toLowerCase() === hintLower);
    if (sameCat.length > 0) candidates = sameCat;
  }

  if (candidates.length > 0) {
    const counts = new Map();
    for (const ch of remaining) counts.set(ch, 0);
    for (const item of candidates) {
      const unique = new Set(item.word.split(""));
      for (const ch of unique) {
        if (counts.has(ch)) counts.set(ch, counts.get(ch) + 1);
      }
    }
    let bestLetter = remaining[0];
    let bestCount = -1;
    for (const ch of remaining) {
      const c = counts.get(ch) || 0;
      if (c > bestCount) {
        bestCount = c;
        bestLetter = ch;
      }
    }
    if (bestCount > 0) return bestLetter;
  }

  return remaining[0];
}

export function getBotAction(state, botUid, { level = "mudah", seed = "bot" } = {}) {
  if (!state || state.phase === "done") return null;
  const rng = createRng(seed);

  if (state.phase === "setup") {
    if (setterUid(state) !== botUid) return null;
    const pool =
      level === "sulit"
        ? hangmanWords.filter((w) => w.word.length >= 6)
        : hangmanWords.filter((w) => w.word.length <= 7);
    const chosen = rng.pick(pool.length > 0 ? pool : hangmanWords);
    return {
      action: { type: "lock", length: chosen.word.length, hint: chosen.category },
      secret: { word: chosen.word, babak: state.babak }
    };
  }

  if (state.phase !== "guess" || state.pending || guesserUid(state) !== botUid) {
    return null;
  }

  const guessedSet = new Set(state.guessed || []);
  const remaining = ID_LETTER_FREQ.filter((ch) => !guessedSet.has(ch));
  if (remaining.length === 0) return null;

  let letter;
  if (level === "sulit") {
    letter = pickHardLetter(state, remaining);
  } else {
    const topPool = remaining.slice(0, Math.min(5, remaining.length));
    letter = rng.next() < 0.45 ? rng.pick(topPool) : rng.pick(remaining);
  }

  return { action: { type: "guess", letter } };
}
