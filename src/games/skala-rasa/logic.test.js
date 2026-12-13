import { describe, it, expect } from "vitest";
import {
  createInitialState,
  validateAction,
  applyAction,
  getTurn,
  getResult,
  respond,
  roundPoints,
  clueProblem,
  guideOf,
  teamTitle,
  bank
} from "./logic.js";

const uids = ["a", "b", "c"];
const make = (players = uids) => createInitialState({ playerUids: players, settings: {}, seed: "skala" });

// Satu babak penuh: petunjuk, tebakan semua penebak, lalu target dibuka lewat respond().
function playRound(state, target, guesses) {
  let s = applyAction(state, { type: "clue", text: "es teh" }, guideOf(state));
  for (const [uid, value] of Object.entries(guesses)) s = applyAction(s, { type: "guess", value }, uid);
  const guide = guideOf(s);
  const action = respond(s, { target, round: s.round }, guide);
  expect(validateAction(s, action, guide).ok).toBe(true);
  s = applyAction(s, action, guide);
  return s.phase === "show" ? applyAction(s, { type: "next" }, s.playerUids[0]) : s;
}

describe("Skala Rasa", () => {
  it("bank kutub: minimal 30, id unik, dua kutub terisi", () => {
    expect(bank.length).toBeGreaterThanOrEqual(30);
    expect(new Set(bank.map((p) => p.id)).size).toBe(bank.length);
    expect(bank.every((p) => p.left && p.right && p.left !== p.right)).toBe(true);
  });

  it("keadaan awal: 5 babak, Penunjuk bergiliran, kutub deterministik", () => {
    const s = make();
    expect(s.guides).toEqual(["a", "b", "c", "a", "b"]);
    expect(make(["a", "b"]).guides).toEqual(["a", "b", "a", "b", "a"]);
    expect(make().prompts).toEqual(s.prompts);
    expect(s.phase).toBe("clue");
    expect(getTurn(s)).toBeNull();
    expect(getResult(s)).toBeNull();
  });

  it("poin dari rata-rata tebakan: tepat 3, selisih 1 → 2, selisih 2 → 1, lebih jauh 0", () => {
    expect(roundPoints(7, { b: 7 })).toEqual({ guess: 7, points: 3 });
    expect(roundPoints(7, { b: 5, c: 8 })).toEqual({ guess: 7, points: 3 }); // 6,5 dibulatkan 7
    expect(roundPoints(7, { b: 9 }).points).toBe(1);
    expect(roundPoints(1, { b: 10 }).points).toBe(0);
  });

  it("aksi tidak sah ditolak", () => {
    let s = make();
    expect(validateAction(s, { type: "clue", text: "panas" }, "b").ok).toBe(false);
    expect(validateAction(s, { type: "clue", text: "  " }, "a").ok).toBe(false);
    expect(validateAction(s, { type: "clue", text: "nomor 7" }, "a").ok).toBe(false);
    expect(clueProblem("x".repeat(41))).toContain("40");
    expect(validateAction(s, { type: "guess", value: 5 }, "b").ok).toBe(false);
    s = applyAction(s, { type: "clue", text: "  wedang jahe " }, "a");
    expect(s.clue).toBe("wedang jahe");
    expect(validateAction(s, { type: "guess", value: 5 }, "a").ok).toBe(false);
    expect(validateAction(s, { type: "guess", value: 11 }, "b").ok).toBe(false);
    s = applyAction(s, { type: "guess", value: 5 }, "b");
    expect(validateAction(s, { type: "guess", value: 6 }, "b").ok).toBe(false);
    expect(s.phase).toBe("guess");
    expect(respond(s, { target: 5, round: 0 }, "a")).toBeNull();
    s = applyAction(s, { type: "guess", value: 6 }, "c");
    expect(s.phase).toBe("reveal");
    expect(respond(s, { target: 5, round: 0 }, "b")).toBeNull();
    expect(validateAction(s, { type: "reveal", target: 0 }, "a").ok).toBe(false);
  });

  it("hasil kerja sama: skor tim dari 15 dan predikat", () => {
    let s = make();
    s = playRound(s, 5, { b: 5, c: 5 }); // a menunjuk: +3
    s = playRound(s, 8, { a: 7, c: 7 }); // b menunjuk: +2
    s = playRound(s, 2, { a: 9, b: 9 }); // c menunjuk: +0
    s = playRound(s, 4, { b: 4, c: 4 }); // +3
    s = playRound(s, 10, { a: 8, c: 8 }); // +1
    expect(s.phase).toBe("done");
    expect(s.teamScore).toBe(9);
    expect(s.history).toHaveLength(5);
    expect(getResult(s)).toEqual({ winnerUids: [], draw: false, coopScore: { matched: 9, total: 15 } });
    expect(teamTitle(9)).toBe("Mulai Sehati");
    expect(teamTitle(12)).toBe("Telepati Mochi");
    expect(teamTitle(3)).toBe("Masih Pemanasan");
  });
});
