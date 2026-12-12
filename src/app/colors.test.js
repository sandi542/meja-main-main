import { describe, it, expect } from "vitest";
import { PLAYER_COLORS, safeColor } from "./colors.js";

describe("safeColor", () => {
  it("meloloskan warna dalam daftar dan mengganti nilai lain dengan warna bawaan", () => {
    for (const c of PLAYER_COLORS) expect(safeColor(c)).toBe(c);
    expect(safeColor("red; background:url(x)")).toBe(PLAYER_COLORS[0]);
    expect(safeColor(undefined)).toBe(PLAYER_COLORS[0]);
    expect(safeColor("#123456")).toBe(PLAYER_COLORS[0]);
  });
});
