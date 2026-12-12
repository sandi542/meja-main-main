import { describe, it, expect } from "vitest";
import {
  COLS,
  ROWS,
  createInitialState,
  validateAction,
  applyAction,
  getTurn,
  getResult,
  onTimeout
} from "./logic.js";

describe("Empat Sejajar logic", () => {
  it("membuat papan datar 42 kotak kosong", () => {
    const s = createInitialState({ playerUids: ["a", "b"], settings: {}, seed: "1" });
    expect(s.board).toHaveLength(ROWS * COLS);
    expect(getTurn(s)).toBe("a");
    expect(getResult(s)).toBeNull();
  });

  it("menjatuhkan koin ke baris paling bawah dan menumpuk ke atas", () => {
    let s = createInitialState({ playerUids: ["a", "b"], settings: {}, seed: "1" });
    s = applyAction(s, { type: "drop", col: 3 }, "a");
    expect(s.board[5 * COLS + 3]).toBe(0);
    s = applyAction(s, { type: "drop", col: 3 }, "b");
    expect(s.board[4 * COLS + 3]).toBe(1);
  });

  it("menolak kolom penuh, kolom di luar rentang, atau bukan giliran", () => {
    let s = createInitialState({ playerUids: ["a", "b"], settings: {}, seed: "1" });
    expect(validateAction(s, { type: "drop", col: 0 }, "b").ok).toBe(false);
    expect(validateAction(s, { type: "drop", col: 7 }, "a").ok).toBe(false);

    for (let i = 0; i < ROWS; i += 1) {
      s = applyAction(s, { type: "drop", col: 0 }, getTurn(s));
    }
    expect(validateAction(s, { type: "drop", col: 0 }, getTurn(s)).ok).toBe(false);
  });

  it("mendeteksi kemenangan 4 koin sejajar mendatar dan miring", () => {
    let s = createInitialState({ playerUids: ["a", "b"], settings: {}, seed: "1" });
    // a di kolom 0,1,2,3 (baris bawah), b di kolom 0,1,2 (baris atasnya)
    s = applyAction(s, { type: "drop", col: 0 }, "a");
    s = applyAction(s, { type: "drop", col: 0 }, "b");
    s = applyAction(s, { type: "drop", col: 1 }, "a");
    s = applyAction(s, { type: "drop", col: 1 }, "b");
    s = applyAction(s, { type: "drop", col: 2 }, "a");
    s = applyAction(s, { type: "drop", col: 2 }, "b");
    s = applyAction(s, { type: "drop", col: 3 }, "a");

    expect(getResult(s)).toEqual({ winnerUids: ["a"], draw: false });
    expect(s.winCells).toHaveLength(4);
  });

  it("mendeteksi seri saat seluruh 42 kotak terisi tanpa pemenang", () => {
    const s = createInitialState({ playerUids: ["a", "b"], settings: {}, seed: "1" });
    // Pola papan penuh tanpa 4 sejajar, sisakan 1 kotak teratas kolom 6
    const pattern = [
      [0, 0, 1, 1, 0, 0, null],
      [1, 1, 0, 0, 1, 1, 0],
      [0, 0, 1, 1, 0, 0, 1],
      [1, 1, 0, 0, 1, 1, 0],
      [0, 0, 1, 1, 0, 0, 1],
      [1, 1, 0, 0, 1, 1, 0]
    ];
    const customState = { ...s, board: pattern.flat(), turnIndex: 1 };
    const finalState = applyAction(customState, { type: "drop", col: 6 }, "b");
    expect(getResult(finalState)).toEqual({ winnerUids: [], draw: true });
  });

  it("memindahkan giliran saat timeout", () => {
    const s = createInitialState({ playerUids: ["a", "b"], settings: {}, seed: "1" });
    expect(getTurn(onTimeout(s))).toBe("b");
  });
});
