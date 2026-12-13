import { describe, it, expect } from "vitest";
import {
  createInitialState,
  validateAction,
  applyAction,
  getTurn,
  getResult,
  onTimeout,
  nextNumber,
  getSoloScore
} from "./logic.js";

const make = (count = 5) =>
  createInitialState({ playerUids: ["a", "b"], settings: { count }, seed: "u1" });
const at = (s, n) => s.cards.indexOf(n);

describe("Urutan Angka", () => {
  it("menyusun kartu 1..N teracak dan deterministik", () => {
    const s = make(10);
    expect([...s.cards].sort((x, y) => x - y)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(make(10).cards).toEqual(s.cards);
    expect(getTurn(s)).toBe("a");
    expect(getResult(s)).toBeNull();
    expect(make(99).cards).toHaveLength(20);
    expect(make(1).cards).toHaveLength(5);
  });

  it("menolak gerakan tidak sah", () => {
    let s = make();
    expect(validateAction(s, { type: "flip", index: 0 }, "b").ok).toBe(false);
    expect(validateAction(s, { type: "flip", index: -1 }, "a").ok).toBe(false);
    s = applyAction(s, { type: "flip", index: at(s, 1) }, "a");
    expect(validateAction(s, { type: "flip", index: at(s, 1) }, "a").ok).toBe(false);
    expect(validateAction(s, { type: "hide" }, "a").ok).toBe(false);
  });

  it("kartu benar tetap terbuka dan angka dicari naik", () => {
    let s = make();
    s = applyAction(s, { type: "flip", index: at(s, 1) }, "a");
    s = applyAction(s, { type: "flip", index: at(s, 2) }, "a");
    expect(nextNumber(s)).toBe(3);
    expect(getTurn(s)).toBe("a");
  });

  it("kartu salah ditampilkan lalu semua tertutup dan giliran pindah", () => {
    let s = make();
    s = applyAction(s, { type: "flip", index: at(s, 1) }, "a");
    s = applyAction(s, { type: "flip", index: at(s, 4) }, "a");
    expect(s.wrong).toBe(at(s, 4));
    expect(validateAction(s, { type: "flip", index: at(s, 2) }, "a").ok).toBe(false);
    s = applyAction(s, { type: "hide" }, "b");
    expect(s.revealed).toEqual([]);
    expect(s.wrong).toBeNull();
    expect(getTurn(s)).toBe("b");
    expect(nextNumber(s)).toBe(1);
  });

  it("menang jika membuka 1..N berurutan dalam satu giliran", () => {
    let s = make();
    for (let n = 1; n <= 5; n += 1) s = applyAction(s, { type: "flip", index: at(s, n) }, "a");
    expect(getResult(s)).toEqual({ winnerUids: ["a"], draw: false });
    expect(getTurn(s)).toBeNull();
  });

  it("waktu habis menghanguskan giliran", () => {
    let s = make();
    s = applyAction(s, { type: "flip", index: at(s, 1) }, "a");
    const t = onTimeout(s);
    expect(t.revealed).toEqual([]);
    expect(getTurn(t)).toBe("b");
  });

  it("main sendiri: kesalahan dihitung, giliran tetap, selesai = menang", () => {
    let s = createInitialState({ playerUids: ["a"], settings: { count: 5 }, seed: "solo" });
    expect(getSoloScore(s)).toBe(0);
    s = applyAction(s, { type: "flip", index: at(s, 3) }, "a");
    expect(getSoloScore(s)).toBe(1);
    s = applyAction(s, { type: "hide" }, "a");
    expect(getTurn(s)).toBe("a");
    for (let n = 1; n <= 5; n += 1) s = applyAction(s, { type: "flip", index: at(s, n) }, "a");
    expect(getResult(s)).toEqual({ winnerUids: ["a"], draw: false });
    expect(getSoloScore(s)).toBe(1);
  });
});