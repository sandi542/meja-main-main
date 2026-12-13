import { describe, it, expect } from "vitest";
import {
  createInitialState,
  validateAction,
  applyAction,
  getTurn,
  getResult,
  respond,
  scoreGuess,
  guestOf,
  turnLabel,
  bank
} from "./logic.js";

const uids = ["a", "b", "c"];
const make = (players = uids) => createInitialState({ playerUids: players, settings: {}, seed: "urut" });
const T = [0, 1, 2, 3];

// Satu babak penuh: semua mengunci, lalu membuka urutan lewat respond().
function playRound(state, orders) {
  let s = state;
  for (const uid of s.playerUids) s = applyAction(s, { type: "commit" }, uid);
  for (const uid of s.playerUids) {
    const action = respond(s, { order: orders[uid], round: s.round }, uid);
    expect(validateAction(s, action, uid).ok).toBe(true);
    s = applyAction(s, action, uid);
  }
  return s.phase === "show" ? applyAction(s, { type: "next" }, s.playerUids[0]) : s;
}

describe("Tebak Urutan", () => {
  it("bank tema: minimal 30, id unik, 4 hal berbeda", () => {
    expect(bank.length).toBeGreaterThanOrEqual(30);
    expect(new Set(bank.map((t) => t.id)).size).toBe(bank.length);
    expect(bank.every((t) => t.title && t.items.length === 4 && new Set(t.items).size === 4)).toBe(true);
  });

  it("keadaan awal: tiap pemain jadi Bintang Tamu sekali (berdua dua kali), tema deterministik", () => {
    const s = make();
    expect(s.guests).toEqual(uids);
    expect(make().topics).toEqual(s.topics);
    expect(new Set(s.topics).size).toBe(3);
    expect(make(["a", "b"]).guests).toEqual(["a", "b", "a", "b"]);
    expect(getTurn(s)).toBeNull();
    expect(guestOf(s)).toBe("a");
    expect(turnLabel(s, "a", {})).toContain("Bintang Tamu");
    expect(turnLabel(s, "b", { a: { name: "Ani" } })).toBe("Tebak urutan favorit Ani");
  });

  it("poin: +1 per posisi tepat, +1 bonus jika semua tepat; Bintang Tamu tidak dapat poin", () => {
    expect(scoreGuess(T, T)).toBe(5);
    expect(scoreGuess(T, [1, 0, 2, 3])).toBe(2);
    expect(scoreGuess(T, [3, 2, 1, 0])).toBe(0);
    const s = playRound(make(), { a: T, b: T, c: [1, 0, 2, 3] });
    expect(s.points).toEqual({ a: 0, b: 5, c: 2 });
    expect(s.history[0].guest).toBe("a");
    expect(guestOf(s)).toBe("b");
  });

  it("aksi tidak sah ditolak", () => {
    let s = make();
    expect(validateAction(s, { type: "reveal", order: T }, "a").ok).toBe(false);
    expect(validateAction(s, { type: "next" }, "a").ok).toBe(false);
    expect(validateAction(s, { type: "commit" }, "x").ok).toBe(false);
    for (const uid of uids) s = applyAction(s, { type: "commit" }, uid);
    expect(validateAction(s, { type: "commit" }, "a").ok).toBe(false);
    expect(validateAction(s, { type: "reveal", order: [0, 0, 1, 2] }, "a").ok).toBe(false);
    expect(validateAction(s, { type: "reveal", order: [0, 1, 2] }, "a").ok).toBe(false);
    expect(respond(s, { order: T, round: 5 }, "a")).toBeNull();
  });

  it("menang: poin tertinggi, boleh berbagi; seri jika semua sama", () => {
    let s = make();
    for (let r = 0; r < 3; r++) s = playRound(s, { a: T, b: T, c: [3, 2, 1, 0] });
    // a: 5 (babak b) ; b: 5 (babak a) ; c: 0
    expect(s.phase).toBe("done");
    expect(getResult(s)).toEqual({ winnerUids: ["a", "b"], draw: false });

    let d = make(["a", "b"]);
    for (let r = 0; r < 4; r++) d = playRound(d, { a: T, b: T });
    expect(getResult(d)).toEqual({ winnerUids: [], draw: true });
  });
});
