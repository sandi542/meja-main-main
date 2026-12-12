import { describe, it, expect } from "vitest";
import { buildMatchId, buildMatchPayload } from "./match-payload.js";

const room = {
  code: "ABCD",
  playerOrder: ["a", "b"],
  players: { a: { name: "Ani", color: "#fff" }, b: {} },
  round: { number: 3, startedAt: "T0", result: { winnerUids: ["a"], draw: false } }
};

describe("buildMatchId", () => {
  it("mengikuti pola kodeRoom_ronde_game", () => {
    expect(buildMatchId("ABCD", 3, "tic-tac-toe")).toBe("ABCD_3_tic-tac-toe");
  });
});

describe("buildMatchPayload", () => {
  it("memetakan versus dengan nama pemain seperlunya", () => {
    const p = buildMatchPayload({ room, game: { id: "suit", kind: "versus" }, now: "NOW" });
    expect(p).toEqual({
      gameId: "suit",
      roomCode: "ABCD",
      playerUids: ["a", "b"],
      players: { a: { name: "Ani" }, b: { name: "Pemain" } },
      kind: "versus",
      winnerUids: ["a"],
      draw: false,
      coopScore: null,
      startedAt: "T0",
      endedAt: "NOW"
    });
  });

  it("memetakan coop dengan skor kecocokan dan memakai now jika startedAt kosong", () => {
    const coopRoom = {
      ...room,
      round: { number: 1, result: { winnerUids: [], draw: false, coopScore: { matched: 7, total: 10 } } }
    };
    const p = buildMatchPayload({ room: coopRoom, game: { id: "would-you-rather", kind: "coop" }, now: "NOW" });
    expect(p.kind).toBe("coop");
    expect(p.coopScore).toEqual({ matched: 7, total: 10 });
    expect(p.startedAt).toBe("NOW");
    expect(p.winnerUids).toEqual([]);
  });

  it("tidak membagikan referensi array hasil asli", () => {
    const p = buildMatchPayload({ room, game: { id: "suit" }, now: "N" });
    p.playerUids.push("x");
    expect(room.playerOrder).toEqual(["a", "b"]);
  });
});
