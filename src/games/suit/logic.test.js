import { describe, it, expect } from "vitest";
import {
  createInitialState,
  validateAction,
  applyAction,
  respond,
  getTurn,
  getResult
} from "./logic.js";

describe("Suit (commit-reveal) logic", () => {
  it("dimulai di fase choose dengan giliran serentak (null)", () => {
    const s = createInitialState({ playerUids: ["a", "b"], settings: {}, seed: "1" });
    expect(s.phase).toBe("choose");
    expect(getTurn(s)).toBeNull();
    expect(getResult(s)).toBeNull();
  });

  it("berpindah ke fase reveal setelah kedua pemain commit", () => {
    let s = createInitialState({ playerUids: ["a", "b"], settings: {}, seed: "1" });
    expect(validateAction(s, { type: "reveal", choice: "rock" }, "a").ok).toBe(false);

    s = applyAction(s, { type: "commit" }, "a");
    expect(s.phase).toBe("choose");
    expect(validateAction(s, { type: "commit" }, "a").ok).toBe(false);

    s = applyAction(s, { type: "commit" }, "b");
    expect(s.phase).toBe("reveal");
    expect(respond(s, { choice: "rock" }, "a")).toEqual({ type: "reveal", choice: "rock" });
  });

  it("menentukan pemenang dengan benar (batu > gunting > kertas > batu)", () => {
    const cases = [
      ["rock", "scissors", "a"],
      ["scissors", "paper", "a"],
      ["paper", "rock", "a"],
      ["scissors", "rock", "b"]
    ];

    for (const [cA, cB, expectedWinner] of cases) {
      let s = createInitialState({ playerUids: ["a", "b"], settings: {}, seed: "1" });
      s = applyAction(s, { type: "commit" }, "a");
      s = applyAction(s, { type: "commit" }, "b");
      s = applyAction(s, { type: "reveal", choice: cA }, "a");
      s = applyAction(s, { type: "reveal", choice: cB }, "b");
      expect(getResult(s)).toEqual({ winnerUids: [expectedWinner], draw: false });
    }
  });

  it("menghasilkan seri jika pilihan sama", () => {
    let s = createInitialState({ playerUids: ["a", "b"], settings: {}, seed: "1" });
    s = applyAction(s, { type: "commit" }, "a");
    s = applyAction(s, { type: "commit" }, "b");
    s = applyAction(s, { type: "reveal", choice: "paper" }, "a");
    s = applyAction(s, { type: "reveal", choice: "paper" }, "b");
    expect(getResult(s)).toEqual({ winnerUids: [], draw: true });
  });
});
