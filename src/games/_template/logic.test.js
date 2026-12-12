import { describe, it, expect } from "vitest";
import {
  createInitialState,
  validateAction,
  applyAction,
  getTurn,
  getResult,
  onTimeout
} from "./logic.js";

// CATATAN: ini hanya contoh minimal. Game sungguhan WAJIB menguji (AGENTS.md): keadaan awal,
// gerakan sah, gerakan tidak sah, kondisi menang, kondisi seri (jika ada), dan timeout (jika ada).
describe("template game logic", () => {
  it("membuat state awal dan menggilir pemain", () => {
    const state = createInitialState({ playerUids: ["u1", "u2"], settings: {}, seed: "1" });
    expect(getTurn(state)).toBe("u1");
    expect(getResult(state)).toBeNull();

    expect(validateAction(state, { type: "pass" }, "u1").ok).toBe(true);
    expect(validateAction(state, { type: "pass" }, "u2").ok).toBe(false);

    const next = applyAction(state, { type: "pass" }, "u1");
    expect(getTurn(next)).toBe("u2");

    const timedOut = onTimeout(next);
    expect(getTurn(timedOut)).toBe("u1");
  });
});
