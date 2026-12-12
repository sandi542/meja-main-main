// Penahan hasil ronde (docs/SPEC.md 6.6). Hanya urusan tampilan di perangkat ini:
// menahan pengumuman hasil selama animasi pengungkapan, bisa dilewati.
export const DEFAULT_REVEAL_MS = 2000;
export const REDUCED_REVEAL_MS = 400;

function prefersReducedMotion() {
  return typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
    : false;
}

export function createRevealGate({ onChange, reduced = prefersReducedMotion } = {}) {
  let seenOpenNumber = null; // ronde yang pernah kita lihat belum selesai
  let activeNumber = null;
  let doneNumber = null;
  let timer = null;

  function finish() {
    clearTimeout(timer);
    timer = null;
    if (activeNumber === null) return;
    doneNumber = activeNumber;
    activeNumber = null;
    if (typeof onChange === "function") onChange();
  }

  // Mengembalikan true selama animasi pengungkapan berlangsung untuk ronde ini.
  function observe(round, revealMs = DEFAULT_REVEAL_MS) {
    if (!round) return false;
    if (!round.result) {
      seenOpenNumber = round.number;
      if (activeNumber !== null && activeNumber !== round.number) {
        clearTimeout(timer);
        timer = null;
        activeNumber = null;
      }
      return false;
    }
    if (activeNumber === round.number) return true;
    if (doneNumber === round.number) return false;
    // Masuk ke ronde yang sudah selesai (misalnya muat ulang): langsung tampilkan hasil.
    if (seenOpenNumber !== round.number) {
      doneNumber = round.number;
      return false;
    }
    activeNumber = round.number;
    const ms = reduced() ? REDUCED_REVEAL_MS : Math.min(3000, Math.max(1000, revealMs));
    timer = setTimeout(finish, ms);
    return true;
  }

  function reset() {
    clearTimeout(timer);
    timer = null;
    seenOpenNumber = null;
    activeNumber = null;
    doneNumber = null;
  }

  return { observe, skip: finish, reset, isActive: () => activeNumber !== null };
}
