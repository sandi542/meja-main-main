import { describe, it, expect } from "vitest";
import { SHELL_TEMPLATES, safeTemplate } from "./state.js";

describe("safeTemplate", () => {
  it("menerima template yang tersedia", () => {
    expect(safeTemplate("ceria")).toBe("ceria");
    expect(safeTemplate("minimalis")).toBe("minimalis");
  });

  it("kembali ke template bawaan untuk nilai tak dikenal atau kosong", () => {
    expect(safeTemplate("neon")).toBe(SHELL_TEMPLATES[0].id);
    expect(safeTemplate(undefined)).toBe("ceria");
  });
});
