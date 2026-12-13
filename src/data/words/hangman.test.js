import { describe, it, expect } from "vitest";
import words from "./hangman.json";
import { MIN_LEN, MAX_LEN, MAX_HINT } from "../../games/hangman-duel/logic.js";

describe("Bank kata Hangman (src/data/words/hangman.json)", () => {
  it("berisi tepat 250 kata bahasa Indonesia", () => {
    expect(Array.isArray(words)).toBe(true);
    expect(words.length).toBe(250);
  });

  it("semua kata unik, huruf A–Z saja, dan panjang 3–12 huruf", () => {
    const seen = new Set();
    for (const entry of words) {
      expect(typeof entry.word).toBe("string");
      expect(entry.word).toMatch(/^[A-Z]+$/);
      expect(entry.word.length).toBeGreaterThanOrEqual(MIN_LEN);
      expect(entry.word.length).toBeLessThanOrEqual(MAX_LEN);
      expect(seen.has(entry.word)).toBe(false);
      seen.add(entry.word);
    }
  });

  it("semua entri punya kategori tidak kosong dan maksimal 24 karakter", () => {
    const categories = new Set();
    for (const entry of words) {
      expect(typeof entry.category).toBe("string");
      expect(entry.category.trim().length).toBeGreaterThan(0);
      expect(entry.category.length).toBeLessThanOrEqual(MAX_HINT);
      categories.add(entry.category);
    }
    expect(categories.size).toBeGreaterThanOrEqual(8);
  });
});
