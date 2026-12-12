import { describe, it, expect } from "vitest";
import {
  createInitialState,
  validateAction,
  applyAction,
  respond,
  getTurn,
  getResult,
  bank
} from "./logic.js";

const make = (count = 5) =>
  createInitialState({ playerUids: ["a", "b"], settings: { count }, seed: "w1" });

function answer(s, ca, cb) {
  s = applyAction(s, { type: "commit" }, "a");
  s = applyAction(s, { type: "commit" }, "b");
  s = applyAction(s, respond(s, { choice: ca, index: s.index }, "a"), "a");
  return applyAction(s, respond(s, { choice: cb, index: s.index }, "b"), "b");
}

describe("Would You Rather", () => {
  it("bank soal minimal 30 dengan id unik dan memilih M dilema berbeda", () => {
    expect(bank.length).toBeGreaterThanOrEqual(30);
    expect(new Set(bank.map((q) => q.id)).size).toBe(bank.length);
    const s = make(10);
    expect(s.questions).toHaveLength(10);
    expect(new Set(s.questions).size).toBe(10);
    expect(make(10).questions).toEqual(s.questions);
    expect(make(99).questions).toHaveLength(20);
    expect(make(1).questions).toHaveLength(5);
    expect(getTurn(s)).toBeNull();
    expect(getResult(s)).toBeNull();
  });

  it("pilihan dibuka setelah keduanya commit; reveal tidak sah sebelum itu", () => {
    let s = make();
    expect(validateAction(s, { type: "reveal", choice: "a" }, "a").ok).toBe(false);
    s = applyAction(s, { type: "commit" }, "a");
    expect(validateAction(s, { type: "commit" }, "a").ok).toBe(false);
    s = applyAction(s, { type: "commit" }, "b");
    expect(s.phase).toBe("reveal");
    expect(validateAction(s, { type: "reveal", choice: "x" }, "a").ok).toBe(false);
    expect(respond(s, { choice: "a", index: 3 }, "a")).toBeNull(); // rahasia usang
  });

  it("menampilkan hasil lalu lanjut ke dilema berikutnya", () => {
    let s = answer(make(), "a", "a");
    expect(s.phase).toBe("show");
    expect(s.history).toHaveLength(1);
    expect(validateAction(s, { type: "next" }, "a").ok).toBe(true);
    s = applyAction(s, { type: "next" }, "a");
    expect(s.index).toBe(1);
    expect(s.phase).toBe("choose");
    expect(s.ready).toEqual({});
  });

  it("menghitung tingkat kecocokan di akhir sesi", () => {
    let s = make(5);
    const picks = [["a", "a"], ["a", "b"], ["b", "b"], ["b", "a"], ["a", "a"]];
    picks.forEach(([x, y], i) => {
      s = answer(s, x, y);
      if (i < 4) s = applyAction(s, { type: "next" }, "a");
    });
    expect(s.phase).toBe("done");
    expect(getResult(s)).toEqual({ winnerUids: [], draw: false, coopScore: { matched: 3, total: 5 } });
    expect(validateAction(s, { type: "commit" }, "a").ok).toBe(false);
  });
});
