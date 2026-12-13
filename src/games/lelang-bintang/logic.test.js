import { describe, it, expect } from "vitest";
import {
  createInitialState,
  validateAction,
  applyAction,
  getTurn,
  getResult,
  respond,
  auctionWinner,
  START_COINS
} from "./logic.js";

const uids = ["a", "b", "c"];
const make = (players = uids) => createInitialState({ playerUids: players, settings: {}, seed: "lelang" });

// Satu babak penuh: semua mengunci, lalu membuka tawaran lewat respond().
function playRound(state, bids) {
  let s = state;
  for (const uid of s.playerUids) s = applyAction(s, { type: "commit" }, uid);
  for (const uid of s.playerUids) {
    const action = respond(s, { bid: bids[uid], round: s.round }, uid);
    expect(validateAction(s, action, uid).ok).toBe(true);
    s = applyAction(s, action, uid);
  }
  return s.phase === "show" ? applyAction(s, { type: "next" }, s.playerUids[0]) : s;
}

describe("Lelang Bintang", () => {
  it("keadaan awal: 5 kartu hadiah 1–5 teracak deterministik, 15 koin, serentak", () => {
    const s = make();
    expect([...s.prizes].sort()).toEqual([1, 2, 3, 4, 5]);
    expect(make().prizes).toEqual(s.prizes);
    expect(s.coins).toEqual({ a: START_COINS, b: START_COINS, c: START_COINS });
    expect(s.stars).toEqual({ a: 0, b: 0, c: 0 });
    expect(getTurn(s)).toBeNull();
    expect(getResult(s)).toBeNull();
  });

  it("penawar tertinggi tunggal membayar dan mendapat bintang", () => {
    const s = playRound(make(), { a: 4, b: 2, c: 0 });
    expect(s.stars.a).toBe(s.history[0].prize);
    expect(s.coins).toEqual({ a: 11, b: 15, c: 15 });
    expect(s.history[0].winner).toBe("a");
    expect(s.round).toBe(1);
  });

  it("penawar tertinggi yang seri kehilangan koin tanpa bintang", () => {
    const s = playRound(make(), { a: 3, b: 3, c: 1 });
    expect(s.stars).toEqual({ a: 0, b: 0, c: 0 });
    expect(s.coins).toEqual({ a: 12, b: 12, c: 15 });
    expect(auctionWinner({ a: 0, b: 0 })).toBeNull();
  });

  it("aksi tidak sah ditolak; tawaran di atas sisa koin dipotong", () => {
    let s = make();
    expect(validateAction(s, { type: "reveal", bid: 1 }, "a").ok).toBe(false);
    expect(validateAction(s, { type: "commit" }, "x").ok).toBe(false);
    s = applyAction(s, { type: "commit" }, "a");
    expect(validateAction(s, { type: "commit" }, "a").ok).toBe(false);
    s = applyAction(applyAction(s, { type: "commit" }, "b"), { type: "commit" }, "c");
    expect(validateAction(s, { type: "reveal", bid: -1 }, "a").ok).toBe(false);
    expect(validateAction(s, { type: "reveal", bid: 1.5 }, "a").ok).toBe(false);
    expect(respond(s, { bid: 2, round: 9 }, "a")).toBeNull();
    s = applyAction(s, { type: "reveal", bid: 99 }, "a");
    expect(s.revealed.a).toBe(START_COINS);
  });

  it("menang: bintang terbanyak, lalu sisa koin; seri jika semua sama", () => {
    let s = make(["a", "b"]);
    for (let i = 0; i < 5; i++) s = playRound(s, { a: i === 0 ? 1 : 0, b: 0 });
    expect(s.phase).toBe("done");
    expect(getResult(s)).toEqual({ winnerUids: ["a"], draw: false });

    let d = make(["a", "b"]);
    for (let i = 0; i < 5; i++) d = playRound(d, { a: 2, b: 2 });
    expect(getResult(d)).toEqual({ winnerUids: [], draw: true });
  });

  it("tiga pemain: yang sama kuat menang bersama", () => {
    const s = { ...make(), phase: "done", stars: { a: 6, b: 6, c: 3 }, coins: { a: 4, b: 4, c: 9 } };
    expect(getResult(s)).toEqual({ winnerUids: ["a", "b"], draw: false });
  });
});
