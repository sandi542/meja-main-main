import { describe, it, expect } from "vitest";
import {
  ACCESSORY_SLOTS,
  defaultAvatar,
  normalizeAvatar,
  randomAvatar,
  selectableFaces,
  isAvatarId,
  partFile
} from "./avatar.js";
import { createRng } from "./rng.js";
import parts from "../data/avatar/parts.json";

describe("defaultAvatar", () => {
  it("sama untuk uid yang sama dan memakai warna yang ada", () => {
    const a = defaultAvatar("uid-abc");
    expect(defaultAvatar("uid-abc")).toEqual(a);
    expect(parts.colors.map((c) => c.id)).toContain(a.color);
    expect(a.face).toBe(selectableFaces()[0].id);
    for (const slot of ACCESSORY_SLOTS) expect(a[slot]).toBeNull();
  });

  it("uid berbeda bisa mendapat warna berbeda", () => {
    const colors = new Set(["a", "b", "c", "d", "e", "f", "g", "h"].map((u) => defaultAvatar(u).color));
    expect(colors.size).toBeGreaterThan(1);
  });
});

describe("normalizeAvatar", () => {
  it("mempertahankan pilihan yang sah", () => {
    const valid = { color: "langit", face: "kedip", hat: "mahkota", eyes: null, neck: "syal", cheek: null, back: null };
    expect(normalizeAvatar(valid, "u1")).toEqual(valid);
  });

  it("mengganti id tak dikenal dengan bawaan atau kosong", () => {
    const out = normalizeAvatar({ color: "neon", face: "hilang", hat: "topi-hilang" }, "u1");
    expect(out.color).toBe(defaultAvatar("u1").color);
    expect(out.face).toBe(defaultAvatar("u1").face);
    expect(out.hat).toBeNull();
  });

  it("menolak ekspresi sistem sebagai ekspresi tersimpan", () => {
    expect(normalizeAvatar({ face: "menang" }, "u1").face).toBe(defaultAvatar("u1").face);
  });

  it("data kosong atau bukan objek menjadi avatar bawaan", () => {
    expect(normalizeAvatar(null, "u9")).toEqual(defaultAvatar("u9"));
    expect(normalizeAvatar("rusak", "u9")).toEqual(defaultAvatar("u9"));
  });
});

describe("randomAvatar", () => {
  it("selalu menghasilkan avatar sah dan bisa diulang dengan seed yang sama", () => {
    for (let seed = 0; seed < 30; seed += 1) {
      const rng = createRng(seed);
      const a = randomAvatar(() => rng.next());
      expect(normalizeAvatar(a)).toEqual(a);
    }
    const r1 = createRng(7);
    const r2 = createRng(7);
    expect(randomAvatar(() => r1.next())).toEqual(randomAvatar(() => r2.next()));
  });
});

describe("isAvatarId dan partFile", () => {
  it("memeriksa bentuk id", () => {
    expect(isAvatarId("topi-pesta")).toBe(true);
    expect(isAvatarId("Topi Pesta")).toBe(false);
    expect(isAvatarId("x".repeat(31))).toBe(false);
    expect(isAvatarId(null)).toBe(false);
  });

  it("mencari berkas bagian", () => {
    expect(partFile("hat", "mahkota")).toBe("hat/mahkota.svg");
    expect(partFile("face", "menang")).toBe("faces/menang.svg");
    expect(partFile("hat", null)).toBeNull();
    expect(partFile("hat", "tidak-ada")).toBeNull();
  });
});
