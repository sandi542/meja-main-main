import { describe, it, expect } from "vitest";
import {
  createInitialState,
  validateAction,
  applyAction,
  getTurn,
  getResult,
  respond,
  tally,
  bank
} from "./logic.js";

const uids = ["a", "b", "c"];
const make = (count = 5, players = uids) => createInitialState({ playerUids: players, settings: { count }, seed: "spm" });

// Satu pernyataan penuh: semua mengunci, lalu membuka pilihan lewat respond().
function playStatement(state, votes) {
  let s = state;
  for (const uid of s.playerUids) s = applyAction(s, { type: "commit" }, uid);
  for (const uid of s.playerUids) {
    const action = respond(s, { target: votes[uid], index: s.index }, uid);
    expect(validateAction(s, action, uid).ok).toBe(true);
    s = applyAction(s, action, uid);
  }
  return s;
}

describe("Siapa Paling Mungkin", () => {
  it("bank pernyataan: minimal 30, id unik, teks terisi", () => {
    expect(bank.length).toBeGreaterThanOrEqual(30);
    expect(new Set(bank.map((q) => q.id)).size).toBe(bank.length);
    expect(bank.every((q) => typeof q.text === "string" && q.text.length > 5)).toBe(true);
  });

  it("keadaan awal: pernyataan acak deterministik, poin nol, semua memilih bersamaan", () => {
    const s = make(5);
    expect(s.statements).toHaveLength(5);
    expect(make(5).statements).toEqual(s.statements);
    expect(s.points).toEqual({ a: 0, b: 0, c: 0 });
    expect(getTurn(s)).toBeNull();
    expect(getResult(s)).toBeNull();
    expect(make(99).statements).toHaveLength(15);
    expect(make(1).statements).toHaveLength(5);
  });

  it("menolak gerakan tidak sah", () => {
    let s = make();
    expect(validateAction(s, { type: "commit" }, "x").ok).toBe(false);
    expect(validateAction(s, { type: "reveal", target: "a" }, "a").ok).toBe(false);
    expect(validateAction(s, { type: "next" }, "a").ok).toBe(false);
    s = applyAction(s, { type: "commit" }, "a");
    expect(validateAction(s, { type: "commit" }, "a").ok).toBe(false);
    s = applyAction(applyAction(s, { type: "commit" }, "b"), { type: "commit" }, "c");
    expect(s.phase).toBe("reveal");
    expect(validateAction(s, { type: "reveal", target: "orang-asing" }, "a").ok).toBe(false);
    expect(respond(s, { target: "b", index: 3 }, "a")).toBeNull(); // rahasia pernyataan lain
  });

  it("poin untuk yang memilih suara terbanyak, lalu lanjut", () => {
    let s = playStatement(make(), { a: "b", b: "b", c: "a" });
    expect(s.phase).toBe("show");
    expect(s.points).toEqual({ a: 1, b: 1, c: 0 });
    expect(s.history[0].votes).toEqual({ a: "b", b: "b", c: "a" });
    s = applyAction(s, { type: "next" }, "c");
    expect(s).toMatchObject({ index: 1, phase: "choose", ready: {}, revealed: {} });
  });

  it("suara terbanyak seimbang: semua yang memilih salah satunya dapat poin", () => {
    expect(tally(["a", "b", "c", "d"], { a: "b", b: "a", c: "b", d: "a" }).chosen).toEqual(["a", "b"]);
    const s = playStatement(make(5, ["a", "b", "c", "d"]), { a: "b", b: "a", c: "b", d: "a" });
    expect(s.points).toEqual({ a: 1, b: 1, c: 1, d: 1 });
  });

  it("menang: poin tertinggi (boleh berbagi); seri jika semua sama", () => {
    let s = make(5);
    const rounds = [
      { a: "b", b: "b", c: "a" },
      { a: "c", b: "c", c: "a" },
      { a: "a", b: "a", c: "b" },
      { a: "b", b: "b", c: "b" },
      { a: "c", b: "a", c: "b" }
    ];
    rounds.forEach((votes, i) => {
      s = playStatement(s, votes);
      if (i < rounds.length - 1) s = applyAction(s, { type: "next" }, "a");
    });
    expect(s.phase).toBe("done");
    // a: 1+1+1+1+1 = 5, b: 1+1+1+1+1 = 5, c: 0+0+0+1+1 = 2 (pernyataan terakhir seri tiga arah)
    expect(s.points).toEqual({ a: 5, b: 5, c: 2 });
    expect(getResult(s)).toEqual({ winnerUids: ["a", "b"], draw: false });
    expect(getResult({ ...s, points: { a: 3, b: 3, c: 3 } })).toEqual({ winnerUids: [], draw: true });
  });
});
