import { describe, it, expect } from "vitest";
import { makeResponseKey } from "./auto-respond.js";
import * as tebakAngka from "../games/tebak-angka/logic.js";

describe("makeResponseKey", () => {
  it("berbeda untuk jawaban identik pada tebakan berbeda dalam satu ronde (regresi macet Tebak Angka)", () => {
    let s = tebakAngka.createInitialState({ playerUids: ["a", "b"], settings: {}, seed: "x" });
    s = tebakAngka.applyAction(s, { type: "lock" }, "a");
    s = tebakAngka.applyAction(s, { type: "lock" }, "b");
    const secret = { number: 90 };
    const keys = [];
    for (const guess of [10, 20]) {
      s = tebakAngka.applyAction(s, { type: "guess", guess }, s.playerUids[s.turnIndex]);
      const action = tebakAngka.respond(s, secret, "b");
      keys.push(makeResponseKey("tebak-angka", 1, action, s));
      s = tebakAngka.applyAction(s, action, "b");
      s = tebakAngka.applyAction(s, { type: "guess", guess: 1 }, "b"); // giliran lawan lewat
      s = tebakAngka.applyAction(s, tebakAngka.respond(s, { number: 50 }, "a"), "a");
    }
    expect(keys[0]).not.toBe(keys[1]);
  });

  it("sama untuk state yang sama", () => {
    expect(makeResponseKey("g", 1, { type: "x" }, { a: 1 })).toBe(makeResponseKey("g", 1, { type: "x" }, { a: 1 }));
  });
});
