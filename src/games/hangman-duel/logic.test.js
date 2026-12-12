import { describe, it, expect } from "vitest";
import {
  createInitialState,
  validateAction,
  applyAction,
  respond,
  getTurn,
  getResult,
  onTimeout
} from "./logic.js";

const start = (lives = 4) => createInitialState({ playerUids: ["a", "b"], settings: { lives } });

// Jalankan satu babak: pembuat kata membuat `word`, penebak menebak `letters`.
function playBabak(s, word, letters) {
  const setter = s.playerUids[s.babak];
  const guesser = s.playerUids[(s.babak + 1) % 2];
  s = applyAction(s, { type: "lock", length: word.length, hint: "" }, setter);
  const secret = { word, babak: s.babak };
  for (const letter of letters) {
    if (s.phase !== "guess") break;
    s = applyAction(s, { type: "guess", letter }, guesser);
    const ans = respond(s, secret, setter);
    expect(validateAction(s, ans, setter).ok).toBe(true);
    s = applyAction(s, ans, setter);
  }
  return s;
}

describe("Hangman Duel", () => {
  it("dimulai di setup tanpa giliran; hanya pembuat kata yang boleh mengunci", () => {
    const s = start();
    expect(s.phase).toBe("setup");
    expect(getTurn(s)).toBeNull();
    expect(validateAction(s, { type: "lock", length: 5 }, "b").ok).toBe(false);
    expect(validateAction(s, { type: "lock", length: 2 }, "a").ok).toBe(false);
    expect(validateAction(s, { type: "lock", length: 13 }, "a").ok).toBe(false);
    expect(validateAction(s, { type: "lock", length: 5, hint: "x".repeat(30) }, "a").ok).toBe(false);
    expect(validateAction(s, { type: "lock", length: 5, hint: "Hewan" }, "a").ok).toBe(true);
  });

  it("huruf benar terbuka di semua posisi, huruf salah mengurangi nyawa", () => {
    let s = applyAction(start(), { type: "lock", length: 4, hint: "" }, "a");
    expect(getTurn(s)).toBe("b");
    s = applyAction(s, { type: "guess", letter: "A" }, "b");
    expect(validateAction(s, { type: "guess", letter: "B" }, "b").ok).toBe(false);
    s = applyAction(s, respond(s, { word: "BABA", babak: 0 }, "a"), "a");
    expect(s.masked).toEqual(["", "A", "", "A"]);
    expect(s.wrong).toBe(0);
    s = applyAction(s, { type: "guess", letter: "Z" }, "b");
    s = applyAction(s, respond(s, { word: "BABA", babak: 0 }, "a"), "a");
    expect(s.wrong).toBe(1);
    expect(validateAction(s, { type: "guess", letter: "Z" }, "b").ok).toBe(false);
    expect(validateAction(s, { type: "guess", letter: "1" }, "b").ok).toBe(false);
  });

  it("penebak tidak boleh menjawab dan jawaban palsu ditolak", () => {
    let s = applyAction(start(), { type: "lock", length: 3, hint: "" }, "a");
    s = applyAction(s, { type: "guess", letter: "A" }, "b");
    expect(validateAction(s, { type: "answer", positions: [] }, "b").ok).toBe(false);
    expect(validateAction(s, { type: "answer", positions: [5] }, "a").ok).toBe(false);
  });

  it("babak berhasil lalu peran bertukar, hasil akhir menurut aturan", () => {
    // babak 1: b menebak "ADA" tanpa salah; babak 2: a menebak "ITU" dengan 1 salah
    let s = playBabak(start(), "ADA", ["A", "D"]);
    expect(s.babaks[0]).toEqual({ ok: true, wrong: 0, word: "ADA" });
    expect(s.phase).toBe("setup");
    expect(s.babak).toBe(1);
    s = playBabak(s, "ITU", ["Z", "I", "T", "U"]);
    expect(s.phase).toBe("done");
    expect(getResult(s)).toEqual({ winnerUids: ["b"], draw: false });
  });

  it("jika hanya satu yang berhasil, dialah pemenangnya; keduanya gagal seri", () => {
    let s = playBabak(start(), "ADA", ["Z", "X", "Q", "W"]);
    expect(s.babaks[0].ok).toBe(false);
    expect(s.babaks[0].word).toBe("ADA");
    s = playBabak(s, "ITU", ["I", "T", "U"]);
    expect(getResult(s)).toEqual({ winnerUids: ["a"], draw: false });

    let t = playBabak(start(), "ADA", ["Z", "X", "Q", "W"]);
    t = playBabak(t, "ITU", ["Z", "X", "Q", "W"]);
    expect(getResult(t)).toEqual({ winnerUids: [], draw: true });
  });

  it("keduanya berhasil dengan salah sama = seri", () => {
    let s = playBabak(start(), "ADA", ["A", "D"]);
    s = playBabak(s, "ITU", ["I", "T", "U"]);
    expect(getResult(s)).toEqual({ winnerUids: [], draw: true });
  });

  it("waktu habis mengurangi nyawa dan kata dibuka lewat reveal saat nyawa habis", () => {
    let s = applyAction(start(4), { type: "lock", length: 3, hint: "" }, "a");
    s = onTimeout(s);
    expect(s.wrong).toBe(1);
    s = onTimeout(onTimeout(onTimeout(s)));
    expect(s.phase).toBe("needword");
    expect(getTurn(s)).toBeNull();
    const rev = respond(s, { word: "ADA", babak: 0 }, "a");
    expect(rev).toEqual({ type: "reveal", word: "ADA" });
    s = applyAction(s, rev, "a");
    expect(s.babaks[0]).toEqual({ ok: false, wrong: 4, word: "ADA" });
    const pending = applyAction(applyAction(start(), { type: "lock", length: 3 }, "a"), { type: "guess", letter: "A" }, "b");
    expect(onTimeout(pending)).toBe(pending);
  });

  it("respond mengabaikan rahasia babak lain dan pemain yang bukan pembuat kata", () => {
    let s = applyAction(start(), { type: "lock", length: 3, hint: "" }, "a");
    s = applyAction(s, { type: "guess", letter: "A" }, "b");
    expect(respond(s, { word: "ADA", babak: 1 }, "a")).toBeNull();
    expect(respond(s, { word: "ADA", babak: 0 }, "b")).toBeNull();
    expect(respond(s, { word: "AD", babak: 0 }, "a")).toBeNull();
  });
});

describe("Hangman Duel: isWaiting", () => {
  it("menunggu jawaban hanya saat ada huruf tertunda", async () => {
    const { isWaiting } = await import("./logic.js");
    let s = applyAction(start(), { type: "lock", length: 3, hint: "" }, "a");
    expect(isWaiting(s)).toBe(false);
    expect(isWaiting(applyAction(s, { type: "guess", letter: "A" }, "b"))).toBe(true);
  });
});

describe("Hangman Duel: turnLabel", () => {
  it("memberi teks banner sesuai tahap", async () => {
    const { turnLabel } = await import("./logic.js");
    const s = start();
    expect(turnLabel(s, "a", {})).toBe("Buat kata rahasiamu");
    expect(turnLabel(s, "b", { a: { name: "Ani" } })).toBe("Ani sedang membuat kata");
    expect(turnLabel(applyAction(s, { type: "lock", length: 3 }, "a"), "a", {})).toBeNull();
  });
});
