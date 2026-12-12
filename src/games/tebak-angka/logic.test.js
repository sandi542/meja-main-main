import { describe, it, expect } from "vitest";
import {
  createInitialState,
  validateAction,
  applyAction,
  respond,
  getTurn,
  getResult,
  onTimeout,
  possibleRange
} from "./logic.js";

const start = () => {
  let s = createInitialState({ playerUids: ["a", "b"], settings: {}, seed: "1" });
  s = applyAction(s, { type: "lock" }, "a");
  return applyAction(s, { type: "lock" }, "b");
};

describe("Tebak Angka", () => {
  it("dimulai di fase setup tanpa giliran, lalu main setelah keduanya kunci", () => {
    let s = createInitialState({ playerUids: ["a", "b"], settings: {}, seed: "1" });
    expect(s.phase).toBe("setup");
    expect(getTurn(s)).toBeNull();
    expect(validateAction(s, { type: "guess", guess: 5 }, "a").ok).toBe(false);
    s = applyAction(s, { type: "lock" }, "a");
    expect(s.phase).toBe("setup");
    expect(validateAction(s, { type: "lock" }, "a").ok).toBe(false);
    s = applyAction(s, { type: "lock" }, "b");
    expect(s.phase).toBe("play");
    expect(getTurn(s)).toBe("a");
  });

  it("menolak tebakan tidak sah", () => {
    const s = start();
    expect(validateAction(s, { type: "guess", guess: 0 }, "a").ok).toBe(false);
    expect(validateAction(s, { type: "guess", guess: 101 }, "a").ok).toBe(false);
    expect(validateAction(s, { type: "guess", guess: 3.5 }, "a").ok).toBe(false);
    expect(validateAction(s, { type: "guess", guess: 50 }, "b").ok).toBe(false);
    expect(validateAction(s, { type: "guess", guess: 50 }, "a").ok).toBe(true);
  });

  it("lawan menjawab lebih tinggi/rendah lalu giliran pindah", () => {
    let s = start();
    s = applyAction(s, { type: "guess", guess: 50 }, "a");
    expect(validateAction(s, { type: "guess", guess: 60 }, "a").ok).toBe(false);
    expect(validateAction(s, { type: "answer", hint: "higher" }, "a").ok).toBe(false);
    expect(respond(s, { number: 70 }, "a")).toBeNull();
    const ans = respond(s, { number: 70 }, "b");
    expect(ans).toEqual({ type: "answer", hint: "higher" });
    s = applyAction(s, ans, "b");
    expect(s.pending).toBeNull();
    expect(getTurn(s)).toBe("b");
    expect(possibleRange(s, "a")).toEqual({ lo: 51, hi: 100 });
  });

  it("menang saat tebakan tepat dan membuka angka rahasia", () => {
    let s = start();
    s = applyAction(s, { type: "guess", guess: 42 }, "a");
    const ans = respond(s, { number: 42 }, "b");
    expect(ans).toEqual({ type: "answer", hint: "hit", secret: 42 });
    s = applyAction(s, ans, "b");
    expect(getResult(s)).toEqual({ winnerUids: ["a"], draw: false });
    expect(s.revealed.b).toBe(42);
  });

  it("waktu habis menghanguskan giliran, tapi tidak saat menunggu jawaban", () => {
    const s = start();
    const t = onTimeout(s);
    expect(getTurn(t)).toBe("b");
    expect(t.history[0].hint).toBe("timeout");
    const pending = applyAction(s, { type: "guess", guess: 10 }, "a");
    expect(onTimeout(pending)).toBe(pending);
  });

  it("tidak mengubah state lama", () => {
    const s = start();
    applyAction(s, { type: "guess", guess: 10 }, "a");
    expect(s.pending).toBeNull();
  });
});

describe("Tebak Angka: isWaiting", () => {
  it("menunggu jawaban hanya saat ada tebakan tertunda", async () => {
    const { isWaiting } = await import("./logic.js");
    const s = start();
    expect(isWaiting(s)).toBe(false);
    expect(isWaiting(applyAction(s, { type: "guess", guess: 5 }, "a"))).toBe(true);
  });
});
