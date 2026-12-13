import { describe, it, expect } from "vitest";
import {
  createInitialState,
  validateAction,
  applyAction,
  respond,
  getResult,
  setterUid,
  guesserUid
} from "./logic.js";
import { getBotAction } from "./bot.js";

describe("Hangman Duel bot", () => {
  it("memilih kata sah dari bank kata beserta kategori saat jadi pembuat kata", () => {
    const s = createInitialState({ playerUids: ["komputer", "me"], settings: { lives: 6 }, seed: "1" });
    const plan = getBotAction(s, "komputer", { level: "sulit", seed: "w1" });
    expect(plan.action.type).toBe("lock");
    expect(plan.action.length).toBeGreaterThanOrEqual(6);
    expect(plan.action.hint.length).toBeGreaterThan(0);
    expect(plan.secret.babak).toBe(0);
    expect(plan.secret.word.length).toBe(plan.action.length);
    expect(validateAction(s, plan.action, "komputer").ok).toBe(true);
  });

  it("menebak huruf sah yang belum pernah ditebak saat jadi penebak", () => {
    let s = createInitialState({ playerUids: ["me", "komputer"], settings: { lives: 6 }, seed: "1" });
    s = applyAction(s, { type: "lock", length: 6, hint: "Hewan" }, "me");
    const plan = getBotAction(s, "komputer", { level: "sulit", seed: "g1" });
    expect(plan.action.type).toBe("guess");
    expect(plan.action.letter).toMatch(/^[A-Z]$/);
    expect(validateAction(s, plan.action, "komputer").ok).toBe(true);
  });

  it("menyelesaikan 2 babak penuh antara pemain dan komputer sampai ada hasil", () => {
    let s = createInitialState({ playerUids: ["komputer", "me"], settings: { lives: 6 }, seed: "1" });
    let botSecret = null;
    const playerSecret = { word: "KUCING", babak: 1 };
    const playerLetters = "AEIOUNRSTKMGLDPBHCJWY".split("");
    let playerIdx = 0;

    for (let step = 0; step < 80 && !getResult(s); step += 1) {
      if (s.phase === "setup") {
        if (setterUid(s) === "komputer") {
          const plan = getBotAction(s, "komputer", { level: "mudah", seed: `setup-${step}` });
          botSecret = plan.secret;
          expect(validateAction(s, plan.action, "komputer").ok).toBe(true);
          s = applyAction(s, plan.action, "komputer");
        } else {
          const action = { type: "lock", length: playerSecret.word.length, hint: "Hewan" };
          expect(validateAction(s, action, "me").ok).toBe(true);
          s = applyAction(s, action, "me");
        }
      } else if (s.phase === "guess") {
        if (guesserUid(s) === "komputer") {
          const plan = getBotAction(s, "komputer", { level: "sulit", seed: `guess-${step}` });
          expect(validateAction(s, plan.action, "komputer").ok).toBe(true);
          s = applyAction(s, plan.action, "komputer");
          const ans = respond(s, playerSecret, "me");
          s = applyAction(s, ans, "me");
        } else {
          const letter = playerLetters[playerIdx++];
          s = applyAction(s, { type: "guess", letter }, "me");
          const ans = respond(s, botSecret, "komputer");
          s = applyAction(s, ans, "komputer");
        }
      }
    }

    expect(getResult(s)).not.toBeNull();
    expect(s.babaks).toHaveLength(2);
  });
});
