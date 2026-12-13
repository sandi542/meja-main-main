import { describe, it, expect } from "vitest";
import { sceneOutcome, pickScene, arrangeActors, coopLevel, sceneKey } from "./result-scene.js";

describe("sceneOutcome", () => {
  it("membedakan menang, seri, coop, dan tanpa hasil", () => {
    expect(sceneOutcome(null, "versus")).toBe(null);
    expect(sceneOutcome({ winnerUids: ["a"], draw: false }, "versus")).toBe("win");
    expect(sceneOutcome({ winnerUids: [], draw: true }, "versus")).toBe("draw");
    expect(sceneOutcome({ winnerUids: [], draw: false, coopScore: { matched: 1, total: 2 } }, "coop")).toBe(
      "coop"
    );
    expect(sceneOutcome({ winnerUids: [], draw: false }, "versus")).toBe(null);
  });
});

describe("pickScene", () => {
  const scenes = [
    { id: "a", outcome: "win" },
    { id: "b", outcome: "draw" },
    { id: "c", outcome: "win" },
    { id: "d", outcome: "win" }
  ];

  it("memutar variasi sesuai nomor ronde", () => {
    expect(pickScene(scenes, "win", 1).id).toBe("a");
    expect(pickScene(scenes, "win", 2).id).toBe("c");
    expect(pickScene(scenes, "win", 3).id).toBe("d");
    expect(pickScene(scenes, "win", 4).id).toBe("a");
    expect(pickScene(scenes, "draw", 7).id).toBe("b");
  });

  it("aman untuk nomor ronde tidak sah dan jenis tanpa adegan", () => {
    expect(pickScene(scenes, "win", undefined).id).toBe("a");
    expect(pickScene(scenes, "win", -3).id).toBe("a");
    expect(pickScene(scenes, "coop", 1)).toBe(null);
  });
});

describe("arrangeActors", () => {
  const players = { a: {}, b: {}, c: {}, d: {} };

  it("dua pemain: pemenang di kiri", () => {
    const res = arrangeActors({
      playerOrder: ["a", "b"],
      players: { a: {}, b: {} },
      outcome: "win",
      winnerUids: ["b"]
    });
    expect(res).toEqual([
      { uid: "b", role: "winner" },
      { uid: "a", role: "loser" }
    ]);
  });

  it("banyak pemain: pemenang di tengah", () => {
    const res = arrangeActors({ playerOrder: ["a", "b", "c", "d"], players, outcome: "win", winnerUids: ["c"] });
    expect(res.map((x) => x.uid)).toEqual(["a", "c", "b", "d"]);
    expect(res[1].role).toBe("winner");
  });

  it("seri dan coop mengikuti urutan pemain, abaikan uid ganda/tak dikenal", () => {
    const res = arrangeActors({
      playerOrder: ["a", "x", "b", "a"],
      players: { a: {}, b: {} },
      outcome: "draw"
    });
    expect(res).toEqual([
      { uid: "a", role: "draw" },
      { uid: "b", role: "draw" }
    ]);
    expect(arrangeActors({ players: { a: {} }, outcome: "coop" })).toEqual([{ uid: "a", role: "coop" }]);
  });
});

describe("coopLevel", () => {
  it("makin cocok makin meriah", () => {
    expect(coopLevel({ matched: 1, total: 5 })).toBe(1);
    expect(coopLevel({ matched: 2, total: 5 })).toBe(2);
    expect(coopLevel({ matched: 4, total: 5 })).toBe(3);
    expect(coopLevel(null)).toBe(2);
    expect(coopLevel({ matched: 1, total: 0 })).toBe(2);
  });
});

describe("sceneKey", () => {
  it("berubah jika ronde atau avatar berubah, sama jika urutan key berbeda", () => {
    const base = { roundNumber: 2, kind: "versus", result: { winnerUids: ["a"] } };
    const k1 = sceneKey({ ...base, players: { a: { name: "A" }, b: { name: "B" } } });
    const k2 = sceneKey({ ...base, players: { b: { name: "B" }, a: { name: "A" } } });
    const k3 = sceneKey({ ...base, players: { a: { name: "A", avatar: { color: "mint" } }, b: { name: "B" } } });
    const k4 = sceneKey({ ...base, roundNumber: 3, players: { a: { name: "A" }, b: { name: "B" } } });
    expect(k1).toBe(k2);
    expect(k1).not.toBe(k3);
    expect(k1).not.toBe(k4);
  });
});
