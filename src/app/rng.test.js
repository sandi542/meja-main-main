import { describe, it, expect } from "vitest";
import { createRng } from "./rng.js";

describe("createRng", () => {
  it("menghasilkan urutan angka yang sama untuk seed yang sama", () => {
    const a = createRng("ronde-1");
    const b = createRng("ronde-1");
    const seqA = Array.from({ length: 5 }, () => a.next());
    const seqB = Array.from({ length: 5 }, () => b.next());
    expect(seqA).toEqual(seqB);
  });

  it("menghasilkan urutan berbeda untuk seed yang berbeda", () => {
    const a = createRng("seed-a");
    const b = createRng("seed-b");
    expect(a.next()).not.toBe(b.next());
  });

  it("int mengembalikan angka dalam rentang inklusif", () => {
    const rng = createRng(42);
    for (let i = 0; i < 30; i += 1) {
      const val = rng.int(1, 6);
      expect(val).toBeGreaterThanOrEqual(1);
      expect(val).toBeLessThanOrEqual(6);
    }
  });

  it("shuffle tidak mengubah array asli dan mempertahankan semua elemen", () => {
    const rng = createRng(99);
    const original = [1, 2, 3, 4, 5, 6];
    const shuffled = rng.shuffle(original);
    expect(original).toEqual([1, 2, 3, 4, 5, 6]);
    expect([...shuffled].sort((x, y) => x - y)).toEqual(original);
  });
});
