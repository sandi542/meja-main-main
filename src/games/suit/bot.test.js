import { describe, it, expect } from "vitest";
import { createInitialState, applyAction, validateAction, respond, getResult, CHOICES } from "./logic.js";
import { getBotAction } from "./bot.js";

const BOT = "komputer";

describe("Suit: lawan komputer", () => {
  it("mengunci pilihan sah lalu membukanya lewat respond", () => {
    let s = createInitialState({ playerUids: ["me", BOT] });
    const plan = getBotAction(s, BOT, { seed: "r1" });
    expect(CHOICES).toContain(plan.secret.choice);
    expect(validateAction(s, plan.action, BOT).ok).toBe(true);
    s = applyAction(s, plan.action, BOT);
    expect(getBotAction(s, BOT, { seed: "r1" })).toBeNull();
    expect(respond(s, plan.secret, BOT)).toBeNull(); // belum tahap buka

    const mine = getBotAction(s, "me", { seed: "lain" });
    s = applyAction(s, mine.action, "me");
    for (const [uid, secret] of [[BOT, plan.secret], ["me", mine.secret]]) {
      const reveal = respond(s, secret, uid);
      expect(validateAction(s, reveal, uid).ok).toBe(true);
      s = applyAction(s, reveal, uid);
    }
    expect(getResult(s)).not.toBeNull();
  });

  it("pilihan bervariasi antar seed", () => {
    const s = createInitialState({ playerUids: ["me", BOT] });
    const picks = new Set(Array.from({ length: 30 }, (_, i) => getBotAction(s, BOT, { seed: `s${i}` }).secret.choice));
    expect(picks.size).toBe(3);
  });
});
