// Lawan komputer untuk Tebak Angka (docs/SPEC.md 3.10).
// Murni tanpa DOM/Firebase, tidak pernah membaca rahasia pemain.
import { createRng } from "../../app/rng.js";
import { MIN_NUMBER, MAX_NUMBER, getTurn, possibleRange } from "./logic.js";

export function getBotAction(state, botUid, { level = "mudah", seed = "bot" } = {}) {
  if (!state || state.phase === "done") return null;
  const rng = createRng(seed);

  if (state.phase === "setup") {
    if (state.ready?.[botUid]) return null;
    const number = rng.int(MIN_NUMBER, MAX_NUMBER);
    return {
      action: { type: "lock" },
      secret: { number }
    };
  }

  if (state.phase !== "play" || state.pending || getTurn(state) !== botUid) {
    return null;
  }

  const { lo, hi } = possibleRange(state, botUid);
  const tried = new Set(
    (state.history || [])
      .filter((h) => h.by === botUid && Number.isInteger(h.guess))
      .map((h) => h.guess)
  );

  let guess;
  if (level === "sulit") {
    // Pencarian biner tepat di tengah rentang yang tersisa (maksimal 7 tebakan pasti ketemu).
    const mid = Math.floor((lo + hi) / 2);
    // Sedikit variasi ±1 pada rentang lebar agar angka pembuka tidak selalu 50.
    if (hi - lo > 12) {
      const offset = rng.int(-2, 2);
      guess = Math.min(hi, Math.max(lo, mid + offset));
    } else {
      guess = mid;
    }
  } else {
    // Mudah: pilih acak di dalam rentang yang masih mungkin.
    guess = rng.int(lo, hi);
  }

  if (tried.has(guess)) {
    const candidates = [];
    for (let n = lo; n <= hi; n += 1) {
      if (!tried.has(n)) candidates.push(n);
    }
    if (candidates.length > 0) guess = rng.pick(candidates);
  }

  return { action: { type: "guess", guess } };
}
