import { describe, it, expect } from "vitest";
import { createInitialState, validateAction, applyAction, respond, getResult } from "./logic.js";
import { getBotAction } from "./bot.js";

describe("Tebak Angka bot", () => {
  it("mengunci angka rahasia 1–100 yang sah di fase setup", () => {
    const state = createInitialState({ playerUids: ["me", "komputer"], settings: {}, seed: "1" });
    const plan = getBotAction(state, "komputer", { level: "mudah", seed: "s1" });
    expect(plan.action).toEqual({ type: "lock" });
    expect(plan.secret.number).toBeGreaterThanOrEqual(1);
    expect(plan.secret.number).toBeLessThanOrEqual(100);
    expect(validateAction(state, plan.action, "komputer").ok).toBe(true);
  });

  it("tidak bertindak saat menunggu jawaban atau bukan gilirannya", () => {
    let s = createInitialState({ playerUids: ["me", "komputer"], settings: {}, seed: "1" });
    s = applyAction(s, { type: "lock" }, "me");
    s = applyAction(s, { type: "lock" }, "komputer");
    expect(getBotAction(s, "komputer", { level: "sulit", seed: "s2" })).toBeNull();
  });

  it("tingkat Sulit menemukan angka rahasia 1–100 dalam maksimal 8 tebakan", () => {
    let s = createInitialState({ playerUids: ["komputer", "me"], settings: {}, seed: "1" });
    const playerSecret = { number: 73 };
    const botPlan = getBotAction(s, "komputer", { level: "sulit", seed: "init" });
    s = applyAction(s, botPlan.action, "komputer");
    s = applyAction(s, { type: "lock" }, "me");

    let botGuesses = 0;
    for (let step = 0; step < 30 && !getResult(s); step += 1) {
      if (s.playerUids[s.turnIndex] === "komputer") {
        const plan = getBotAction(s, "komputer", { level: "sulit", seed: `g-${step}` });
        expect(validateAction(s, plan.action, "komputer").ok).toBe(true);
        s = applyAction(s, plan.action, "komputer");
        botGuesses += 1;
        const ans = respond(s, playerSecret, "me");
        s = applyAction(s, ans, "me");
      } else {
        // Pemain sengaja menebak 1 terus agar bot bisa dites sampai menemukan angka
        s = applyAction(s, { type: "guess", guess: 1 }, "me");
        const ans = respond(s, botPlan.secret, "komputer");
        s = applyAction(s, ans, "komputer");
      }
    }

    expect(getResult(s)).toEqual({ winnerUids: ["komputer"], draw: false });
    expect(botGuesses).toBeLessThanOrEqual(8);
  });
});
