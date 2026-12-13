import { describe, it, expect } from "vitest";
import {
  createInitialState,
  validateAction,
  applyAction,
  validateFleet,
  createSecret,
  respond,
  getResult
} from "./logic.js";
import { getBotAction } from "./bot.js";

describe("Tebak Kapal bot", () => {
  it("menyusun armada kapal sah di fase setup", () => {
    const state = createInitialState({ playerUids: ["me", "komputer"], settings: {}, seed: "1" });
    const plan = getBotAction(state, "komputer", { level: "sulit", seed: "fleet-1" });
    expect(plan.action).toEqual({ type: "lock" });
    const ships = plan.secret.ships.map((s) => s.cells);
    expect(validateFleet(ships)).toBe(true);
    expect(validateAction(state, plan.action, "komputer").ok).toBe(true);
  });

  it("menembak tetangga setelah mengenai kapal (target mode)", () => {
    let s = createInitialState({ playerUids: ["komputer", "me"], settings: {}, seed: "1" });
    s = applyAction(s, { type: "lock" }, "komputer");
    s = applyAction(s, { type: "lock" }, "me");
    s = {
      ...s,
      shots: {
        komputer: [{ i: 14, r: "hit" }],
        me: []
      }
    };

    const plan = getBotAction(s, "komputer", { level: "sulit", seed: "t1" });
    expect(validateAction(s, plan.action, "komputer").ok).toBe(true);
    // Tetangga ortogonal dari 14 (baris 2, kol 2) pada papan 6x6: 8, 20, 13, 15
    expect([8, 20, 13, 15]).toContain(plan.action.index);
  });

  it("bisa menyelesaikan permainan penuh hingga menenggelamkan semua kapal lawan", () => {
    let s = createInitialState({ playerUids: ["komputer", "me"], settings: {}, seed: "1" });
    const playerSecret = createSecret({}, { ships: [[0, 1, 2], [12, 13], [24, 25]] });
    const botInit = getBotAction(s, "komputer", { level: "sulit", seed: "init-bot" });
    s = applyAction(s, botInit.action, "komputer");
    s = applyAction(s, { type: "lock" }, "me");

    let myShotIdx = 35;
    for (let step = 0; step < 80 && !getResult(s); step += 1) {
      if (s.playerUids[s.turnIndex] === "komputer") {
        const plan = getBotAction(s, "komputer", { level: "sulit", seed: `s-${step}` });
        expect(validateAction(s, plan.action, "komputer").ok).toBe(true);
        s = applyAction(s, plan.action, "komputer");
        const ans = respond(s, playerSecret, "me");
        s = applyAction(s, ans, "me");
      } else {
        // Pemain menembak mundur dari pojok kanan bawah
        while (s.shots.me.some((x) => x.i === myShotIdx)) myShotIdx -= 1;
        s = applyAction(s, { type: "shoot", index: myShotIdx }, "me");
        const ans = respond(s, botInit.secret, "komputer");
        s = applyAction(s, ans, "komputer");
      }
    }

    expect(getResult(s)).not.toBeNull();
  });
});
