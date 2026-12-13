import { describe, it, expect } from "vitest";
import {
  createInitialState,
  validateAction,
  applyAction,
  getTurn,
  getResult,
  onTimeout,
  legalCells,
  linesThrough,
  CELLS
} from "./logic.js";

const make = (players = ["a", "b"]) => createInitialState({ playerUids: players, settings: {}, seed: "jejak" });
// Papan dengan nilai semuanya 1 agar poin mudah dihitung.
const flat = (players) => ({ ...make(players), values: Array(CELLS).fill(1) });
const place = (s, uid, index) => {
  expect(validateAction(s, { type: "place", index }, uid).ok).toBe(true);
  return applyAction(s, { type: "place", index }, uid);
};

describe("Jejak Warna", () => {
  it("keadaan awal: 25 petak bernilai 1–3 deterministik, jatah stiker 8 (berdua) atau 5", () => {
    const s = make();
    expect(s.values).toHaveLength(25);
    expect(s.values.every((v) => v >= 1 && v <= 3)).toBe(true);
    expect(make().values).toEqual(s.values);
    expect(s.perPlayer).toBe(8);
    expect(make(["a", "b", "c"]).perPlayer).toBe(5);
    expect(getTurn(s)).toBe("a");
    expect(getResult(s)).toBeNull();
  });

  it("stiker pertama bebas, berikutnya harus bersebelahan dengan milik sendiri", () => {
    let s = place(flat(), "a", 12);
    expect(getTurn(s)).toBe("b");
    s = place(s, "b", 0);
    expect(legalCells(s, "a").cells.sort((x, y) => x - y)).toEqual([7, 11, 13, 17]);
    expect(validateAction(s, { type: "place", index: 24 }, "a").ok).toBe(false);
    expect(validateAction(s, { type: "place", index: 7 }, "b").ok).toBe(false); // bukan giliran
    expect(validateAction(s, { type: "place", index: 0 }, "a").ok).toBe(false); // terisi
    expect(validateAction(s, { type: "place", index: 99 }, "a").ok).toBe(false);
  });

  it("bonus +3 per garis 3: 4 sejajar memberi dua bonus", () => {
    let s = flat();
    s = place(s, "a", 0); s = place(s, "b", 24);
    s = place(s, "a", 1); s = place(s, "b", 23);
    s = place(s, "a", 2); // garis 0-1-2
    expect(s.lastMove).toMatchObject({ lines: 1, gained: 4 });
    s = place(s, "b", 22);
    s = place(s, "a", 3); // garis 1-2-3 (garis kedua)
    expect(s.lastMove).toMatchObject({ lines: 1, gained: 4 });
    expect(s.scores.a).toBe(1 + 1 + 4 + 4);
    const owners = Array(CELLS).fill(null);
    [0, 1, 3, 4].forEach((i) => (owners[i] = "a"));
    owners[2] = "a";
    expect(linesThrough(owners, 2, "a")).toBe(3); // tengah barisan 5
  });

  it("terkepung: boleh lompat ke petak kosong mana saja dengan penalti -1", () => {
    let s = flat();
    s = place(s, "a", 0);
    s = place(s, "b", 1);
    s = place(s, "a", 5); // a: 0,5
    s = place(s, "b", 6);
    s = place(s, "a", 10); // a: 0,5,10
    s = place(s, "b", 11);
    s = place(s, "a", 15);
    s = place(s, "b", 16);
    s = place(s, "a", 20);
    s = place(s, "b", 21); // kolom 0 milik a, kolom 1 milik b: a terkepung
    expect(legalCells(s, "a").jump).toBe(true);
    s = place(s, "a", 24);
    expect(s.lastMove).toMatchObject({ jump: true, gained: 0 });
  });

  it("waktu habis: stiker ditempel di petak sah bernilai tertinggi", () => {
    let s = make();
    const best = s.values.indexOf(Math.max(...s.values));
    s = onTimeout(s);
    expect(s.owners[best]).toBe("a");
    expect(getTurn(s)).toBe("b");
  });

  it("selesai setelah semua jatah stiker; menang, menang bersama, dan seri", () => {
    let s = make(["a", "b"]);
    while (!s.done) s = onTimeout(s);
    expect(s.moves).toBe(16);
    expect(getTurn(s)).toBeNull();
    const r = getResult(s);
    expect(r.draw || r.winnerUids.length >= 1).toBe(true);
    const tie = { ...make(["a", "b", "c"]), done: true, scores: { a: 9, b: 9, c: 4 } };
    expect(getResult(tie)).toEqual({ winnerUids: ["a", "b"], draw: false });
    expect(getResult({ ...tie, scores: { a: 4, b: 4, c: 4 } })).toEqual({ winnerUids: [], draw: true });
    let five = make(["a", "b", "c", "d", "e"]);
    while (!five.done) five = onTimeout(five);
    expect(five.owners.includes(null)).toBe(false);
  });
});
