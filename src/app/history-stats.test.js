import { describe, it, expect } from "vitest";
import {
  computeSummary,
  computePerGame,
  computeHeadToHead,
  formatMatchResult
} from "./history-stats.js";

const SAMPLE_MATCHES = [
  {
    id: "ABCD_1_tic-tac-toe",
    gameId: "tic-tac-toe",
    kind: "versus",
    playerUids: ["me", "budi"],
    players: { me: { name: "Saya" }, budi: { name: "Budi" } },
    winnerUids: ["me"],
    draw: false
  },
  {
    id: "ABCD_2_tic-tac-toe",
    gameId: "tic-tac-toe",
    kind: "versus",
    playerUids: ["me", "budi"],
    players: { me: { name: "Saya" }, budi: { name: "Budi" } },
    winnerUids: ["budi"],
    draw: false
  },
  {
    id: "ABCD_3_suit",
    gameId: "suit",
    kind: "versus",
    playerUids: ["me", "ani"],
    players: { me: { name: "Saya" }, ani: { name: "Ani" } },
    winnerUids: [],
    draw: true
  },
  {
    id: "ABCD_4_would-you-rather",
    gameId: "would-you-rather",
    kind: "coop",
    playerUids: ["me", "budi"],
    players: { me: { name: "Saya" }, budi: { name: "Budi" } },
    winnerUids: [],
    draw: false,
    coopScore: { matched: 7, total: 10 }
  }
];

describe("history-stats", () => {
  it("menghitung ringkasan tanpa memasukkan game coop ke menang/kalah/seri", () => {
    const summary = computeSummary(SAMPLE_MATCHES, "me");
    expect(summary).toEqual({
      wins: 1,
      losses: 1,
      draws: 1,
      competitiveTotal: 3,
      coopSessions: 1,
      winRate: 33
    });
  });

  it("mengelompokkan statistik per game dengan benar", () => {
    const perGame = computePerGame(SAMPLE_MATCHES, "me");
    const ttt = perGame.find((g) => g.gameId === "tic-tac-toe");
    const wyr = perGame.find((g) => g.gameId === "would-you-rather");
    expect(ttt).toEqual({
      gameId: "tic-tac-toe",
      wins: 1,
      losses: 1,
      draws: 0,
      coopSessions: 0,
      total: 2
    });
    expect(wyr.coopSessions).toBe(1);
  });

  it("menghitung rekor head-to-head per lawan (mengecualikan coop)", () => {
    const h2h = computeHeadToHead(SAMPLE_MATCHES, "me");
    expect(h2h).toEqual([
      { uid: "budi", name: "Budi", wins: 1, losses: 1, draws: 0, total: 2 },
      { uid: "ani", name: "Ani", wins: 0, losses: 0, draws: 1, total: 1 }
    ]);
  });

  it("memformat label hasil untuk versus dan coop", () => {
    expect(formatMatchResult(SAMPLE_MATCHES[0], "me")).toBe("Menang");
    expect(formatMatchResult(SAMPLE_MATCHES[1], "me")).toBe("Kalah");
    expect(formatMatchResult(SAMPLE_MATCHES[2], "me")).toBe("Seri");
    expect(formatMatchResult(SAMPLE_MATCHES[3], "me")).toBe("Cocok 7 dari 10");
  });
});
