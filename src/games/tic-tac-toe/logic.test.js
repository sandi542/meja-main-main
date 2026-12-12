import { describe, it, expect } from "vitest";
import {
  createInitialState,
  validateAction,
  applyAction,
  getTurn,
  getResult,
  onTimeout
} from "./logic.js";

describe("Tic-Tac-Toe logic", () => {
  it("membuat papan kosong 3x3 dan giliran pertama untuk pemain 0", () => {
    const s = createInitialState({ playerUids: ["a", "b"], settings: {}, seed: "1" });
    expect(s.board).toHaveLength(9);
    expect(s.board.every((c) => c === null)).toBe(true);
    expect(getTurn(s)).toBe("a");
    expect(getResult(s)).toBeNull();
  });

  it("menolak gerakan bukan giliran, kotak terisi, atau indeks salah", () => {
    const s = createInitialState({ playerUids: ["a", "b"], settings: {}, seed: "1" });
    expect(validateAction(s, { type: "place", index: 0 }, "b").ok).toBe(false);
    expect(validateAction(s, { type: "place", index: 9 }, "a").ok).toBe(false);
    const s1 = applyAction(s, { type: "place", index: 4 }, "a");
    expect(validateAction(s1, { type: "place", index: 4 }, "b").ok).toBe(false);
  });

  it("mendeteksi kemenangan 3 simbol sejajar", () => {
    let s = createInitialState({ playerUids: ["a", "b"], settings: {}, seed: "1" });
    s = applyAction(s, { type: "place", index: 0 }, "a");
    s = applyAction(s, { type: "place", index: 3 }, "b");
    s = applyAction(s, { type: "place", index: 1 }, "a");
    s = applyAction(s, { type: "place", index: 4 }, "b");
    s = applyAction(s, { type: "place", index: 2 }, "a");

    expect(getResult(s)).toEqual({ winnerUids: ["a"], draw: false });
    expect(s.winLine).toEqual([0, 1, 2]);
    expect(getTurn(s)).toBeNull();
  });

  it("mendeteksi kondisi seri saat papan penuh", () => {
    let s = createInitialState({ playerUids: ["a", "b"], settings: {}, seed: "1" });
    const moves = [0, 1, 2, 4, 3, 5, 7, 6, 8];
    for (const idx of moves) {
      s = applyAction(s, { type: "place", index: idx }, getTurn(s));
    }
    expect(getResult(s)).toEqual({ winnerUids: [], draw: true });
    expect(getTurn(s)).toBeNull();
  });

  it("memindahkan giliran saat timeout", () => {
    const s = createInitialState({ playerUids: ["a", "b"], settings: {}, seed: "1" });
    const next = onTimeout(s);
    expect(getTurn(next)).toBe("b");
  });
});
