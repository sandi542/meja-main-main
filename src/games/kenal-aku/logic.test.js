import { describe, it, expect } from "vitest";
import {
  createInitialState,
  validateAction,
  applyAction,
  respond,
  getTurn,
  getResult,
  subjectUid,
  bank
} from "./logic.js";

const make = (rounds = 3) =>
  createInitialState({ playerUids: ["a", "b"], settings: { rounds }, seed: "k1" });

function answer(s, ca, cb) {
  s = applyAction(s, { type: "commit" }, "a");
  s = applyAction(s, { type: "commit" }, "b");
  s = applyAction(s, respond(s, { choice: ca, index: s.index }, "a"), "a");
  return applyAction(s, respond(s, { choice: cb, index: s.index }, "b"), "b");
}

function playAll(s, picks) {
  picks.forEach(([x, y], i) => {
    s = answer(s, x, y);
    if (i < picks.length - 1) s = applyAction(s, { type: "next" }, "a");
  });
  return s;
}

describe("Seberapa Kenal Aku", () => {
  it("bank soal minimal 30, id unik, 4 pilihan, soal tidak berulang", () => {
    expect(bank.length).toBeGreaterThanOrEqual(30);
    expect(new Set(bank.map((q) => q.id)).size).toBe(bank.length);
    expect(bank.every((q) => q.options.length === 4)).toBe(true);
    const s = make(5);
    expect(s.questions).toHaveLength(10);
    expect(new Set(s.questions).size).toBe(10);
    expect(make(5).questions).toEqual(s.questions);
    expect(make(99).questions).toHaveLength(20);
    expect(getTurn(s)).toBeNull();
  });

  it("subjek bergantian tiap soal", () => {
    let s = make();
    expect(subjectUid(s)).toBe("a");
    s = applyAction(answer(s, 0, 1), { type: "next" }, "a");
    expect(subjectUid(s)).toBe("b");
  });

  it("penebak mendapat poin jika tebakannya sama dengan jawaban subjek", () => {
    let s = answer(make(), 2, 2); // subjek a, penebak b cocok
    expect(s.points).toEqual({ a: 0, b: 1 });
    s = applyAction(s, { type: "next" }, "a");
    s = answer(s, 1, 3); // subjek b, penebak a meleset
    expect(s.points).toEqual({ a: 0, b: 1 });
  });

  it("menolak aksi tidak sah dan rahasia usang", () => {
    let s = make();
    expect(validateAction(s, { type: "reveal", choice: 0 }, "a").ok).toBe(false);
    s = applyAction(applyAction(s, { type: "commit" }, "a"), { type: "commit" }, "b");
    expect(validateAction(s, { type: "reveal", choice: 4 }, "a").ok).toBe(false);
    expect(respond(s, { choice: 1, index: 2 }, "a")).toBeNull();
    // pilihan 0 tetap sah (jangan tertukar dengan "kosong")
    expect(validateAction(s, { type: "reveal", choice: 0 }, "a").ok).toBe(true);
  });

  it("pemenang menurut poin terbanyak, sama = seri", () => {
    const win = playAll(make(3), [[0, 0], [1, 1], [0, 0], [1, 2], [0, 1], [2, 3]]);
    expect(win.phase).toBe("done");
    expect(win.points).toEqual({ a: 1, b: 2 });
    expect(getResult(win)).toEqual({ winnerUids: ["b"], draw: false });

    const draw = playAll(make(3), [[0, 0], [1, 1], [0, 1], [1, 0], [0, 1], [2, 3]]);
    expect(draw.points).toEqual({ a: 1, b: 1 });
    expect(getResult(draw)).toEqual({ winnerUids: [], draw: true });
  });
});
