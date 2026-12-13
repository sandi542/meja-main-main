import { describe, it, expect } from "vitest";
import { createInitialState, validateAction, applyAction, getTurn, getResult, getSoloScore } from "./logic.js";

const make = (size = "4x4") =>
  createInitialState({ playerUids: ["a", "b"], settings: { size }, seed: "s1" });

// Cari dua indeks bersimbol sama dan dua indeks berbeda.
const pairOf = (s, skip = []) => {
  for (let i = 0; i < s.cards.length; i += 1) {
    if (skip.includes(i)) continue;
    const j = s.cards.findIndex((c, k) => k !== i && c === s.cards[i]);
    return [i, j];
  }
};
const diffOf = (s) => {
  const j = s.cards.findIndex((c) => c !== s.cards[0]);
  return [0, j];
};

describe("Kartu Memori", () => {
  it("menyusun papan sesuai ukuran, berpasangan, dan deterministik", () => {
    for (const [size, n] of [["4x4", 16], ["4x5", 20], ["6x6", 36]]) {
      const s = make(size);
      expect(s.cards).toHaveLength(n);
      const counts = {};
      s.cards.forEach((c) => (counts[c] = (counts[c] || 0) + 1));
      expect(Object.values(counts).every((v) => v === 2)).toBe(true);
    }
    expect(make().cards).toEqual(make().cards);
    expect(getTurn(make())).toBe("a");
    expect(getResult(make())).toBeNull();
  });

  it("menolak gerakan tidak sah", () => {
    let s = make();
    expect(validateAction(s, { type: "flip", index: 0 }, "b").ok).toBe(false);
    expect(validateAction(s, { type: "flip", index: 99 }, "a").ok).toBe(false);
    s = applyAction(s, { type: "flip", index: 0 }, "a");
    expect(validateAction(s, { type: "flip", index: 0 }, "a").ok).toBe(false);
    expect(validateAction(s, { type: "hide" }, "a").ok).toBe(false);
  });

  it("pasangan cocok menjadi milik pemain dan ia jalan lagi", () => {
    let s = make();
    const [i, j] = pairOf(s);
    s = applyAction(s, { type: "flip", index: i }, "a");
    s = applyAction(s, { type: "flip", index: j }, "a");
    expect(s.pairs.a).toBe(1);
    expect(s.owner[i]).toBe(0);
    expect(getTurn(s)).toBe("a");
    expect(s.open).toEqual([]);
  });

  it("pasangan berbeda menunggu ditutup lalu giliran pindah", () => {
    let s = make();
    const [i, j] = diffOf(s);
    s = applyAction(s, { type: "flip", index: i }, "a");
    s = applyAction(s, { type: "flip", index: j }, "a");
    expect(s.mismatch).toBe(true);
    expect(validateAction(s, { type: "flip", index: 5 }, "a").ok).toBe(false);
    s = applyAction(s, { type: "hide" }, "b");
    expect(s.open).toEqual([]);
    expect(getTurn(s)).toBe("b");
  });

  it("pemenang adalah pasangan terbanyak, sama = seri", () => {
    let s = make();
    const taken = [];
    while (!getResult(s)) {
      const [i, j] = pairOf(s, taken);
      taken.push(i, j);
      // beri pasangan bergantian per pemain lewat penyesuaian owner
      s = applyAction(s, { type: "flip", index: i }, getTurn(s));
      s = applyAction(s, { type: "flip", index: j }, getTurn(s));
    }
    expect(getResult(s)).toEqual({ winnerUids: ["a"], draw: false });

    const draw = { ...s, pairs: { a: 4, b: 4 } };
    expect(getResult(draw)).toEqual({ winnerUids: [], draw: true });
  });

  it("main sendiri: satu pemain, percobaan dihitung, selesai = menang", () => {
    let s = createInitialState({ playerUids: ["a"], settings: { size: "4x4" }, seed: "solo" });
    expect(getSoloScore(s)).toBe(0);
    const [x, y] = diffOf(s);
    s = applyAction(s, { type: "flip", index: x }, "a");
    expect(getSoloScore(s)).toBe(0);
    s = applyAction(s, { type: "flip", index: y }, "a");
    expect(getSoloScore(s)).toBe(1);
    s = applyAction(s, { type: "hide" }, "a");
    expect(getTurn(s)).toBe("a");
    const taken = [];
    while (!getResult(s)) {
      const [i, j] = pairOf(s, taken);
      taken.push(i, j);
      s = applyAction(s, { type: "flip", index: i }, "a");
      s = applyAction(s, { type: "flip", index: j }, "a");
    }
    expect(getResult(s)).toEqual({ winnerUids: ["a"], draw: false });
    expect(getSoloScore(s)).toBe(1 + 8);
  });
});